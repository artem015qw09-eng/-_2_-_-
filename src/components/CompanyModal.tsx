import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Building2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Compass,
  RefreshCw,
  Shield,
  ShieldAlert,
  Star,
  Trophy,
  Truck,
  Warehouse,
  X,
} from 'lucide-react';
import {
  CargoType,
  CompanyState,
  EmblemId,
  HiredDriver,
  LeaderboardEntry,
  LeaseState,
  SaveGameData,
  TruckModelId,
} from '../types/game';
import {
  ACHIEVEMENT_DEFS,
  ADR_LICENSE_PRICE_UAH,
  AI_COMPETITOR_COMPANIES,
  CAREER_RANKS,
  getCareerRank,
  TRUCK_CATALOG,
  VIP_LICENSE_PRICE_UAH,
  WORLD_LOCATIONS,
} from '../world/worldData';

interface CompanyModalProps {
  isOpen: boolean;
  isOnboarding: boolean;
  company: CompanyState;
  money: number;
  lease: LeaseState | null;
  ownedTruckModel: TruckModelId;
  unlockedTrucks: TruckModelId[];
  hiredDrivers: HiredDriver[];
  policeImmunitySec: number;
  banditImmunitySec: number;
  hasActiveRace: boolean;
  cloudSaveCode?: string;
  onSaveCompany: (updated: CompanyState) => void;
  onBuyBase: (cityId: string, price: number) => void;
  onBuyLicense?: (kind: 'adr' | 'vip', price: number) => void;
  onAssignDriverRoute: (driverId: string, destCityId: string | null) => void;
  onAssignDriverTruck: (driverId: string, truckModel: TruckModelId) => void;
  onAssignDriverCargo?: (driverId: string, cargoType: CargoType | 'any') => void;
  onRestDriver?: (driverId: string) => void;
  onRepairDriverTruck?: (driverId: string, cost: number) => void;
  onMakePoliceDeal: (action: 'immunity' | 'sabotage_rival') => void;
  onMakeBanditDeal: (action: 'immunity' | 'sabotage_rival') => void;
  onCloudSave?: (code: string) => Promise<{ ok: boolean; message: string }>;
  onCloudLoad?: (code: string) => Promise<{ ok: boolean; message: string; payload?: SaveGameData }>;
  onSaveGame?: () => void;
  onResetGame?: () => void;
  onClose: () => void;
}

const COMPANY_COLORS = [
  { name: 'Янтарный', primary: '#f59e0b', accent: '#1e293b' },
  { name: 'Магистральный', primary: '#2563eb', accent: '#f8fafc' },
  { name: 'Алый', primary: '#dc2626', accent: '#fde047' },
  { name: 'Изумрудный', primary: '#059669', accent: '#f8fafc' },
  { name: 'Сталь', primary: '#475569', accent: '#38bdf8' },
  { name: 'Бордо', primary: '#9f1239', accent: '#f59e0b' },
];

const EMBLEMS: Array<{ id: EmblemId; label: string; Icon: React.FC<{ className?: string }> }> = [
  { id: 'eagle', label: 'Орёл', Icon: Compass },
  { id: 'wheel', label: 'Колесо', Icon: Truck },
  { id: 'star', label: 'Звезда', Icon: Star },
  { id: 'bear', label: 'Север', Icon: Building2 },
  { id: 'shield', label: 'Щит', Icon: Shield },
];

export const CompanyModal: React.FC<CompanyModalProps> = ({
  isOpen,
  isOnboarding,
  company,
  money,
  lease,
  ownedTruckModel,
  unlockedTrucks,
  hiredDrivers,
  policeImmunitySec,
  banditImmunitySec,
  hasActiveRace,
  cloudSaveCode = '',
  onSaveCompany,
  onBuyBase,
  onBuyLicense,
  onAssignDriverRoute,
  onAssignDriverTruck,
  onAssignDriverCargo,
  onRestDriver,
  onRepairDriverTruck,
  onMakePoliceDeal,
  onMakeBanditDeal,
  onCloudSave,
  onCloudLoad,
  onSaveGame,
  onResetGame,
  onClose,
}) => {
  const [name, setName] = useState(company.name || 'ДнепрТранс');
  const [emblemId, setEmblemId] = useState<EmblemId>(company.emblemId || 'shield');
  const [primaryColor, setPrimaryColor] = useState(company.primaryColor || '#f59e0b');
  const [accentColor, setAccentColor] = useState(company.accentColor || '#1e293b');
  const [tab, setTab] = useState<
    'overview' | 'drivers' | 'career' | 'deals' | 'bases' | 'leaderboard' | 'cloud' | 'settings'
  >(isOnboarding ? 'settings' : 'overview');
  const [lbMode, setLbMode] = useState<'all' | 'season'>('all');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingLb, setLoadingLb] = useState(false);
  const [cloudInput, setCloudInput] = useState(
    cloudSaveCode || `TK-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
  );
  const [cloudStatus, setCloudStatus] = useState<string | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);

  useEffect(() => {
    setName(company.name || 'ДнепрТранс');
    setEmblemId(company.emblemId || 'shield');
    setPrimaryColor(company.primaryColor || '#f59e0b');
    setAccentColor(company.accentColor || '#1e293b');
    if (cloudSaveCode) setCloudInput(cloudSaveCode);
  }, [isOpen, company, cloudSaveCode]);

  const loadLeaderboard = useCallback(() => {
    setLoadingLb(true);
    fetch('/api/leaderboard')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.entries)) setLeaderboard(d.entries);
      })
      .catch(() => {})
      .finally(() => setLoadingLb(false));
  }, []);

  useEffect(() => {
    if (isOpen && tab === 'leaderboard') {
      loadLeaderboard();
    }
  }, [isOpen, tab, loadLeaderboard]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'ДнепрТранс';
    onSaveCompany({
      ...company,
      created: true,
      name: cleanName,
      emblemId,
      primaryColor,
      accentColor,
    });
    if (isOnboarding) {
      onClose();
    } else {
      setTab('overview');
    }
  };

  const ActiveEmblem = EMBLEMS.find((e) => e.id === emblemId)?.Icon ?? Shield;
  const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#101620] border border-slate-700/80 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
              style={{ backgroundColor: primaryColor }}
            >
              <ActiveEmblem className="w-6 h-6 text-slate-950" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white tracking-wide truncate">
                {isOnboarding ? 'Создание транспортной компании' : company.name}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {isOnboarding
                  ? 'Задайте название, эмблему и фирменную ливрею вашего автопарка'
                  : `День ${company.foundedDay} · Баланс: ${money.toLocaleString('ru-RU')} ₴ · Водителей: ${hiredDrivers.length} · Автобаз: ${company.ownedBases.length}`}
              </p>
            </div>
          </div>

          {!isOnboarding && (
            <button
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {!isOnboarding && (
          <div className="flex items-center gap-1 px-5 py-2.5 bg-[#0c1119] border-b border-slate-800 overflow-x-auto">
            <button
              onClick={() => setTab('overview')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'overview' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Сводка
            </button>
            <button
              onClick={() => setTab('drivers')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'drivers' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Штат ({hiredDrivers.length})
            </button>
            <button
              onClick={() => setTab('career')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'career' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Карьера и ADR
            </button>
            <button
              onClick={() => setTab('deals')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'deals' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Связи (ДПС/Братки)
            </button>
            <button
              onClick={() => setTab('bases')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'bases' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Автобазы ({company.ownedBases.length})
            </button>
            <button
              onClick={() => setTab('leaderboard')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'leaderboard' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Лидеры
            </button>
            <button
              onClick={() => setTab('cloud')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                tab === 'cloud' ? 'bg-sky-500 text-slate-950' : 'text-sky-300 hover:bg-slate-800'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Облако</span>
            </button>
            <button
              onClick={() => setTab('settings')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'settings' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Ливрея
            </button>
          </div>
        )}

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {tab === 'overview' && !isOnboarding && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Капитал</div>
                  <div className="mt-1 font-mono-num text-lg font-bold text-amber-400">
                    {money.toLocaleString('ru-RU')} ₴
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Общая выручка</div>
                  <div className="mt-1 font-mono-num text-lg font-bold text-emerald-400">
                    {company.totalRevenue.toLocaleString('ru-RU')} ₴
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Рейсов</div>
                  <div className="mt-1 font-mono-num text-lg font-bold text-white">
                    {company.totalDeliveries}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Автопарк</div>
                  <div className="mt-1 font-mono-num text-lg font-bold text-sky-400">
                    {1 + hiredDrivers.length} тяг.
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="text-xs text-slate-300">Лицензия найма</div>
                  <span
                    className={`text-xs font-bold ${
                      company.driverLicenseUnlocked ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {company.driverLicenseUnlocked ? 'Получена' : 'Придите 1-м в гонке'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="text-xs text-slate-300">Выплачено зарплат</div>
                  <span className="text-xs font-bold text-rose-400 font-mono-num">
                    -{company.totalSalariesPaid.toLocaleString('ru-RU')} ₴
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="text-xs text-slate-300">Кубок Украины</div>
                  <span className="text-xs font-bold text-sky-400 font-mono-num">
                    {company.diamondCupWins} / 3 этапов
                  </span>
                </div>
              </div>

              {lease && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/50 flex items-center justify-between text-xs">
                  <span className="text-amber-200 font-semibold">
                    Лизинг авто ({TRUCK_CATALOG[lease.modelId].name}) · удержание {lease.repayRatePercent}% с фрахта
                  </span>
                  <span className="font-mono-num font-bold text-amber-400">
                    Остаток долга: {lease.remainingDebtUah.toLocaleString('ru-RU')} ₴
                  </span>
                </div>
              )}

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="text-sm font-semibold text-white">Ваш флагманский тягач</div>
                <div className="text-sm text-slate-300">
                  {TRUCK_CATALOG[ownedTruckModel].name} · {TRUCK_CATALOG[ownedTruckModel].baseHp} л.с.
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Придите ПЕРВЫМ в грузовом рейсе среди фур, чтобы открыть лицензию найма водителей на стоянках. VIP-водители из Донат-магазина $ работают без лицензии, но требуют повышенной зарплаты.
                </p>
              </div>
            </>
          )}

          {tab === 'drivers' && !isOnboarding && (
            <div className="space-y-3">
              {hiredDrivers.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-900/70 border border-slate-800 text-center space-y-2">
                  <div className="text-base font-semibold text-slate-200">
                    У вас пока нет нанятых водителей
                  </div>
                  <p className="text-sm text-slate-400">
                    Заезжайте на стоянки («Житомир-М06», «Умань-М05», «Яремче (Карпаты)», «Запорожье-Степь»), чтобы нанять водителей.
                  </p>
                </div>
              ) : (
                hiredDrivers.map((drv) => {
                  const fromName = cities.find((l) => l.id === drv.fromCityId)?.name ?? 'Старт';
                  const toName = cities.find((l) => l.id === drv.toCityId)?.name ?? '—';
                  const fleetTrucks = unlockedTrucks.filter(
                    (id) => TRUCK_CATALOG[id].vehicleClass === 'truck'
                  );
                  const stamina = Math.max(0, Math.round(100 - (drv.fatigue ?? 0)));
                  const truckHp = Math.max(0, Math.round(100 - (drv.truckDamage ?? 0)));
                  const drvRepairCost = Math.max(400, Math.round((drv.truckDamage ?? 0) * 28));

                  return (
                    <div
                      key={drv.id}
                      className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-white">{drv.name}</span>
                          {drv.isVip && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-bold text-amber-300">
                              VIP
                            </span>
                          )}
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              drv.status === 'resting'
                                ? 'bg-sky-500/20 border border-sky-400/40 text-sky-300'
                                : 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                            }`}
                          >
                            {drv.status === 'resting' ? 'Отдых' : 'В рейсе'}
                          </span>
                          <span className="text-xs text-amber-400">★{drv.experience}</span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs text-slate-400">
                            {TRUCK_CATALOG[drv.truckModel].name}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300">
                          Текущий рейс: {fromName} → {toName} · {drv.cargoName}
                        </div>
                        <div className="text-[11px] text-rose-300 font-mono-num">
                          Оплата: {drv.salaryPercent}% сразу за рейс +{' '}
                          {drv.shiftSalaryUah.toLocaleString('ru-RU')} ₴ (каждый 2-й день в 09:00) ·
                          выплачено {drv.salariesPaidTotal.toLocaleString('ru-RU')} ₴
                        </div>

                        {/* Driver Stamina & Truck Condition Bars */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px] font-mono-num">
                              <span className="text-slate-400">Бодрость водителя</span>
                              <span className={stamina < 25 ? 'text-rose-400 font-bold' : 'text-sky-300'}>
                                {stamina}%
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full ${stamina < 25 ? 'bg-rose-500' : 'bg-sky-400'}`}
                                style={{ width: `${stamina}%` }}
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px] font-mono-num">
                              <span className="text-slate-400">Состояние фуры</span>
                              <span className={truckHp < 30 ? 'text-rose-400 font-bold' : 'text-emerald-300'}>
                                {truckHp}%
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full ${truckHp < 30 ? 'bg-rose-500' : 'bg-emerald-400'}`}
                                style={{ width: `${truckHp}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1.5">
                          <span className="text-xs text-slate-400">Маршрут:</span>
                          <select
                            value={drv.assignedDestCityId || ''}
                            onChange={(e) =>
                              onAssignDriverRoute(drv.id, e.target.value || null)
                            }
                            className="h-8 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          >
                            <option value="">Автовыбор диспетчера</option>
                            {cities.map((c) => (
                              <option key={c.id} value={c.id}>
                                г. {c.name}
                              </option>
                            ))}
                          </select>

                          <span className="text-xs text-slate-400">Тягач:</span>
                          <select
                            value={drv.truckModel}
                            onChange={(e) =>
                              onAssignDriverTruck(drv.id, e.target.value as TruckModelId)
                            }
                            className="h-8 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          >
                            {(fleetTrucks.includes(drv.truckModel)
                              ? fleetTrucks
                              : [drv.truckModel, ...fleetTrucks]
                            ).map((tid) => (
                              <option key={tid} value={tid}>
                                {TRUCK_CATALOG[tid].name}
                              </option>
                            ))}
                          </select>

                          <span className="text-xs text-slate-400">Груз (+15%):</span>
                          <select
                            value={drv.preferredCargoType || 'any'}
                            onChange={(e) =>
                              onAssignDriverCargo?.(drv.id, e.target.value as CargoType | 'any')
                            }
                            className="h-8 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          >
                            <option value="any">Любой груз</option>
                            <option value="food">Продукты</option>
                            <option value="fuel">Топливо</option>
                            <option value="machinery">Спецтехника</option>
                            <option value="electronics">Электроника</option>
                            <option value="timber">Лес и трубы</option>
                            <option value="ore">Руда / Щебень</option>
                          </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {onRestDriver && (
                            <button
                              type="button"
                              disabled={(drv.fatigue ?? 0) < 5}
                              onClick={() => onRestDriver(drv.id)}
                              className="min-h-[32px] px-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-40 border border-sky-400/50 text-sky-300 text-[11px] font-bold cursor-pointer"
                            >
                              Отдых водителю
                            </button>
                          )}
                          {onRepairDriverTruck && (
                            <button
                              type="button"
                              disabled={(drv.truckDamage ?? 0) < 3 || money < drvRepairCost}
                              onClick={() => onRepairDriverTruck(drv.id, drvRepairCost)}
                              className="min-h-[32px] px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 border border-emerald-400/50 text-emerald-300 text-[11px] font-bold cursor-pointer"
                            >
                              Ремонт фуры ({drvRepairCost.toLocaleString('ru-RU')} ₴)
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="text-left sm:text-right shrink-0">
                        <div className="text-xs text-slate-400">Прибыль ({drv.tripsCompleted} рейсов)</div>
                        <div className="font-mono-num text-base font-bold text-emerald-400">
                          +{drv.earningsTotal.toLocaleString('ru-RU')} ₴
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'career' && !isOnboarding && (() => {
            const rank = getCareerRank(company.totalDeliveries, company.totalRevenue);
            const nextRank = CAREER_RANKS.find((r) => r.minDeliveries > company.totalDeliveries);
            const unlockedAch = company.achievements ?? [];
            const tripLog = company.tripLog ?? [];
            return (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-900/90 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400">Звание дальнобойщика</div>
                    <div className="text-lg font-bold text-amber-400 flex items-center gap-2">
                      <Award className="w-5 h-5" />
                      <span>{rank.title}</span>
                    </div>
                    <div className="text-xs text-emerald-300 font-mono-num mt-0.5">
                      Премия к фрахту: +{rank.bonusPercent}% · Выполнено рейсов: {company.totalDeliveries}
                    </div>
                  </div>
                  {nextRank && (
                    <div className="text-xs text-slate-300 font-mono-num text-left sm:text-right">
                      След. звание: <span className="text-white font-bold">{nextRank.title}</span>
                      <div className="text-slate-400">
                        Осталось {nextRank.minDeliveries - company.totalDeliveries} рейс(ов)
                      </div>
                    </div>
                  )}
                </div>

                {/* ADR & VIP Licenses */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-xl bg-slate-900/90 border border-rose-500/40 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-rose-300 flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4" />
                        <span>Лицензия ADR (Опасные грузы)</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Открывает дорогие заказы на топливо, химию и спецконтейнеры по всей стране.
                      </p>
                    </div>
                    <button
                      disabled={Boolean(company.adrLicense) || money < ADR_LICENSE_PRICE_UAH}
                      onClick={() => onBuyLicense?.('adr', ADR_LICENSE_PRICE_UAH)}
                      className={`min-h-[42px] w-full rounded-lg text-xs font-bold cursor-pointer ${
                        company.adrLicense
                          ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white'
                      }`}
                    >
                      {company.adrLicense
                        ? 'Допуск ADR оформлен'
                        : `Оформить ADR · ${ADR_LICENSE_PRICE_UAH.toLocaleString('ru-RU')} ₴`}
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/90 border border-violet-500/40 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-violet-300 flex items-center gap-1.5">
                        <Star className="w-4 h-4" />
                        <span>VIP-допуск (Ценные грузы)</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Разрешает перевозку электроники премиум-класса и срочных грузов с максимальным тарифом.
                      </p>
                    </div>
                    <button
                      disabled={Boolean(company.vipLicense) || money < VIP_LICENSE_PRICE_UAH}
                      onClick={() => onBuyLicense?.('vip', VIP_LICENSE_PRICE_UAH)}
                      className={`min-h-[42px] w-full rounded-lg text-xs font-bold cursor-pointer ${
                        company.vipLicense
                          ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-violet-500 hover:bg-violet-400 disabled:opacity-40 text-white'
                      }`}
                    >
                      {company.vipLicense
                        ? 'VIP-допуск оформлен'
                        : `Оформить VIP · ${VIP_LICENSE_PRICE_UAH.toLocaleString('ru-RU')} ₴`}
                    </button>
                  </div>
                </div>

                {/* Achievements */}
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                  <div className="text-sm font-bold text-white">
                    Достижения ({unlockedAch.length} / {ACHIEVEMENT_DEFS.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ACHIEVEMENT_DEFS.map((ach) => {
                      const done = unlockedAch.includes(ach.id);
                      return (
                        <div
                          key={ach.id}
                          className={`p-2.5 rounded-lg border text-xs ${
                            done
                              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                              : 'bg-slate-950/70 border-slate-800 text-slate-500'
                          }`}
                        >
                          <div className="font-bold">{ach.title}</div>
                          <div className="text-[11px]">{ach.desc}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Trip Logbook */}
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="text-sm font-bold text-white">Бортовой журнал последних рейсов</div>
                  {tripLog.length === 0 ? (
                    <div className="text-xs text-slate-500">Завершённых рейсов пока нет.</div>
                  ) : (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {tripLog.slice(0, 12).map((entry) => (
                        <div
                          key={entry.id}
                          className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">
                              {entry.cargoName} ({entry.fromName} → {entry.toName})
                            </div>
                            <div className="text-[11px] text-slate-400">
                              День {entry.dayCount}
                              {entry.isChain ? ' · Цепочка +22%' : ''}
                              {entry.isAdr ? ' · ADR' : ''}
                              {entry.isVip ? ' · VIP' : ''}
                            </div>
                          </div>
                          <div className="font-mono-num font-bold text-emerald-400 shrink-0">
                            +{entry.totalEarned.toLocaleString('ru-RU')} ₴
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {tab === 'deals' && !isOnboarding && (
            <div className="space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                Конкуренты на трассе периодически договариваются с патрулями ДПС и братками против вас. Здесь вы можете договориться сами — купить зелёный коридор или притормозить лидера грузовой гонки!
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="p-4 rounded-xl bg-slate-900/90 border border-sky-500/40 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-sky-300">Договор с ДПС: Зелёный коридор</div>
                    <p className="mt-1 text-xs text-slate-400">
                      180 секунд патрули и камеры ДПС не выписывают штрафы и не преследуют вашу фуру.
                    </p>
                  </div>
                  <button
                    disabled={money < 3500 || policeImmunitySec > 20}
                    onClick={() => onMakePoliceDeal('immunity')}
                    className="min-h-[42px] w-full rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    {policeImmunitySec > 0
                      ? `Активно (${policeImmunitySec}с)`
                      : 'Договориться · 3 500 ₴'}
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/90 border border-sky-500/40 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-sky-300">Проверка ДПС лидера гонки</div>
                    <p className="mt-1 text-xs text-slate-400">
                      Инспекторы останавливают лидирующую фуру конкурента на трассе (+18с / откат назад).
                    </p>
                  </div>
                  <button
                    disabled={!hasActiveRace || money < 5500}
                    onClick={() => onMakePoliceDeal('sabotage_rival')}
                    className="min-h-[42px] w-full rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                  >
                    {!hasActiveRace ? 'Только во время гонки за груз' : 'Устроить проверку · 5 500 ₴'}
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/90 border border-orange-500/40 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-orange-300">Перемирие с братками</div>
                    <p className="mt-1 text-xs text-slate-400">
                      240 секунд бандиты не устраивают засады, не подрезают и не пробивают вам колёса.
                    </p>
                  </div>
                  <button
                    disabled={money < 4500 || banditImmunitySec > 20}
                    onClick={() => onMakeBanditDeal('immunity')}
                    className="min-h-[42px] w-full rounded-lg bg-orange-500 hover:bg-orange-400 disabled:opacity-40 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    {banditImmunitySec > 0
                      ? `Перемирие (${banditImmunitySec}с)`
                      : 'Заплатить крыше · 4 500 ₴'}
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/90 border border-orange-500/40 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-orange-300">Перехват конкурента братками</div>
                    <p className="mt-1 text-xs text-slate-400">
                      Братки подрезают и жёстко тормозят лидера гонки соперников, отдавая вам 1-е место.
                    </p>
                  </div>
                  <button
                    disabled={!hasActiveRace || money < 6500}
                    onClick={() => onMakeBanditDeal('sabotage_rival')}
                    className="min-h-[42px] w-full rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                  >
                    {!hasActiveRace ? 'Только во время гонки за груз' : 'Заказать перехват · 6 500 ₴'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'bases' && !isOnboarding && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {cities.map((city) => {
                const owned = company.ownedBases.includes(city.id);
                const price = city.basePriceUah ?? 55000;
                const canAfford = money >= price;
                return (
                  <div
                    key={city.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      owned
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : 'bg-slate-900/90 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <Warehouse className="w-4 h-4 text-amber-400" />
                          <span>Автобаза г. {city.name}</span>
                        </h3>
                        {owned && <span className="text-xs font-bold text-emerald-400">В собственности</span>}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Даёт +25% к выплатам за рейсы в этот город (вам и вашим водителям).
                      </p>
                    </div>
                    <button
                      disabled={owned || !canAfford}
                      onClick={() => onBuyBase(city.id, price)}
                      className={`min-h-[44px] w-full rounded-lg text-xs font-bold cursor-pointer ${
                        owned
                          ? 'bg-slate-800 text-emerald-400 cursor-default'
                          : canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {owned ? 'База активна (+25% к фрахту)' : `Купить базу · ${price.toLocaleString('ru-RU')} ₴`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'leaderboard' && !isOnboarding && (() => {
            const aiEntries: LeaderboardEntry[] = AI_COMPETITOR_COMPANIES.map((ai) => ({
              companyName: ai.name,
              callsign: ai.callsign,
              moneyUah: 0,
              totalRevenue: ai.totalRevenue,
              totalDeliveries: ai.totalDeliveries,
              seasonRevenue: Math.round(ai.totalRevenue * 0.35),
              seasonDeliveries: Math.max(1, Math.round(ai.totalDeliveries * 0.35)),
              ownedBasesCount: ai.ownedBasesCount,
              truckName: TRUCK_CATALOG[ai.truckModel].name,
              isAi: true,
              updatedAt: Date.now(),
            }));
            const merged = [...leaderboard, ...aiEntries].sort((a, b) =>
              lbMode === 'season'
                ? (b.seasonRevenue ?? 0) - (a.seasonRevenue ?? 0)
                : b.totalRevenue + b.moneyUah - (a.totalRevenue + a.moneyUah)
            );
            return (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>Рейтинг компаний и конкурентов</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLbMode('all')}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                        lbMode === 'all'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Общий зачёт
                    </button>
                    <button
                      type="button"
                      onClick={() => setLbMode('season')}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                        lbMode === 'season'
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Сезон #1
                    </button>
                    <button
                      onClick={loadLeaderboard}
                      className="min-h-[34px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingLb ? 'animate-spin' : ''}`} />
                      <span>Обновить</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {merged.map((entry, idx) => {
                    const isMe = entry.companyName.toLowerCase() === company.name.toLowerCase();
                    const scoreVal =
                      lbMode === 'season'
                        ? entry.seasonRevenue ?? 0
                        : entry.totalRevenue + entry.moneyUah;
                    const deliveriesVal =
                      lbMode === 'season'
                        ? entry.seasonDeliveries ?? 0
                        : entry.totalDeliveries;
                    return (
                      <div
                        key={entry.companyName}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                          isMe
                            ? 'bg-amber-500/15 border-amber-400/60'
                            : 'bg-slate-900/90 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-slate-800 font-mono-num text-xs font-bold text-amber-400 flex items-center justify-center shrink-0">
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-white truncate">
                              {entry.companyName}{' '}
                              {isMe ? '(Вы)' : entry.isAi ? '· [ТК Трассы]' : ''}
                            </div>
                            <div className="text-xs text-slate-400 truncate">
                              {entry.callsign} · {entry.truckName} · Баз: {entry.ownedBasesCount} · Рейсов: {deliveriesVal}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono-num text-sm font-bold text-emerald-400">
                            {scoreVal.toLocaleString('ru-RU')} ₴
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {lbMode === 'season' ? 'Сезон #1' : 'Общий оборот'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {tab === 'cloud' && !isOnboarding && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-900/90 border border-sky-500/40 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-sky-300">
                  <Cloud className="w-5 h-5" />
                  <span>Облачное сохранение автопарка компании</span>
                </div>
                <p className="text-xs text-slate-400">
                  Сохраните всю карьеру, деньги, тягачи, госномера и нанятый штат в облаке под вашим уникальным кодом, чтобы восстановить компанию на другом телефоне или ПК.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Код вашей компании (придумайте свой или используйте готовый)
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={cloudInput}
                    onChange={(e) => setCloudInput(e.target.value.toUpperCase())}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono-num font-bold tracking-wider uppercase"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={cloudBusy || cloudInput.trim().length < 3}
                    onClick={async () => {
                      if (!onCloudSave) return;
                      setCloudBusy(true);
                      const res = await onCloudSave(cloudInput.trim());
                      setCloudStatus(res.message);
                      setCloudBusy(false);
                    }}
                    className="min-h-[46px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CloudUpload className="w-4 h-4" />
                    <span>Сохранить в облако</span>
                  </button>

                  <button
                    type="button"
                    disabled={cloudBusy || cloudInput.trim().length < 3}
                    onClick={async () => {
                      if (!onCloudLoad) return;
                      setCloudBusy(true);
                      const res = await onCloudLoad(cloudInput.trim());
                      setCloudStatus(res.message);
                      setCloudBusy(false);
                    }}
                    className="min-h-[46px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CloudDownload className="w-4 h-4" />
                    <span>Загрузить из облака</span>
                  </button>
                </div>

                {cloudStatus && (
                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-semibold text-amber-300">
                    {cloudStatus}
                  </div>
                )}
              </div>
            </div>
          )}

          {(tab === 'settings' || isOnboarding) && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Название транспортной компании
                </label>
                <input
                  type="text"
                  maxLength={28}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Например: ДнепрТранс"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Эмблема компании
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {EMBLEMS.map(({ id, label, Icon }) => (
                    <button
                      type="button"
                      key={id}
                      onClick={() => setEmblemId(id)}
                      className={`min-h-[54px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs transition-colors cursor-pointer ${
                        emblemId === id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Фирменный цвет автопарка
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {COMPANY_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c.primary}
                      onClick={() => {
                        setPrimaryColor(c.primary);
                        setAccentColor(c.accent);
                      }}
                      className={`min-h-[48px] p-2 rounded-xl border flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer ${
                        primaryColor === c.primary
                          ? 'border-white bg-slate-800 text-white'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-md shrink-0 border border-white/20"
                        style={{ backgroundColor: c.primary }}
                      />
                      <span className="truncate">{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
              >
                {isOnboarding ? 'Создать компанию и выехать в рейс' : 'Сохранить бренд компании'}
              </button>

              {!isOnboarding && onSaveGame && (
                <button
                  type="button"
                  onClick={onSaveGame}
                  className="w-full h-10 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-300 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Сохранить прогресс в локальный профиль
                </button>
              )}

              {!isOnboarding && onResetGame && (
                <button
                  type="button"
                  onClick={onResetGame}
                  className="w-full h-10 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-300 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Начать новую игру (сбросить прогресс и начать с 10 000 ₴)
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
