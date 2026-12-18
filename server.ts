import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface NetworkPlayerState {
  id: string;
  roomId: string;
  playerName: string;
  companyName: string;
  truckModel: string;
  cabColor: string;
  companyColor: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hasTrailer: boolean;
  trailerX: number;
  trailerZ: number;
  trailerYaw: number;
  speedKmh: number;
  headlightsOn: boolean;
  plateText?: string;
  updatedAt: number;
}

interface RoomClient {
  ws: WebSocket;
  player: NetworkPlayerState;
}

interface RoomRaceState {
  raceId: string;
  roomId: string;
  status: 'waiting' | 'active' | 'finished';
  fromCityId: string;
  toCityId: string;
  stakeUah: number;
  potUah: number;
  participants: Array<{ id: string; name: string; companyName: string }>;
  winnerId: string | null;
  winnerName: string | null;
  startedAt: number;
}

interface LeaderboardRecord {
  companyName: string;
  callsign: string;
  moneyUah: number;
  totalRevenue: number;
  totalDeliveries: number;
  seasonRevenue?: number;
  seasonDeliveries?: number;
  ownedBasesCount: number;
  truckName: string;
  updatedAt: number;
}

const VALID_MODELS = new Set([
  'zil_5423',
  'kamaz_54115',
  'maz_6422',
  'kraz_255',
  'kraz_6443',
  'kamaz_5490',
  'daf_xf',
  'man_tgx',
  'volvo_fh',
  'actros_mp4',
  'scania_r730',
  'scania_s770',
  'peterbilt_379',
  'freightliner_coronado',
  'kenworth_w900l',
  'car_lada_sport',
  'car_volga_v8',
  'car_bmw_m5',
  'car_gelandewagen',
]);

interface RoomConvoyState {
  convoyId: string;
  leaderId: string;
  leaderName: string;
  targetCityId: string;
  bonusPercent: number;
  sharedMission?: { cargoName: string; toCityId: string; rewardBonus: number } | null;
  members: Array<{ id: string; name: string; truckName: string }>;
}

const VALID_CITY_IDS = new Set([
  'city_kyiv',
  'city_lviv',
  'city_bukovel',
  'city_odesa',
  'city_dnipro',
  'city_poltava',
  'city_kharkiv',
  'city_pereval',
  'city_chornomorsk',
]);

function sanitizeStr(val: unknown, maxLen: number, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim().replace(/[<>]/g, '').slice(0, maxLen);
  return trimmed || fallback;
}

function sanitizeColor(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val)) return val;
  return fallback;
}

function finiteNum(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json());

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', (req, socket, head) => {
    const pathname = (req.url ?? '').split('?')[0];
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  const rooms = new Map<string, Map<string, RoomClient>>();
  const roomRaces = new Map<string, RoomRaceState>();
  const roomConvoys = new Map<string, RoomConvoyState>();
  const leaderboard = new Map<string, LeaderboardRecord>();

  const dataDir = path.resolve(__dirname, 'data');
  const leaderboardFile = path.join(dataDir, 'leaderboard.json');
  const platesFile = path.join(dataDir, 'plates.json');
  const cloudSavesFile = path.join(dataDir, 'cloud_saves.json');

  interface PlateRecord {
    plate: string;
    key: string;
    ownerCompany: string;
    ownerCallsign: string;
    boughtAt: number;
  }

  interface CloudSaveRecord {
    code: string;
    saveData: Record<string, unknown>;
    savedAt: number;
  }

  const platesRegistry = new Map<string, PlateRecord>();
  const cloudSaves = new Map<string, CloudSaveRecord>();

  const normalizePlateKey = (raw: string): string => {
    const map: Record<string, string> = {
      A: 'А', B: 'В', E: 'Е', I: 'І', K: 'К', M: 'М', H: 'Н', O: 'О', P: 'Р', C: 'С', T: 'Т', X: 'Х',
    };
    return raw
      .toUpperCase()
      .replace(/[^A-ZА-ЯЁІЇЄ0-9]/gi, '')
      .split('')
      .map((ch) => map[ch] ?? ch)
      .join('');
  };

  const formatPlateDisplay = (raw: string): string =>
    raw
      .toUpperCase()
      .replace(/[^A-ZА-ЯЁІЇЄ0-9 -]/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 14);

  const loadDiskData = () => {
    try {
      if (fs.existsSync(leaderboardFile)) {
        const parsed = JSON.parse(fs.readFileSync(leaderboardFile, 'utf8')) as unknown;
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && typeof item.companyName === 'string' && item.companyName.trim()) {
              leaderboard.set(item.companyName.toLowerCase(), item as LeaderboardRecord);
            }
          }
        }
      }
      if (fs.existsSync(platesFile)) {
        const parsed = JSON.parse(fs.readFileSync(platesFile, 'utf8')) as unknown;
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && typeof item.key === 'string' && typeof item.plate === 'string') {
              platesRegistry.set(item.key, item as PlateRecord);
            }
          }
        }
      }
      if (fs.existsSync(cloudSavesFile)) {
        const parsed = JSON.parse(fs.readFileSync(cloudSavesFile, 'utf8')) as unknown;
        if (parsed && typeof parsed === 'object') {
          for (const [k, v] of Object.entries(parsed as Record<string, CloudSaveRecord>)) {
            if (v && v.saveData) cloudSaves.set(k, v);
          }
        }
      }
    } catch {
      // ignore corrupted file
    }
  };

  const saveLeaderboardToDisk = () => {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const entries = Array.from(leaderboard.values())
        .sort((a, b) => b.totalRevenue + b.moneyUah - (a.totalRevenue + a.moneyUah))
        .slice(0, 60);
      fs.writeFileSync(leaderboardFile, JSON.stringify(entries, null, 2), 'utf8');
    } catch {
      // ignore
    }
  };

  const savePlatesToDisk = () => {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(
        platesFile,
        JSON.stringify(Array.from(platesRegistry.values()), null, 2),
        'utf8'
      );
    } catch {
      // ignore
    }
  };

  const saveCloudSavesToDisk = () => {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const obj: Record<string, CloudSaveRecord> = {};
      for (const [k, v] of cloudSaves.entries()) obj[k] = v;
      fs.writeFileSync(cloudSavesFile, JSON.stringify(obj, null, 2), 'utf8');
    } catch {
      // ignore
    }
  };

  loadDiskData();

  const broadcastToRoom = (roomId: string, payload: unknown, excludeId?: string) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const raw = JSON.stringify(payload);
    for (const [pid, client] of room.entries()) {
      if (pid === excludeId) continue;
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(raw);
      }
    }
  };

  const leaveConvoy = (roomId: string, pid: string) => {
    const convoy = roomConvoys.get(roomId);
    if (!convoy) return;
    convoy.members = convoy.members.filter((m) => m.id !== pid);
    if (convoy.members.length === 0) {
      roomConvoys.delete(roomId);
      broadcastToRoom(roomId, { type: 'convoy:update', convoy: null });
    } else {
      if (convoy.leaderId === pid) {
        convoy.leaderId = convoy.members[0].id;
        convoy.leaderName = convoy.members[0].name;
      }
      broadcastToRoom(roomId, { type: 'convoy:update', convoy });
    }
  };

  wss.on('connection', (ws) => {
    const playerId = crypto.randomUUID();
    let currentRoomId: string | null = null;

    ws.on('message', (data) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(data.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = msg.type;

      if (type === 'join') {
        const roomId = sanitizeStr(msg.roomId, 24, 'TRASSA-1').toUpperCase();

        if (currentRoomId && rooms.has(currentRoomId)) {
          const oldRoom = rooms.get(currentRoomId)!;
          oldRoom.delete(playerId);
          leaveConvoy(currentRoomId, playerId);
          broadcastToRoom(currentRoomId, { type: 'player:left', id: playerId });
          if (oldRoom.size === 0) {
            rooms.delete(currentRoomId);
            roomRaces.delete(currentRoomId);
            roomConvoys.delete(currentRoomId);
          }
        }

        if (!rooms.has(roomId)) {
          rooms.set(roomId, new Map());
        }
        const room = rooms.get(roomId)!;
        if (room.size >= 32) {
          ws.send(JSON.stringify({ type: 'error', message: 'Комната переполнена (макс. 32 игрока)' }));
          return;
        }

        currentRoomId = roomId;
        const modelRaw =
          typeof msg.truckModel === 'string' && VALID_MODELS.has(msg.truckModel)
            ? msg.truckModel
            : 'zil_5423';

        const playerState: NetworkPlayerState = {
          id: playerId,
          roomId,
          playerName: sanitizeStr(msg.playerName, 20, 'Водитель'),
          companyName: sanitizeStr(msg.companyName, 24, 'Частник'),
          truckModel: modelRaw,
          cabColor: sanitizeColor(msg.cabColor, '#2563eb'),
          companyColor: sanitizeColor(msg.companyColor, '#f59e0b'),
          x: finiteNum(msg.x, 0),
          y: finiteNum(msg.y, 0.2),
          z: finiteNum(msg.z, 540),
          yaw: finiteNum(msg.yaw, Math.PI),
          hasTrailer: Boolean(msg.hasTrailer),
          trailerX: finiteNum(msg.trailerX, 0),
          trailerZ: finiteNum(msg.trailerZ, 546),
          trailerYaw: finiteNum(msg.trailerYaw, Math.PI),
          speedKmh: finiteNum(msg.speedKmh, 0),
          headlightsOn: Boolean(msg.headlightsOn),
          plateText: sanitizeStr(msg.plateText, 16, ''),
          updatedAt: Date.now(),
        };

        room.set(playerId, { ws, player: playerState });

        const existingPlayers = Array.from(room.values())
          .filter((c) => c.player.id !== playerId)
          .map((c) => c.player);

        ws.send(
          JSON.stringify({
            type: 'welcome',
            playerId,
            roomId,
            players: existingPlayers,
            race: roomRaces.get(roomId) ?? null,
            convoy: roomConvoys.get(roomId) ?? null,
          })
        );

        broadcastToRoom(roomId, { type: 'player:joined', player: playerState }, playerId);
      } else if (type === 'state' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        if (!client) return;

        const p = client.player;
        if (typeof msg.truckModel === 'string' && VALID_MODELS.has(msg.truckModel)) {
          p.truckModel = msg.truckModel;
        }
        p.playerName = sanitizeStr(msg.playerName, 20, p.playerName);
        p.companyName = sanitizeStr(msg.companyName, 24, p.companyName);
        p.cabColor = sanitizeColor(msg.cabColor, p.cabColor);
        p.companyColor = sanitizeColor(msg.companyColor, p.companyColor);
        p.x = finiteNum(msg.x, p.x);
        p.y = finiteNum(msg.y, p.y);
        p.z = finiteNum(msg.z, p.z);
        p.yaw = finiteNum(msg.yaw, p.yaw);
        p.hasTrailer = Boolean(msg.hasTrailer);
        p.trailerX = finiteNum(msg.trailerX, p.trailerX);
        p.trailerZ = finiteNum(msg.trailerZ, p.trailerZ);
        p.trailerYaw = finiteNum(msg.trailerYaw, p.trailerYaw);
        p.speedKmh = finiteNum(msg.speedKmh, 0);
        p.headlightsOn = Boolean(msg.headlightsOn);
        if (typeof msg.plateText === 'string') {
          p.plateText = sanitizeStr(msg.plateText, 16, p.plateText ?? '');
        }
        p.updatedAt = Date.now();

        broadcastToRoom(currentRoomId, { type: 'player:state', player: p }, playerId);
      } else if (type === 'chat' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        if (!client) return;
        const text = sanitizeStr(msg.text, 140, '');
        if (!text) return;

        broadcastToRoom(currentRoomId, {
          type: 'chat:message',
          id: crypto.randomUUID(),
          senderId: playerId,
          senderName: client.player.playerName,
          companyName: client.player.companyName,
          text,
          timestamp: Date.now(),
        });
      } else if (type === 'horn' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        if (!client) return;
        broadcastToRoom(
          currentRoomId,
          {
            type: 'horn:honk',
            id: playerId,
            x: client.player.x,
            z: client.player.z,
          },
          playerId
        );
      } else if (type === 'convoy:create' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        if (!client) return;
        const targetCityId =
          typeof msg.targetCityId === 'string' && VALID_CITY_IDS.has(msg.targetCityId)
            ? msg.targetCityId
            : 'city_kyiv';
        const truckName = sanitizeStr(msg.truckName, 36, client.player.truckModel);
        const convoy: RoomConvoyState = {
          convoyId: crypto.randomUUID(),
          leaderId: playerId,
          leaderName: client.player.playerName,
          targetCityId,
          bonusPercent: 30,
          sharedMission: null,
          members: [{ id: playerId, name: client.player.playerName, truckName }],
        };
        roomConvoys.set(currentRoomId, convoy);
        broadcastToRoom(currentRoomId, { type: 'convoy:update', convoy });
      } else if (type === 'convoy:join' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        const convoy = roomConvoys.get(currentRoomId);
        if (!client || !convoy) return;
        const truckName = sanitizeStr(msg.truckName, 36, client.player.truckModel);
        if (!convoy.members.some((m) => m.id === playerId)) {
          convoy.members.push({ id: playerId, name: client.player.playerName, truckName });
          broadcastToRoom(currentRoomId, { type: 'convoy:update', convoy });
        }
      } else if (type === 'convoy:leave' && currentRoomId) {
        leaveConvoy(currentRoomId, playerId);
      } else if (type === 'convoy:mission' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        const convoy = roomConvoys.get(currentRoomId);
        if (!client || !convoy) return;
        const toCityId =
          typeof msg.toCityId === 'string' && VALID_CITY_IDS.has(msg.toCityId)
            ? msg.toCityId
            : convoy.targetCityId;
        const cargoName = sanitizeStr(msg.cargoName, 44, 'Сборный рейс конвоя');
        convoy.targetCityId = toCityId;
        convoy.sharedMission = {
          cargoName,
          toCityId,
          rewardBonus: 2500,
        };
        broadcastToRoom(currentRoomId, { type: 'convoy:update', convoy });
        broadcastToRoom(currentRoomId, {
          type: 'convoy:notice',
          text: `${client.player.playerName} назначил общую цель конвоя: ${cargoName}`,
        });
      } else if (type === 'convoy:transfer' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const sender = room?.get(playerId);
        const toId = typeof msg.toId === 'string' ? msg.toId : '';
        const target = room?.get(toId);
        const kind = msg.kind === 'fuel' ? 'fuel' : 'money';
        const rawAmount = finiteNum(msg.amount, 0);
        const amount =
          kind === 'fuel'
            ? Math.max(10, Math.min(120, Math.round(rawAmount)))
            : Math.max(250, Math.min(5000, Math.round(rawAmount)));
        if (!sender || !target || toId === playerId) return;
        if (target.ws.readyState === WebSocket.OPEN) {
          target.ws.send(
            JSON.stringify({
              type: 'convoy:transfer_received',
              fromId: playerId,
              fromName: sender.player.playerName,
              kind,
              amount,
            })
          );
        }
        broadcastToRoom(currentRoomId, {
          type: 'convoy:notice',
          text:
            kind === 'fuel'
              ? `${sender.player.playerName} слил ${amount} л топлива для ${target.player.playerName}`
              : `${sender.player.playerName} перевёл ${amount.toLocaleString('ru-RU')} ₴ водителю ${target.player.playerName}`,
        });
      } else if (type === 'convoy:tow' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const helper = room?.get(playerId);
        const toId = typeof msg.toId === 'string' ? msg.toId : '';
        const target = room?.get(toId);
        if (!helper || !target || toId === playerId) return;
        const dist = Math.hypot(helper.player.x - target.player.x, helper.player.z - target.player.z);
        if (dist > 180) {
          if (helper.ws.readyState === WebSocket.OPEN) {
            helper.ws.send(
              JSON.stringify({
                type: 'convoy:notice',
                text: `Подъедьте ближе к ${target.player.playerName} (ближе 180 м) для буксировки!`,
              })
            );
          }
          return;
        }
        if (target.ws.readyState === WebSocket.OPEN) {
          target.ws.send(
            JSON.stringify({
              type: 'convoy:tow_applied',
              fromId: playerId,
              fromName: helper.player.playerName,
            })
          );
        }
        if (helper.ws.readyState === WebSocket.OPEN) {
          helper.ws.send(
            JSON.stringify({
              type: 'convoy:tow_reward',
              toName: target.player.playerName,
              rewardUah: 1500,
            })
          );
        }
        broadcastToRoom(currentRoomId, {
          type: 'convoy:notice',
          text: `${helper.player.playerName} взял на буксир и выручил ${target.player.playerName} (+1 500 ₴)!`,
        });
      } else if (type === 'race:create' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        if (!client) return;
        const fromCityId =
          typeof msg.fromCityId === 'string' && VALID_CITY_IDS.has(msg.fromCityId)
            ? msg.fromCityId
            : 'city_odesa';
        const toCityId =
          typeof msg.toCityId === 'string' && VALID_CITY_IDS.has(msg.toCityId) && msg.toCityId !== fromCityId
            ? msg.toCityId
            : 'city_kyiv';
        const stakeUah = Math.max(1000, Math.min(25000, Math.round(finiteNum(msg.stakeUah, 5000))));

        const race: RoomRaceState = {
          raceId: crypto.randomUUID(),
          roomId: currentRoomId,
          status: 'active',
          fromCityId,
          toCityId,
          stakeUah,
          potUah: stakeUah * 2,
          participants: [
            {
              id: playerId,
              name: client.player.playerName,
              companyName: client.player.companyName,
            },
          ],
          winnerId: null,
          winnerName: null,
          startedAt: Date.now(),
        };
        roomRaces.set(currentRoomId, race);
        broadcastToRoom(currentRoomId, { type: 'race:update', race });
      } else if (type === 'race:join' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        const race = roomRaces.get(currentRoomId);
        if (!client || !race || race.status !== 'active') return;
        if (!race.participants.some((p) => p.id === playerId)) {
          race.participants.push({
            id: playerId,
            name: client.player.playerName,
            companyName: client.player.companyName,
          });
          race.potUah = Math.max(race.stakeUah * 2, race.stakeUah * race.participants.length);
          broadcastToRoom(currentRoomId, { type: 'race:update', race });
        }
      } else if (type === 'race:finish' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        const race = roomRaces.get(currentRoomId);
        if (!client || !race || race.status !== 'active') return;
        if (!race.participants.some((p) => p.id === playerId)) return;

        race.status = 'finished';
        race.winnerId = playerId;
        race.winnerName = client.player.playerName;
        broadcastToRoom(currentRoomId, { type: 'race:update', race });
      } else if (type === 'race:clear' && currentRoomId) {
        roomRaces.delete(currentRoomId);
        broadcastToRoom(currentRoomId, { type: 'race:update', race: null });
      }
    });

    ws.on('close', () => {
      if (currentRoomId && rooms.has(currentRoomId)) {
        const room = rooms.get(currentRoomId)!;
        room.delete(playerId);
        leaveConvoy(currentRoomId, playerId);
        broadcastToRoom(currentRoomId, { type: 'player:left', id: playerId });
        if (room.size === 0) {
          rooms.delete(currentRoomId);
          roomRaces.delete(currentRoomId);
          roomConvoys.delete(currentRoomId);
        }
      }
    });
  });

  // REST API endpoints
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.entries()).map(([roomId, members]) => ({
      roomId,
      players: members.size,
    }));
    res.json({ rooms: list });
  });

  app.get('/api/leaderboard', (_req, res) => {
    const entries = Array.from(leaderboard.values())
      .sort((a, b) => b.totalRevenue + b.moneyUah - (a.totalRevenue + a.moneyUah))
      .slice(0, 25);
    res.json({ entries });
  });

  app.post('/api/leaderboard', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const companyName = sanitizeStr(body.companyName, 28, '');
    if (!companyName) {
      res.status(400).json({ error: 'companyName required' });
      return;
    }
    const entry: LeaderboardRecord = {
      companyName,
      callsign: sanitizeStr(body.callsign, 20, 'Водитель'),
      moneyUah: Math.max(0, Math.round(finiteNum(body.moneyUah, 0))),
      totalRevenue: Math.max(0, Math.round(finiteNum(body.totalRevenue, 0))),
      totalDeliveries: Math.max(0, Math.round(finiteNum(body.totalDeliveries, 0))),
      seasonRevenue: Math.max(
        0,
        Math.round(finiteNum(body.seasonRevenue, finiteNum(body.totalRevenue, 0)))
      ),
      seasonDeliveries: Math.max(
        0,
        Math.round(finiteNum(body.seasonDeliveries, finiteNum(body.totalDeliveries, 0)))
      ),
      ownedBasesCount: Math.max(0, Math.round(finiteNum(body.ownedBasesCount, 0))),
      truckName: sanitizeStr(body.truckName, 36, 'ЗИЛ-5423'),
      updatedAt: Date.now(),
    };
    leaderboard.set(companyName.toLowerCase(), entry);
    saveLeaderboardToDisk();
    res.json({ ok: true });
  });

  // Global unique license plate registry
  app.get('/api/plates', (_req, res) => {
    const plates = Array.from(platesRegistry.values()).map((r) => ({
      plate: r.plate,
      ownerCompany: r.ownerCompany,
      ownerCallsign: r.ownerCallsign,
      boughtAt: r.boughtAt,
    }));
    res.json({ plates });
  });

  app.post('/api/plates/buy', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const plate = formatPlateDisplay(String(body.plate ?? ''));
    const ownerCompany = sanitizeStr(body.ownerCompany, 32, 'Моя компания');
    const ownerCallsign = sanitizeStr(body.ownerCallsign, 24, 'Водитель');
    const key = normalizePlateKey(plate);

    if (key.length < 4 || key.length > 10) {
      res.status(400).json({ error: 'Номер должен содержать от 4 до 10 букв/цифр.' });
      return;
    }

    const existing = platesRegistry.get(key);
    if (existing && existing.ownerCompany.toLowerCase() !== ownerCompany.toLowerCase()) {
      res.status(409).json({
        error: `Номер «${existing.plate}» уже занят компанией «${existing.ownerCompany}»!`,
        ownerCompany: existing.ownerCompany,
      });
      return;
    }

    const record: PlateRecord = {
      plate,
      key,
      ownerCompany,
      ownerCallsign,
      boughtAt: existing?.boughtAt ?? Date.now(),
    };
    platesRegistry.set(key, record);
    savePlatesToDisk();

    res.json({
      ok: true,
      alreadyOwned: Boolean(existing),
      record: {
        plate: record.plate,
        ownerCompany: record.ownerCompany,
        ownerCallsign: record.ownerCallsign,
        boughtAt: record.boughtAt,
      },
    });
  });

  // Cloud save endpoints (cross-device company & fleet backup)
  app.get('/api/cloud-save/:code', (req, res) => {
    const code = sanitizeStr(req.params.code, 24, '').toUpperCase().replace(/\s+/g, '');
    if (!code || code.length < 4) {
      res.status(400).json({ error: 'Укажите код сохранения (минимум 4 символа).' });
      return;
    }
    const rec = cloudSaves.get(code);
    if (!rec) {
      res.status(404).json({ error: 'Облачное сохранение с таким кодом не найдено.' });
      return;
    }
    res.json({ ok: true, code: rec.code, savedAt: rec.savedAt, saveData: rec.saveData });
  });

  app.post('/api/cloud-save', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const code = sanitizeStr(body.code, 24, '').toUpperCase().replace(/\s+/g, '');
    const saveData = body.saveData as Record<string, unknown> | undefined;
    if (!code || code.length < 4 || !saveData || typeof saveData !== 'object') {
      res.status(400).json({ error: 'Код (от 4 символов) и данные обязательны.' });
      return;
    }
    const rec: CloudSaveRecord = {
      code,
      saveData,
      savedAt: Date.now(),
    };
    cloudSaves.set(code, rec);
    saveCloudSavesToDisk();
    res.json({ ok: true, code, savedAt: rec.savedAt });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
