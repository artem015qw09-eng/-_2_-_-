import {
  AiCompetitorCompany,
  BanditZone,
  CargoContract,
  CargoType,
  DpsCheckpoint,
  DriverCandidate,
  FmStationId,
  HighwaySignSpec,
  RoadEvent,
  TrailerCatalogSpec,
  TrailerKind,
  TruckModelId,
  TruckModelSpec,
  VehicleClass,
  WeighStation,
  WorldLocation,
} from '../types/game';

export const WORLD_HALF_SIZE = 2200;
export const WATER_LEVEL = -3.8;
export const MAX_ORDER_PAYOUT_UAH = 25000;
export const SNOW_CHAINS_PRICE_UAH = 3800;

export interface FmStationSpec {
  id: Exclude<FmStationId, 'off'>;
  name: string;
  freq: string;
  genre: string;
  streamUrl: string;
  fallbackLabel: string;
}

export const FM_STATIONS: FmStationSpec[] = [
  {
    id: 'dalnoboy',
    name: 'Дальнобой FM',
    freq: '101.5 FM',
    genre: 'Кантри & Рок трассы',
    streamUrl: 'https://ice2.somafm.com/bootliquor-128-mp3',
    fallbackLabel: 'Шоссе-кантри микс',
  },
  {
    id: 'rock_fm',
    name: 'Трасса Рок',
    freq: '104.2 FM',
    genre: 'Классик-рок',
    streamUrl: 'https://stream.radioparadise.com/rock-128',
    fallbackLabel: 'Гитарный драйв FM',
  },
  {
    id: 'retro90',
    name: 'Ретро 90-х',
    freq: '98.4 FM',
    genre: 'Синт-поп & Диско',
    streamUrl: 'https://ice2.somafm.com/u80s-128-mp3',
    fallbackLabel: 'Кассета 90-х',
  },
  {
    id: 'nightdiesel',
    name: 'Ночной Дизель',
    freq: '106.8 FM',
    genre: 'Электро & Космо-синт',
    streamUrl: 'https://ice2.somafm.com/spacestation-128-mp3',
    fallbackLabel: 'Ночной автобан',
  },
  {
    id: 'jazz_lounge',
    name: 'Лаунж Кафе',
    freq: '95.1 FM',
    genre: 'Чиллаут & Джаз',
    streamUrl: 'https://ice2.somafm.com/groovesalad-128-mp3',
    fallbackLabel: 'Ночной чиллаут',
  },
];

export const TRAILER_CATALOG: TrailerCatalogSpec[] = [
  {
    kind: 'curtain',
    name: 'Шторный Krone ProfiLiner',
    subtitle: 'Универсальный евротент 90 м³ для любых паллет и электроники (+12% фрахта)',
    priceUah: 14500,
    defaultColor: '#2563eb',
    capacityTons: 24,
    bonusPercent: 12,
  },
  {
    kind: 'reefer',
    name: 'Рефрижератор Schmitz S.KO',
    subtitle: 'Изотермический кузов с термоустановкой для продуктов и медикаментов (+16% фрахта)',
    priceUah: 19500,
    defaultColor: '#e2e8f0',
    capacityTons: 22,
    bonusPercent: 16,
  },
  {
    kind: 'tanker',
    name: 'Автоцистерна ADR Kassbohrer',
    subtitle: 'Усиленная колба 36 000 л для топлива, сжиженного газа и химии (+20% фрахта)',
    priceUah: 24000,
    defaultColor: '#b45309',
    capacityTons: 26,
    bonusPercent: 20,
  },
  {
    kind: 'timber',
    name: 'Сортиментовоз ЛесПром',
    subtitle: 'Усиленные коники и защита кабины для леса, труб и проката (+15% фрахта)',
    priceUah: 17000,
    defaultColor: '#3f6212',
    capacityTons: 26,
    bonusPercent: 15,
  },
  {
    kind: 'lowboy',
    name: 'Трал-тяжеловоз Faymonville',
    subtitle: 'Низкорамный 4-осный трал для спецтехники и конвойных негабаритов (+25% фрахта)',
    priceUah: 29000,
    defaultColor: '#0f172a',
    capacityTons: 38,
    bonusPercent: 25,
  },
];

export const TRUCK_CATALOG: Record<TruckModelId, TruckModelSpec> = {
  zil_5423: {
    id: 'zil_5423',
    name: 'ЗИЛ-5423 «Бычок»',
    subtitle: 'Классический стартовый тягач для междугородних трасс и первых рейсов',
    vehicleClass: 'truck',
    price: 0,
    baseHp: 280,
    baseMassKg: 7400,
    maxSpeedKmh: 96,
    cabStyle: 'longnose',
    cabVariant: 'standard',
    defaultColor: '#2563eb',
    tankBaseLiters: 420,
  },
  kamaz_54115: {
    id: 'kamaz_54115',
    name: 'КамАЗ-54115 «Работяга»',
    subtitle: 'Надёжный бескапотный тягач 6×4 с уверенным моментом на подъёмах',
    vehicleClass: 'truck',
    price: 22000,
    baseHp: 340,
    baseMassKg: 8100,
    maxSpeedKmh: 108,
    cabStyle: 'cabover',
    cabVariant: 'standard',
    defaultColor: '#d97706',
    tankBaseLiters: 500,
    canLease: true,
  },
  maz_6422: {
    id: 'maz_6422',
    name: 'МАЗ-6422 «Простор»',
    subtitle: 'Выносливый магистральный трудяга со спальником и усиленной рамой',
    vehicleClass: 'truck',
    price: 32000,
    baseHp: 400,
    baseMassKg: 8600,
    maxSpeedKmh: 112,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#dc2626',
    tankBaseLiters: 580,
    canLease: true,
  },
  kraz_255: {
    id: 'kraz_255',
    name: 'КрАЗ-255Б «Карпатец»',
    subtitle: 'Легендарный вездеход 6×6 — король лесных срезок, снега и грязи',
    vehicleClass: 'truck',
    price: 42000,
    baseHp: 440,
    baseMassKg: 9800,
    maxSpeedKmh: 114,
    cabStyle: 'longnose',
    cabVariant: 'heavy',
    defaultColor: '#3f6212',
    tankBaseLiters: 640,
    canLease: true,
  },
  kraz_6443: {
    id: 'kraz_6443',
    name: 'КрАЗ-6443 «Тайга»',
    subtitle: 'Тяжёлый кременчугский монстр 6×6 для руды, леса и горных перевалов',
    vehicleClass: 'truck',
    price: 54000,
    baseHp: 470,
    baseMassKg: 9600,
    maxSpeedKmh: 118,
    cabStyle: 'longnose',
    cabVariant: 'heavy',
    defaultColor: '#15803d',
    tankBaseLiters: 660,
    canLease: true,
  },
  kamaz_5490: {
    id: 'kamaz_5490',
    name: 'КамАЗ-54901 «Магистраль»',
    subtitle: 'Аэродинамическая высокая кабина, мягкая подвеска и тихий ход',
    vehicleClass: 'truck',
    price: 68000,
    baseHp: 510,
    baseMassKg: 8700,
    maxSpeedKmh: 126,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#0284c7',
    tankBaseLiters: 720,
    canLease: true,
  },
  daf_xf: {
    id: 'daf_xf',
    name: 'DAF XF 105 SpaceCab',
    subtitle: 'Голландская плавность хода, вместительные баки и отличная динамика',
    vehicleClass: 'truck',
    price: 82000,
    baseHp: 540,
    baseMassKg: 8800,
    maxSpeedKmh: 132,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#ea580c',
    tankBaseLiters: 780,
    canLease: true,
  },
  man_tgx: {
    id: 'man_tgx',
    name: 'MAN TGX XXL 18.640',
    subtitle: 'Немецкий дизель D38 — баланс скорости и тяги для дальних рейсов',
    vehicleClass: 'truck',
    price: 96000,
    baseHp: 640,
    baseMassKg: 8950,
    maxSpeedKmh: 138,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#1d4ed8',
    tankBaseLiters: 820,
    canLease: true,
  },
  volvo_fh: {
    id: 'volvo_fh',
    name: 'Volvo FH16 Globetrotter',
    subtitle: 'Шведский магистральный лайнер: мягкая пневма и турбо-тяга',
    vehicleClass: 'truck',
    price: 112000,
    baseHp: 680,
    baseMassKg: 9000,
    maxSpeedKmh: 142,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#059669',
    tankBaseLiters: 860,
    canLease: true,
  },
  actros_mp4: {
    id: 'actros_mp4',
    name: 'Mercedes Actros GigaSpace',
    subtitle: 'Флагман европейских магистралей с премиум-эргономикой',
    vehicleClass: 'truck',
    price: 128000,
    baseHp: 710,
    baseMassKg: 9100,
    maxSpeedKmh: 146,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#334155',
    tankBaseLiters: 880,
    canLease: true,
  },
  scania_r730: {
    id: 'scania_r730',
    name: 'Scania R730 V8 Streamline',
    subtitle: 'Легендарный 16-литровый V8 с агрессивным обвесом и быстрым разгоном',
    vehicleClass: 'truck',
    price: 148000,
    baseHp: 750,
    baseMassKg: 9200,
    maxSpeedKmh: 152,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#7c3aed',
    tankBaseLiters: 900,
    canLease: true,
  },
  scania_s770: {
    id: 'scania_s770',
    name: 'Scania S770 V8 «Флагман»',
    subtitle: 'Король автобанов: 770 л.с. и мгновенный обгон колонн на подъёмах',
    vehicleClass: 'truck',
    price: 168000,
    baseHp: 790,
    baseMassKg: 9250,
    maxSpeedKmh: 158,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#1e3a8a',
    tankBaseLiters: 940,
    canLease: true,
  },
  peterbilt_379: {
    id: 'peterbilt_379',
    name: 'Peterbilt 379 «Шторм»',
    subtitle: 'Американский капотный хром-тягач со спальником и длинной рамой',
    vehicleClass: 'truck',
    price: 185000,
    baseHp: 820,
    baseMassKg: 9600,
    maxSpeedKmh: 162,
    cabStyle: 'longnose',
    cabVariant: 'chrome',
    defaultColor: '#be123c',
    tankBaseLiters: 980,
    canLease: true,
  },
  freightliner_coronado: {
    id: 'freightliner_coronado',
    name: 'Freightliner Coronado XL',
    subtitle: 'Скоростной американский суперлайнер с огромным баком и хром-трубами',
    vehicleClass: 'truck',
    price: 210000,
    baseHp: 880,
    baseMassKg: 9500,
    maxSpeedKmh: 168,
    cabStyle: 'longnose',
    cabVariant: 'chrome',
    defaultColor: '#0f172a',
    tankBaseLiters: 1050,
    canLease: true,
  },
  kenworth_w900l: {
    id: 'kenworth_w900l',
    name: 'Kenworth W900L «Титан-VIP»',
    subtitle: 'Эксклюзивный донат-флагман 1050 л.с.: золотой хром, полный обвес и 184 км/ч',
    vehicleClass: 'truck',
    price: 999999,
    donatePriceUsd: 19.99,
    baseHp: 1050,
    baseMassKg: 9400,
    maxSpeedKmh: 184,
    cabStyle: 'longnose',
    cabVariant: 'chrome',
    defaultColor: '#111827',
    tankBaseLiters: 1350,
  },
  car_lada_sport: {
    id: 'car_lada_sport',
    name: 'ВАЗ-21099 «Трасса-Спорт»',
    subtitle: 'Манёвренная легковушка для разведки дорог и курьерских пакетов',
    vehicleClass: 'car',
    price: 16000,
    baseHp: 145,
    baseMassKg: 1120,
    maxSpeedKmh: 174,
    cabStyle: 'sedan',
    defaultColor: '#b91c1c',
    tankBaseLiters: 65,
  },
  car_volga_v8: {
    id: 'car_volga_v8',
    name: 'ГАЗ-31105 «КГБ V8»',
    subtitle: 'Классический седан с мотором V8 — уверенно держит шоссе и обходит фуры',
    vehicleClass: 'car',
    price: 26000,
    baseHp: 230,
    baseMassKg: 1460,
    maxSpeedKmh: 196,
    cabStyle: 'sedan',
    defaultColor: '#0f172a',
    tankBaseLiters: 80,
  },
  car_bmw_m5: {
    id: 'car_bmw_m5',
    name: 'BMW M5 E39 «Бумер»',
    subtitle: 'Спортивный бизнес-седан 400 л.с. — уйдёт от любой погони ДПС и бандитов',
    vehicleClass: 'car',
    price: 48000,
    baseHp: 400,
    baseMassKg: 1680,
    maxSpeedKmh: 242,
    cabStyle: 'coupe',
    defaultColor: '#1e293b',
    tankBaseLiters: 90,
  },
  car_gelandewagen: {
    id: 'car_gelandewagen',
    name: 'Mercedes G63 AMG «Кубик»',
    subtitle: 'Бронированный внедорожник 4×4 — не боится горных перевалов, снега и бездорожья',
    vehicleClass: 'car',
    price: 75000,
    baseHp: 585,
    baseMassKg: 2350,
    maxSpeedKmh: 224,
    cabStyle: 'suv',
    defaultColor: '#18181b',
    tankBaseLiters: 110,
  },
};

export interface RoadNode {
  id: string;
  x: number;
  z: number;
}

export interface RoadEdge {
  from: string;
  to: string;
  surface: 'asphalt' | 'dirt';
  width: number;
  isSecretShortcut?: boolean;
}

// Road Graph across 4400 x 4400 m map (expanded with Pereval & Chornomorsk)
export const ROAD_NODES: Record<string, RoadNode> = {
  kyiv: { id: 'kyiv', x: 0, z: -1020 },
  zhytomyr: { id: 'zhytomyr', x: -720, z: -920 },
  rivne: { id: 'rivne', x: -1220, z: -760 },
  lviv: { id: 'lviv', x: -1560, z: -840 },
  ternopil: { id: 'ternopil', x: -1380, z: -120 },
  pereval: { id: 'pereval', x: -1780, z: 460 },
  vinnytsia: { id: 'vinnytsia', x: -940, z: 60 },
  yaremche: { id: 'yaremche', x: -1200, z: 540 },
  bukovel: { id: 'bukovel', x: -1500, z: 980 },
  chornomorsk: { id: 'chornomorsk', x: -720, z: 1680 },
  uman_n: { id: 'uman_n', x: -340, z: -360 },
  uman_s: { id: 'uman_s', x: -360, z: 420 },
  odesa: { id: 'odesa', x: -240, z: 1520 },
  mykolaiv: { id: 'mykolaiv', x: 340, z: 1320 },
  poltava: { id: 'poltava', x: 680, z: -560 },
  kremenchuk: { id: 'kremenchuk', x: 520, z: 120 },
  dnipro: { id: 'dnipro', x: 960, z: 420 },
  zaporizhzhia: { id: 'zaporizhzhia', x: 1120, z: 1080 },
  kharkiv: { id: 'kharkiv', x: 1540, z: -1120 },
  sumy_jct: { id: 'sumy_jct', x: 940, z: -1060 },
  pavlohrad: { id: 'pavlohrad', x: 1420, z: -120 },
};

export const ROAD_EDGES: RoadEdge[] = [
  // Northern M06 / M03 corridor
  { from: 'lviv', to: 'rivne', surface: 'asphalt', width: 22 },
  { from: 'rivne', to: 'zhytomyr', surface: 'asphalt', width: 22 },
  { from: 'zhytomyr', to: 'kyiv', surface: 'asphalt', width: 24 },
  { from: 'kyiv', to: 'sumy_jct', surface: 'asphalt', width: 22 },
  { from: 'sumy_jct', to: 'kharkiv', surface: 'asphalt', width: 22 },

  // Central M05 corridor
  { from: 'kyiv', to: 'uman_n', surface: 'asphalt', width: 24 },
  { from: 'uman_n', to: 'uman_s', surface: 'asphalt', width: 24 },
  { from: 'uman_s', to: 'odesa', surface: 'asphalt', width: 24 },

  // Western Carpathian highway + Pereval mountain ridge
  { from: 'lviv', to: 'ternopil', surface: 'asphalt', width: 20 },
  { from: 'lviv', to: 'pereval', surface: 'dirt', width: 17 },
  { from: 'ternopil', to: 'pereval', surface: 'asphalt', width: 19 },
  { from: 'pereval', to: 'bukovel', surface: 'asphalt', width: 19 },
  { from: 'ternopil', to: 'vinnytsia', surface: 'asphalt', width: 20 },
  { from: 'vinnytsia', to: 'zhytomyr', surface: 'asphalt', width: 19 },
  { from: 'vinnytsia', to: 'uman_n', surface: 'asphalt', width: 19 },
  { from: 'vinnytsia', to: 'yaremche', surface: 'asphalt', width: 19 },
  { from: 'yaremche', to: 'bukovel', surface: 'dirt', width: 17 },

  // Central-East & Dnipro Bridges
  { from: 'kyiv', to: 'poltava', surface: 'asphalt', width: 22 },
  { from: 'poltava', to: 'kharkiv', surface: 'asphalt', width: 22 },
  { from: 'poltava', to: 'kremenchuk', surface: 'asphalt', width: 20 },
  { from: 'uman_n', to: 'kremenchuk', surface: 'asphalt', width: 19 },
  { from: 'kremenchuk', to: 'dnipro', surface: 'asphalt', width: 22 },
  { from: 'dnipro', to: 'zaporizhzhia', surface: 'asphalt', width: 22 },
  { from: 'dnipro', to: 'pavlohrad', surface: 'asphalt', width: 20 },
  { from: 'pavlohrad', to: 'kharkiv', surface: 'asphalt', width: 20 },

  // Southern coast highway + Port Chornomorsk
  { from: 'odesa', to: 'chornomorsk', surface: 'asphalt', width: 21 },
  { from: 'bukovel', to: 'chornomorsk', surface: 'asphalt', width: 19 },
  { from: 'odesa', to: 'mykolaiv', surface: 'asphalt', width: 22 },
  { from: 'mykolaiv', to: 'zaporizhzhia', surface: 'asphalt', width: 20 },
  { from: 'mykolaiv', to: 'uman_s', surface: 'asphalt', width: 18 },

  // Secret Forest & Steppe Shortcuts
  { from: 'ternopil', to: 'yaremche', surface: 'dirt', width: 13, isSecretShortcut: true },
  { from: 'bukovel', to: 'odesa', surface: 'dirt', width: 13, isSecretShortcut: true },
  { from: 'uman_s', to: 'kremenchuk', surface: 'dirt', width: 13, isSecretShortcut: true },
  { from: 'poltava', to: 'pavlohrad', surface: 'dirt', width: 13, isSecretShortcut: true },
];

export function isPointNearRiverBridge(x: number, z: number): boolean {
  const corridors: Array<[number, number, number, number]> = [
    [-20, -1020, 680, -560], // Kyiv -> Poltava
    [-340, -360, 520, 120], // Uman -> Kremenchuk
    [520, 120, 960, 420], // Kremenchuk -> Dnipro
    [-240, 1520, 340, 1320], // Odesa -> Mykolaiv
    [-720, 1680, -240, 1520], // Chornomorsk -> Odesa
  ];
  for (const [ax, az, bx, bz] of corridors) {
    const abx = bx - ax;
    const abz = bz - az;
    const len2 = abx * abx + abz * abz;
    const t = Math.max(0, Math.min(1, ((x - ax) * abx + (z - az) * abz) / len2));
    const dx = x - (ax + abx * t);
    const dz = z - (az + abz * t);
    if (dx * dx + dz * dz < 65 * 65) return true;
  }
  return false;
}

export function getTerrainHeight(x: number, z: number): number {
  let h = 0;
  h += Math.sin(x * 0.0028) * Math.cos(z * 0.0028) * 3.8;
  h += Math.sin((x + z) * 0.0065) * 1.4;

  // Carpathian mountains in the southwest (Bukovel / Yaremche / Pereval)
  const dxCarpath = x + 1620;
  const dzCarpath = z - 780;
  const dCarpath2 = dxCarpath * dxCarpath + dzCarpath * dzCarpath;
  if (dCarpath2 < 860 * 860) {
    const ridge = Math.exp(-dCarpath2 / (460 * 460)) * 28;
    h += ridge;
  }

  // Northern Polissia ridge
  const dxPol = x + 850;
  const dzPol = z + 1550;
  h += Math.exp(-(dxPol * dxPol + dzPol * dzPol) / (360 * 360)) * 14;

  // Dnipro Reservoir basin
  const dxLake = x - 180;
  const dzLake = z + 220;
  const lakeDist = Math.hypot(dxLake * 1.25, dzLake * 0.65);
  if (lakeDist < 240 && !isPointNearRiverBridge(x, z)) {
    const depth = (1 - lakeDist / 240) * 9.5;
    h -= depth;
  }

  // Black Sea Gulf near Odesa south edge (leave Chornomorsk harbor clear)
  if (z > 1760 && x > -520 && x < 720) {
    const seaDepth = Math.min(1, (z - 1760) / 260) * 9.0;
    h -= seaDepth;
  }

  // Flatten main cities for clean dockyards and buildings
  const cityPads: Array<[number, number, number]> = [
    [0, -1020, 125], // Kyiv
    [-1560, -840, 115], // Lviv
    [-1780, 460, 110], // Pereval Karpaty
    [-1500, 980, 110], // Bukovel
    [-720, 1680, 115], // Port Chornomorsk
    [-240, 1520, 120], // Odesa
    [960, 420, 120], // Dnipro
    [680, -560, 115], // Poltava
    [1540, -1120, 120], // Kharkiv
  ];
  for (const [cx, cz, rad] of cityPads) {
    const dist = Math.hypot(x - cx, z - cz);
    if (dist < rad) {
      const flatten = Math.max(0, 1 - dist / rad);
      const baseH = cx < -1200 && cz > 350 ? 17.0 : 1.4;
      h = h * (1 - flatten * 0.88) + baseH * (flatten * 0.88);
    }
  }

  return h;
}

export function getRoadSurfaceAt(
  x: number,
  z: number
): { onRoad: boolean; surface: 'asphalt' | 'dirt' | 'offroad'; isSecret: boolean; distToRoad: number } {
  let minDist = Infinity;
  let closestSurface: 'asphalt' | 'dirt' = 'asphalt';
  let closestWidth = 20;
  let closestSecret = false;

  for (const edge of ROAD_EDGES) {
    const a = ROAD_NODES[edge.from];
    const b = ROAD_NODES[edge.to];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz;
    if (lenSq === 0) continue;
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / lenSq));
    const px = a.x + abx * t;
    const pz = a.z + abz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < minDist) {
      minDist = d;
      closestSurface = edge.surface;
      closestWidth = edge.width;
      closestSecret = Boolean(edge.isSecretShortcut);
    }
  }

  const onRoad = minDist <= closestWidth * 0.62;
  return {
    onRoad,
    surface: onRoad ? closestSurface : 'offroad',
    isSecret: onRoad && closestSecret,
    distToRoad: minDist,
  };
}

export function sampleRoadAt(x: number, z: number): {
  surfaceType: 'asphalt' | 'dirt' | 'offroad';
  isSecretTrail: boolean;
  distToRoad: number;
  distanceToRoad: number;
  roadHalfWidth: number;
} {
  const r = getRoadSurfaceAt(x, z);
  return {
    surfaceType: r.surface,
    isSecretTrail: r.isSecret,
    distToRoad: r.distToRoad,
    distanceToRoad: r.distToRoad,
    roadHalfWidth: 11,
  };
}

export const WORLD_LOCATIONS: WorldLocation[] = [
  {
    id: 'city_kyiv',
    name: 'Киев',
    type: 'city',
    x: 0,
    z: -1020,
    y: getTerrainHeight(0, -1020),
    radius: 42,
    description: 'Столица и центральный логистический хаб на Днепре. Крупнейшая биржа грузов.',
    roadNodeId: 'kyiv',
    basePriceUah: 65000,
    dockOffsetX: -36,
    dockOffsetZ: 34,
    dockYaw: Math.PI / 2,
  },
  {
    id: 'city_lviv',
    name: 'Львов',
    type: 'city',
    x: -1560,
    z: -840,
    y: getTerrainHeight(-1560, -840),
    radius: 40,
    description: 'Западный транспортный узел. Электроника, серверное оборудование и скорые трассы.',
    roadNodeId: 'lviv',
    basePriceUah: 54000,
    dockOffsetX: 38,
    dockOffsetZ: 28,
    dockYaw: 0,
  },
  {
    id: 'city_pereval',
    name: 'Перевал Карпаты',
    type: 'city',
    x: -1780,
    z: 460,
    y: getTerrainHeight(-1780, 460),
    radius: 38,
    description: 'Высокогорный транзитный терминал. Крутые серпантины, лесозаготовка и техника.',
    roadNodeId: 'pereval',
    basePriceUah: 48000,
    dockOffsetX: 32,
    dockOffsetZ: -28,
    dockYaw: Math.PI / 2,
  },
  {
    id: 'city_bukovel',
    name: 'Буковель',
    type: 'city',
    x: -1500,
    z: 980,
    y: getTerrainHeight(-1500, 980),
    radius: 40,
    description: 'Горнолыжный хаб в Карпатах. Лесные рейсы, спецтехника и заснеженные спуски.',
    roadNodeId: 'bukovel',
    basePriceUah: 50000,
    dockOffsetX: 34,
    dockOffsetZ: -32,
    dockYaw: 0,
  },
  {
    id: 'city_chornomorsk',
    name: 'Порт Черноморск',
    type: 'city',
    x: -720,
    z: 1680,
    y: getTerrainHeight(-720, 1680),
    radius: 40,
    description: 'Глубоководный контейнерный терминал. Крупные негабаритные и хрупкие грузы.',
    roadNodeId: 'chornomorsk',
    basePriceUah: 58000,
    dockOffsetX: 36,
    dockOffsetZ: -28,
    dockYaw: Math.PI,
  },
  {
    id: 'city_odesa',
    name: 'Одесса',
    type: 'city',
    x: -240,
    z: 1520,
    y: getTerrainHeight(-240, 1520),
    radius: 42,
    description: 'Черноморский порт. Топливо, контейнеры, рефрижераторы и морские поставки.',
    roadNodeId: 'odesa',
    basePriceUah: 64000,
    dockOffsetX: 40,
    dockOffsetZ: -30,
    dockYaw: Math.PI,
  },
  {
    id: 'city_dnipro',
    name: 'Днепр',
    type: 'city',
    x: 960,
    z: 420,
    y: getTerrainHeight(960, 420),
    radius: 40,
    description: 'Промышленный гигант на реке. Металл, руда, топливо и тяжёлые составы.',
    roadNodeId: 'dnipro',
    basePriceUah: 60000,
    dockOffsetX: -36,
    dockOffsetZ: -32,
    dockYaw: Math.PI / 2,
  },
  {
    id: 'city_poltava',
    name: 'Полтава',
    type: 'city',
    x: 680,
    z: -560,
    y: getTerrainHeight(680, -560),
    radius: 38,
    description: 'Центр агрологистики на трассе М03. Продукты, рефрижераторы и хрупкие партии.',
    roadNodeId: 'poltava',
    basePriceUah: 45000,
    dockOffsetX: -34,
    dockOffsetZ: 30,
    dockYaw: 0,
  },
  {
    id: 'city_kharkiv',
    name: 'Харьков',
    type: 'city',
    x: 1540,
    z: -1120,
    y: getTerrainHeight(1540, -1120),
    radius: 42,
    description: 'Восточный машиностроительный узел. Дальние маршруты и промышленный негабарит.',
    roadNodeId: 'kharkiv',
    basePriceUah: 72000,
    dockOffsetX: -38,
    dockOffsetZ: 34,
    dockYaw: Math.PI / 2,
  },

  // Parkings & Driver Hiring Motels
  {
    id: 'park_zhytomyr',
    name: 'Стоянка «Житомир-М06»',
    type: 'parking',
    x: -720,
    z: -865,
    y: getTerrainHeight(-720, -865),
    radius: 30,
    description: 'Трассовая стоянка под Житомиром: найм водителей, отдых и теневая биржа.',
    roadNodeId: 'zhytomyr',
    parkingAngle: 0,
  },
  {
    id: 'park_uman',
    name: 'Стоянка «Умань-М05»',
    type: 'parking',
    x: -360,
    z: 475,
    y: getTerrainHeight(-360, 475),
    radius: 30,
    description: 'Главный мотель на Одесской трассе: водители, отдых и закрытые заказы.',
    roadNodeId: 'uman_s',
    parkingAngle: Math.PI / 2,
  },
  {
    id: 'park_yaremche',
    name: 'Стоянка «Яремче (Карпаты)»',
    type: 'parking',
    x: -1185,
    z: 590,
    y: getTerrainHeight(-1185, 590),
    radius: 30,
    description: 'Горная база отдыха перед Карпатским перевалом.',
    roadNodeId: 'yaremche',
    parkingAngle: -0.4,
  },
  {
    id: 'park_zaporizhzhia',
    name: 'Стоянка «Запорожье-Степь»',
    type: 'parking',
    x: 1120,
    z: 1135,
    y: getTerrainHeight(1120, 1135),
    radius: 30,
    description: 'Юго-восточная стоянка на пути к морям и портам.',
    roadNodeId: 'zaporizhzhia',
    parkingAngle: 0.3,
  },

  // Repair & Tuning STOs
  {
    id: 'sto_kyiv',
    name: 'СТО «Киев-Трак»',
    type: 'sto',
    x: 115,
    z: -985,
    y: getTerrainHeight(115, -985),
    radius: 26,
    description: 'Главный автосервис, капремонт, автосалон тягачей и легковых машин.',
    roadNodeId: 'kyiv',
  },
  {
    id: 'sto_vinnytsia',
    name: 'СТО «Винница-Дизель»',
    type: 'sto',
    x: -940,
    z: 120,
    y: getTerrainHeight(-940, 120),
    radius: 26,
    description: 'Ремонт ходовой, шиномонтаж, тюнинг двигателя и покупка техники.',
    roadNodeId: 'vinnytsia',
  },
  {
    id: 'sto_kremenchuk',
    name: 'СТО «Кременчуг-Мотор»',
    type: 'sto',
    x: 520,
    z: 185,
    y: getTerrainHeight(520, 185),
    radius: 26,
    description: 'Ремзона у Днепра: обслуживание КрАЗ, Scania, Volvo и легкового парка.',
    roadNodeId: 'kremenchuk',
  },

  // Fuel Stations
  {
    id: 'gas_rivne',
    name: 'АЗС «Ровно-Нефть»',
    type: 'gas',
    x: -1220,
    z: -700,
    y: getTerrainHeight(-1220, -700),
    radius: 24,
    description: 'Дизель, Евро-Дизель и А-95/98 на трассе Львов — Киев.',
    roadNodeId: 'rivne',
  },
  {
    id: 'gas_uman',
    name: 'АЗС «Умань-Ойл»',
    type: 'gas',
    x: -310,
    z: -320,
    y: getTerrainHeight(-310, -320),
    radius: 24,
    description: 'Круглосуточная заправка в центре маршрута на трассе М05.',
    roadNodeId: 'uman_n',
  },
  {
    id: 'gas_odesa',
    name: 'АЗС «Одесса-Порт»',
    type: 'gas',
    x: 295,
    z: 1365,
    y: getTerrainHeight(295, 1365),
    radius: 24,
    description: 'Припортовая АЗС на трассе Одесса — Николаев.',
    roadNodeId: 'mykolaiv',
  },
  {
    id: 'gas_kharkiv',
    name: 'АЗС «Полтава-Восток»',
    type: 'gas',
    x: 1380,
    z: -165,
    y: getTerrainHeight(1380, -165),
    radius: 24,
    description: 'Топливо на восточной магистрали Днепр — Харьков.',
    roadNodeId: 'pavlohrad',
  },
];

export const DPS_CHECKPOINTS: DpsCheckpoint[] = [
  {
    id: 'dps_korets',
    name: 'Пост ДПС «Корец (М06)»',
    x: -970,
    z: -840,
    y: getTerrainHeight(-970, -840),
    yaw: 1.4,
    speedLimitKmh: 75,
  },
  {
    id: 'dps_uman',
    name: 'Пост ДПС «Умань (М05)»',
    x: -350,
    z: 30,
    y: getTerrainHeight(-350, 30),
    yaw: 0.03,
    speedLimitKmh: 70,
  },
  {
    id: 'dps_poltava',
    name: 'Пост ДПС «Полтава (М03)»',
    x: 1110,
    z: -840,
    y: getTerrainHeight(1110, -840),
    yaw: 1.0,
    speedLimitKmh: 75,
  },
  {
    id: 'dps_karpaty',
    name: 'Пост ДПС «Карпатский перевал»',
    x: -1350,
    z: 760,
    y: getTerrainHeight(-1350, 760),
    yaw: 0.6,
    speedLimitKmh: 60,
  },
  {
    id: 'dps_zaporizhzhia',
    name: 'Пост ДПС «Запорожье-Мост»',
    x: 1040,
    z: 750,
    y: getTerrainHeight(1040, 750),
    yaw: 0.24,
    speedLimitKmh: 70,
  },
];

export const WEIGH_STATIONS: WeighStation[] = [
  {
    id: 'weigh_zhytomyr',
    name: 'Весовой контроль «Житомир-Восток»',
    x: -360,
    z: -970,
    y: getTerrainHeight(-360, -970),
    yaw: 1.44,
    maxAllowedTons: 20,
  },
  {
    id: 'weigh_odesa',
    name: 'Весовой контроль «Одесса-М05»',
    x: -300,
    z: 970,
    y: getTerrainHeight(-300, 970),
    yaw: 0.11,
    maxAllowedTons: 22,
  },
  {
    id: 'weigh_dnipro',
    name: 'Весовой контроль «Днепр-Кременчуг»',
    x: 740,
    z: 270,
    y: getTerrainHeight(740, 270),
    yaw: 0.96,
    maxAllowedTons: 21,
  },
];

export const BANDIT_ZONES: BanditZone[] = [
  {
    id: 'bandit_karpaty',
    name: 'Засада «Карпатский лес»',
    x: -1330,
    z: 210,
    yaw: 0.4,
  },
  {
    id: 'bandit_steppe',
    name: 'Банда «Степной кордон»',
    x: 100,
    z: 1410,
    yaw: 1.2,
  },
  {
    id: 'bandit_east',
    name: 'Рэкет «Восточный объезд»',
    x: 1480,
    z: -620,
    yaw: 0.15,
  },
  {
    id: 'bandit_polissia',
    name: 'Блокпост «Чёрный путь»',
    x: -880,
    z: 1180,
    yaw: 0.95,
  },
];

export const HIGHWAY_SIGNS: HighwaySignSpec[] = [
  {
    id: 'sign_kyiv_south',
    x: -18,
    z: -880,
    yaw: 0,
    title: 'ТРАССА М05',
    subtitle: 'Умань · Одесса ↑ | Киев ↓',
  },
  {
    id: 'sign_kyiv_west',
    x: -140,
    z: -990,
    yaw: Math.PI / 2,
    title: 'ТРАССА М06',
    subtitle: 'Житомир · Львов ↑',
  },
  {
    id: 'sign_uman_fork',
    x: -365,
    z: -240,
    yaw: 0.2,
    title: 'УМАНЬ · М05',
    subtitle: 'Одесса ↑ | Винница ← | Кременчуг →',
  },
  {
    id: 'sign_karpaty',
    x: -1240,
    z: 620,
    yaw: 0.65,
    title: 'КАРПАТЫ · Н09',
    subtitle: 'Буковель · Перевал ↑ (Горный серпантин)',
  },
  {
    id: 'sign_chornomorsk',
    x: -510,
    z: 1585,
    yaw: 1.25,
    title: 'ПОРТ ЧЕРНОМОРСК',
    subtitle: 'Терминал 250м ← | Одесса →',
  },
  {
    id: 'sign_dnipro_east',
    x: 840,
    z: 360,
    yaw: -0.9,
    title: 'М04 · ДНЕПР',
    subtitle: 'Днепр · Харьков ↑ | Запорожье →',
  },
  {
    id: 'sign_poltava',
    x: 560,
    z: -640,
    yaw: 1.1,
    title: 'ТРАССА М03',
    subtitle: 'Полтава · Харьков ↑ | Киев ↓',
  },
];

export function generateRoadEvents(): RoadEvent[] {
  const specs: Array<{
    id: string;
    from: string;
    to: string;
    t: number;
    kind: 'roadworks' | 'accident';
    title: string;
  }> = [
    {
      id: 'ev_m05_works',
      from: 'uman_n',
      to: 'uman_s',
      t: 0.56,
      kind: 'roadworks',
      title: 'Ремонт трассы М05 — сужение полосы',
    },
    {
      id: 'ev_m06_crash',
      from: 'rivne',
      to: 'zhytomyr',
      t: 0.48,
      kind: 'accident',
      title: 'ДТП на М06 — объезд по обочине',
    },
    {
      id: 'ev_m03_works',
      from: 'kyiv',
      to: 'poltava',
      t: 0.52,
      kind: 'roadworks',
      title: 'Укладка асфальта на М03 — сбавьте ход',
    },
    {
      id: 'ev_south_crash',
      from: 'bukovel',
      to: 'chornomorsk',
      t: 0.5,
      kind: 'accident',
      title: 'Авария фуры на спуске к Черноморску',
    },
  ];

  return specs.map((sp) => {
    const a = ROAD_NODES[sp.from];
    const b = ROAD_NODES[sp.to];
    const x = Math.round(a.x + (b.x - a.x) * sp.t);
    const z = Math.round(a.z + (b.z - a.z) * sp.t);
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    return {
      id: sp.id,
      kind: sp.kind,
      title: sp.title,
      x,
      z,
      y: getTerrainHeight(x, z),
      yaw,
      radius: 20,
    };
  });
}

export const AI_COMPETITOR_COMPANIES: AiCompetitorCompany[] = [
  {
    id: 'ai_1',
    name: 'ТК «Карпат-Экспресс»',
    callsign: 'Богдан «Карпат»',
    truckModel: 'scania_s770',
    primaryColor: '#dc2626',
    totalRevenue: 110000,
    totalDeliveries: 15,
    ownedBasesCount: 2,
  },
  {
    id: 'ai_2',
    name: 'Транс-Днепр Логистик',
    callsign: 'Олег «Днепр»',
    truckModel: 'volvo_fh',
    primaryColor: '#2563eb',
    totalRevenue: 88000,
    totalDeliveries: 12,
    ownedBasesCount: 2,
  },
  {
    id: 'ai_3',
    name: 'Черномор-Карго Одесса',
    callsign: 'Сергей «Одесса»',
    truckModel: 'peterbilt_379',
    primaryColor: '#d97706',
    totalRevenue: 72000,
    totalDeliveries: 10,
    ownedBasesCount: 1,
  },
  {
    id: 'ai_4',
    name: 'Слобожанщина Транзит',
    callsign: 'Максим «Харьков»',
    truckModel: 'man_tgx',
    primaryColor: '#059669',
    totalRevenue: 56000,
    totalDeliveries: 8,
    ownedBasesCount: 1,
  },
];

export const DRIVER_CANDIDATES: DriverCandidate[] = [
  {
    id: 'cand_taras',
    name: 'Артём Мельник',
    experience: 3,
    salaryPercent: 18,
    shiftSalaryUah: 2500,
    hireCost: 9500,
    truckModel: 'kamaz_54115',
    truckColor: '#d97706',
    parkingId: 'park_zhytomyr',
    bayIndex: 0,
    quote: 'Пройду трассу Киев — Львов в любой ливень и гололёд без опозданий!',
  },
  {
    id: 'cand_bohdan',
    name: 'Богдан Савченко',
    experience: 4,
    salaryPercent: 22,
    shiftSalaryUah: 2500,
    hireCost: 14500,
    truckModel: 'daf_xf',
    truckColor: '#ea580c',
    parkingId: 'park_zhytomyr',
    bayIndex: 1,
    quote: 'Знаю каждую лесную срезку в обход ДПС и весовых рамок.',
  },
  {
    id: 'cand_andriy',
    name: 'Андрей Кравчук',
    experience: 4,
    salaryPercent: 21,
    shiftSalaryUah: 2500,
    hireCost: 13500,
    truckModel: 'volvo_fh',
    truckColor: '#059669',
    parkingId: 'park_uman',
    bayIndex: 0,
    quote: 'Одесская трасса для меня как родной дом — вожу рефрижераторы чисто.',
  },
  {
    id: 'cand_vasyl',
    name: 'Василий Коваленко',
    experience: 2,
    salaryPercent: 15,
    shiftSalaryUah: 2500,
    hireCost: 8000,
    truckModel: 'maz_6422',
    truckColor: '#dc2626',
    parkingId: 'park_uman',
    bayIndex: 1,
    quote: 'Работаю честно за умеренный процент, довезу груз вовремя.',
  },
  {
    id: 'cand_ostap',
    name: 'Олег Романюк',
    experience: 5,
    salaryPercent: 25,
    shiftSalaryUah: 2500,
    hireCost: 19500,
    truckModel: 'kraz_6443',
    truckColor: '#15803d',
    parkingId: 'park_yaremche',
    bayIndex: 0,
    quote: 'Карпатские серпантины на КрАЗе прохожу быстрее всех конкурентов.',
  },
  {
    id: 'cand_dmytro',
    name: 'Дмитрий Пономаренко',
    experience: 5,
    salaryPercent: 27,
    shiftSalaryUah: 2500,
    hireCost: 23500,
    truckModel: 'scania_r730',
    truckColor: '#7c3aed',
    parkingId: 'park_zaporizhzhia',
    bayIndex: 0,
    quote: '730 лошадей под кабиной — конкуренты глотают пыль на М04!',
  },
];

export const VIP_DRIVER_TEMPLATES: Array<{
  id: string;
  name: string;
  experience: number;
  salaryPercent: number;
  shiftSalaryUah: number;
  truckModel: TruckModelId;
}> = [
  {
    id: 'vip_hetman',
    name: 'Степан «Флагман» VIP',
    experience: 5,
    salaryPercent: 34,
    shiftSalaryUah: 5000,
    truckModel: 'scania_s770',
  },
  {
    id: 'vip_storm',
    name: 'Максим «Атаман» VIP',
    experience: 5,
    salaryPercent: 36,
    shiftSalaryUah: 5000,
    truckModel: 'peterbilt_379',
  },
];

const CARGO_TEMPLATES: Array<{
  name: string;
  type: CargoType;
  trailerKind: TrailerKind;
  minTons: number;
  maxTons: number;
  ratePerM: number;
  color: string;
  fragile?: boolean;
  oversized?: boolean;
}> = [
  { name: 'Электроника со склада', type: 'electronics', trailerKind: 'curtain', minTons: 10, maxTons: 15, ratePerM: 3.1, color: '#1d4ed8' },
  { name: 'Хрупкая медтехника (осторожно!)', type: 'electronics', trailerKind: 'curtain', minTons: 9, maxTons: 14, ratePerM: 3.9, color: '#0ea5e9', fragile: true },
  { name: 'Стеклотара и фарфор (хрупкий)', type: 'food', trailerKind: 'curtain', minTons: 11, maxTons: 16, ratePerM: 3.6, color: '#38bdf8', fragile: true },
  { name: 'Свежие продукты (рефрижератор)', type: 'food', trailerKind: 'reefer', minTons: 12, maxTons: 19, ratePerM: 3.2, color: '#f8fafc' },
  { name: 'Дизтопливо (автоцистерна)', type: 'fuel', trailerKind: 'tanker', minTons: 17, maxTons: 25, ratePerM: 3.5, color: '#d97706' },
  { name: 'Карпатский лес-кругляк', type: 'timber', trailerKind: 'timber', minTons: 16, maxTons: 24, ratePerM: 3.0, color: '#78350f' },
  { name: 'Негабарит: экскаватор CAT', type: 'machinery', trailerKind: 'lowboy', minTons: 22, maxTons: 29, ratePerM: 4.3, color: '#ca8a04', oversized: true },
  { name: 'Негабарит: силовой трансформатор', type: 'machinery', trailerKind: 'lowboy', minTons: 24, maxTons: 30, ratePerM: 4.5, color: '#b45309', oversized: true },
  { name: 'Железная руда и прокат', type: 'ore', trailerKind: 'lowboy', minTons: 20, maxTons: 27, ratePerM: 3.4, color: '#475569' },
];

const CAR_PARCEL_TEMPLATES = [
  { name: 'Срочные банковские документы', minTons: 0.1, maxTons: 0.2, rate: 2.3 },
  { name: 'Лабораторные пробы (хрупкий экспресс)', minTons: 0.2, maxTons: 0.4, rate: 2.7, fragile: true },
  { name: 'VIP-запчасти для СТО', minTons: 0.3, maxTons: 0.5, rate: 2.6 },
];

function capContractPayout(reward: number, bonusReward: number): { reward: number; bonusReward: number } {
  const safeReward = Math.max(2500, Math.min(18500, Math.round(reward)));
  const remainingRoom = Math.max(0, MAX_ORDER_PAYOUT_UAH - safeReward);
  const safeBonus = Math.min(remainingRoom, Math.max(1000, Math.round(bonusReward)));
  return { reward: safeReward, bonusReward: safeBonus };
}

export function findShortestPath(fromNodeId: string, toNodeId: string): string[] {
  if (fromNodeId === toNodeId) return [fromNodeId];
  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const unvisited = new Set<string>(Object.keys(ROAD_NODES));

  for (const id of unvisited) {
    dist[id] = Infinity;
    prev[id] = null;
  }
  dist[fromNodeId] = 0;

  while (unvisited.size > 0) {
    let curr: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      if (dist[id] < best) {
        best = dist[id];
        curr = id;
      }
    }
    if (!curr || curr === toNodeId || best === Infinity) break;
    unvisited.delete(curr);

    for (const edge of ROAD_EDGES) {
      const neighbor =
        edge.from === curr ? edge.to : edge.to === curr ? edge.from : null;
      if (!neighbor || !unvisited.has(neighbor)) continue;
      const a = ROAD_NODES[curr];
      const b = ROAD_NODES[neighbor];
      const edgeLen = Math.hypot(b.x - a.x, b.z - a.z);
      const weight = edge.surface === 'dirt' ? edgeLen * 1.15 : edgeLen;
      if (dist[curr] + weight < dist[neighbor]) {
        dist[neighbor] = dist[curr] + weight;
        prev[neighbor] = curr;
      }
    }
  }

  const path: string[] = [];
  let step: string | null = toNodeId;
  while (step) {
    path.unshift(step);
    step = prev[step];
  }
  return path.length > 0 ? path : [fromNodeId, toNodeId];
}

export function findNearestRoadNodeId(x: number, z: number): string {
  let bestId = 'kyiv';
  let bestDist = Infinity;
  for (const node of Object.values(ROAD_NODES)) {
    const d = Math.hypot(x - node.x, z - node.z);
    if (d < bestDist) {
      bestDist = d;
      bestId = node.id;
    }
  }
  return bestId;
}

export const findClosestRoadNode = findNearestRoadNodeId;
export const findRoadPath = findShortestPath;
export const INITIAL_DRIVER_CANDIDATES = DRIVER_CANDIDATES;

export function getParkingBayTransform(
  parking: WorldLocation,
  bayIndex: number
): { x: number; y: number; z: number; yaw: number } {
  const angle = parking.parkingAngle ?? 0;
  const fwdX = Math.sin(angle);
  const fwdZ = Math.cos(angle);
  const rightX = Math.cos(angle);
  const rightZ = -Math.sin(angle);
  const lateral = (bayIndex - 0.5) * 9.5;
  const px = parking.x + rightX * lateral - fwdX * 6;
  const pz = parking.z + rightZ * lateral - fwdZ * 6;
  return {
    x: px,
    y: getTerrainHeight(px, pz),
    z: pz,
    yaw: angle,
  };
}

export const DEFAULT_PLATE_PRICE_UAH = 4500;
export const ADR_LICENSE_PRICE_UAH = 12000;
export const VIP_LICENSE_PRICE_UAH = 18000;

export const PLATE_PRESETS = [
  'АА 7777 КВ',
  'ВС 0001 ЕЕ',
  'ВН 5555 АТ',
  'АЕ 8888 КХ',
  'АХ 4444 ВР',
  'КІ 2025 ТК',
];

export function normalizePlateText(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-ZА-ЯЁІЇЄ0-9 -]/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 14);
}

export interface CareerRankSpec {
  id: string;
  title: string;
  minDeliveries: number;
  minRevenue: number;
  bonusPercent: number;
  badgeColor: string;
}

export const CAREER_RANKS: CareerRankSpec[] = [
  { id: 'novice', title: 'Стажёр трассы', minDeliveries: 0, minRevenue: 0, bonusPercent: 0, badgeColor: '#94a3b8' },
  { id: 'driver', title: 'Дальнобойщик', minDeliveries: 2, minRevenue: 18000, bonusPercent: 5, badgeColor: '#38bdf8' },
  { id: 'pro', title: 'Профи магистрали', minDeliveries: 6, minRevenue: 65000, bonusPercent: 10, badgeColor: '#22c55e' },
  { id: 'master', title: 'Магистр фрахта', minDeliveries: 14, minRevenue: 170000, bonusPercent: 15, badgeColor: '#f59e0b' },
  { id: 'emperor', title: 'Хозяин Империи', minDeliveries: 25, minRevenue: 400000, bonusPercent: 20, badgeColor: '#c084fc' },
];

export function getCareerRank(deliveries: number, totalRevenue: number): CareerRankSpec {
  let current = CAREER_RANKS[0];
  for (const r of CAREER_RANKS) {
    if (deliveries >= r.minDeliveries && totalRevenue >= r.minRevenue) {
      current = r;
    }
  }
  return current;
}

export const ACHIEVEMENT_DEFS: Array<{ id: string; title: string; desc: string }> = [
  { id: 'first_trip', title: 'Первый рейс', desc: 'Доставить первый груз или пакет в любой город' },
  { id: 'five_trips', title: 'Опытный водитель', desc: 'Выполнить 5 рейсов лично или штатом' },
  { id: 'first_base', title: 'Свой терминал', desc: 'Купить первую логистическую базу в городе' },
  { id: 'hire_driver', title: 'Собственный штат', desc: 'Нанять первого водителя на постоянную ставку' },
  { id: 'adr_pro', title: 'Лицензия ADR', desc: 'Оформить допуск к перевозке опасных грузов' },
  { id: 'vip_class', title: 'VIP-логистика', desc: 'Получить VIP-лицензию элитных перевозок' },
  { id: 'plate_owner', title: 'Именной госномер', desc: 'Зарегистрировать уникальный номер в реестре' },
  { id: 'diamond_cup', title: 'Бриллиантовый кубок', desc: 'Одержать победу в серии Бриллиантового кубка' },
];

export function getFuelPriceForLocation(
  locationId: string,
  hasBaseDiscount: boolean,
  dayCount: number
): number {
  let hash = 0;
  for (let i = 0; i < locationId.length; i++) {
    hash = (hash * 31 + locationId.charCodeAt(i)) % 1000;
  }
  const regionalBase = 49 + (hash % 11); // 49..59 ₴
  const dayWave = Math.round(Math.sin(dayCount * 0.9 + hash) * 3); // -3..+3 ₴
  const raw = Math.max(46, Math.min(64, regionalBase + dayWave));
  return hasBaseDiscount ? Math.round(raw * 0.85) : raw;
}

export interface CheckpointRaceTrack {
  id: string;
  name: string;
  rewardUah: number;
  points: Array<{ name: string; x: number; z: number }>;
}

export const CHECKPOINT_RACE_TRACKS: CheckpointRaceTrack[] = [
  {
    id: 'cp_central_ring',
    name: 'Центральный спринт М05–М06',
    rewardUah: 8500,
    points: [
      { name: 'Житомир (Развязка)', x: -720, z: -920 },
      { name: 'Умань (Север)', x: -340, z: -360 },
      { name: 'Полтава (Трасса М03)', x: 680, z: -560 },
      { name: 'Киев (Финиш)', x: 0, z: -1020 },
    ],
  },
  {
    id: 'cp_carpathian_tour',
    name: 'Карпатский серпантин',
    rewardUah: 11500,
    points: [
      { name: 'Львов (Выезд)', x: -1560, z: -840 },
      { name: 'Тернополь (Развязка)', x: -1380, z: -120 },
      { name: 'Буковель (Перевал)', x: -1500, z: 980 },
      { name: 'Яремче (Финиш)', x: -1200, z: 540 },
    ],
  },
  {
    id: 'cp_south_port',
    name: 'Южный портовый марафон',
    rewardUah: 10500,
    points: [
      { name: 'Одесса (Порт)', x: -240, z: 1520 },
      { name: 'Черноморск (Причал)', x: -720, z: 1680 },
      { name: 'Днепр (Мост)', x: 960, z: 420 },
      { name: 'Харьков (Финиш)', x: 1540, z: -1120 },
    ],
  },
];

export function generateCargoForCity(
  fromCityId: string,
  ownedBases: string[] = [],
  vehicleClass: VehicleClass = 'truck',
  options?: {
    adrLicense?: boolean;
    vipLicense?: boolean;
    chainTargetCityId?: string | null;
  }
): CargoContract[] {
  const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city' && l.id !== fromCityId);
  const fromCity = WORLD_LOCATIONS.find((l) => l.id === fromCityId) ?? cities[0];
  const contracts: CargoContract[] = [];
  const chainTarget = options?.chainTargetCityId ?? null;

  for (let i = 0; i < 5; i++) {
    const dest =
      i === 0 && chainTarget && chainTarget !== fromCityId
        ? cities.find((c) => c.id === chainTarget) ?? cities[0]
        : cities[(i * 2 + Math.floor(Math.random() * cities.length)) % cities.length];
    const dist = Math.round(Math.hypot(dest.x - fromCity.x, dest.z - fromCity.z));
    const isChainBonus = Boolean(chainTarget && dest.id === chainTarget);

    if (vehicleClass === 'car') {
      const p = CAR_PARCEL_TEMPLATES[i % CAR_PARCEL_TEMPLATES.length];
      const hasBase = ownedBases.includes(dest.id) || ownedBases.includes(fromCity.id);
      const isVip = i === 4;
      const mult = (hasBase ? 1.2 : 1) * (isChainBonus ? 1.2 : 1) * (isVip ? 1.35 : 1);
      const rawReward = (dist * p.rate + 2200) * mult;
      const capped = capContractPayout(rawReward, rawReward * 0.4);
      const timeLimit = Math.max(50, Math.round(dist / 28));
      contracts.push({
        id: `parcel_${fromCityId}_${dest.id}_${Date.now()}_${i}`,
        cargoName: isVip ? 'VIP-диппочта (эскорт-пакет)' : p.name,
        cargoType: 'parcel',
        weightTons: Number((p.minTons + Math.random() * (p.maxTons - p.minTons)).toFixed(1)),
        fromCityId,
        toCityId: dest.id,
        reward: capped.reward,
        bonusReward: capped.bonusReward,
        bonusTimeLimitSec: timeLimit,
        bonusTimeLeftSec: timeLimit,
        distanceMeters: dist,
        trailerColor: isVip ? '#c084fc' : '#38bdf8',
        isCarExpress: true,
        fragile: p.fragile,
        fragileIntegrity: p.fragile ? 100 : undefined,
        requiresVip: isVip,
        isChainBonus,
      });
    } else {
      const isAdr = i === 3;
      const isVip = i === 4;
      const tpl = isAdr
        ? CARGO_TEMPLATES.find((c) => c.type === 'fuel') ?? CARGO_TEMPLATES[4]
        : isVip
        ? CARGO_TEMPLATES[0]
        : i === 1
        ? CARGO_TEMPLATES.find((c) => c.fragile) ?? CARGO_TEMPLATES[1]
        : i === 2
        ? CARGO_TEMPLATES.find((c) => c.oversized) ?? CARGO_TEMPLATES[6]
        : CARGO_TEMPLATES[(i + Math.floor(Math.random() * CARGO_TEMPLATES.length)) % CARGO_TEMPLATES.length];

      const weight = Number(
        (tpl.minTons + Math.random() * (tpl.maxTons - tpl.minTons)).toFixed(1)
      );
      const hasBase = ownedBases.includes(dest.id) || ownedBases.includes(fromCity.id);
      const baseMult =
        (hasBase ? 1.2 : 1) *
        (isChainBonus ? 1.22 : 1) *
        (isAdr ? 1.28 : 1) *
        (isVip ? 1.38 : 1);
      const rawReward = (dist * tpl.ratePerM + weight * 140 + 2600) * baseMult;
      const capped = capContractPayout(rawReward, rawReward * 0.38);
      const timeLimit = Math.max(70, Math.round(dist / 17.5));

      contracts.push({
        id: `cargo_${fromCityId}_${dest.id}_${Date.now()}_${i}`,
        cargoName: isAdr
          ? 'ADR: Сжиженный пропан и реактивы'
          : isVip
          ? 'VIP-фрахт: Сверхценное оборудование'
          : tpl.name,
        cargoType: tpl.type,
        trailerKind: tpl.trailerKind,
        weightTons: weight,
        fromCityId,
        toCityId: dest.id,
        reward: capped.reward,
        bonusReward: capped.bonusReward,
        bonusTimeLimitSec: timeLimit,
        bonusTimeLeftSec: timeLimit,
        distanceMeters: dist,
        trailerColor: isAdr ? '#f97316' : isVip ? '#a855f7' : tpl.color,
        fragile: tpl.fragile || isVip,
        oversized: tpl.oversized,
        hasEscort: Boolean(tpl.oversized),
        fragileIntegrity: tpl.fragile || isVip ? 100 : undefined,
        requiresAdr: isAdr,
        requiresVip: isVip,
        isChainBonus,
      });
    }
  }
  return contracts;
}

export function generateCupStageCargo(
  fromCityId: string,
  stageIndex: number
): CargoContract {
  const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city' && l.id !== fromCityId);
  const fromCity = WORLD_LOCATIONS.find((l) => l.id === fromCityId) ?? cities[0];
  const dest =
    cities
      .slice()
      .sort(
        (a, b) =>
          Math.hypot(b.x - fromCity.x, b.z - fromCity.z) -
          Math.hypot(a.x - fromCity.x, a.z - fromCity.z)
      )[0] ?? cities[0];

  const dist = Math.round(Math.hypot(dest.x - fromCity.x, dest.z - fromCity.z));
  const capped = capContractPayout(17500, 7500);
  return {
    id: `cup_stage_${stageIndex}_${Date.now()}`,
    cargoName: `🏆 Бриллиантовый кубок · Этап ${stageIndex + 1}/3`,
    cargoType: 'electronics',
    trailerKind: 'curtain',
    weightTons: 17,
    fromCityId,
    toCityId: dest.id,
    reward: capped.reward,
    bonusReward: capped.bonusReward,
    bonusTimeLimitSec: Math.max(85, Math.round(dist / 18.5)),
    bonusTimeLeftSec: Math.max(85, Math.round(dist / 18.5)),
    distanceMeters: dist,
    trailerColor: '#f59e0b',
    isCupStage: true,
  };
}

export function generateShadowCargo(parkingLoc: WorldLocation): CargoContract {
  const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');
  const dest = cities[Math.floor(Math.random() * cities.length)];
  const dist = Math.round(Math.hypot(dest.x - parkingLoc.x, dest.z - parkingLoc.z));
  const capped = capContractPayout(16500, 8500);
  return {
    id: `shadow_${parkingLoc.id}_${Date.now()}`,
    cargoName: 'Спецконтейнер (теневой рейс)',
    cargoType: 'electronics',
    trailerKind: 'curtain',
    weightTons: 16,
    fromCityId: parkingLoc.id,
    toCityId: dest.id,
    reward: capped.reward,
    bonusReward: capped.bonusReward,
    bonusTimeLimitSec: Math.max(65, Math.round(dist / 19.5)),
    bonusTimeLeftSec: Math.max(65, Math.round(dist / 19.5)),
    distanceMeters: dist,
    trailerColor: '#18181b',
    isShadow: true,
  };
}

export function generateUrgentCbCargo(
  playerX: number,
  playerZ: number,
  vehicleClass: VehicleClass = 'truck'
): CargoContract {
  const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');
  const dest = cities[Math.floor(Math.random() * cities.length)];
  const dist = Math.max(950, Math.round(Math.hypot(dest.x - playerX, dest.z - playerZ)));
  if (vehicleClass === 'car') {
    const capped = capContractPayout(9500, 5500);
    return {
      id: `urgent_cb_car_${Date.now()}`,
      cargoName: '⚡ Срочный VIP-пакет (по рации)',
      cargoType: 'parcel',
      weightTons: 0.3,
      fromCityId: 'radio_dispatch',
      toCityId: dest.id,
      reward: capped.reward,
      bonusReward: capped.bonusReward,
      bonusTimeLimitSec: Math.max(55, Math.round(dist / 26)),
      bonusTimeLeftSec: Math.max(55, Math.round(dist / 26)),
      distanceMeters: dist,
      trailerColor: '#38bdf8',
      isUrgentCb: true,
      isCarExpress: true,
    };
  }
  const capped = capContractPayout(17000, 8000);
  return {
    id: `urgent_cb_${Date.now()}`,
    cargoName: '⚡ Срочная турбина (перехват по рации)',
    cargoType: 'machinery',
    trailerKind: 'lowboy',
    weightTons: 18,
    fromCityId: 'radio_dispatch',
    toCityId: dest.id,
    reward: capped.reward,
    bonusReward: capped.bonusReward,
    bonusTimeLimitSec: Math.max(70, Math.round(dist / 18)),
    bonusTimeLeftSec: Math.max(70, Math.round(dist / 18)),
    distanceMeters: dist,
    trailerColor: '#0284c7',
    isUrgentCb: true,
    oversized: true,
    hasEscort: true,
  };
}

export interface CbSpeakerProfile {
  name: string;
  company: string;
  pitch: number; // strictly deep Russian male voice (0.68..0.82)
  rate: number;
  voiceIndex: number;
}

export const CB_SPEAKERS: CbSpeakerProfile[] = [
  { name: 'Иван «Карпат»', company: 'ТК «Карпат-Экспресс»', pitch: 0.72, rate: 0.99, voiceIndex: 0 },
  { name: 'Дмитрий «Днепр»', company: 'Транс-Днепр Логистик', pitch: 0.78, rate: 1.02, voiceIndex: 1 },
  { name: 'Олег «Подол»', company: 'Винница-Транс', pitch: 0.74, rate: 0.97, voiceIndex: 0 },
  { name: 'Сергей «Одесса»', company: 'Черномор-Карго', pitch: 0.70, rate: 1.03, voiceIndex: 1 },
  { name: 'Максим «Слобода»', company: 'Слобожанщина Транзит', pitch: 0.80, rate: 1.00, voiceIndex: 0 },
];

export interface CbWorldIntel {
  policeLine: string;
  banditLine: string;
  weather: string;
  playerName: string;
  companyName: string;
  activeDestination?: string;
}

export function getLiveTrafficIntelLines(
  policePos: { x: number; z: number } | null,
  banditPos: { x: number; z: number } | null
): { policeLine: string; banditLine: string } {
  const nearestPlace = (x: number, z: number) => {
    let best = WORLD_LOCATIONS[0];
    let bd = Infinity;
    for (const loc of WORLD_LOCATIONS) {
      const d = Math.hypot(loc.x - x, loc.z - z);
      if (d < bd) {
        bd = d;
        best = loc;
      }
    }
    return best.name;
  };

  const dpsSample = DPS_CHECKPOINTS[Math.floor(Math.random() * DPS_CHECKPOINTS.length)];
  const bzSample = BANDIT_ZONES[Math.floor(Math.random() * BANDIT_ZONES.length)];

  const policeLine = policePos
    ? `Внимание всем! Патруль ДПС кружит возле «${nearestPlace(policePos.x, policePos.z)}», работают с радаром!`
    : `${dpsSample.name} — стоит экипаж с камерой, ограничение ${dpsSample.speedLimitKmh} км/ч, сбрасывайте ход!`;

  const banditLine = banditPos
    ? `Мужики, аккуратнее! Братки на чёрном купе замечены у «${nearestPlace(banditPos.x, banditPos.z)}», режут скаты!`
    : `Район «${bzSample.name}» снова неспокойный — бандиты пасут фуры без прикрытия.`;

  return { policeLine, banditLine };
}

export function generateRealCbDialogue(intel: CbWorldIntel): Array<{
  speaker: CbSpeakerProfile;
  text: string;
  kind: 'rival' | 'warning';
}> {
  const s1 = CB_SPEAKERS[Math.floor(Math.random() * CB_SPEAKERS.length)];
  const others = CB_SPEAKERS.filter((s) => s.name !== s1.name);
  const s2 = others[Math.floor(Math.random() * others.length)];
  const dest = intel.activeDestination;

  const scenarios: Array<Array<{ speaker: CbSpeakerProfile; text: string; kind: 'rival' | 'warning' }>> = [
    [
      {
        speaker: s1,
        text: `Ребята на пятнадцатом канале, ${intel.policeLine}`,
        kind: 'warning',
      },
      {
        speaker: s2,
        text: `Принял, ${s1.name.split(' ')[0]}. Спасибо за наводку, пойду в объезд по лесной дороге.`,
        kind: 'rival',
      },
    ],
    [
      {
        speaker: s1,
        text: `${intel.banditLine}`,
        kind: 'warning',
      },
      {
        speaker: s2,
        text: `Кто из «${intel.companyName}» без крыши идёт — держите интервал или договоритесь на базе!`,
        kind: 'rival',
      },
    ],
    [
      {
        speaker: s1,
        text: dest
          ? `Конкуренты уже рвут на ${dest}, на бирже борьба за фрахт идёт вплотную!`
          : `Я уже взял рейс из Полтавы на Киев, кто со мной в паре по трассе М03?`,
        kind: 'rival',
      },
      {
        speaker: s2,
        text: dest
          ? `Не торопись, в ${dest} я первым приду! У меня турбина крутит на полную — попробуй догони.`
          : `Да ты сначала на заправке баки залей, а то встанешь перед самым подъёмом!`,
        kind: 'rival',
      },
    ],
    [
      {
        speaker: s1,
        text:
          intel.weather === 'rain'
            ? `Под Львовом и на Карпатах сильный ливень, тормозной путь длинный — держите дистанцию.`
            : intel.weather === 'winter'
            ? `На перевалах зима и гололёд, фуры буксуют на подъёмах — ставьте зимнюю резину и включайте фары!`
            : intel.weather === 'fog_ice'
            ? `На перевале у Буковеля густой туман и наледь, впереди ремонт дороги — сбавляйте скорость!`
            : `От Одессы до Черноморска и Умани трасса чистая, можно уверенно идти на крейсерской.`,
        kind: 'warning',
      },
      {
        speaker: s2,
        text: `Принял, спасибо за обстановку. Кстати, ${intel.policeLine}`,
        kind: 'warning',
      },
    ],
  ];

  return scenarios[Math.floor(Math.random() * scenarios.length)];
}

export function generateReplyToPlayer(
  playerText: string,
  intel: CbWorldIntel
): { speaker: CbSpeakerProfile; text: string } {
  const lower = playerText.toLowerCase();
  const s = CB_SPEAKERS[Math.floor(Math.random() * CB_SPEAKERS.length)];

  if (lower.includes('дпс') || lower.includes('мент') || lower.includes('полиц') || lower.includes('коп') || lower.includes('пост')) {
    return {
      speaker: s,
      text: `${intel.policeLine} Если что — через меню «Связи» можно оформить зелёный коридор.`,
    };
  }
  if (lower.includes('банд') || lower.includes('рекет') || lower.includes('опас') || lower.includes('брат')) {
    return {
      speaker: s,
      text: `${intel.banditLine} Ночью туда без откупа или быстрой машины лучше не соваться.`,
    };
  }
  if (lower.includes('гонк') || lower.includes('груз') || lower.includes('конкур') || lower.includes('лиценз')) {
    return {
      speaker: s,
      text: `Чтобы получить лицензию найма, нужно прийти ПЕРВЫМ среди всех фур в рейсе! Конкурентов можно притормозить через ДПС или братков.`,
    };
  }
  if (lower.includes('привет') || lower.includes('здаров') || lower.includes('салют') || lower.includes('добр')) {
    return {
      speaker: s,
      text: `Здорово, ${intel.playerName}! На трассе порядок, только ${intel.policeLine}`,
    };
  }
  return {
    speaker: s,
    text: `Принял тебя, ${intel.playerName}! По пятнадцатому каналу передают: ${Math.random() < 0.5 ? intel.policeLine : intel.banditLine}`,
  };
}
