import React, { useCallback, useEffect, useState } from 'react';
import { Check, Hash, Package, ShieldCheck, Snowflake, Wrench, X } from 'lucide-react';
import {
  HiredDriver,
  LeaseState,
  OwnedTrailer,
  PlateRecord,
  TrailerCatalogSpec,
  TruckModelId,
  TruckTuning,
} from '../types/game';
import {
  DEFAULT_PLATE_PRICE_UAH,
  normalizePlateText,
  PLATE_PRESETS,
  SNOW_CHAINS_PRICE_UAH,
  TRAILER_CATALOG,
  TRUCK_CATALOG,
} from '../world/worldData';

interface GarageTuningModalProps {
  isOpen: boolean;
  money: number;
  companyName: string;
  ownedTruckModel: TruckModelId;
  unlockedTrucks: TruckModelId[];
  hiredDrivers: HiredDriver[];
  ownedPlates: string[];
  assignedPlates: Record<string, string>;
  ownedTrailers?: OwnedTrailer[];
  activeTrailerId?: string | null;
  snowChainsOwned?: boolean;
  snowChainsEquipped?: boolean;
  tuning: TruckTuning;
  damage: number;
  lease: LeaseState | null;
  onUpgradePart: (
    part: 'engineLevel' | 'gearboxLevel' | 'suspensionLevel' | 'tiresLevel' | 'tankLevel',
    cost: number,
    nextLevel: number
  ) => void;
  onToggleVisual: (
    key: 'liveryEnabled' | 'bullbar' | 'lightbar' | 'chromeExhaust' | 'spoiler',
    cost: number
  ) => void;
  onChangeCabColor: (color: string) => void;
  onBuyOrSelectTruck: (modelId: TruckModelId, cost: number) => void;
  onLeaseVehicle: (modelId: TruckModelId, downPayment: number, totalPrice: number) => void;
  onRepairTruck: (cost: number) => void;
  onBuyPlate: (plate: string, priceUah: number) => void;
  onAssignPlate: (targetId: string, plate: string) => void;
  onBuySnowChains?: (cost: number) => void;
  onToggleSnowChains?: () => void;
  onBuyTrailer?: (spec: TrailerCatalogSpec) => void;
  onSelectTrailer?: (trailerId: string | null) => void;
  onRepaintTrailer?: (trailerId: string, color: string) => void;
  onRepairTrailer?: (trailerId: string, cost: number) => void;
  onOpenDonateShop: () => void;
  onClose: () => void;
}

const CAB_COLORS = [
  '#2563eb',
  '#d97706',
  '#dc2626',
  '#059669',
  '#0f172a',
  '#e2e8f0',
  '#7c3aed',
  '#be123c',
];

const MiniUaPlate: React.FC<{ text: string }> = ({ text }) => (
  <span className="inline-flex items-stretch rounded border border-slate-500 bg-white text-slate-950 font-mono-num font-extrabold text-[11px] leading-none overflow-hidden shadow-sm shrink-0">
    <span className="w-3 bg-blue-600 flex flex-col justify-end items-center pb-0.5">
      <span className="w-3 h-1 bg-yellow-400" />
    </span>
    <span className="px-1.5 py-1 tracking-wider">{text || '---'}</span>
  </span>
);

export const GarageTuningModal: React.FC<GarageTuningModalProps> = ({
  isOpen,
  money,
  companyName,
  ownedTruckModel,
  unlockedTrucks,
  hiredDrivers,
  ownedPlates,
  assignedPlates,
  ownedTrailers = [],
  activeTrailerId = null,
  snowChainsOwned = false,
  snowChainsEquipped = false,
  tuning,
  damage,
  lease,
  onUpgradePart,
  onToggleVisual,
  onChangeCabColor,
  onBuyOrSelectTruck,
  onLeaseVehicle,
  onRepairTruck,
  onBuyPlate,
  onAssignPlate,
  onBuySnowChains,
  onToggleSnowChains,
  onBuyTrailer,
  onSelectTrailer,
  onRepaintTrailer,
  onRepairTrailer,
  onOpenDonateShop,
  onClose,
}) => {
  const [tab, setTab] = useState<'perf' | 'visual' | 'plates' | 'trailers' | 'trucks'>('perf');
  const [classFilter, setClassFilter] = useState<'truck' | 'car'>('truck');
  const [globalPlates, setGlobalPlates] = useState<PlateRecord[]>([]);
  const [plateInput, setPlateInput] = useState('АА 0001 КІ');
  const [plateError, setPlateError] = useState<string | null>(null);
  const [buyingPlate, setBuyingPlate] = useState(false);

  const loadPlates = useCallback(() => {
    fetch('/api/plates')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.plates)) setGlobalPlates(d.plates);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isOpen && tab === 'plates') {
      loadPlates();
    }
  }, [isOpen, tab, loadPlates]);

  if (!isOpen) return null;

  const spec = TRUCK_CATALOG[ownedTruckModel];
  const isCar = spec.vehicleClass === 'car';
  const currentHp = Math.round(spec.baseHp * (1 + (tuning.engineLevel - 1) * 0.28));
  const currentMaxSpeed = Math.round(spec.maxSpeedKmh * (1 + (tuning.engineLevel - 1) * 0.08));
  const repairCost = Math.round(damage * 45);

  const perfUpgrades: Array<{
    key: 'engineLevel' | 'gearboxLevel' | 'suspensionLevel' | 'tiresLevel' | 'tankLevel';
    title: string;
    desc: string;
    maxLevel: number;
    levelNames: string[];
    costs: number[];
  }> = isCar
    ? [
        {
          key: 'engineLevel',
          title: 'Чип-тюнинг и турбина (Легковой)',
          desc: 'Резкий старт со светофора, прирост л.с. и высокая максималка на трассе',
          maxLevel: 4,
          levelNames: ['Сток', 'Stage 1 (Чип)', 'Stage 2 (Twin-Turbo)', 'Stage 3 (Track)'],
          costs: [0, 3200, 6800, 12500],
        },
        {
          key: 'gearboxLevel',
          title: 'Спорт-трансмиссия (DCT / АКПП)',
          desc: 'Короткие переключения и уверенный разгон после 140 км/ч',
          maxLevel: 3,
          levelNames: ['Стандарт 5-ст', 'Спорт 6-ст', 'Секвентал 8-ст'],
          costs: [0, 2600, 5800],
        },
        {
          key: 'suspensionLevel',
          title: 'Спорт-подвеска и керамические тормоза',
          desc: 'Минимальные крены в поворотах и резкое торможение со 180 км/ч',
          maxLevel: 3,
          levelNames: ['Комфорт', 'Спорт-пружины', 'Трековые койловеры'],
          costs: [0, 2400, 5200],
        },
        {
          key: 'tiresLevel',
          title: 'Спорт-резина и шипы',
          desc: 'Максимальный зацеп на мокром асфальте, в гололёд и на срезках',
          maxLevel: 3,
          levelNames: ['Туринг', 'Michelin Pilot', 'Полуслики / Зима-Шип'],
          costs: [0, 2200, 4800],
        },
        {
          key: 'tankLevel',
          title: 'Увеличенный топливный бак',
          desc: 'Реже заезжаете на АЗС на быстрых перегонах по стране',
          maxLevel: 3,
          levelNames: [`${spec.tankBaseLiters} л`, `${spec.tankBaseLiters + 40} л`, `${spec.tankBaseLiters + 80} л`],
          costs: [0, 1600, 3500],
        },
      ]
    : [
        {
          key: 'engineLevel',
          title: 'Двигатель и турбонаддув',
          desc: 'Увеличивает мощность (л.с.), тягу в гору и максимальную скорость',
          maxLevel: 4,
          levelNames: ['Сток', 'Форсированный', 'Турбо-V8', 'Прототип 700'],
          costs: [0, 3500, 7500, 14000],
        },
        {
          key: 'gearboxLevel',
          title: 'Коробка передач (КПП)',
          desc: 'Быстрый разгон с тяжёлым прицепом и оптимальные обороты',
          maxLevel: 3,
          levelNames: ['5-ступенчатая', '6-ступенчатая', '8-ст. Спортивная'],
          costs: [0, 2800, 6200],
        },
        {
          key: 'suspensionLevel',
          title: 'Тормоза и пневмоподвеска',
          desc: 'Уменьшает тормозной путь с грузом и крен кабины в поворотах',
          maxLevel: 3,
          levelNames: ['Стандарт', 'Усиленная пневмо', 'Гоночная пневмо'],
          costs: [0, 2400, 5200],
        },
        {
          key: 'tiresLevel',
          title: 'Шины и сцепление',
          desc: 'Уверенная управляемость зимой, на грунтовке и на бездорожье',
          maxLevel: 3,
          levelNames: ['Шоссейные', 'Зима / Всесезон', 'Спорт-шип протектор'],
          costs: [0, 2200, 4800],
        },
        {
          key: 'tankLevel',
          title: 'Топливные баки',
          desc: 'Увеличивает запас хода между АЗС на длинных маршрутах',
          maxLevel: 3,
          levelNames: [`${spec.tankBaseLiters} л`, `${spec.tankBaseLiters + 200} л`, `${spec.tankBaseLiters + 400} л`],
          costs: [0, 1800, 3900],
        },
      ];

  const visualAddons: Array<{
    key: 'bullbar' | 'lightbar' | 'chromeExhaust' | 'spoiler' | 'liveryEnabled';
    title: string;
    desc: string;
    cost: number;
  }> = isCar
    ? [
        {
          key: 'bullbar',
          title: 'Карбоновый сплиттер и обвес',
          desc: 'Спортивная нижняя губа и агрессивный передний бампер в 3D',
          cost: 1200,
        },
        {
          key: 'lightbar',
          title: spec.cabStyle === 'suv' ? 'Экспедиционная LED-балка на крышу' : 'LED-ДХО в передний бампер',
          desc: 'Яркие светодиодные огни для ночных перегонов',
          cost: 1400,
        },
        {
          key: 'chromeExhaust',
          title: 'Двойной спорт-выхлоп',
          desc: 'Титановые насадки выхлопа сзади',
          cost: 1300,
        },
        {
          key: 'spoiler',
          title: 'Карбоновый GT-спойлер',
          desc: 'Антикрыло на багажнике для устойчивости на скорости',
          cost: 1100,
        },
        {
          key: 'liveryEnabled',
          title: 'Гоночные двойные полосы',
          desc: 'Фирменные полосы через капот и крышу в цвет вашей компании',
          cost: 800,
        },
      ]
    : [
        {
          key: 'bullbar',
          title: 'Хромированный кенгурятник',
          desc: 'Силовой передний бампер, видимый на тягаче в 3D',
          cost: 1200,
        },
        {
          key: 'lightbar',
          title: 'Верхняя люстра прожекторов',
          desc: '4 мощных прожектора на крыше — усиливает свет фар ночью',
          cost: 1600,
        },
        {
          key: 'chromeExhaust',
          title: 'Двойной хром-выхлоп',
          desc: 'Вертикальные выхлопные трубы позади кабины',
          cost: 1400,
        },
        {
          key: 'spoiler',
          title: 'Аэродинамический спойлер',
          desc: 'Обтекатель на крыше кабины в цвет кузова',
          cost: 1100,
        },
        {
          key: 'liveryEnabled',
          title: 'Фирменная полоса компании',
          desc: 'Окраска бортов в фирменный цвет вашей компании',
          cost: 800,
        },
      ];

  const handleRegisterPlate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlateError(null);
    const cleaned = plateInput.trim().toUpperCase();
    if (cleaned.length < 4 || cleaned.length > 12) {
      setPlateError('Введите номер от 4 до 12 символов (например: АА 7777 КА)');
      return;
    }
    if (money < DEFAULT_PLATE_PRICE_UAH) {
      setPlateError(`Недостаточно средств (нужно ${DEFAULT_PLATE_PRICE_UAH.toLocaleString('ru-RU')} ₴)`);
      return;
    }
    const norm = normalizePlateText(cleaned);
    if (ownedPlates.some((p) => normalizePlateText(p) === norm)) {
      setPlateError('Этот номер уже куплен вашей компанией!');
      return;
    }

    setBuyingPlate(true);
    try {
      const res = await fetch('/api/plates/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plate: cleaned, ownerCompany: companyName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlateError(data.error || 'Этот госномер уже занят другим игроком!');
        setBuyingPlate(false);
        return;
      }
      onBuyPlate(data.record?.plate || cleaned, DEFAULT_PLATE_PRICE_UAH);
      loadPlates();
      setPlateError(null);
    } catch {
      setPlateError('Нет связи с сервером реестра номеров');
    } finally {
      setBuyingPlate(false);
    }
  };

  const assignTargets: Array<{ id: string; label: string }> = [
    ...unlockedTrucks.map((tid) => ({
      id: tid,
      label: `${TRUCK_CATALOG[tid].vehicleClass === 'car' ? 'Авто' : 'Ваш тягач'}: ${TRUCK_CATALOG[tid].name}`,
    })),
    ...ownedTrailers.map((tr) => ({
      id: tr.id,
      label: `Полуприцеп: ${tr.name}`,
    })),
    ...hiredDrivers.map((drv) => ({
      id: drv.id,
      label: `Наёмник ${drv.name} (${TRUCK_CATALOG[drv.truckModel].name})`,
    })),
  ];

  const normalizedInput = normalizePlateText(plateInput).replace(/\s+/g, '');
  const takenEntry = globalPlates.find(
    (p) =>
      normalizePlateText(p.plate).replace(/\s+/g, '') === normalizedInput &&
      p.ownerCompany.toLowerCase() !== companyName.toLowerCase()
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[#101620] border border-slate-700/80 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <Wrench className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white truncate">
                {isCar ? 'Автосервис · Тюнинг легкового авто' : 'СТО · Тюнинг и Автосалон'}
              </h2>
              <p className="text-xs text-slate-400 font-mono-num truncate">
                {spec.name} · {currentHp} л.с. · {currentMaxSpeed} км/ч · Баланс:{' '}
                {money.toLocaleString('ru-RU')} ₴
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {damage > 0 && (
              <button
                onClick={() => onRepairTruck(repairCost)}
                disabled={money < repairCost}
                className="min-h-[44px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                Ремонт ({damage}%) · {repairCost.toLocaleString('ru-RU')} ₴
              </button>
            )}
            <button
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-5 py-2.5 bg-[#0c1119] border-b border-slate-800 overflow-x-auto">
          <button
            onClick={() => setTab('perf')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'perf' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Агрегаты и физика
          </button>
          <button
            onClick={() => setTab('visual')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'visual' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            {isCar ? 'Стайлинг авто' : 'Обвес и покраска'}
          </button>
          <button
            onClick={() => setTab('plates')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              tab === 'plates' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Hash className="w-4 h-4" />
            <span>Госномера ({ownedPlates.length})</span>
          </button>
          <button
            onClick={() => setTab('trailers')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              tab === 'trailers' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Прицепы ({ownedTrailers.length})</span>
          </button>
          <button
            onClick={() => setTab('trucks')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'trucks' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Автосалон (Тягачи и Легковые)
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {tab === 'perf' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {perfUpgrades.map((u) => {
                const lvl = tuning[u.key];
                const isMax = lvl >= u.maxLevel;
                const nextCost = isMax ? 0 : u.costs[lvl];
                const canAfford = money >= nextCost;

                return (
                  <div
                    key={u.key}
                    className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-white">{u.title}</h3>
                        <span className="font-mono-num text-xs text-amber-400">
                          Ур. {lvl}/{u.maxLevel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{u.desc}</p>
                      <div className="mt-2.5 text-xs text-slate-200 font-medium">
                        Установлено: {u.levelNames[lvl - 1]}
                      </div>
                    </div>

                    <button
                      disabled={isMax || !canAfford}
                      onClick={() => onUpgradePart(u.key, nextCost, lvl + 1)}
                      className={`min-h-[44px] w-full rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        isMax
                          ? 'bg-slate-800 text-emerald-400 cursor-default'
                          : canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isMax
                        ? 'Максимальный уровень'
                        : `Улучшить до «${u.levelNames[lvl]}» · ${nextCost.toLocaleString('ru-RU')} ₴`}
                    </button>
                  </div>
                );
              })}

              {/* Winter Snow Chains Card */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/40 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-cyan-300 flex items-center gap-1.5">
                      <Snowflake className="w-4 h-4" />
                      <span>Цепи противоскольжения (Зима)</span>
                    </h3>
                    <span className="font-mono-num text-xs text-cyan-400">
                      {snowChainsOwned ? (snowChainsEquipped ? 'Надеты' : 'В багажнике') : 'Не куплены'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Повышают сцепление на зимних перевалах, в снег и гололёд до 92% без заносов.
                  </p>
                </div>

                {snowChainsOwned ? (
                  <button
                    type="button"
                    onClick={() => onToggleSnowChains?.()}
                    className={`min-h-[44px] w-full rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      snowChainsEquipped
                        ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                        : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40'
                    }`}
                  >
                    {snowChainsEquipped ? 'Снять цепи с колёс' : 'Надеть зимние цепи на колёса'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={money < SNOW_CHAINS_PRICE_UAH}
                    onClick={() => onBuySnowChains?.(SNOW_CHAINS_PRICE_UAH)}
                    className="min-h-[44px] w-full rounded-lg text-xs font-bold bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 transition-colors cursor-pointer"
                  >
                    Купить комплект цепей · {SNOW_CHAINS_PRICE_UAH.toLocaleString('ru-RU')} ₴
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === 'visual' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-sm font-bold text-white mb-3">
                  {isCar ? 'Цвет кузова (бесплатно)' : 'Покраска кабины (бесплатно)'}
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {CAB_COLORS.map((hex) => (
                    <button
                      key={hex}
                      onClick={() => onChangeCabColor(hex)}
                      className={`w-11 h-11 rounded-xl border-2 transition-transform cursor-pointer ${
                        tuning.cabColor === hex ? 'border-white scale-105' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Цвет ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {visualAddons.map((addon) => {
                  const installed = tuning[addon.key];
                  const canAfford = money >= addon.cost;
                  return (
                    <div
                      key={addon.key}
                      className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <h3 className="text-sm font-bold text-white">{addon.title}</h3>
                        <p className="mt-1 text-xs text-slate-400">{addon.desc}</p>
                      </div>
                      <button
                        onClick={() => onToggleVisual(addon.key, installed ? 0 : addon.cost)}
                        disabled={!installed && !canAfford}
                        className={`min-h-[44px] w-full rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          installed
                            ? 'bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30'
                            : canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {installed ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Установлено (нажмите, чтобы снять)</span>
                          </>
                        ) : (
                          <span>Установить · {addon.cost.toLocaleString('ru-RU')} ₴</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'plates' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-900/90 border border-amber-500/40 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-amber-400" />
                      <span>Уникальные госномера автопарка</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Номер закрепляется за вашей компанией в общем реестре — другой игрок в онлайне такой же поставить не сможет!
                    </p>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-amber-400">
                    Цена: {DEFAULT_PLATE_PRICE_UAH.toLocaleString('ru-RU')} ₴
                  </span>
                </div>

                <form onSubmit={handleRegisterPlate} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="flex items-center gap-2 flex-1">
                    <MiniUaPlate text={plateInput.trim().toUpperCase()} />
                    <input
                      type="text"
                      maxLength={12}
                      value={plateInput}
                      onChange={(e) => {
                        setPlateInput(e.target.value.toUpperCase());
                        setPlateError(null);
                      }}
                      placeholder="Например: КА 7777 КМ"
                      className="flex-1 h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono-num font-bold tracking-wider uppercase"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={buyingPlate || Boolean(takenEntry) || money < DEFAULT_PLATE_PRICE_UAH}
                    className="min-h-[44px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                  >
                    {buyingPlate
                      ? 'Регистрация...'
                      : `Купить номер (${DEFAULT_PLATE_PRICE_UAH.toLocaleString('ru-RU')} ₴)`}
                  </button>
                </form>

                {takenEntry && (
                  <div className="text-xs font-semibold text-rose-400">
                    Этот номер уже занят компанией «{takenEntry.ownerCompany}»! Выберите другой.
                  </div>
                )}
                {plateError && <div className="text-xs font-semibold text-rose-400">{plateError}</div>}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {PLATE_PRESETS.map((preset) => {
                    const norm = normalizePlateText(preset).replace(/\s+/g, '');
                    const taken = globalPlates.some(
                      (p) =>
                        normalizePlateText(p.plate).replace(/\s+/g, '') === norm &&
                        p.ownerCompany.toLowerCase() !== companyName.toLowerCase()
                    );
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setPlateInput(preset)}
                        className={`px-2.5 py-1 rounded-lg border font-mono-num text-xs font-bold cursor-pointer ${
                          taken
                            ? 'bg-rose-950/50 border-rose-500/40 text-rose-400 line-through'
                            : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-amber-400'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              {ownedPlates.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2.5">
                  <div className="text-sm font-bold text-white">
                    Ваши купленные госномера (быстрая установка)
                  </div>
                  <div className="space-y-2">
                    {ownedPlates.map((p) => {
                      const assignedTo = Object.entries(assignedPlates).find(([, val]) => val === p)?.[0];
                      const assignedLabel = assignTargets.find((t) => t.id === assignedTo)?.label;
                      return (
                        <div
                          key={p}
                          className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5">
                            <MiniUaPlate text={p} />
                            <span className="text-xs text-slate-400">
                              {assignedLabel ? `Установлен: ${assignedLabel}` : 'Свободный номер'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onAssignPlate(ownedTruckModel, p)}
                              className="min-h-[32px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                            >
                              На текущий тягач
                            </button>
                            {activeTrailerId && (
                              <button
                                type="button"
                                onClick={() => onAssignPlate(activeTrailerId, p)}
                                className="min-h-[32px] px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                              >
                                На активный прицеп
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Assign Owned Plates to Vehicles / Trailers / Hired Drivers */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="text-sm font-bold text-white">
                  Выбор авто, прицепа или тягача для установки купленных номеров
                </div>
                {ownedPlates.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    У вас пока нет зарегистрированных номеров. Купите первый номер выше, чтобы установить его на свой тягач, полуприцеп, легковое авто или фуру наёмника!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {assignTargets.map((target) => {
                      const currentPlate = assignedPlates[target.id] ?? '';
                      return (
                        <div
                          key={target.id}
                          className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {currentPlate && <MiniUaPlate text={currentPlate} />}
                            <span className="text-xs font-semibold text-white truncate">{target.label}</span>
                          </div>
                          <select
                            value={currentPlate}
                            onChange={(e) => onAssignPlate(target.id, e.target.value)}
                            className="h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-num font-bold text-amber-300"
                          >
                            <option value="">Без номера</option>
                            {ownedPlates.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'trailers' && (
            <div className="space-y-4">
              {ownedTrailers.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-900/90 border border-emerald-500/40 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h3 className="text-sm font-bold text-white">Ваш собственный парк полуприцепов</h3>
                      <p className="text-xs text-slate-400">
                        Свой полуприцеп окрашивается в ваш цвет, носит ваши госномера и даёт бонус к каждому фрахту.
                      </p>
                    </div>
                    {activeTrailerId && onSelectTrailer && (
                      <button
                        type="button"
                        onClick={() => onSelectTrailer(null)}
                        className="min-h-[34px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
                      >
                        Снять свой прицеп (использовать биржевые)
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {ownedTrailers.map((tr) => {
                      const isEquipped = activeTrailerId === tr.id;
                      const trPlate = assignedPlates[tr.id] ?? tr.plate ?? '';
                      const repairFee = Math.max(300, Math.round(tr.damage * 35));
                      return (
                        <div
                          key={tr.id}
                          className={`p-3.5 rounded-xl border space-y-2.5 ${
                            isEquipped
                              ? 'bg-emerald-500/10 border-emerald-400'
                              : 'bg-slate-950/90 border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-white">{tr.name}</span>
                            {trPlate && <MiniUaPlate text={trPlate} />}
                          </div>

                          <div className="flex items-center justify-between text-xs text-slate-400">
                            <span>Износ: {Math.round(tr.damage)}%</span>
                            {tr.damage > 0 && onRepairTrailer && (
                              <button
                                type="button"
                                disabled={money < repairFee}
                                onClick={() => onRepairTrailer(tr.id, repairFee)}
                                className="px-2 py-1 rounded bg-emerald-600/30 hover:bg-emerald-600/50 disabled:opacity-40 text-emerald-300 font-bold cursor-pointer"
                              >
                                Починить ({repairFee.toLocaleString('ru-RU')} ₴)
                              </button>
                            )}
                          </div>

                          {onRepaintTrailer && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {CAB_COLORS.slice(0, 6).map((hex) => (
                                <button
                                  key={hex}
                                  type="button"
                                  onClick={() => onRepaintTrailer(tr.id, hex)}
                                  className={`w-6 h-6 rounded-md border cursor-pointer ${
                                    tr.color === hex ? 'border-white scale-110' : 'border-slate-700'
                                  }`}
                                  style={{ backgroundColor: hex }}
                                  aria-label={`Цвет прицепа ${hex}`}
                                />
                              ))}
                            </div>
                          )}

                          {ownedPlates.length > 0 && (
                            <select
                              value={trPlate}
                              onChange={(e) => onAssignPlate(tr.id, e.target.value)}
                              className="w-full h-8 px-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-num text-amber-300"
                            >
                              <option value="">Номер прицепа: без номера</option>
                              {ownedPlates.map((p) => (
                                <option key={p} value={p}>
                                  Номер: {p}
                                </option>
                              ))}
                            </select>
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectTrailer?.(isEquipped ? null : tr.id)}
                            className={`min-h-[38px] w-full rounded-lg text-xs font-bold cursor-pointer ${
                              isEquipped
                                ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40'
                                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            }`}
                          >
                            {isEquipped ? 'Активный полуприцеп (нажмите чтобы снять)' : 'Выбрать в работу'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {TRAILER_CATALOG.map((specItem) => {
                  const canAfford = money >= specItem.priceUah;
                  return (
                    <div
                      key={specItem.kind}
                      className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-white">{specItem.name}</h3>
                          <span className="text-xs font-mono-num text-emerald-400 font-bold">
                            +{specItem.bonusPercent}% фрахта
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{specItem.subtitle}</p>
                        <div className="mt-2 text-xs font-mono-num text-slate-300">
                          Грузоподъёмность: до {specItem.capacityTons} т
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyTrailer?.(specItem)}
                        className={`min-h-[42px] w-full rounded-lg text-xs font-bold cursor-pointer ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Купить полуприцеп · {specItem.priceUah.toLocaleString('ru-RU')} ₴
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'trucks' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setClassFilter('truck')}
                    className={`min-h-[38px] px-4 rounded-lg text-xs font-bold border cursor-pointer ${
                      classFilter === 'truck'
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    Тягачи (
                    {
                      (Object.keys(TRUCK_CATALOG) as TruckModelId[]).filter(
                        (id) => TRUCK_CATALOG[id].vehicleClass === 'truck'
                      ).length
                    }{' '}
                    моделей)
                  </button>
                  <button
                    onClick={() => setClassFilter('car')}
                    className={`min-h-[38px] px-4 rounded-lg text-xs font-bold border cursor-pointer ${
                      classFilter === 'car'
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    Легковые авто (
                    {
                      (Object.keys(TRUCK_CATALOG) as TruckModelId[]).filter(
                        (id) => TRUCK_CATALOG[id].vehicleClass === 'car'
                      ).length
                    }{' '}
                    модели)
                  </button>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-emerald-300 font-semibold">
                    В гараже: {unlockedTrucks.length} ед.
                  </span>
                </div>

                {lease && (
                  <div className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/50 text-xs font-mono-num text-amber-300">
                    Активный лизинг ({TRUCK_CATALOG[lease.modelId].name}): долг{' '}
                    {lease.remainingDebtUah.toLocaleString('ru-RU')} ₴
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {(Object.keys(TRUCK_CATALOG) as TruckModelId[])
                  .filter((id) => TRUCK_CATALOG[id].vehicleClass === classFilter)
                  .map((id) => {
                    const item = TRUCK_CATALOG[id];
                    const isUnlocked = unlockedTrucks.includes(id);
                    const isActive = ownedTruckModel === id;
                    const isDonateOnly = Boolean(item.donatePriceUsd && !isUnlocked);
                    const canAfford = money >= item.price;
                    const downPayment = Math.round(item.price * 0.25);
                    const canAffordLease = Boolean(
                      item.canLease && !isUnlocked && !lease && money >= downPayment
                    );

                    const bodyLabel =
                      item.cabStyle === 'longnose'
                        ? 'Капотный'
                        : item.cabStyle === 'cabover'
                        ? 'Бескапотный'
                        : item.cabStyle === 'suv'
                        ? 'Внедорожник'
                        : item.cabStyle === 'coupe'
                        ? 'Спорт-седан'
                        : 'Седан';

                    return (
                      <div
                        key={id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                          isActive
                            ? 'bg-amber-500/10 border-amber-400'
                            : isDonateOnly
                            ? 'bg-amber-500/5 border-amber-500/40'
                            : 'bg-slate-900/90 border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-white">{item.name}</h3>
                            <span className="text-xs text-slate-400">{bodyLabel}</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">{item.subtitle}</p>
                          <div className="mt-3 flex items-center gap-3 text-xs font-mono-num text-slate-300">
                            <span>{item.baseHp} л.с.</span>
                            <span>·</span>
                            <span>{item.maxSpeedKmh} км/ч</span>
                            <span>·</span>
                            <span>Бак {item.tankBaseLiters} л</span>
                          </div>
                        </div>

                        {isDonateOnly ? (
                          <button
                            onClick={() => {
                              onClose();
                              onOpenDonateShop();
                            }}
                            className="min-h-[44px] w-full rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors cursor-pointer"
                          >
                            Донат-Магазин (${item.donatePriceUsd?.toFixed(2)})
                          </button>
                        ) : (
                          <div className="space-y-2">
                            <button
                              disabled={isActive || (!isUnlocked && !canAfford)}
                              onClick={() => onBuyOrSelectTruck(id, isUnlocked ? 0 : item.price)}
                              className={`min-h-[44px] w-full rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                                  : isUnlocked
                                  ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                  : canAfford
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {isActive
                                ? 'Выбран сейчас'
                                : isUnlocked
                                ? item.vehicleClass === 'car'
                                  ? 'Сесть за руль авто'
                                  : 'Пересесть на этот тягач'
                                : `Купить за ${item.price.toLocaleString('ru-RU')} ₴`}
                            </button>

                            {!isUnlocked && item.canLease && (
                              <button
                                disabled={!canAffordLease}
                                onClick={() => onLeaseVehicle(id, downPayment, item.price)}
                                className={`min-h-[38px] w-full rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                  canAffordLease
                                    ? 'bg-slate-800 hover:bg-slate-700 border-amber-500/50 text-amber-300'
                                    : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
                                }`}
                              >
                                {lease
                                  ? 'Погасите текущий лизинг'
                                  : `Взять в лизинг (взнос 25%: ${downPayment.toLocaleString('ru-RU')} ₴)`}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
