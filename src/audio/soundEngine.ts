import { FmStationId, PlayerSettings } from '../types/game';
import { FM_STATIONS } from '../world/worldData';

const FEMALE_VOICE_RE =
  /irina|svetlana|milena|elena|anna|katya|tatyana|natalia|yulia|olga|maria|oksana|lesya|kateryna|daria|ekaterina|viktoriya|alice|alisa|marina|galina|female|woman|жен/i;
const MALE_VOICE_RE =
  /pavel|dmitry|maxim|yuri|aleksandr|alexander|andrey|oleg|sergey|ivan|nikolay|boris|vladimir|igor|mikhail|roman|anton|viktor|victor|alexey|aleksey|male|муж/i;

export function triggerHaptic(pattern: number | number[], enabled = true) {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore unsupported browsers
  }
}

interface CbQueueItem {
  speakerName: string;
  text: string;
  pitch: number;
  rate: number;
  voiceIndex: number;
  onStart?: () => void;
  onDone?: () => void;
}

class TruckSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private oscPrimary: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private fmGain: GainNode | null = null;

  private muted = false;
  private cbVoiceEnabled = true;
  private initialized = false;
  private lastSignalTime = 0;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private voicesBound = false;

  private engineVol = 0.8;
  private sfxVol = 0.85;
  private radioVol = 0.9;
  private fmStation: FmStationId = 'off';
  private fmVol = 0.45;
  private fmTimer: number | null = null;
  private fmStep = 0;
  private fmAudio: HTMLAudioElement | null = null;
  private fmStatus: 'off' | 'live' | 'buffering' | 'synth' = 'off';
  private fmStreamTimeout: number | null = null;
  private fmAttemptToken = 0;

  // Strict FIFO queue so CB speakers always finish before the next speaks
  private cbQueue: CbQueueItem[] = [];
  private isSpeakingCb = false;
  private cbWatchdogTimer: number | null = null;
  private cbGapTimer: number | null = null;

  // Physics SFX state tracking
  private prevThrottle = 0;
  private prevRpm = 650;
  private prevBraking = false;
  private lastBlowOffTime = 0;
  private lastAirBrakeTime = 0;
  private lastRadarAlertTime = 0;

  private refreshVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) {
        this.cachedVoices = list;
      }
      if (!this.voicesBound) {
        this.voicesBound = true;
        window.speechSynthesis.onvoiceschanged = () => {
          const updated = window.speechSynthesis.getVoices();
          if (updated.length > 0) this.cachedVoices = updated;
        };
      }
    } catch {
      // ignore
    }
  }

  public init() {
    this.refreshVoices();
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.fmStation !== 'off') {
        if (this.fmStatus === 'synth' && this.fmTimer === null) {
          this.startFmLoop();
        } else if (this.fmAudio && this.fmAudio.paused && this.fmStatus !== 'synth' && !this.muted) {
          this.fmAudio.play().catch(() => {});
        }
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.28;
      this.masterGain.connect(this.ctx.destination);

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 180;
      this.filter.Q.value = 2.0;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.34 * this.engineVol;

      this.oscPrimary = this.ctx.createOscillator();
      this.oscPrimary.type = 'sawtooth';
      this.oscPrimary.frequency.value = 42;

      this.oscSub = this.ctx.createOscillator();
      this.oscSub.type = 'triangle';
      this.oscSub.frequency.value = 21;

      this.oscPrimary.connect(this.filter);
      this.oscSub.connect(this.filter);
      this.filter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      // Subtle turbocharger whistle channel
      this.turboOsc = this.ctx.createOscillator();
      this.turboOsc.type = 'sine';
      this.turboOsc.frequency.value = 1600;
      this.turboGain = this.ctx.createGain();
      this.turboGain.gain.value = 0;
      this.turboOsc.connect(this.turboGain);
      this.turboGain.connect(this.masterGain);

      // Cab FM radio bus (used for static burst & WebAudio synth fallback)
      this.fmGain = this.ctx.createGain();
      this.fmGain.gain.value = this.fmVol * 0.35;
      this.fmGain.connect(this.masterGain);

      this.oscPrimary.start();
      this.oscSub.start();
      this.turboOsc.start();
      this.initialized = true;

      if (this.fmStation !== 'off') {
        if (this.fmStatus === 'synth') {
          this.startFmLoop();
        } else if (!this.fmAudio && !this.muted) {
          this.startFmLiveStream(this.fmStation);
        }
      }
    } catch {
      // Audio context blocked until user interaction
    }
  }

  public applySettings(settings: PlayerSettings) {
    this.engineVol = settings.engineVolume;
    this.sfxVol = settings.sfxVolume;
    this.radioVol = settings.radioVolume;
    if (typeof settings.fmVolume === 'number') {
      this.setFmVolume(settings.fmVolume);
    }
    if (settings.fmStation && settings.fmStation !== this.fmStation) {
      this.setFmStation(settings.fmStation, false);
    }
  }

  private syncFmVolumes() {
    const duck = this.isSpeakingCb ? 0.18 : 1;
    if (this.fmGain && this.ctx) {
      this.fmGain.gain.setTargetAtTime(this.fmVol * 0.36 * duck, this.ctx.currentTime, 0.08);
    }
    if (this.fmAudio) {
      this.fmAudio.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.fmVol * duck * 0.85));
    }
  }

  public setFmVolume(vol: number) {
    this.fmVol = Math.max(0, Math.min(1, vol));
    this.syncFmVolumes();
  }

  public getFmStatus(): { status: 'off' | 'live' | 'buffering' | 'synth'; nowPlaying: string } {
    if (this.fmStation === 'off' || this.muted) {
      return { status: 'off', nowPlaying: '' };
    }
    const spec = FM_STATIONS.find((s) => s.id === this.fmStation);
    if (!spec) {
      return { status: 'off', nowPlaying: '' };
    }
    if (this.fmStatus === 'live') {
      return { status: 'live', nowPlaying: `${spec.freq} ${spec.name} · ${spec.genre}` };
    }
    if (this.fmStatus === 'buffering') {
      return { status: 'buffering', nowPlaying: `${spec.freq} ${spec.name} · Подключение...` };
    }
    if (this.fmStatus === 'synth') {
      return { status: 'synth', nowPlaying: `${spec.freq} ${spec.fallbackLabel}` };
    }
    return { status: 'off', nowPlaying: '' };
  }

  private stopFmPlaybackOnly() {
    if (this.fmTimer !== null) {
      window.clearInterval(this.fmTimer);
      this.fmTimer = null;
    }
    if (this.fmStreamTimeout !== null) {
      window.clearTimeout(this.fmStreamTimeout);
      this.fmStreamTimeout = null;
    }
    if (this.fmAudio) {
      try {
        this.fmAudio.pause();
        this.fmAudio.removeAttribute('src');
        this.fmAudio.load();
      } catch {
        // ignore
      }
      this.fmAudio = null;
    }
  }

  private activateFmSynthFallback(token: number) {
    if (token !== this.fmAttemptToken || this.fmStation === 'off') return;
    if (this.fmStreamTimeout !== null) {
      window.clearTimeout(this.fmStreamTimeout);
      this.fmStreamTimeout = null;
    }
    if (this.fmAudio) {
      try {
        this.fmAudio.pause();
        this.fmAudio.removeAttribute('src');
        this.fmAudio.load();
      } catch {
        // ignore
      }
      this.fmAudio = null;
    }
    this.fmStatus = 'synth';
    if (this.initialized) {
      this.startFmLoop();
    }
  }

  private startFmLiveStream(station: Exclude<FmStationId, 'off'>) {
    this.stopFmPlaybackOnly();
    const spec = FM_STATIONS.find((s) => s.id === station);
    if (!spec || typeof Audio === 'undefined') {
      this.fmStatus = 'synth';
      if (this.initialized) this.startFmLoop();
      return;
    }

    const token = ++this.fmAttemptToken;
    this.fmStatus = 'buffering';

    try {
      // Do NOT set crossOrigin so plain Icecast MP3 streams without CORS headers can play cleanly
      const audio = new Audio();
      audio.preload = 'none';
      audio.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.fmVol * (this.isSpeakingCb ? 0.18 : 1) * 0.85));
      audio.src = spec.streamUrl;

      const onPlaying = () => {
        if (token !== this.fmAttemptToken) return;
        if (this.fmStreamTimeout !== null) {
          window.clearTimeout(this.fmStreamTimeout);
          this.fmStreamTimeout = null;
        }
        if (this.fmTimer !== null) {
          window.clearInterval(this.fmTimer);
          this.fmTimer = null;
        }
        this.fmStatus = 'live';
        this.syncFmVolumes();
      };

      const onWaiting = () => {
        if (token !== this.fmAttemptToken) return;
        if (this.fmStatus === 'live') {
          this.fmStatus = 'buffering';
        }
      };

      const onError = () => {
        this.activateFmSynthFallback(token);
      };

      audio.addEventListener('playing', onPlaying);
      audio.addEventListener('waiting', onWaiting);
      audio.addEventListener('error', onError);

      this.fmAudio = audio;

      this.fmStreamTimeout = window.setTimeout(() => {
        if (token === this.fmAttemptToken && this.fmStatus !== 'live') {
          this.activateFmSynthFallback(token);
        }
      }, 4500);

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          this.activateFmSynthFallback(token);
        });
      }
    } catch {
      this.activateFmSynthFallback(token);
    }
  }

  public setFmStation(station: FmStationId, playStatic = true) {
    const changed = station !== this.fmStation;
    this.fmStation = station;
    this.fmStep = 0;

    if (station === 'off' || this.muted) {
      this.fmAttemptToken++;
      this.stopFmPlaybackOnly();
      this.fmStatus = 'off';
      return;
    }

    if (playStatic && changed) {
      this.init();
      this.playFmStaticBurst();
    }

    if (!changed && (this.fmStatus === 'live' || this.fmStatus === 'buffering') && this.fmAudio) {
      this.syncFmVolumes();
      return;
    }

    this.startFmLiveStream(station);
  }

  private playFmStaticBurst() {
    if (this.muted || !this.ctx || !this.masterGain || this.fmVol <= 0.02) return;
    try {
      const now = this.ctx.currentTime;
      const dur = 0.22;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2400;
      bp.Q.value = 0.9;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22 * this.fmVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    } catch {
      // ignore
    }
  }

  private startFmLoop() {
    if (this.fmTimer !== null) {
      window.clearInterval(this.fmTimer);
      this.fmTimer = null;
    }
    if (this.fmStation === 'off' || this.muted) return;

    const intervalMs =
      this.fmStation === 'dalnoboy'
        ? 150
        : this.fmStation === 'rock_fm'
        ? 142
        : this.fmStation === 'retro90'
        ? 150
        : this.fmStation === 'jazz_lounge'
        ? 210
        : 175;

    this.fmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || !this.fmGain || this.fmVol <= 0.02) return;
      if (this.ctx.state === 'suspended') return;
      this.syncFmVolumes();
      this.playFmNoteStep(this.fmStep++);
    }, intervalMs);
  }

  private playFmNoteStep(step: number) {
    if (!this.ctx || !this.fmGain) return;
    const now = this.ctx.currentTime;
    const idx = step % 16;

    try {
      if (this.fmStation === 'dalnoboy') {
        const bassSeq = [82.4, 82.4, 98, 110, 98, 98, 110, 123.5, 73.4, 73.4, 98, 110, 110, 98, 87.3, 82.4];
        const leadSeq = [329.6, 0, 392, 440, 0, 392, 329.6, 0, 293.7, 0, 329.6, 392, 440, 0, 392, 293.7];
        this.triggerSynthVoice(bassSeq[idx], 'triangle', 0.14, 0.3, now, 600);
        if (leadSeq[idx] > 0) {
          this.triggerSynthVoice(leadSeq[idx], 'sawtooth', 0.12, 0.12, now, 1100);
        }
        if (idx % 4 === 2) {
          this.triggerFmSnare(now, 0.12);
        }
      } else if (this.fmStation === 'rock_fm') {
        // Classic driving highway rock riff (E5 - G5 - A5 - D5)
        const riffBass = [82.4, 82.4, 82.4, 98, 82.4, 82.4, 110, 98, 73.4, 73.4, 82.4, 98, 110, 110, 98, 82.4];
        const powerLead = [164.8, 0, 246.9, 0, 196, 0, 293.7, 0, 220, 0, 329.6, 0, 196, 0, 246.9, 164.8];
        this.triggerSynthVoice(riffBass[idx], 'sawtooth', 0.13, 0.24, now, 520);
        if (powerLead[idx] > 0) {
          this.triggerSynthVoice(powerLead[idx], 'sawtooth', 0.16, 0.14, now, 1400);
          this.triggerSynthVoice(powerLead[idx] * 1.498, 'triangle', 0.15, 0.1, now, 1400);
        }
        if (idx % 4 === 0) {
          this.triggerSynthVoice(60, 'sine', 0.09, 0.32, now);
        } else if (idx % 4 === 2) {
          this.triggerFmSnare(now, 0.14);
        }
      } else if (this.fmStation === 'retro90') {
        const bass = [110, 220, 110, 220, 87.3, 174.6, 87.3, 174.6, 130.8, 261.6, 130.8, 261.6, 98, 196, 98, 196];
        const arp = [440, 523.3, 659.3, 523.3, 349.2, 440, 523.3, 440, 523.3, 659.3, 784, 659.3, 392, 493.9, 587.3, 493.9];
        this.triggerSynthVoice(bass[idx], 'sawtooth', 0.12, 0.22, now, 520);
        this.triggerSynthVoice(arp[idx], 'triangle', 0.12, 0.11, now, 1500);
        if (idx % 4 === 0) {
          this.triggerSynthVoice(58, 'sine', 0.09, 0.3, now);
        }
      } else if (this.fmStation === 'jazz_lounge') {
        // Warm chillout Rhodes chord stabs + soft walking bass
        const walkBass = [98, 0, 110, 0, 123.5, 0, 130.8, 0, 87.3, 0, 98, 0, 110, 0, 98, 0];
        const chordRoots = [196, 0, 0, 246.9, 0, 0, 220, 0, 174.6, 0, 0, 220, 0, 0, 196, 0];
        if (walkBass[idx] > 0) {
          this.triggerSynthVoice(walkBass[idx], 'sine', 0.22, 0.28, now, 420);
        }
        if (chordRoots[idx] > 0) {
          this.triggerSynthVoice(chordRoots[idx], 'triangle', 0.34, 0.11, now, 850);
          this.triggerSynthVoice(chordRoots[idx] * 1.2, 'sine', 0.34, 0.09, now, 850);
          this.triggerSynthVoice(chordRoots[idx] * 1.5, 'sine', 0.34, 0.08, now, 850);
        }
        if (idx % 2 === 1) {
          this.triggerFmSnare(now, 0.045);
        }
      } else if (this.fmStation === 'nightdiesel') {
        const pad = [146.8, 0, 220, 0, 174.6, 0, 261.6, 0, 130.8, 0, 196, 0, 164.8, 0, 246.9, 0];
        const sub = [73.4, 73.4, 73.4, 73.4, 87.3, 87.3, 87.3, 87.3, 65.4, 65.4, 65.4, 65.4, 82.4, 82.4, 82.4, 82.4];
        this.triggerSynthVoice(sub[idx], 'sine', 0.16, 0.3, now);
        if (pad[idx] > 0) {
          this.triggerSynthVoice(pad[idx], 'triangle', 0.28, 0.16, now, 900);
        }
      }
    } catch {
      // ignore
    }
  }

  private triggerSynthVoice(
    freq: number,
    type: OscillatorType,
    dur: number,
    gainVal: number,
    now: number,
    lpFreq?: number
  ) {
    if (!this.ctx || !this.fmGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    if (lpFreq) {
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = lpFreq;
      osc.connect(lp);
      lp.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(this.fmGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private triggerFmSnare(now: number, gainVal: number) {
    if (!this.ctx || !this.fmGain) return;
    const dur = 0.08;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.fmGain);
    src.start(now);
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.28, this.ctx.currentTime, 0.05);
    }
    if (mute) {
      this.clearCbQueue();
      this.stopFmPlaybackOnly();
      if (this.fmStation !== 'off') this.fmStatus = 'off';
    } else if (this.fmStation !== 'off') {
      this.startFmLiveStream(this.fmStation);
    }
    this.syncFmVolumes();
  }

  public setCbVoiceEnabled(enabled: boolean) {
    this.cbVoiceEnabled = enabled;
    if (!enabled) {
      this.clearCbQueue();
    }
  }

  public clearCbQueue() {
    this.cbQueue = [];
    this.isSpeakingCb = false;
    this.syncFmVolumes();
    if (this.cbWatchdogTimer !== null) {
      window.clearTimeout(this.cbWatchdogTimer);
      this.cbWatchdogTimer = null;
    }
    if (this.cbGapTimer !== null) {
      window.clearTimeout(this.cbGapTimer);
      this.cbGapTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public playRadioSquelch(opening = true) {
    if (this.muted || !this.cbVoiceEnabled || this.radioVol <= 0.02) return;
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const dur = 0.09;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (opening ? 0.55 : 0.4);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = opening ? 1900 : 1200;
      bp.Q.value = 1.6;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18 * this.radioVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    } catch {
      // ignore
    }
  }

  private pickMaleRussianVoice(voices: SpeechSynthesisVoice[], voiceIndex: number): SpeechSynthesisVoice | null {
    const russian = voices.filter((v) => v.lang.toLowerCase().startsWith('ru'));
    const pool = russian.length > 0 ? russian : voices;
    if (pool.length === 0) return null;

    const explicitMale = pool.filter(
      (v) => MALE_VOICE_RE.test(v.name) && !FEMALE_VOICE_RE.test(v.name)
    );
    if (explicitMale.length > 0) {
      return explicitMale[voiceIndex % explicitMale.length];
    }

    const nonFemale = pool.filter((v) => !FEMALE_VOICE_RE.test(v.name));
    if (nonFemale.length > 0) {
      return nonFemale[voiceIndex % nonFemale.length];
    }

    return pool[voiceIndex % pool.length];
  }

  public speakCbSpeaker(
    speakerName: string,
    text: string,
    pitch = 0.76,
    rate = 1.0,
    voiceIndex = 0,
    _queue = true,
    onStart?: () => void,
    onDone?: () => void
  ) {
    if (this.muted || !this.cbVoiceEnabled || this.radioVol <= 0.02) {
      onStart?.();
      onDone?.();
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onStart?.();
      onDone?.();
      return;
    }
    // Cap backlog so radio never piles up dozens of stale lines
    if (this.cbQueue.length >= 6) {
      this.cbQueue.shift();
    }
    this.cbQueue.push({ speakerName, text, pitch, rate, voiceIndex, onStart, onDone });
    this.processCbQueue();
  }

  public speakCbSequence(
    items: Array<{
      speakerName: string;
      text: string;
      pitch?: number;
      rate?: number;
      voiceIndex?: number;
      onStart?: () => void;
      onDone?: () => void;
    }>
  ) {
    for (const item of items) {
      this.speakCbSpeaker(
        item.speakerName,
        item.text,
        item.pitch ?? 0.76,
        item.rate ?? 1.0,
        item.voiceIndex ?? 0,
        true,
        item.onStart,
        item.onDone
      );
    }
  }

  private processCbQueue() {
    if (this.isSpeakingCb || this.cbQueue.length === 0) return;
    if (this.muted || !this.cbVoiceEnabled || this.radioVol <= 0.02) {
      this.cbQueue = [];
      return;
    }

    const next = this.cbQueue.shift()!;
    this.isSpeakingCb = true;
    this.syncFmVolumes();

    try {
      this.refreshVoices();
      const synth = window.speechSynthesis;
      const cleaned = `${next.speakerName}: ${next.text}`
        .replace(/₴/g, ' гривен')
        .replace(/\$/g, ' долларов')
        .replace(/км\/год|км\/ч/g, ' километров в час');

      const utter = new SpeechSynthesisUtterance(cleaned);
      const voices = this.cachedVoices.length > 0 ? this.cachedVoices : synth.getVoices();
      const chosenVoice = this.pickMaleRussianVoice(voices, next.voiceIndex);
      if (chosenVoice) {
        utter.voice = chosenVoice;
      }
      utter.lang = 'ru-RU';
      utter.rate = Math.max(0.88, Math.min(1.08, next.rate));
      utter.pitch = Math.max(0.68, Math.min(0.84, next.pitch));
      utter.volume = Math.min(1, 0.94 * this.radioVol);

      let settled = false;
      const finishCurrent = () => {
        if (settled) return;
        settled = true;
        if (this.cbWatchdogTimer !== null) {
          window.clearTimeout(this.cbWatchdogTimer);
          this.cbWatchdogTimer = null;
        }
        this.playRadioSquelch(false);
        next.onDone?.();
        this.isSpeakingCb = false;
        this.syncFmVolumes();
        this.cbGapTimer = window.setTimeout(() => {
          this.cbGapTimer = null;
          this.processCbQueue();
        }, 320);
      };

      utter.onstart = () => {
        this.playRadioSquelch(true);
        next.onStart?.();
      };
      utter.onend = finishCurrent;
      utter.onerror = finishCurrent;

      // Safety watchdog in case browser speech engine stalls without firing onend
      const estMs = Math.max(4200, cleaned.length * 95 + 2200);
      this.cbWatchdogTimer = window.setTimeout(() => {
        try {
          synth.cancel();
        } catch {
          // ignore
        }
        finishCurrent();
      }, estMs);

      next.onStart?.();
      synth.speak(utter);
    } catch {
      next.onStart?.();
      next.onDone?.();
      this.isSpeakingCb = false;
      this.syncFmVolumes();
      this.processCbQueue();
    }
  }

  public updateEngine(rpm: number, throttle: number, speedMs: number, braking: boolean) {
    if (!this.initialized || !this.ctx || !this.oscPrimary || !this.oscSub || !this.filter || !this.engineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const baseFreq = 26 + (rpm / 2600) * 62;
    this.oscPrimary.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.oscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);

    const cutoff = 135 + throttle * 310 + Math.abs(speedMs) * 7;
    this.filter.frequency.setTargetAtTime(Math.min(950, cutoff), now, 0.08);

    const vol = (0.28 + throttle * 0.34 + (braking ? 0.08 : 0)) * this.engineVol;
    this.engineGain.gain.setTargetAtTime(vol, now, 0.06);

    // Turbocharger spool whistle when accelerating under load
    if (this.turboOsc && this.turboGain) {
      const boostRatio = Math.max(0, Math.min(1, (rpm - 1150) / 1450)) * Math.max(0.15, throttle);
      const turboFreq = 1650 + boostRatio * 2400;
      const turboVol = throttle > 0.25 && rpm > 1200 ? boostRatio * 0.042 * this.engineVol : 0;
      this.turboOsc.frequency.setTargetAtTime(turboFreq, now, 0.07);
      this.turboGain.gain.setTargetAtTime(turboVol, now, 0.07);
    }

    // Turbo blow-off flutter on sudden throttle lift-off
    if (
      this.prevThrottle > 0.55 &&
      throttle < 0.12 &&
      this.prevRpm > 1520 &&
      now - this.lastBlowOffTime > 1.3
    ) {
      this.lastBlowOffTime = now;
      this.playTurboBlowOff();
    }

    // Pneumatic air-brake release hiss when releasing brakes or coming to a halt
    if (
      this.prevBraking &&
      !braking &&
      Math.abs(speedMs) < 16 &&
      now - this.lastAirBrakeTime > 1.1
    ) {
      this.lastAirBrakeTime = now;
      this.playAirBrakeHiss();
    }

    this.prevThrottle = throttle;
    this.prevRpm = rpm;
    this.prevBraking = braking;
  }

  public playTurboBlowOff() {
    if (this.muted || this.sfxVol <= 0.02 || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const dur = 0.26;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3200, now);
      bp.frequency.exponentialRampToValueAtTime(1400, now + dur);
      bp.Q.value = 3.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18 * this.sfxVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  public playAirBrakeHiss() {
    if (this.muted || this.sfxVol <= 0.02 || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const dur = 0.32;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.42));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2100;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22 * this.sfxVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(hp);
      hp.connect(g);
      g.connect(this.masterGain);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  public playRadarAlert() {
    if (this.muted || this.sfxVol <= 0.02 || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (now - this.lastRadarAlertTime < 4.0) return;
    this.lastRadarAlertTime = now;
    try {
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.13;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2450, t);
        osc.frequency.linearRampToValueAtTime(3050, t + 0.08);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.16 * this.sfxVol, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.1);
      }
    } catch {
      // ignore
    }
  }

  public playHorn(pitchScale = 1.0) {
    if (this.muted || this.sfxVol <= 0.02) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.55 * this.sfxVol, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      g.connect(this.masterGain);

      const o1 = this.ctx.createOscillator();
      o1.type = 'sawtooth';
      o1.frequency.setValueAtTime(175 * pitchScale, now);

      const o2 = this.ctx.createOscillator();
      o2.type = 'sawtooth';
      o2.frequency.setValueAtTime(220 * pitchScale, now);

      o1.connect(g);
      o2.connect(g);
      o1.start(now);
      o2.start(now);
      o1.stop(now + 0.74);
      o2.stop(now + 0.74);
    } catch {
      // ignore
    }
  }

  public playCouplingClank() {
    if (this.muted || this.sfxVol <= 0.02) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(190, now);
      o.frequency.exponentialRampToValueAtTime(68, now + 0.16);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.55 * this.sfxVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 0.22);

      this.playAirBrakeHiss();
    } catch {
      // ignore
    }
  }

  public playBonusPickup() {
    if (this.muted || this.sfxVol <= 0.02) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [587.3, 880, 1174.7];
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const t = now + idx * 0.065;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.24 * this.sfxVol, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    } catch {
      // ignore
    }
  }

  public playSirenPulse() {
    if (this.muted || this.sfxVol <= 0.02) return;
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.28 * this.sfxVol, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      g.connect(this.masterGain);

      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.linearRampToValueAtTime(980, now + 0.35);
      osc.frequency.linearRampToValueAtTime(640, now + 0.72);

      osc.connect(g);
      osc.start(now);
      osc.stop(now + 0.75);
    } catch {
      // ignore
    }
  }

  public playTurnSignalTick(high = true) {
    if (this.muted || this.sfxVol <= 0.02 || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSignalTime < 0.08) return;
    this.lastSignalTime = now;
    try {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.16 * this.sfxVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      g.connect(this.masterGain);

      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(high ? 920 : 680, now);
      osc.connect(g);
      osc.start(now);
      osc.stop(now + 0.045);
    } catch {
      // ignore
    }
  }

  public playTirePop() {
    if (this.muted || this.sfxVol <= 0.02) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.35);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'highpass';
      lp.frequency.value = 380;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.68 * this.sfxVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    } catch {
      // ignore
    }
  }

  public playCollisionCrash(intensity = 0.8) {
    if (this.muted || this.sfxVol <= 0.02 || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const dur = 0.32;
      const bufferSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, now);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(Math.min(0.65, intensity * 0.55) * this.sfxVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  public playThunder() {
    if (this.muted || this.sfxVol <= 0.02 || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const dur = 2.2;
      const bufferSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.48));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(140, now);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(0.45 * this.sfxVol, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  public dispose() {
    try {
      this.fmAttemptToken++;
      this.stopFmPlaybackOnly();
      this.clearCbQueue();
      this.oscPrimary?.stop();
      this.oscSub?.stop();
      this.turboOsc?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.initialized = false;
  }
}

export const soundEngine = new TruckSoundEngine();
