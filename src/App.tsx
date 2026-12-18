import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CargoMarketModal } from './components/CargoMarketModal';
import { CompanyModal } from './components/CompanyModal';
import { DonateShopModal } from './components/DonateShopModal';
import { DrivingHUD } from './components/DrivingHUD';
import { GarageTuningModal } from './components/GarageTuningModal';
import { GasStationModal } from './components/GasStationModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { ParkingHireModal } from './components/ParkingHireModal';
import { SettingsModal } from './components/SettingsModal';
import { WorldMapModal } from './components/WorldMapModal';
import {
  multiplayerClient,
  OnlineChatMessage,
  RemotePlayer,
} from './network/multiplayerClient';
import { TouchInputRef, TruckWorldCanvas, WorldControllerAPI } from './three/TruckWorldCanvas';
import {
  CameraMode,
  CargoContract,
  CargoType,
  CBRadioEntry,
  CompanyState,
  ConvoyState,
  DriverCandidate,
  DriverIncidentAlert,
  FmStationId,
  GameHUDState,
  GraphicsQuality,
  HiredDriver,
  LeaseState,
  OnlineRaceState,
  OwnedTrailer,
  PlayerSettings,
  SaveGameData,
  TrailerCatalogSpec,
  TransmissionMode,
  TripLogEntry,
  TruckModelId,
  TruckTuning,
  WeatherType,
  WorldLocation,
} from './types/game';
import {
  CbWorldIntel,
  CHECKPOINT_RACE_TRACKS,
  findRoadPath,
  FM_STATIONS,
  generateRealCbDialogue,
  generateReplyToPlayer,
  generateUrgentCbCargo,
  getCareerRank,
  getLiveTrafficIntelLines,
  getParkingBayTransform,
  INITIAL_DRIVER_CANDIDATES,
  MAX_ORDER_PAYOUT_UAH,
  TRAILER_CATALOG,
  TRUCK_CATALOG,
  VIP_DRIVER_TEMPLATES,
  WORLD_LOCATIONS,
} from './world/worldData';

const SAVE_STORAGE_KEY = 'dalnoboy2_empire_save_v4';

const DEFAULT_START_STATE: SaveGameData = {
  money: 10000,
  usdBalance: 10,
  radarDetectorOwned: false,
  company: {
    created: false,
    name: 'ДнепрТранс',
    emblemId: 'shield',
    primaryColor: '#f59e0b',
    accentColor: '#1e293b',
    foundedDay: 1,
    totalRevenue: 0,
    totalSalariesPaid: 0,
    totalDeliveries: 0,
    seasonRevenue: 0,
    seasonDeliveries: 0,
    ownedBases: [],
    driverLicenseUnlocked: false,
    diamondCupWins: 0,
    adrLicense: false,
    vipLicense: false,
    achievements: [],
    tripLog: [],
    chainTargetCityId: null,
    ownedPlates: [],
    assignedPlates: {},
    ownedTrailers: [],
    activeTrailerId: null,
    snowChainsOwned: false,
    snowChainsEquipped: false,
  },
  ownedTruckModel: 'zil_5423',
  unlockedTrucks: ['zil_5423'],
  tuning: {
    engineLevel: 1,
    gearboxLevel: 1,
    suspensionLevel: 1,
    tiresLevel: 1,
    tankLevel: 1,
    cabColor: '#2563eb',
    liveryEnabled: true,
    bullbar: false,
    lightbar: false,
    chromeExhaust: false,
    spoiler: false,
  },
  lease: null,
  hiredDrivers: [],
  hiredCandidateIds: [],
  playerX: 0,
  playerZ: -960,
  playerYaw: Math.PI,
  fuel: 420,
  damage: 0,
  fatigue: 0,
  timeOfDay: 10.5,
  dayCount: 1,
  weather: 'clear',
  activeCargo: null,
  gpsTargetId: 'city_odesa',
  graphicsQuality: 'high',
  transmissionMode: 'auto',
  playerCallsign: 'Дальнобой-01',
  muted: false,
  cbVoiceEnabled: true,
  playerSettings: {
    engineVolume: 0.75,
    sfxVolume: 0.85,
    radioVolume: 0.9,
    fmStation: 'off',
    fmVolume: 0.45,
    reverseAssistCam: true,
    hudLayout: 'standard',
    pedalScale: 1.0,
    steerSensitivity: 1.0,
    gyroSensitivity: 1.0,
    hapticsEnabled: true,
  },
  lastPayrollDay: 1,
  cloudSaveCode: '',
};

function loadSavedGame(): SaveGameData | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveGameData> | null;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.money !== 'number') return null;
    return {
      ...DEFAULT_START_STATE,
      ...parsed,
      company: {
        ...DEFAULT_START_STATE.company,
        ...(parsed.company ?? {}),
        achievements: Array.isArray(parsed.company?.achievements) ? parsed.company!.achievements : [],
        tripLog: Array.isArray(parsed.company?.tripLog) ? parsed.company!.tripLog : [],
        ownedPlates: Array.isArray(parsed.company?.ownedPlates) ? parsed.company!.ownedPlates : [],
        assignedPlates:
          parsed.company?.assignedPlates && typeof parsed.company.assignedPlates === 'object'
            ? parsed.company.assignedPlates
            : {},
        ownedTrailers: Array.isArray(parsed.company?.ownedTrailers)
          ? parsed.company!.ownedTrailers
          : [],
      },
      tuning: {
        ...DEFAULT_START_STATE.tuning,
        ...(parsed.tuning ?? {}),
      },
      playerSettings: {
        ...DEFAULT_START_STATE.playerSettings!,
        ...(parsed.playerSettings ?? {}),
      },
      unlockedTrucks:
        Array.isArray(parsed.unlockedTrucks) && parsed.unlockedTrucks.length > 0
          ? parsed.unlockedTrucks
          : DEFAULT_START_STATE.unlockedTrucks,
      hiredDrivers: Array.isArray(parsed.hiredDrivers) ? parsed.hiredDrivers : [],
      hiredCandidateIds: Array.isArray(parsed.hiredCandidateIds) ? parsed.hiredCandidateIds : [],
    };
  } catch {
    return null;
  }
}

export default function App() {
  const initialSave = useRef<SaveGameData | null>(loadSavedGame()).current;
  const initData = initialSave ?? DEFAULT_START_STATE;

  const [saveResetNonce, setSaveResetNonce] = useState(0);
  const [initialPosState, setInitialPosState] = useState(() => ({
    x: initData.playerX,
    z: initData.playerZ,
    yaw: initData.playerYaw,
    fuel: initData.fuel,
    damage: initData.damage,
    fatigue: initData.fatigue,
    timeOfDay: initData.timeOfDay,
    dayCount: initData.dayCount,
  }));

  const [money, setMoney] = useState(initData.money);
  const [usdBalance, setUsdBalance] = useState(initData.usdBalance);
  const [radarDetectorOwned, setRadarDetectorOwned] = useState(initData.radarDetectorOwned);
  const [company, setCompany] = useState<CompanyState>(initData.company);
  const [ownedTruckModel, setOwnedTruckModel] = useState<TruckModelId>(initData.ownedTruckModel);
  const [unlockedTrucks, setUnlockedTrucks] = useState<TruckModelId[]>(initData.unlockedTrucks);
  const [tuning, setTuning] = useState<TruckTuning>(initData.tuning);
  const [hiredDrivers, setHiredDrivers] = useState<HiredDriver[]>(initData.hiredDrivers);
  const [hiredCandidateIds, setHiredCandidateIds] = useState<string[]>(initData.hiredCandidateIds);

  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [weather, setWeather] = useState<WeatherType>(initData.weather ?? 'clear');
  const [transmissionMode, setTransmissionMode] = useState<TransmissionMode>(
    initData.transmissionMode ?? 'auto'
  );
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(
    initData.graphicsQuality ?? 'high'
  );
  const [headlightsOn, setHeadlightsOn] = useState(false);
  const [wipersOn, setWipersOn] = useState(false);
  const [handbrakeOn, setHandbrakeOn] = useState(false);
  const [muted, setMuted] = useState(Boolean(initData.muted));
  const [cbVoiceEnabled, setCbVoiceEnabled] = useState(initData.cbVoiceEnabled ?? true);
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState(() =>
    typeof window !== 'undefined' ? 'ontouchstart' in window || navigator.maxTouchPoints > 0 : false
  );

  const [activeCargo, setActiveCargo] = useState<CargoContract | null>(initData.activeCargo ?? null);
  const [urgentCbOrder, setUrgentCbOrder] = useState<CargoContract | null>(null);
  const [driverIncident, setDriverIncident] = useState<DriverIncidentAlert | null>(null);
  const [saveFlash, setSaveFlash] = useState(false);
  const [gpsTargetId, setGpsTargetId] = useState<string | null>(initData.gpsTargetId ?? 'city_odesa');
  const [cbMessage, setCbMessage] = useState<string | null>(null);
  const [lease, setLease] = useState<LeaseState | null>(initData.lease ?? null);
  const [lastPayrollDay, setLastPayrollDay] = useState<number>(initData.lastPayrollDay ?? 1);
  const lastPayrollDayRef = useRef<number>(initData.lastPayrollDay ?? 1);
  lastPayrollDayRef.current = lastPayrollDay;
  const [cloudSaveCode, setCloudSaveCode] = useState<string>(initData.cloudSaveCode ?? '');
  const [activeCheckpointRace, setActiveCheckpointRace] = useState<{
    trackId: string;
    checkpointIndex: number;
  } | null>(null);
  const [playerSettings, setPlayerSettings] = useState<PlayerSettings>({
    ...DEFAULT_START_STATE.playerSettings!,
    ...(initData.playerSettings ?? {}),
  });
  const [cbLog, setCbLog] = useState<CBRadioEntry[]>([
    {
      id: 'cb_init_1',
      speaker: 'Тарас «Карпат»',
      company: 'ТК «Карпат-Экспресс»',
      text: 'Всем привет на 15-м канале! Трасса Киев — Одесса открыта, но у Карпатского леса снова дежурит братва.',
      kind: 'rival',
      timeLabel: '10:30',
    },
  ]);

  // Multiplayer state
  const [playerCallsign, setPlayerCallsign] = useState(initData.playerCallsign ?? 'Дальнобой-01');
  const [onlineStatus, setOnlineStatus] = useState<'disconnected' | 'connecting' | 'connected'>(
    'disconnected'
  );
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
  const [onlineSelfId, setOnlineSelfId] = useState<string | null>(null);
  const [onlineRace, setOnlineRace] = useState<OnlineRaceState | null>(null);
  const [convoy, setConvoy] = useState<ConvoyState | null>(null);
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayer[]>([]);
  const [chatMessages, setChatMessages] = useState<OnlineChatMessage[]>([]);

  // Modals
  const [companyModalOpen, setCompanyModalOpen] = useState(!initData.company.created);
  const [garageModalOpen, setGarageModalOpen] = useState(false);
  const [parkingModalOpen, setParkingModalOpen] = useState(false);
  const [cargoModalOpen, setCargoModalOpen] = useState(false);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [donateModalOpen, setDonateModalOpen] = useState(false);
  const [multiplayerModalOpen, setMultiplayerModalOpen] = useState(false);
  const [gasModalOpen, setGasModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const [hud, setHud] = useState<GameHUDState>({
    money: initData.money,
    usdBalance: initData.usdBalance,
    speedKmh: 0,
    rpm: 750,
    maxRpm: 2600,
    gear: 1,
    transmissionMode: initData.transmissionMode ?? 'auto',
    fuel: initData.fuel,
    maxFuel: 420,
    damage: initData.damage,
    fatigue: initData.fatigue,
    fragileIntegrity: 100,
    breakdown: 'none',
    cruiseControlSpeedKmh: null,
    turnSignal: 'off',
    gpsPathIds: [],
    isOffroad: false,
    isSecretTrail: false,
    headlightsOn: false,
    wipersOn: false,
    handbrakeOn: false,
    cameraMode: 'chase',
    weather: initData.weather ?? 'clear',
    timeOfDay: initData.timeOfDay,
    dayCount: initData.dayCount,
    playerX: initData.playerX,
    playerZ: initData.playerZ,
    playerYaw: initData.playerYaw,
    nearbyLocation: null,
    nearbyRoadEvent: null,
    dockingDistanceMeters: null,
    dockingAligned: false,
    couplingState: 'none',
    hitchDistanceMeters: null,
    trailerKind: null,
    reeferTempC: -18,
    activeCargo: null,
    rivalProgress: 0,
    playerRaceRank: 1,
    totalRacers: 1,
    rivalRacers: [],
    policeChaseActive: false,
    policeFineUah: 0,
    policeEscapeProgress: 0,
    banditChaseActive: false,
    banditRansomUah: 0,
    banditEscapeProgress: 0,
    policeImmunitySec: 0,
    banditImmunitySec: 0,
    reverseAssistActive: false,
    radarAlertActive: false,
    checkpointRaceActive: false,
    checkpointRaceIdx: 0,
    checkpointRaceTotal: 0,
    checkpointRaceDistM: 0,
    lastNotification: null,
  });

  const fragileIntegrityRef = useRef(100);
  fragileIntegrityRef.current = hud.fragileIntegrity;

  const touchInputsRef = useRef<TouchInputRef>({ throttle: 0, brake: 0, steer: 0 });
  const gyroSteerRef = useRef(0);
  const controllerRef = useRef<WorldControllerAPI | null>(null);
  const cbTimeoutRef = useRef<number | null>(null);
  const paidRaceWinnerRef = useRef<string | null>(null);
  const playerPosRef = useRef({
    x: DEFAULT_START_STATE.playerX,
    z: DEFAULT_START_STATE.playerZ,
  });
  playerPosRef.current = { x: hud.playerX, z: hud.playerZ };

  const appendCbEntry = useCallback(
    (speaker: string, compName: string, text: string, kind: CBRadioEntry['kind']) => {
      const now = new Date();
      const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setCbLog((prev) => [
        ...prev.slice(-28),
        {
          id: `cb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          speaker,
          company: compName,
          text,
          kind,
          timeLabel,
        },
      ]);
    },
    []
  );

  // Silent status banner (NO voice narration of player actions per user request)
  const pushStatusBanner = useCallback((msg: string) => {
    setCbMessage(msg);
    if (cbTimeoutRef.current) window.clearTimeout(cbTimeoutRef.current);
    cbTimeoutRef.current = window.setTimeout(() => setCbMessage(null), 5500);
  }, []);

  const buildCbIntel = useCallback((): CbWorldIntel => {
    const live = controllerRef.current?.getLiveIntel() ?? { policePos: null, banditPos: null };
    const { policeLine, banditLine } = getLiveTrafficIntelLines(live.policePos, live.banditPos);
    const activeDestination = activeCargo
      ? WORLD_LOCATIONS.find((l) => l.id === activeCargo.toCityId)?.name
      : undefined;
    return {
      policeLine,
      banditLine,
      weather,
      playerName: playerCallsign,
      companyName: company.name || 'Моя ТК',
      activeDestination,
    };
  }, [activeCargo, weather, playerCallsign, company.name]);

  useEffect(() => {
    soundEngine.applySettings(playerSettings);
    soundEngine.setFmStation(muted ? 'off' : playerSettings.fmStation ?? 'off', false);
    soundEngine.setFmVolume(playerSettings.fmVolume ?? 0.45);
  }, [playerSettings, muted]);

  useEffect(() => {
    soundEngine.setMuted(muted);
    soundEngine.setCbVoiceEnabled(cbVoiceEnabled);
  }, [muted, cbVoiceEnabled]);

  const buildSavePayload = useCallback((): SaveGameData => {
    const snap = controllerRef.current?.getPhysicsSnapshot();
    return {
      money,
      usdBalance,
      radarDetectorOwned,
      company,
      ownedTruckModel,
      unlockedTrucks,
      tuning,
      lease,
      hiredDrivers,
      hiredCandidateIds,
      playerX: snap?.x ?? hud.playerX,
      playerZ: snap?.z ?? hud.playerZ,
      playerYaw: snap?.yaw ?? hud.playerYaw,
      fuel: snap?.fuel ?? hud.fuel,
      damage: snap?.damage ?? hud.damage,
      fatigue: snap?.fatigue ?? hud.fatigue,
      timeOfDay: hud.timeOfDay,
      dayCount: hud.dayCount,
      weather,
      activeCargo,
      gpsTargetId,
      graphicsQuality,
      transmissionMode,
      playerCallsign,
      muted,
      cbVoiceEnabled,
      playerSettings,
      lastPayrollDay,
      cloudSaveCode,
      savedAt: Date.now(),
    };
  }, [
    money,
    usdBalance,
    radarDetectorOwned,
    company,
    ownedTruckModel,
    unlockedTrucks,
    tuning,
    lease,
    hiredDrivers,
    hiredCandidateIds,
    hud.playerX,
    hud.playerZ,
    hud.playerYaw,
    hud.fuel,
    hud.damage,
    hud.fatigue,
    hud.timeOfDay,
    hud.dayCount,
    weather,
    activeCargo,
    gpsTargetId,
    graphicsQuality,
    transmissionMode,
    playerCallsign,
    muted,
    cbVoiceEnabled,
    playerSettings,
    lastPayrollDay,
    cloudSaveCode,
  ]);

  const saveGameProgress = useCallback(
    (showBanner = false) => {
      try {
        const payload = buildSavePayload();
        localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
        if (showBanner) {
          setSaveFlash(true);
          window.setTimeout(() => setSaveFlash(false), 1800);
          pushStatusBanner('Прогресс игры сохранён!');
        }
      } catch {
        // ignore storage quota errors
      }
    },
    [buildSavePayload, pushStatusBanner]
  );

  // Autosave every 6 seconds and on window unload
  useEffect(() => {
    const id = window.setInterval(() => saveGameProgress(false), 6000);
    const onUnload = () => saveGameProgress(false);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [saveGameProgress]);

  const handleNewGame = useCallback(() => {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // ignore
    }
    setMoney(DEFAULT_START_STATE.money);
    setUsdBalance(DEFAULT_START_STATE.usdBalance);
    setRadarDetectorOwned(DEFAULT_START_STATE.radarDetectorOwned);
    setCompany(DEFAULT_START_STATE.company);
    setOwnedTruckModel(DEFAULT_START_STATE.ownedTruckModel);
    setUnlockedTrucks(DEFAULT_START_STATE.unlockedTrucks);
    setTuning(DEFAULT_START_STATE.tuning);
    setLease(null);
    setLastPayrollDay(1);
    lastPayrollDayRef.current = 1;
    setActiveCheckpointRace(null);
    setHiredDrivers([]);
    setHiredCandidateIds([]);
    setWeather('clear');
    setActiveCargo(null);
    setUrgentCbOrder(null);
    setDriverIncident(null);
    setGpsTargetId('city_odesa');
    setInitialPosState({
      x: DEFAULT_START_STATE.playerX,
      z: DEFAULT_START_STATE.playerZ,
      yaw: DEFAULT_START_STATE.playerYaw,
      fuel: DEFAULT_START_STATE.fuel,
      damage: DEFAULT_START_STATE.damage,
      fatigue: DEFAULT_START_STATE.fatigue,
      timeOfDay: DEFAULT_START_STATE.timeOfDay,
      dayCount: DEFAULT_START_STATE.dayCount,
    });
    setSaveResetNonce((n) => n + 1);
    setCompanyModalOpen(true);
    pushStatusBanner('Новая карьера начата — на счёте 10 000 ₴!');
  }, [pushStatusBanner]);

  // Gyroscope tilt steering listener (when enabled)
  useEffect(() => {
    if (!gyroEnabled) {
      gyroSteerRef.current = 0;
      return;
    }
    const handleOrient = (e: DeviceOrientationEvent) => {
      const gamma = typeof e.gamma === 'number' ? e.gamma : 0;
      const adjusted = Math.abs(gamma) < 4 ? 0 : gamma;
      gyroSteerRef.current = Math.max(-1, Math.min(1, (-adjusted / 30) * playerSettings.gyroSensitivity));
    };
    window.addEventListener('deviceorientation', handleOrient);
    return () => {
      gyroSteerRef.current = 0;
      window.removeEventListener('deviceorientation', handleOrient);
    };
  }, [gyroEnabled, playerSettings.gyroSensitivity]);

  const handleToggleGyro = useCallback(async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
      return;
    }
    try {
      const devOrient = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof devOrient?.requestPermission === 'function') {
        const res = await devOrient.requestPermission();
        if (res !== 'granted') {
          pushStatusBanner('Доступ к гироскопу отклонён браузером.');
          return;
        }
      }
      setGyroEnabled(true);
      pushStatusBanner('Гироскоп включён — рулите наклоном смартфона!');
    } catch {
      setGyroEnabled(true);
    }
  }, [gyroEnabled, pushStatusBanner]);

  // Wire Multiplayer WebSocket client events
  useEffect(() => {
    multiplayerClient.setEvents({
      onStatusChange: (status, roomId, selfId) => {
        setOnlineStatus(status);
        setCurrentRoomId(roomId);
        setOnlineSelfId(selfId);
      },
      onPlayersSync: (players) => {
        setRemotePlayers(players);
      },
      onChatMessage: (msg) => {
        setChatMessages((prev) => [...prev.slice(-39), msg]);
        soundEngine.speakCbSpeaker(msg.senderName, msg.text, 0.8, 1.0, 0, true);
      },
      onHornHonk: (x, z) => {
        const dist = Math.hypot(x - playerPosRef.current.x, z - playerPosRef.current.z);
        if (dist < 260) {
          soundEngine.playHorn(0.85);
        }
      },
      onRaceUpdate: (race) => {
        setOnlineRace(race);
        if (!race) return;
        const destName = WORLD_LOCATIONS.find((l) => l.id === race.toCityId)?.name ?? '';
        if (race.status === 'active') {
          pushStatusBanner(
            `Онлайн-гонка до г. ${destName}! Банк ${race.potUah.toLocaleString('ru-RU')} ₴.`
          );
        } else if (race.status === 'finished' && race.winnerId) {
          if (
            race.winnerId === multiplayerClient.getSelfId() &&
            paidRaceWinnerRef.current !== race.raceId
          ) {
            paidRaceWinnerRef.current = race.raceId;
            setMoney((m) => m + race.potUah);
            setCompany((prev) => ({ ...prev, totalRevenue: prev.totalRevenue + race.potUah }));
            pushStatusBanner(
              `Победа в онлайн-гонке! Зачислено +${race.potUah.toLocaleString('ru-RU')} ₴`
            );
          } else {
            pushStatusBanner(`Онлайн-гонка завершена! Победитель: ${race.winnerName}`);
          }
        }
      },
      onConvoyUpdate: (nextConvoy) => {
        setConvoy(nextConvoy);
      },
      onTransferReceived: (fromName, kind, amount) => {
        if (kind === 'fuel') {
          controllerRef.current?.refuelPartial(amount, false);
          pushStatusBanner(`${fromName} передал вам +${amount} л дизтоплива!`);
        } else {
          setMoney((m) => m + amount);
          pushStatusBanner(`${fromName} перевёл вам +${amount.toLocaleString('ru-RU')} ₴!`);
        }
      },
      onTowApplied: (fromName) => {
        controllerRef.current?.applyTowAssist(fromName);
      },
      onTowReward: (toName, rewardUah) => {
        setMoney((m) => m + rewardUah);
        pushStatusBanner(
          `Вы отбуксировали ${toName}! Начислена премия +${rewardUah.toLocaleString('ru-RU')} ₴.`
        );
      },
      onConvoyNotice: (text) => {
        if (text) pushStatusBanner(text);
      },
    });
  }, [pushStatusBanner]);

  // Dynamic weather cycle every ~110 seconds (includes Winter!)
  useEffect(() => {
    const order: WeatherType[] = ['clear', 'rain', 'fog_ice', 'winter'];
    const id = window.setInterval(() => {
      setWeather((prev) => {
        const next = order[(order.indexOf(prev) + 1) % order.length];
        if (next === 'rain') {
          pushStatusBanner('Метеосводка: на трассе начался ливень! Включите щётки.');
        } else if (next === 'fog_ice') {
          pushStatusBanner('Внимание: плотный туман и скользкая трасса!');
        } else if (next === 'winter') {
          pushStatusBanner('Зима на трассе: пошёл густой снег, тормозной путь увеличен!');
        } else {
          pushStatusBanner('Погода прояснилась — трасса сухая.');
        }
        return next;
      });
    }, 110000);
    return () => window.clearInterval(id);
  }, [pushStatusBanner]);

  const anyModalOpen =
    companyModalOpen ||
    garageModalOpen ||
    parkingModalOpen ||
    cargoModalOpen ||
    mapModalOpen ||
    donateModalOpen ||
    multiplayerModalOpen ||
    gasModalOpen ||
    settingsModalOpen;

  // Real Live CB Channel 15 Male Driver Exchanges — strict sequential queue so speakers never interrupt each other
  useEffect(() => {
    const id = window.setInterval(() => {
      if (anyModalOpen) return;
      const intel = buildCbIntel();
      const turns = generateRealCbDialogue(intel);
      const sequence = turns.map((t) => ({
        speakerName: t.speaker.name,
        text: t.text,
        pitch: t.speaker.pitch,
        rate: t.speaker.rate,
        voiceIndex: t.speaker.voiceIndex,
        onStart: () => {
          appendCbEntry(t.speaker.name, t.speaker.company, t.text, t.kind);
          pushStatusBanner(`${t.speaker.name}: ${t.text}`);
        },
      }));
      if (sequence.length > 0) {
        soundEngine.speakCbSequence(sequence);
      }
    }, 34000);
    return () => window.clearInterval(id);
  }, [anyModalOpen, buildCbIntel, appendCbEntry, pushStatusBanner]);

  // Scheduled Driver Payroll every 2nd in-game day at 09:00 (VIP: 5 000 ₴, Regular: 2 500 ₴)
  useEffect(() => {
    if (anyModalOpen || hiredDrivers.length === 0) return;
    if (hud.dayCount < 2 || hud.dayCount % 2 !== 0 || hud.timeOfDay < 9.0) return;
    if (lastPayrollDayRef.current >= hud.dayCount) return;

    lastPayrollDayRef.current = hud.dayCount;
    setLastPayrollDay(hud.dayCount);

    const totalWages = hiredDrivers.reduce(
      (acc, d) => acc + (d.isVip ? 5000 : 2500),
      0
    );
    if (totalWages <= 0) return;

    setMoney((m) => Math.max(0, m - totalWages));
    setCompany((prev) => ({
      ...prev,
      totalSalariesPaid: prev.totalSalariesPaid + totalWages,
    }));
    setHiredDrivers((prev) =>
      prev.map((d) => ({
        ...d,
        salariesPaidTotal: d.salariesPaidTotal + (d.isVip ? 5000 : 2500),
      }))
    );
    pushStatusBanner(
      `Зарплата экипажу (День ${hud.dayCount}, 09:00): -${totalWages.toLocaleString('ru-RU')} ₴ (VIP 5 000 ₴ / обыч. 2 500 ₴)`
    );
  }, [anyModalOpen, hiredDrivers, hud.dayCount, hud.timeOfDay, pushStatusBanner]);

  // Periodic Urgent CB Radio contracts on the highway (silent HUD notification, no robot voice)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (activeCargo || urgentCbOrder || anyModalOpen) return;
      const vClass = TRUCK_CATALOG[ownedTruckModel].vehicleClass;
      const offer = generateUrgentCbCargo(playerPosRef.current.x, playerPosRef.current.z, vClass);
      setUrgentCbOrder(offer);
    }, 52000);
    return () => window.clearInterval(id);
  }, [activeCargo, urgentCbOrder, anyModalOpen, ownedTruckModel]);

  // Hired Driver Breakdown Emergency Events (Russian male CB voice + interactive repair prompt)
  useEffect(() => {
    if (hiredDrivers.length === 0) return;
    const issues = [
      'Пробито заднее колесо на перегоне — нужна техничка!',
      'Перегрев радиатора на подъёме, стою на обочине!',
      'Сбой топливной аппаратуры — не заводится мотор!',
    ];
    const id = window.setInterval(() => {
      if (anyModalOpen || driverIncident || hiredDrivers.length === 0) return;
      if (Math.random() > 0.45) return;
      const drv = hiredDrivers[Math.floor(Math.random() * hiredDrivers.length)];
      const issue = issues[Math.floor(Math.random() * issues.length)];
      setDriverIncident({
        id: `inc_${Date.now()}`,
        driverId: drv.id,
        driverName: drv.name,
        issue,
        repairCostUah: 1500,
        createdAt: Date.now(),
      });
      appendCbEntry(drv.name, company.name || 'Моя ТК', `Шеф, выручай! ${issue}`, 'warning');
      soundEngine.speakCbSpeaker(drv.name, `Шеф, выручай! ${issue}`, 0.76, 1.0, 0, true);
    }, 78000);
    return () => window.clearInterval(id);
  }, [hiredDrivers, anyModalOpen, driverIncident, appendCbEntry, company.name]);

  // Sync Company to Server Leaderboard
  const syncLeaderboard = useCallback(
    (overrideMoney?: number, overrideComp?: CompanyState) => {
      const comp = overrideComp ?? company;
      if (!comp.created || !comp.name.trim()) return;
      fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: comp.name,
          callsign: playerCallsign,
          moneyUah: overrideMoney ?? money,
          totalRevenue: comp.totalRevenue,
          totalDeliveries: comp.totalDeliveries,
          seasonRevenue: comp.seasonRevenue ?? 0,
          seasonDeliveries: comp.seasonDeliveries ?? 0,
          ownedBasesCount: comp.ownedBases.length,
          truckName: TRUCK_CATALOG[ownedTruckModel].name,
        }),
      }).catch(() => {});
    },
    [company, playerCallsign, money, ownedTruckModel]
  );

  useEffect(() => {
    if (companyModalOpen && company.created) {
      syncLeaderboard();
    }
  }, [companyModalOpen, company.created, syncLeaderboard]);

  const handleToggleCamera = useCallback(() => {
    setCameraMode((prev) =>
      prev === 'chase' ? 'cockpit' : prev === 'cockpit' ? 'orbit' : 'chase'
    );
  }, []);

  const handleCycleWeather = useCallback(() => {
    const order: WeatherType[] = ['clear', 'rain', 'fog_ice', 'winter'];
    setWeather((prev) => order[(order.indexOf(prev) + 1) % order.length]);
  }, []);

  const handleCycleGraphicsQuality = useCallback(() => {
    const order: GraphicsQuality[] = ['high', 'medium', 'low'];
    setGraphicsQuality((prev) => order[(order.indexOf(prev) + 1) % order.length]);
  }, []);

  const handleCycleFmStation = useCallback(() => {
    const order: FmStationId[] = [
      'off',
      'dalnoboy',
      'rock_fm',
      'retro90',
      'nightdiesel',
      'jazz_lounge',
    ];
    const current = playerSettings.fmStation ?? 'off';
    const next = order[(order.indexOf(current) + 1) % order.length];
    setPlayerSettings((prev) => ({ ...prev, fmStation: next }));
    if (!muted) {
      soundEngine.setFmStation(next, true);
    }
    if (next === 'off') {
      pushStatusBanner('Автомагнитола выключена');
    } else {
      const spec = FM_STATIONS.find((s) => s.id === next);
      pushStatusBanner(spec ? `${spec.freq} «${spec.name}» (${spec.genre})` : 'FM-волна включена');
    }
  }, [playerSettings.fmStation, muted, pushStatusBanner]);

  const handleSendCbMessage = useCallback(
    (text: string) => {
      appendCbEntry(playerCallsign, company.name || 'Моя ТК', text, 'player');
      soundEngine.playRadioSquelch(true);
      if (onlineStatus === 'connected') {
        multiplayerClient.sendChat(text);
      }
      const intel = buildCbIntel();
      const reply = generateReplyToPlayer(text, intel);
      soundEngine.speakCbSpeaker(
        reply.speaker.name,
        reply.text,
        reply.speaker.pitch,
        reply.speaker.rate,
        reply.speaker.voiceIndex,
        true,
        () => {
          appendCbEntry(reply.speaker.name, reply.speaker.company, reply.text, 'rival');
          pushStatusBanner(`${reply.speaker.name}: ${reply.text}`);
        }
      );
    },
    [appendCbEntry, playerCallsign, company.name, onlineStatus, buildCbIntel, pushStatusBanner]
  );

  const handleOpenLocationAction = useCallback(() => {
    const loc = hud.nearbyLocation;
    if (!loc) return;
    if (loc.type === 'city') {
      setCargoModalOpen(true);
    } else if (loc.type === 'parking') {
      setParkingModalOpen(true);
    } else if (loc.type === 'sto') {
      setGarageModalOpen(true);
    } else if (loc.type === 'gas') {
      setGasModalOpen(true);
    }
  }, [hud.nearbyLocation]);

  const handleRefuelFromGas = (liters: number, costUah: number, isPremiumGrade: boolean) => {
    if (money < costUah) return;
    setMoney((m) => m - costUah);
    controllerRef.current?.refuelPartial(liters, isPremiumGrade);
    pushStatusBanner(
      `Заправлено ${liters} л${isPremiumGrade ? ' (Евро + Присадка)' : ''} за ${costUah.toLocaleString('ru-RU')} ₴`
    );
  };

  // Delivery completion: career bonus + chain contract tracking + trip logbook + achievements. Hard-capped at 25 000 UAH per order.
  const handleCargoDelivered = useCallback(
    (cargo: CargoContract, wonBonus: boolean, wonDocking: boolean, wonFirstPlace: boolean) => {
      const rank = getCareerRank(company.totalDeliveries, company.totalRevenue);
      const rankMult = 1 + rank.bonusPercent / 100;
      const baseMult = company.ownedBases.includes(cargo.toCityId) ? 1.25 : 1.0;
      const dockMult = wonDocking ? 1.35 : 1.0;
      const convoyMult =
        convoy && convoy.targetCityId === cargo.toCityId ? 1 + convoy.bonusPercent / 100 : 1.0;
      const fragileMult = cargo.fragile
        ? Math.max(0.35, (fragileIntegrityRef.current || 100) / 100)
        : 1.0;
      const activeTrailerObj = (company.ownedTrailers ?? []).find(
        (t) => t.id === company.activeTrailerId
      );
      const trailerSpec = activeTrailerObj
        ? TRAILER_CATALOG.find((s) => s.kind === activeTrailerObj.kind)
        : undefined;
      const trailerMult = !cargo.isCarExpress && trailerSpec ? 1 + trailerSpec.bonusPercent / 100 : 1.0;

      const rawTotal = Math.round(
        (cargo.reward + (wonBonus ? cargo.bonusReward : 0)) *
          rankMult *
          baseMult *
          dockMult *
          convoyMult *
          fragileMult *
          trailerMult
      );
      let totalPay = Math.min(MAX_ORDER_PAYOUT_UAH, rawTotal);
      let nextCupWins = company.diamondCupWins;
      let wonCupNow = false;

      if (cargo.isCupStage) {
        nextCupWins = Math.min(3, company.diamondCupWins + 1);
        if (nextCupWins === 3 && company.diamondCupWins < 3) {
          wonCupNow = true;
          totalPay = MAX_ORDER_PAYOUT_UAH;
        }
      }

      let netPay = totalPay;
      if (lease && lease.remainingDebtUah > 0) {
        const deduction = Math.min(
          lease.remainingDebtUah,
          Math.round(totalPay * (lease.repayRatePercent / 100))
        );
        netPay = Math.max(0, totalPay - deduction);
        const nextDebt = lease.remainingDebtUah - deduction;
        if (nextDebt <= 0) {
          setLease(null);
          pushStatusBanner('Поздравляем! Лизинг автомобиля полностью погашен!');
        } else {
          setLease({ ...lease, remainingDebtUah: nextDebt });
        }
      }

      const fromLoc = WORLD_LOCATIONS.find((l) => l.id === cargo.fromCityId);
      const toLoc = WORLD_LOCATIONS.find((l) => l.id === cargo.toCityId);
      const newLogEntry: TripLogEntry = {
        id: `trip_${Date.now()}`,
        cargoName: cargo.cargoName,
        fromName: fromLoc?.name ?? 'Трасса',
        toName: toLoc?.name ?? 'База',
        totalEarned: totalPay,
        dayCount: hud.dayCount,
        isChain: cargo.isChainBonus,
        isAdr: cargo.requiresAdr,
        isVip: cargo.requiresVip,
      };

      const nextDeliveries = company.totalDeliveries + 1;
      const achSet = new Set(company.achievements ?? []);
      achSet.add('first_trip');
      if (nextDeliveries >= 5) achSet.add('five_trips');
      if (wonCupNow || nextCupWins >= 3) achSet.add('diamond_cup');

      const unlockedLicenseNow = !company.driverLicenseUnlocked && wonFirstPlace && !cargo.isCarExpress;
      const nextMoney = money + netPay;
      const nextCompany: CompanyState = {
        ...company,
        totalRevenue: company.totalRevenue + totalPay,
        totalDeliveries: nextDeliveries,
        seasonRevenue: (company.seasonRevenue ?? 0) + totalPay,
        seasonDeliveries: (company.seasonDeliveries ?? 0) + 1,
        driverLicenseUnlocked:
          company.driverLicenseUnlocked || (wonFirstPlace && !cargo.isCarExpress),
        diamondCupWins: nextCupWins,
        achievements: Array.from(achSet),
        tripLog: [newLogEntry, ...(company.tripLog ?? [])].slice(0, 25),
        chainTargetCityId: cargo.fromCityId.startsWith('city_') ? cargo.fromCityId : null,
      };
      setActiveCargo(null);
      setMoney(nextMoney);
      setCompany(nextCompany);
      syncLeaderboard(nextMoney, nextCompany);

      if (wonCupNow) {
        pushStatusBanner(
          `Чемпион Кубка Украины! Выплата за этап: +${totalPay.toLocaleString('ru-RU')} ₴!`
        );
      } else if (unlockedLicenseNow) {
        pushStatusBanner(
          `1-е место! Лицензия найма получена (+${totalPay.toLocaleString('ru-RU')} ₴).`
        );
      } else if (!company.driverLicenseUnlocked && !cargo.isCarExpress) {
        pushStatusBanner(
          `Груз сдан (+${totalPay.toLocaleString('ru-RU')} ₴), для лицензии нужно 1-е место.`
        );
      } else {
        pushStatusBanner(`Рейс выполнен: начислено +${totalPay.toLocaleString('ru-RU')} ₴!`);
      }
    },
    [company, convoy, lease, money, hud.dayCount, syncLeaderboard, pushStatusBanner]
  );

  // Hired drivers tick silently — pays net company revenue AND immediately accounts for driver % cut!
  const handleDriversTick = useCallback(
    (
      updatedDrivers: HiredDriver[],
      incomeDelta: number,
      deliveriesDelta: number,
      _msg: string | null,
      salariesDelta = 0
    ) => {
      setHiredDrivers(updatedDrivers);
      if (incomeDelta > 0 || salariesDelta > 0 || deliveriesDelta > 0) {
        if (incomeDelta > 0) {
          setMoney((m) => m + incomeDelta);
        }
        setCompany((prev) => {
          const nextDeliveries = prev.totalDeliveries + deliveriesDelta;
          const achSet = new Set(prev.achievements ?? []);
          if (nextDeliveries >= 5) achSet.add('five_trips');
          return {
            ...prev,
            totalRevenue: prev.totalRevenue + incomeDelta,
            totalSalariesPaid: prev.totalSalariesPaid + salariesDelta,
            totalDeliveries: nextDeliveries,
            achievements: Array.from(achSet),
          };
        });
      }
    },
    []
  );

  const handlePayFine = useCallback(
    (amount: number) => {
      if (money < amount) return false;
      setMoney((m) => m - amount);
      pushStatusBanner(`Штраф ДПС (${amount.toLocaleString('ru-RU')} ₴) оплачен.`);
      return true;
    },
    [money, pushStatusBanner]
  );

  const handleBanditPayRansom = useCallback(
    (amount: number) => {
      if (money < amount) return false;
      setMoney((m) => m - amount);
      pushStatusBanner(`Откуп бандитам (${amount.toLocaleString('ru-RU')} ₴) передан.`);
      return true;
    },
    [money, pushStatusBanner]
  );

  const handleRoadsideRepair = useCallback(
    (cost: number) => {
      if (money < cost) return false;
      setMoney((m) => m - cost);
      return true;
    },
    [money]
  );

  const handleWeighResult = useCallback(
    (amountDelta: number, message: string) => {
      setMoney((m) => Math.max(0, m + amountDelta));
      pushStatusBanner(message);
    },
    [pushStatusBanner]
  );

  const handleHireDriver = (cand: DriverCandidate) => {
    if (!company.driverLicenseUnlocked) {
      pushStatusBanner('Придите 1-м в грузовой гонке среди фур, чтобы получить лицензию найма!');
      return;
    }
    if (money < cand.hireCost || hiredCandidateIds.includes(cand.id)) return;
    const parking = WORLD_LOCATIONS.find((l) => l.id === cand.parkingId);
    if (!parking) return;

    const tf = getParkingBayTransform(parking, cand.bayIndex);
    const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');
    const destCity = cities[Math.floor(Math.random() * cities.length)];
    const routeNodes = findRoadPath(parking.roadNodeId, destCity.roadNodeId);
    const cargoNames = ['Электроника', 'Продукты', 'Стройматериалы', 'Топливо', 'Спецтехника'];

    const newDriver: HiredDriver = {
      id: cand.id,
      name: cand.name,
      experience: cand.experience,
      salaryPercent: cand.salaryPercent,
      shiftSalaryUah: cand.shiftSalaryUah,
      isVip: false,
      truckModel: cand.truckModel,
      status: 'driving',
      fromCityId: parking.id,
      toCityId: destCity.id,
      assignedDestCityId: null,
      cargoName: cargoNames[cand.experience % cargoNames.length],
      routeNodes,
      routeSegmentIndex: 0,
      segmentProgress: 0,
      x: tf.x,
      y: tf.y,
      z: tf.z,
      yaw: tf.yaw,
      speedKmh: 72,
      earningsTotal: 0,
      salariesPaidTotal: 0,
      tripsCompleted: 0,
      fatigue: 0,
      truckDamage: 0,
      preferredCargoType: 'any',
    };

    setMoney((m) => m - cand.hireCost);
    setHiredCandidateIds((prev) => [...prev, cand.id]);
    setHiredDrivers((prev) => [...prev, newDriver]);
    setCompany((prev) => {
      const ach = new Set(prev.achievements ?? []);
      ach.add('hire_driver');
      return { ...prev, achievements: Array.from(ach) };
    });
    setParkingModalOpen(false);
    pushStatusBanner(`${cand.name} принят в «${company.name}»!`);
  };

  const handleBuyBase = (cityId: string, price: number) => {
    if (money < price || company.ownedBases.includes(cityId)) return;
    const cityName = WORLD_LOCATIONS.find((c) => c.id === cityId)?.name ?? '';
    setMoney((m) => m - price);
    setCompany((prev) => {
      const ach = new Set(prev.achievements ?? []);
      ach.add('first_base');
      return {
        ...prev,
        ownedBases: [...prev.ownedBases, cityId],
        achievements: Array.from(ach),
      };
    });
    pushStatusBanner(`Куплена автобаза в г. ${cityName}! +25% к выплатам за фрахт.`);
  };

  const handleBuyLicense = (kind: 'adr' | 'vip', price: number) => {
    if (money < price) return;
    if (kind === 'adr' && company.adrLicense) return;
    if (kind === 'vip' && company.vipLicense) return;
    setMoney((m) => m - price);
    setCompany((prev) => {
      const ach = new Set(prev.achievements ?? []);
      ach.add(kind === 'adr' ? 'adr_pro' : 'vip_class');
      return {
        ...prev,
        adrLicense: kind === 'adr' ? true : prev.adrLicense,
        vipLicense: kind === 'vip' ? true : prev.vipLicense,
        achievements: Array.from(ach),
      };
    });
    pushStatusBanner(
      kind === 'adr'
        ? 'Лицензия ADR на опасные грузы оформлена!'
        : 'VIP-лицензия элитных перевозок активирована!'
    );
  };

  const handleAssignDriverRoute = (driverId: string, destCityId: string | null) => {
    setHiredDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, assignedDestCityId: destCityId } : d))
    );
    pushStatusBanner('Маршрут водителя обновлён диспетчером.');
  };

  const handleAssignDriverTruck = (driverId: string, truckModel: TruckModelId) => {
    setHiredDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, truckModel } : d))
    );
    pushStatusBanner(`Водителю выдан тягач ${TRUCK_CATALOG[truckModel].name}.`);
  };

  const handleAssignDriverCargo = (driverId: string, cargoType: CargoType | 'any') => {
    setHiredDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, preferredCargoType: cargoType } : d))
    );
    pushStatusBanner('Специализация груза водителя обновлена (+15% к фрахту).');
  };

  const handleRestDriver = (driverId: string) => {
    setHiredDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, fatigue: 0, status: 'driving' } : d))
    );
    pushStatusBanner('Водитель отдохнул и снова вышел на маршрут!');
  };

  const handleRepairDriverTruck = (driverId: string, cost: number) => {
    if (money < cost) return;
    setMoney((m) => m - cost);
    setHiredDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, truckDamage: 0 } : d))
    );
    pushStatusBanner(`Фура наёмника отремонтирована (-${cost.toLocaleString('ru-RU')} ₴).`);
  };

  const handleMakePoliceDeal = (action: 'immunity' | 'sabotage_rival') => {
    const cost = action === 'immunity' ? 3500 : 5500;
    if (money < cost) return;
    const applied = controllerRef.current?.applyPoliceDeal(action);
    if (!applied) {
      pushStatusBanner('Нет активной гонки — сначала возьмите груз на бирже!');
      return;
    }
    setMoney((m) => m - cost);
    pushStatusBanner(
      action === 'immunity'
        ? 'Сделка с ДПС: зелёный коридор на 3 минуты (-3 500 ₴).'
        : 'ДПС остановила лидера конкурентов (-5 500 ₴).'
    );
  };

  const handleMakeBanditDeal = (action: 'immunity' | 'sabotage_rival') => {
    const cost = action === 'immunity' ? 4500 : 6500;
    if (money < cost) return;
    const applied = controllerRef.current?.applyBanditDeal(action);
    if (!applied) {
      pushStatusBanner('Нет активной гонки — сначала возьмите груз на бирже!');
      return;
    }
    setMoney((m) => m - cost);
    pushStatusBanner(
      action === 'immunity'
        ? 'Договор с братвой: защита на 4 минуты (-4 500 ₴).'
        : 'Братки перехватили фуру соперника (-6 500 ₴).'
    );
  };

  const handleResolveDriverIncident = (dispatchTech: boolean) => {
    if (!driverIncident) return;
    if (dispatchTech) {
      if (money < driverIncident.repairCostUah) return;
      setMoney((m) => m - driverIncident.repairCostUah);
      pushStatusBanner(
        `Техничка выехала к водителю ${driverIncident.driverName} (-${driverIncident.repairCostUah.toLocaleString('ru-RU')} ₴).`
      );
    } else {
      setMoney((m) => Math.max(0, m - 900));
      pushStatusBanner(
        `${driverIncident.driverName} чинился сам с опозданием — штраф за срыв срока (-900 ₴).`
      );
    }
    setDriverIncident(null);
  };

  // Donate Shop Handlers (USD $) — VIP drivers bypass driver license requirement!
  const handleTopUpUsd = (amt: number) => {
    setUsdBalance((b) => Math.round((b + amt) * 100) / 100);
    pushStatusBanner(`Тестовый баланс пополнен на +$${amt.toFixed(2)}`);
  };

  const handleBuyTitanTruck = () => {
    const price = TRUCK_CATALOG.kenworth_w900l.donatePriceUsd ?? 19.99;
    if (usdBalance < price || unlockedTrucks.includes('kenworth_w900l')) return;
    setUsdBalance((b) => Math.round((b - price) * 100) / 100);
    setUnlockedTrucks((prev) => [...prev, 'kenworth_w900l']);
    setOwnedTruckModel('kenworth_w900l');
    setTuning((prev) => ({
      ...prev,
      cabColor: TRUCK_CATALOG.kenworth_w900l.defaultColor,
      chromeExhaust: true,
      bullbar: true,
      lightbar: true,
    }));
    setDonateModalOpen(false);
    pushStatusBanner('Эксклюзивный Kenworth W900L «Титан-900» доставлен в ваш гараж!');
  };

  const handleBuyRadar = () => {
    if (usdBalance < 2.99 || radarDetectorOwned) return;
    setUsdBalance((b) => Math.round((b - 2.99) * 100) / 100);
    setRadarDetectorOwned(true);
    pushStatusBanner('Антирадар «Спектр» установлен — посты ДПС больше не страшны!');
  };

  const handleBuyUahPack = (costUsd: number, uahAmount: number) => {
    if (usdBalance < costUsd) return;
    setUsdBalance((b) => Math.round((b - costUsd) * 100) / 100);
    setMoney((m) => m + uahAmount);
    pushStatusBanner(`На счёт компании зачислено +${uahAmount.toLocaleString('ru-RU')} ₴`);
  };

  const handleBuyVipDrivers = () => {
    if (usdBalance < 7.99) return;
    setUsdBalance((b) => Math.round((b - 7.99) * 100) / 100);
    const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');
    const c1 = cities[0];
    const c2 = cities[3] ?? cities[1];
    const nowId = Date.now();
    const tpl1 = VIP_DRIVER_TEMPLATES[0];
    const tpl2 = VIP_DRIVER_TEMPLATES[1];
    // VIP donate drivers work immediately without license, BUT carry higher salary upkeep!
    const vip1: HiredDriver = {
      id: `vip_1_${nowId}`,
      name: tpl1.name,
      experience: tpl1.experience,
      salaryPercent: tpl1.salaryPercent,
      shiftSalaryUah: tpl1.shiftSalaryUah,
      isVip: true,
      truckModel: tpl1.truckModel,
      status: 'driving',
      fromCityId: c1.id,
      toCityId: c2.id,
      cargoName: 'Высокоточное оборудование',
      routeNodes: findRoadPath(c1.roadNodeId, c2.roadNodeId),
      routeSegmentIndex: 0,
      segmentProgress: 0,
      x: c1.x,
      y: c1.y,
      z: c1.z,
      yaw: 0,
      speedKmh: 94,
      earningsTotal: 0,
      salariesPaidTotal: 0,
      tripsCompleted: 0,
      fatigue: 0,
      truckDamage: 0,
      preferredCargoType: 'any',
    };
    const vip2: HiredDriver = {
      id: `vip_2_${nowId}`,
      name: tpl2.name,
      experience: tpl2.experience,
      salaryPercent: tpl2.salaryPercent,
      shiftSalaryUah: tpl2.shiftSalaryUah,
      isVip: true,
      truckModel: tpl2.truckModel,
      status: 'driving',
      fromCityId: c2.id,
      toCityId: c1.id,
      cargoName: 'Промышленные агрегаты',
      routeNodes: findRoadPath(c2.roadNodeId, c1.roadNodeId),
      routeSegmentIndex: 0,
      segmentProgress: 0,
      x: c2.x,
      y: c2.y,
      z: c2.z,
      yaw: Math.PI,
      speedKmh: 96,
      earningsTotal: 0,
      salariesPaidTotal: 0,
      tripsCompleted: 0,
      fatigue: 0,
      truckDamage: 0,
      preferredCargoType: 'any',
    };
    setHiredDrivers((prev) => [...prev, vip1, vip2]);
    setDonateModalOpen(false);
    pushStatusBanner('2 VIP-водителя выехали на магистрали без лицензии!');
  };

  // Garage / Tuning handlers
  const handleUpgradePart = (
    part: 'engineLevel' | 'gearboxLevel' | 'suspensionLevel' | 'tiresLevel' | 'tankLevel',
    cost: number,
    nextLevel: number
  ) => {
    if (money < cost) return;
    setMoney((m) => m - cost);
    setTuning((prev) => ({ ...prev, [part]: nextLevel }));
    pushStatusBanner('Тюнинг установлен!');
  };

  const handleToggleVisual = (
    key: 'liveryEnabled' | 'bullbar' | 'lightbar' | 'chromeExhaust' | 'spoiler',
    cost: number
  ) => {
    if (cost > 0 && money < cost) return;
    if (cost > 0) setMoney((m) => m - cost);
    setTuning((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleBuyOrSelectTruck = (modelId: TruckModelId, cost: number) => {
    if (cost > 0 && money < cost) return;
    if (cost > 0) {
      setMoney((m) => m - cost);
      setUnlockedTrucks((prev) => (prev.includes(modelId) ? prev : [...prev, modelId]));
    }
    if (TRUCK_CATALOG[modelId].vehicleClass === 'car' && activeCargo && !activeCargo.isCarExpress) {
      setActiveCargo(null);
    }
    setOwnedTruckModel(modelId);
    setTuning((prev) => ({ ...prev, cabColor: TRUCK_CATALOG[modelId].defaultColor }));
    pushStatusBanner(`Вы пересели за руль ${TRUCK_CATALOG[modelId].name}`);
  };

  const handleLeaseVehicle = (modelId: TruckModelId, downPayment: number, totalPrice: number) => {
    if (lease || money < downPayment) return;
    setMoney((m) => m - downPayment);
    setUnlockedTrucks((prev) => (prev.includes(modelId) ? prev : [...prev, modelId]));
    setLease({
      modelId,
      totalPriceUah: totalPrice,
      remainingDebtUah: totalPrice - downPayment,
      repayRatePercent: 30,
    });
    if (TRUCK_CATALOG[modelId].vehicleClass === 'car' && activeCargo && !activeCargo.isCarExpress) {
      setActiveCargo(null);
    }
    setOwnedTruckModel(modelId);
    setTuning((prev) => ({ ...prev, cabColor: TRUCK_CATALOG[modelId].defaultColor }));
    pushStatusBanner(
      `Оформлен лизинг на ${TRUCK_CATALOG[modelId].name}! Долг ${(totalPrice - downPayment).toLocaleString('ru-RU')} ₴.`
    );
  };

  const handleRepairTruck = (cost: number) => {
    const finalCost = company.ownedBases.length > 0 ? Math.round(cost * 0.6) : cost;
    if (money < finalCost) return;
    setMoney((m) => m - finalCost);
    controllerRef.current?.repairFull();
    pushStatusBanner('Тягач полностью отремонтирован!');
  };

  const handleBuyPlate = (plate: string, priceUah: number) => {
    if (money < priceUah) return;
    setMoney((m) => m - priceUah);
    setCompany((prev) => {
      const existingOwned = prev.ownedPlates ?? [];
      const nextOwned = existingOwned.includes(plate) ? existingOwned : [...existingOwned, plate];
      const nextAssigned = { ...(prev.assignedPlates ?? {}) };
      if (!nextAssigned[ownedTruckModel]) {
        nextAssigned[ownedTruckModel] = plate;
      }
      const ach = new Set(prev.achievements ?? []);
      ach.add('plate_owner');
      return {
        ...prev,
        ownedPlates: nextOwned,
        assignedPlates: nextAssigned,
        achievements: Array.from(ach),
      };
    });
    pushStatusBanner(`Госномер «${plate}» зарегистрирован за вашей компанией!`);
  };

  const handleAssignPlate = (targetId: string, plate: string) => {
    setCompany((prev) => {
      const nextAssigned: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev.assignedPlates ?? {})) {
        if ((plate === '' || v !== plate) && k !== targetId) {
          nextAssigned[k] = v;
        }
      }
      if (plate) {
        nextAssigned[targetId] = plate;
      }
      const nextTrailers = (prev.ownedTrailers ?? []).map((tr) => {
        if (tr.id === targetId) return { ...tr, plate: plate || undefined };
        if (plate && tr.plate === plate) return { ...tr, plate: undefined };
        return tr;
      });
      return { ...prev, assignedPlates: nextAssigned, ownedTrailers: nextTrailers };
    });
    pushStatusBanner(
      plate
        ? `Номер «${plate}» установлен на выбранный транспорт.`
        : 'Госномер снят с выбранного транспорта.'
    );
  };

  const handleBuySnowChains = (cost: number) => {
    if (company.snowChainsOwned || money < cost) return;
    setMoney((m) => m - cost);
    setCompany((prev) => ({
      ...prev,
      snowChainsOwned: true,
      snowChainsEquipped: true,
    }));
    pushStatusBanner('Зимние цепи противоскольжения куплены и установлены на колёса!');
  };

  const handleToggleSnowChains = () => {
    if (!company.snowChainsOwned) return;
    const next = !company.snowChainsEquipped;
    setCompany((prev) => ({ ...prev, snowChainsEquipped: next }));
    pushStatusBanner(next ? 'Зимние цепи надеты на колёса!' : 'Зимние цепи сняты.');
  };

  const handleBuyTrailer = (spec: TrailerCatalogSpec) => {
    if (money < spec.priceUah) return;
    const newTrailer: OwnedTrailer = {
      id: `trailer_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kind: spec.kind,
      name: spec.name,
      color: spec.defaultColor,
      damage: 0,
      priceUah: spec.priceUah,
    };
    setMoney((m) => m - spec.priceUah);
    setCompany((prev) => ({
      ...prev,
      ownedTrailers: [...(prev.ownedTrailers ?? []), newTrailer],
      activeTrailerId: newTrailer.id,
    }));
    pushStatusBanner(`Куплен и сцеплен полуприцеп «${spec.name}»!`);
  };

  const handleSelectTrailer = (trailerId: string | null) => {
    setCompany((prev) => ({ ...prev, activeTrailerId: trailerId }));
    pushStatusBanner(
      trailerId ? 'Выбран собственный полуприцеп компании.' : 'Включены стандартные биржевые прицепы.'
    );
  };

  const handleRepaintTrailer = (trailerId: string, color: string) => {
    setCompany((prev) => ({
      ...prev,
      ownedTrailers: (prev.ownedTrailers ?? []).map((tr) =>
        tr.id === trailerId ? { ...tr, color } : tr
      ),
    }));
  };

  const handleRepairTrailer = (trailerId: string, cost: number) => {
    if (money < cost) return;
    setMoney((m) => m - cost);
    setCompany((prev) => ({
      ...prev,
      ownedTrailers: (prev.ownedTrailers ?? []).map((tr) =>
        tr.id === trailerId ? { ...tr, damage: 0 } : tr
      ),
    }));
    pushStatusBanner('Полуприцеп полностью отремонтирован!');
  };

  const handleStartCheckpointRace = (trackId: string) => {
    setActiveCheckpointRace({ trackId, checkpointIndex: 0 });
    setMapModalOpen(false);
    const track = CHECKPOINT_RACE_TRACKS.find((t) => t.id === trackId);
    pushStatusBanner(`Старт гонки: ${track?.name ?? 'Чекпоинты'}! Следуйте к маяку.`);
  };

  const handleCancelCheckpointRace = () => {
    setActiveCheckpointRace(null);
    pushStatusBanner('Гонка по чекпоинтам отменена.');
  };

  const handleCheckpointAdvance = useCallback(() => {
    setActiveCheckpointRace((prev) => {
      if (!prev) return null;
      const track = CHECKPOINT_RACE_TRACKS.find((t) => t.id === prev.trackId);
      const nextIdx = prev.checkpointIndex + 1;
      if (!track || nextIdx >= track.points.length) {
        return null;
      }
      pushStatusBanner(
        `Чекпоинт ${prev.checkpointIndex + 1} пройден! Далее: ${track.points[nextIdx].name}`
      );
      return { ...prev, checkpointIndex: nextIdx };
    });
  }, [pushStatusBanner]);

  const handleCheckpointRaceFinish = useCallback(
    (trackId: string, rewardUah: number) => {
      const track = CHECKPOINT_RACE_TRACKS.find((t) => t.id === trackId);
      setActiveCheckpointRace(null);
      setMoney((m) => m + rewardUah);
      setCompany((prev) => ({
        ...prev,
        totalRevenue: prev.totalRevenue + rewardUah,
      }));
      pushStatusBanner(
        `Финиш «${track?.name ?? 'Заезд'}»! Призовые +${rewardUah.toLocaleString('ru-RU')} ₴!`
      );
    },
    [pushStatusBanner]
  );

  const handleCloudSave = async (code: string): Promise<{ ok: boolean; message: string }> => {
    try {
      const cleanCode = code.trim().toUpperCase().replace(/\s+/g, '');
      const payload: SaveGameData = { ...buildSavePayload(), cloudSaveCode: cleanCode };
      const res = await fetch('/api/cloud-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: cleanCode, saveData: payload }),
      });
      const json = (await res.json()) as { error?: string; code?: string };
      if (!res.ok) {
        return { ok: false, message: json.error ?? 'Ошибка сохранения в облако' };
      }
      setCloudSaveCode(cleanCode);
      pushStatusBanner(`Прогресс сохранён в облако под кодом «${cleanCode}».`);
      return { ok: true, message: `Сохранено под кодом «${cleanCode}»!` };
    } catch {
      return { ok: false, message: 'Сервер облачного сохранения недоступен' };
    }
  };

  const handleCloudLoad = async (
    code: string
  ): Promise<{ ok: boolean; message: string; payload?: SaveGameData }> => {
    try {
      const cleanCode = code.trim().toUpperCase().replace(/\s+/g, '');
      const res = await fetch(`/api/cloud-save/${encodeURIComponent(cleanCode)}`);
      const json = (await res.json()) as { error?: string; saveData?: SaveGameData };
      if (!res.ok || !json.saveData) {
        return { ok: false, message: json.error ?? 'Сохранение с таким кодом не найдено' };
      }
      const d = json.saveData;
      setMoney(d.money);
      setUsdBalance(d.usdBalance);
      setRadarDetectorOwned(Boolean(d.radarDetectorOwned));
      setCompany({
        ...DEFAULT_START_STATE.company,
        ...(d.company ?? {}),
        achievements: Array.isArray(d.company?.achievements) ? d.company.achievements : [],
        tripLog: Array.isArray(d.company?.tripLog) ? d.company.tripLog : [],
        ownedPlates: Array.isArray(d.company?.ownedPlates) ? d.company.ownedPlates : [],
        assignedPlates:
          d.company?.assignedPlates && typeof d.company.assignedPlates === 'object'
            ? d.company.assignedPlates
            : {},
        ownedTrailers: Array.isArray(d.company?.ownedTrailers) ? d.company.ownedTrailers : [],
      });
      setOwnedTruckModel(d.ownedTruckModel);
      setUnlockedTrucks(
        Array.isArray(d.unlockedTrucks) && d.unlockedTrucks.length > 0
          ? d.unlockedTrucks
          : DEFAULT_START_STATE.unlockedTrucks
      );
      setTuning({ ...DEFAULT_START_STATE.tuning, ...(d.tuning ?? {}) });
      setLease(d.lease ?? null);
      setHiredDrivers(Array.isArray(d.hiredDrivers) ? d.hiredDrivers : []);
      setHiredCandidateIds(Array.isArray(d.hiredCandidateIds) ? d.hiredCandidateIds : []);
      setWeather(d.weather ?? 'clear');
      setActiveCargo(d.activeCargo ?? null);
      setGpsTargetId(d.gpsTargetId ?? null);
      if (d.graphicsQuality) setGraphicsQuality(d.graphicsQuality);
      if (d.transmissionMode) setTransmissionMode(d.transmissionMode);
      if (d.playerCallsign) setPlayerCallsign(d.playerCallsign);
      if (typeof d.muted === 'boolean') setMuted(d.muted);
      if (typeof d.cbVoiceEnabled === 'boolean') setCbVoiceEnabled(d.cbVoiceEnabled);
      if (d.playerSettings) {
        setPlayerSettings({ ...DEFAULT_START_STATE.playerSettings!, ...d.playerSettings });
      }
      const payrollDay = d.lastPayrollDay ?? d.dayCount ?? 1;
      setLastPayrollDay(payrollDay);
      lastPayrollDayRef.current = payrollDay;
      setCloudSaveCode(cleanCode);
      setInitialPosState({
        x: d.playerX,
        z: d.playerZ,
        yaw: d.playerYaw,
        fuel: d.fuel,
        damage: d.damage,
        fatigue: d.fatigue,
        timeOfDay: d.timeOfDay,
        dayCount: d.dayCount,
      });
      setSaveResetNonce((n) => n + 1);
      pushStatusBanner(`Загружен профиль компании из облака (${cleanCode})!`);
      return { ok: true, message: `Профиль «${d.company?.name ?? cleanCode}» загружен!`, payload: d };
    } catch {
      return { ok: false, message: 'Не удалось связаться с облачным сервером' };
    }
  };

  const handleConnectRoom = (roomId: string) => {
    multiplayerClient.connect(roomId, {
      playerName: playerCallsign,
      companyName: company.name,
      truckModel: ownedTruckModel,
      cabColor: tuning.cabColor,
      companyColor: company.primaryColor,
      plateText: company.assignedPlates?.[ownedTruckModel] ?? '',
      x: hud.playerX,
      z: hud.playerZ,
      yaw: hud.playerYaw,
    });
  };

  const handleCreateRace = (fromCityId: string, toCityId: string, stakeUah: number) => {
    if (money < stakeUah) return;
    setMoney((m) => m - stakeUah);
    multiplayerClient.createRace(fromCityId, toCityId, stakeUah);
  };

  const handleJoinRace = () => {
    if (!onlineRace || money < onlineRace.stakeUah) return;
    setMoney((m) => m - onlineRace.stakeUah);
    multiplayerClient.joinRace();
  };

  const handleTransferToPlayer = (toId: string, kind: 'money' | 'fuel', amount: number) => {
    if (kind === 'money') {
      if (money < amount) return;
      setMoney((m) => m - amount);
      multiplayerClient.transferToPlayer(toId, 'money', amount);
      pushStatusBanner(`Переведено ${amount.toLocaleString('ru-RU')} ₴ товарищу по конвою!`);
    } else {
      if (hud.fuel < amount + 5) return;
      controllerRef.current?.refuelPartial(-amount, false);
      multiplayerClient.transferToPlayer(toId, 'fuel', amount);
      pushStatusBanner(`Вы поделились ${amount} л топлива с коллегой!`);
    }
  };

  const activeOwnedTrailer =
    (company.ownedTrailers ?? []).find((t) => t.id === company.activeTrailerId) ?? null;

  return (
    <div className="w-screen h-screen relative overflow-hidden bg-[#0f141c]">
      <TruckWorldCanvas
        key={saveResetNonce}
        ownedTruckModel={ownedTruckModel}
        tuning={tuning}
        company={company}
        assignedPlates={company.assignedPlates}
        ownedTrailer={activeOwnedTrailer}
        snowChainsEquipped={Boolean(company.snowChainsEquipped)}
        fmStation={playerSettings.fmStation}
        reverseAssistCam={playerSettings.reverseAssistCam ?? true}
        activeCheckpointRace={activeCheckpointRace}
        playerCallsign={playerCallsign}
        onlineConnected={onlineStatus === 'connected'}
        onlineSelfId={onlineSelfId}
        onlineRace={onlineRace}
        cameraMode={cameraMode}
        weather={weather}
        transmissionMode={transmissionMode}
        graphicsQuality={graphicsQuality}
        steerSensitivity={playerSettings.steerSensitivity}
        hapticsEnabled={playerSettings.hapticsEnabled}
        gpsTargetId={gpsTargetId}
        headlightsOn={headlightsOn}
        wipersOn={wipersOn}
        handbrakeOn={handbrakeOn}
        radarDetectorOwned={radarDetectorOwned}
        activeCargo={activeCargo}
        candidates={INITIAL_DRIVER_CANDIDATES}
        hiredCandidateIds={hiredCandidateIds}
        hiredDrivers={hiredDrivers}
        initialPos={initialPosState}
        money={money}
        usdBalance={usdBalance}
        paused={anyModalOpen}
        touchInputsRef={touchInputsRef}
        gyroSteerRef={gyroSteerRef}
        controllerRef={controllerRef}
        onHudUpdate={setHud}
        onCargoDelivered={handleCargoDelivered}
        onDriversTick={handleDriversTick}
        onPayFine={handlePayFine}
        onBanditPayRansom={handleBanditPayRansom}
        onRoadsideRepair={handleRoadsideRepair}
        onWeighResult={handleWeighResult}
        onOnlineRaceFinish={() => multiplayerClient.finishRace()}
        onCheckpointAdvance={handleCheckpointAdvance}
        onCheckpointRaceFinish={handleCheckpointRaceFinish}
        onToggleCamera={handleToggleCamera}
        onToggleHeadlights={() => setHeadlightsOn((v) => !v)}
        onToggleHandbrake={() => setHandbrakeOn((v) => !v)}
        onQuickInteract={handleOpenLocationAction}
      />

      <DrivingHUD
        hud={hud}
        company={company}
        hiredDrivers={hiredDrivers}
        remotePlayers={remotePlayers}
        onlineConnected={onlineStatus === 'connected'}
        onlineRace={onlineRace}
        convoy={convoy}
        lease={lease}
        pedalScale={playerSettings.pedalScale}
        gpsTargetId={gpsTargetId}
        muted={muted}
        cbVoiceEnabled={cbVoiceEnabled}
        fmStation={playerSettings.fmStation}
        hudLayout={playerSettings.hudLayout}
        activeCheckpointRace={activeCheckpointRace}
        showTouchControls={showTouchControls}
        gyroEnabled={gyroEnabled}
        graphicsQuality={graphicsQuality}
        cbMessage={cbMessage}
        cbLog={cbLog}
        urgentOrder={urgentCbOrder}
        driverIncident={driverIncident}
        saveFlash={saveFlash}
        touchInputsRef={touchInputsRef}
        onToggleCamera={handleToggleCamera}
        onToggleHeadlights={() => setHeadlightsOn((v) => !v)}
        onToggleWipers={() => setWipersOn((v) => !v)}
        onToggleHandbrake={() => setHandbrakeOn((v) => !v)}
        onToggleMute={() => {
          const next = !muted;
          setMuted(next);
          soundEngine.setMuted(next);
        }}
        onToggleCbVoice={() => {
          const next = !cbVoiceEnabled;
          setCbVoiceEnabled(next);
          soundEngine.setCbVoiceEnabled(next);
        }}
        onCycleFmStation={handleCycleFmStation}
        onCancelCheckpointRace={handleCancelCheckpointRace}
        onToggleTouchControls={() => setShowTouchControls((v) => !v)}
        onToggleGyro={handleToggleGyro}
        onCycleGraphicsQuality={handleCycleGraphicsQuality}
        onToggleCruiseControl={() => controllerRef.current?.toggleCruiseControl()}
        onSetTurnSignal={(mode) => controllerRef.current?.setTurnSignal(mode)}
        onToggleTransmission={() =>
          setTransmissionMode((m) => (m === 'auto' ? 'manual' : 'auto'))
        }
        onShiftGear={(delta) => controllerRef.current?.shiftGear(delta)}
        onCycleWeather={handleCycleWeather}
        onSendCbMessage={handleSendCbMessage}
        onPayFine={() => controllerRef.current?.payPoliceFine()}
        onPayBanditRansom={() => controllerRef.current?.payBanditRansom()}
        onCallRoadsideRepair={() => controllerRef.current?.callRoadsideRepair()}
        onTowToNearestSto={() => controllerRef.current?.towToNearestSto()}
        onCoupleTrailer={() => controllerRef.current?.coupleTrailerNow()}
        onRestAtParking={() => controllerRef.current?.restAtParking()}
        onAcceptUrgentOrder={() => {
          if (urgentCbOrder) {
            setActiveCargo(urgentCbOrder);
            setUrgentCbOrder(null);
            pushStatusBanner('Срочный заказ по рации принят! Время пошло!');
          }
        }}
        onDismissUrgentOrder={() => setUrgentCbOrder(null)}
        onResolveDriverIncident={handleResolveDriverIncident}
        onSaveGame={() => saveGameProgress(true)}
        onTriggerHorn={() => controllerRef.current?.triggerHorn()}
        onOpenMap={() => setMapModalOpen(true)}
        onOpenCompany={() => setCompanyModalOpen(true)}
        onOpenGarage={() => setGarageModalOpen(true)}
        onOpenMultiplayer={() => setMultiplayerModalOpen(true)}
        onOpenDonateShop={() => setDonateModalOpen(true)}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenLocationAction={handleOpenLocationAction}
      />

      <CompanyModal
        isOpen={companyModalOpen}
        isOnboarding={!company.created}
        company={company}
        money={money}
        lease={lease}
        ownedTruckModel={ownedTruckModel}
        unlockedTrucks={unlockedTrucks}
        hiredDrivers={hiredDrivers}
        policeImmunitySec={hud.policeImmunitySec}
        banditImmunitySec={hud.banditImmunitySec}
        hasActiveRace={Boolean(activeCargo)}
        cloudSaveCode={cloudSaveCode}
        onSaveCompany={(updated) => {
          setCompany(updated);
          syncLeaderboard(money, updated);
          if (!company.created) {
            pushStatusBanner(
              `Компания «${updated.name}» открыта! Возьмите груз в Киеве и придите 1-м в гонке для лицензии.`
            );
          }
        }}
        onBuyBase={handleBuyBase}
        onBuyLicense={handleBuyLicense}
        onAssignDriverRoute={handleAssignDriverRoute}
        onAssignDriverTruck={handleAssignDriverTruck}
        onAssignDriverCargo={handleAssignDriverCargo}
        onRestDriver={handleRestDriver}
        onRepairDriverTruck={handleRepairDriverTruck}
        onMakePoliceDeal={handleMakePoliceDeal}
        onMakeBanditDeal={handleMakeBanditDeal}
        onCloudSave={handleCloudSave}
        onCloudLoad={handleCloudLoad}
        onSaveGame={() => saveGameProgress(true)}
        onResetGame={handleNewGame}
        onClose={() => setCompanyModalOpen(false)}
      />

      <GarageTuningModal
        isOpen={garageModalOpen}
        money={money}
        companyName={company.name || 'Моя ТК'}
        ownedTruckModel={ownedTruckModel}
        unlockedTrucks={unlockedTrucks}
        hiredDrivers={hiredDrivers}
        ownedPlates={company.ownedPlates ?? []}
        assignedPlates={company.assignedPlates ?? {}}
        ownedTrailers={company.ownedTrailers ?? []}
        activeTrailerId={company.activeTrailerId ?? null}
        snowChainsOwned={Boolean(company.snowChainsOwned)}
        snowChainsEquipped={Boolean(company.snowChainsEquipped)}
        tuning={tuning}
        damage={hud.damage}
        lease={lease}
        onUpgradePart={handleUpgradePart}
        onToggleVisual={handleToggleVisual}
        onChangeCabColor={(hex) => setTuning((prev) => ({ ...prev, cabColor: hex }))}
        onBuyOrSelectTruck={handleBuyOrSelectTruck}
        onLeaseVehicle={handleLeaseVehicle}
        onRepairTruck={handleRepairTruck}
        onBuyPlate={handleBuyPlate}
        onAssignPlate={handleAssignPlate}
        onBuySnowChains={handleBuySnowChains}
        onToggleSnowChains={handleToggleSnowChains}
        onBuyTrailer={handleBuyTrailer}
        onSelectTrailer={handleSelectTrailer}
        onRepaintTrailer={handleRepaintTrailer}
        onRepairTrailer={handleRepairTrailer}
        onOpenDonateShop={() => setDonateModalOpen(true)}
        onClose={() => setGarageModalOpen(false)}
      />

      <GasStationModal
        isOpen={gasModalOpen}
        station={hud.nearbyLocation?.type === 'gas' ? hud.nearbyLocation : null}
        fuel={hud.fuel}
        maxFuel={hud.maxFuel}
        moneyUah={money}
        hasBaseDiscount={company.ownedBases.length > 0}
        dayCount={hud.dayCount}
        isCar={TRUCK_CATALOG[ownedTruckModel].vehicleClass === 'car'}
        onRefuel={handleRefuelFromGas}
        onClose={() => setGasModalOpen(false)}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        settings={playerSettings}
        graphicsQuality={graphicsQuality}
        transmissionMode={transmissionMode}
        cameraMode={cameraMode}
        fmStatus={hud.fmStreamStatus}
        fmNowPlaying={hud.fmNowPlaying}
        onChangeSettings={setPlayerSettings}
        onChangeGraphics={setGraphicsQuality}
        onChangeTransmission={setTransmissionMode}
        onChangeCamera={setCameraMode}
        onClose={() => setSettingsModalOpen(false)}
      />

      <ParkingHireModal
        isOpen={parkingModalOpen}
        parkingLocation={hud.nearbyLocation?.type === 'parking' ? hud.nearbyLocation : null}
        candidates={INITIAL_DRIVER_CANDIDATES}
        hiredCandidateIds={hiredCandidateIds}
        money={money}
        driverLicenseUnlocked={company.driverLicenseUnlocked}
        activeCargo={activeCargo}
        isNight={hud.timeOfDay >= 19 || hud.timeOfDay <= 6.5}
        onHireDriver={handleHireDriver}
        onAcceptShadowCargo={(cargo) => {
          setActiveCargo(cargo);
          setParkingModalOpen(false);
          const dest = WORLD_LOCATIONS.find((l) => l.id === cargo.toCityId);
          pushStatusBanner(`Теневой груз взят! Держите курс в г. ${dest?.name ?? ''}.`);
        }}
        onClose={() => setParkingModalOpen(false)}
      />

      <CargoMarketModal
        isOpen={cargoModalOpen}
        city={hud.nearbyLocation?.type === 'city' ? hud.nearbyLocation : null}
        ownedBases={company.ownedBases}
        diamondCupWins={company.diamondCupWins}
        adrLicense={Boolean(company.adrLicense)}
        vipLicense={Boolean(company.vipLicense)}
        chainTargetCityId={company.chainTargetCityId ?? null}
        vehicleClass={TRUCK_CATALOG[ownedTruckModel].vehicleClass}
        activeCargo={activeCargo}
        onAcceptCargo={(cargo) => {
          setActiveCargo(cargo);
          setCargoModalOpen(false);
          const dest = WORLD_LOCATIONS.find((l) => l.id === cargo.toCityId);
          pushStatusBanner(`Заказ взят! Прицеп на погрузке, курс на г. ${dest?.name ?? ''}.`);
        }}
        onCancelCargo={() => {
          setActiveCargo(null);
          pushStatusBanner('Груз отменён.');
        }}
        onClose={() => setCargoModalOpen(false)}
      />

      <WorldMapModal
        isOpen={mapModalOpen}
        playerX={hud.playerX}
        playerZ={hud.playerZ}
        playerYaw={hud.playerYaw}
        hiredDrivers={hiredDrivers}
        rivalRacers={hud.rivalRacers}
        remotePlayers={remotePlayers}
        activeCargo={activeCargo}
        onlineRace={onlineRace}
        activeCheckpointRace={activeCheckpointRace}
        gpsTargetId={gpsTargetId}
        gpsPathIds={hud.gpsPathIds}
        companyColor={company.primaryColor}
        onSetGpsTarget={setGpsTargetId}
        onFastTravel={(loc: WorldLocation) => {
          controllerRef.current?.teleportToLocation(loc);
          pushStatusBanner(`Перегон выполнен: ${loc.name}`);
        }}
        onStartCheckpointRace={handleStartCheckpointRace}
        onCancelCheckpointRace={handleCancelCheckpointRace}
        onClose={() => setMapModalOpen(false)}
      />

      <DonateShopModal
        isOpen={donateModalOpen}
        usdBalance={usdBalance}
        moneyUah={money}
        unlockedTrucks={unlockedTrucks}
        radarDetectorOwned={radarDetectorOwned}
        onTopUpUsd={handleTopUpUsd}
        onBuyTitanTruck={handleBuyTitanTruck}
        onBuyRadar={handleBuyRadar}
        onBuyUahPack={handleBuyUahPack}
        onBuyVipDrivers={handleBuyVipDrivers}
        onClose={() => setDonateModalOpen(false)}
      />

      <MultiplayerModal
        isOpen={multiplayerModalOpen}
        status={onlineStatus}
        currentRoomId={currentRoomId}
        selfId={onlineSelfId}
        callsign={playerCallsign}
        moneyUah={money}
        fuelLiters={hud.fuel}
        playerX={hud.playerX}
        playerZ={hud.playerZ}
        remotePlayers={remotePlayers}
        chatMessages={chatMessages}
        onlineRace={onlineRace}
        convoy={convoy}
        onChangeCallsign={setPlayerCallsign}
        onConnectRoom={handleConnectRoom}
        onDisconnect={() => multiplayerClient.disconnect()}
        onSendChat={(text) => multiplayerClient.sendChat(text)}
        onCreateRace={handleCreateRace}
        onJoinRace={handleJoinRace}
        onClearRace={() => multiplayerClient.clearRace()}
        onCreateConvoy={(cityId) =>
          multiplayerClient.createConvoy(cityId, TRUCK_CATALOG[ownedTruckModel].name)
        }
        onJoinConvoy={() =>
          multiplayerClient.joinConvoy(TRUCK_CATALOG[ownedTruckModel].name)
        }
        onLeaveConvoy={() => multiplayerClient.leaveConvoy()}
        onTransferToPlayer={handleTransferToPlayer}
        onTowPlayer={(toId) => multiplayerClient.towPlayer(toId)}
        onSetConvoyMission={(cargoName, toCityId) =>
          multiplayerClient.setConvoyMission(cargoName, toCityId)
        }
        onClose={() => setMultiplayerModalOpen(false)}
      />
    </div>
  );
}
