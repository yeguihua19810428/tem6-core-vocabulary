import { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  FlaskConical,
  Lock,
  Shield,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { COMPANION_PETS, getPetBonus, getPetById } from '../../data/index';
import {
  canAdvanceJob,
  EQUIPMENT_ITEMS,
  getEquipmentById,
  getJobAdvanceRequirement,
  JOB_ORDER,
  JOBS,
  POTIONS,
} from '../../game/data';
import { NPC_SPRITE_URLS, PET_SPRITE_URLS } from '../../game/assets';
import {
  getPetEvoCost,
  getPetEvoTitle,
  getPetSkill,
  MAX_PET_LEVEL,
  SCROLL_SHOP_PRICE,
  STONE_SHOP_PRICE,
} from '../../game/systems';
import type { EquipmentItem, GameSave, GearSlot, JobId, PotionId } from '../../game/types';

interface NpcShopModalProps {
  mode: 'shop' | 'mentor';
  save: GameSave;
  onClose: () => void;
  onBuyPotion: (id: PotionId, qty?: number) => boolean;
  onBuyGear: (gearId: string) => boolean;
  onBuyMaterial: (kind: 'scroll' | 'stone', qty?: number) => boolean;
  onEquipGear: (gearId: string) => boolean;
  onSwitchJob: (jobId: JobId) => void;
  onAdvanceJob: () => boolean;
  onSelectOrUnlockPet: (petId: string) => boolean;
  onEvolvePet: (petId: string) => boolean;
}

type SlotFilter = 'all' | GearSlot;

const SLOT_LABELS: Record<GearSlot, string> = {
  weapon: '武器',
  armor: '护甲',
  charm: '护符',
};

const SLOT_FILTERS: { id: SlotFilter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'weapon', label: '武器' },
  { id: 'armor', label: '护甲' },
  { id: 'charm', label: '护符' },
];

function formatGearStats(item: EquipmentItem) {
  const parts: string[] = [];
  if (item.atkBonus) parts.push(`攻+${item.atkBonus}`);
  if (item.defBonus) parts.push(`防+${item.defBonus}`);
  if (item.hpBonus) parts.push(`血+${item.hpBonus}`);
  if (item.mpBonus) parts.push(`蓝+${item.mpBonus}`);
  if (item.critBonus) parts.push(`暴+${Math.round(item.critBonus * 100)}%`);
  if (item.speedBonus) parts.push(`速+${item.speedBonus}`);
  return parts.join(' · ');
}

export function NpcShopModal({
  mode,
  save,
  onClose,
  onBuyPotion,
  onBuyGear,
  onBuyMaterial,
  onEquipGear,
  onSwitchJob,
  onAdvanceJob,
  onSelectOrUnlockPet,
  onEvolvePet,
}: NpcShopModalProps) {
  const [slotFilter, setSlotFilter] = useState<SlotFilter>('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [npcAvatarFailed, setNpcAvatarFailed] = useState(false);

  const ownedSet = useMemo(() => new Set(save.ownedGear), [save.ownedGear]);
  const filteredGear = useMemo(() => {
    return EQUIPMENT_ITEMS.filter((item) => {
      if (slotFilter !== 'all' && item.slot !== slotFilter) return false;
      return true;
    }).sort((a, b) => a.tier - b.tier || a.price - b.price);
  }, [slotFilter]);

  const currentJob = JOBS[save.job];
  const currentTierInfo = currentJob.tiers[save.jobTier];
  const advanceReq = getJobAdvanceRequirement(save.jobTier);
  const readyToAdvance = canAdvanceJob(save.level, save.jobTier);

  const handleBuyPotion = (id: PotionId, name: string, price: number, qty: number) => {
    if (onBuyPotion(id, qty)) {
      setFeedback({ type: 'ok', text: `已购入 ${name} ×${qty}` });
    } else {
      setFeedback({ type: 'err', text: `金币不足，需要 ${price * qty} 金币` });
    }
  };

  const handleBuyGear = (gearId: string) => {
    const item = getEquipmentById(gearId);
    if (!item) return;
    if (onBuyGear(gearId)) {
      setFeedback({ type: 'ok', text: `已购入「${item.name}」` });
    } else {
      setFeedback({ type: 'err', text: `金币不足，需要 ${item.price} 金币` });
    }
  };

  const handleEquipGear = (gearId: string) => {
    const item = getEquipmentById(gearId);
    if (onEquipGear(gearId)) {
      setFeedback({ type: 'ok', text: item ? `已装备「${item.name}」` : '已装备' });
    } else {
      setFeedback({ type: 'err', text: '当前职业无法装备该物品' });
    }
  };

  const handleAdvance = () => {
    if (onAdvanceJob()) {
      setFeedback({ type: 'ok', text: '恭喜完成转职觉醒，基础属性与技能倍率已大幅提升！' });
    } else {
      setFeedback({
        type: 'err',
        text: advanceReq ? `需达到 Lv.${advanceReq} 才可转职` : '已达最高转职阶位',
      });
    }
  };

  const handlePetAction = (petId: string) => {
    const pet = getPetById(petId);
    const unlocked = save.unlockedPetIds.includes(petId);
    if (onSelectOrUnlockPet(petId)) {
      setFeedback({
        type: 'ok',
        text: unlocked ? `已召唤「${pet.name}」同行` : `已解锁并召唤「${pet.name}」`,
      });
    } else {
      setFeedback({ type: 'err', text: `金币不足，需要 ${pet.unlockCostCoins} 金币` });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'shop' ? '星语杂货商' : '职业导师'}
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-amber-200/25 bg-slate-900/95 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/75 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-end justify-center overflow-hidden rounded-xl bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/35">
              {!npcAvatarFailed && NPC_SPRITE_URLS[mode === 'shop' ? 'npc-shop' : 'npc-mentor'] ? (
                <img
                  src={NPC_SPRITE_URLS[mode === 'shop' ? 'npc-shop' : 'npc-mentor']}
                  alt={mode === 'shop' ? '工坊主阿栗' : '导师苍兰'}
                  referrerPolicy="no-referrer"
                  onError={() => setNpcAvatarFailed(true)}
                  className="h-full w-full object-contain"
                />
              ) : mode === 'shop' ? (
                <Store className="h-5 w-5 self-center" />
              ) : (
                <Sparkles className="h-5 w-5 self-center" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold tracking-wide text-amber-100">
                {mode === 'shop' ? '星语杂货商' : '职业导师'}
              </h2>
              <p className="truncate text-xs text-slate-400">
                {mode === 'shop'
                  ? '补给红蓝药水与进阶装备，放心去挑战更高阶大陆'
                  : '自由切换四大职业、完成二转三转觉醒并结伴灵伴'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-amber-300/25 bg-amber-500/10 px-3 text-sm font-bold text-amber-200 tabular-nums">
              <Coins className="h-4 w-4 text-amber-300" />
              {save.coins.toLocaleString()}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/70 text-slate-300 transition hover:border-amber-300/40 hover:text-amber-200"
              aria-label="关闭窗口"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`mx-5 mt-3 rounded-lg border px-3.5 py-2 text-sm ${
              feedback.type === 'ok'
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {mode === 'shop' ? (
            <div className="space-y-6">
              {/* Potions */}
              <section>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-100">
                  <FlaskConical className="h-4 w-4 text-rose-300" />
                  药水补给
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {POTIONS.map((potion) => {
                    const ownedCount = save.potions[potion.id] ?? 0;
                    const canBuy1 = save.coins >= potion.price;
                    const canBuy5 = save.coins >= potion.price * 5;
                    return (
                      <div
                        key={potion.id}
                        className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/55 p-3.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-3 w-3 shrink-0 rounded-full"
                                style={{ backgroundColor: potion.color }}
                              />
                              <span className="font-semibold text-slate-100">{potion.name}</span>
                            </div>
                            <span className="text-xs text-slate-400 tabular-nums">
                              持有 {ownedCount}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">{potion.desc}</p>
                          <div className="mt-2 text-xs font-semibold text-amber-300 tabular-nums">
                            {potion.price} 金币 / 瓶
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={!canBuy1}
                            onClick={() =>
                              handleBuyPotion(potion.id, potion.name, potion.price, 1)
                            }
                            className={`h-10 whitespace-nowrap rounded-lg text-xs font-semibold tabular-nums transition ${
                              canBuy1
                                ? 'bg-slate-800 text-slate-100 hover:bg-amber-400 hover:text-slate-950'
                                : 'cursor-not-allowed bg-slate-800/60 text-slate-500'
                            }`}
                          >
                            购买 ×1
                          </button>
                          <button
                            type="button"
                            disabled={!canBuy5}
                            onClick={() =>
                              handleBuyPotion(potion.id, potion.name, potion.price, 5)
                            }
                            className={`h-10 whitespace-nowrap rounded-lg text-xs font-semibold tabular-nums transition ${
                              canBuy5
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                : 'cursor-not-allowed bg-slate-800/60 text-slate-500'
                            }`}
                          >
                            购买 ×5
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Materials */}
              <section>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-100">
                  <Sparkles className="h-4 w-4 text-sky-300" />
                  星辉强化与洗练材料
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    {
                      kind: 'scroll' as const,
                      name: '星辉强化卷',
                      owned: save.starScrolls ?? 0,
                      price: SCROLL_SHOP_PRICE,
                      desc: '用于装备星之力强化 (+1~+10★)，失败不碎不降并累计保底',
                      color: '#38BDF8',
                    },
                    {
                      kind: 'stone' as const,
                      name: '洗练星石',
                      owned: save.reforgeStones ?? 0,
                      price: STONE_SHOP_PRICE,
                      desc: '重铸装备随机词缀（精良/稀有/史诗/传说）',
                      color: '#C084FC',
                    },
                  ].map((mat) => (
                    <div
                      key={mat.kind}
                      className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/55 p-3.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: mat.color }} />
                            <span className="font-semibold text-slate-100">{mat.name}</span>
                          </div>
                          <span className="text-xs text-slate-400 tabular-nums">持有 {mat.owned}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{mat.desc}</p>
                        <div className="mt-1.5 text-xs font-semibold text-amber-300 tabular-nums">
                          {mat.price} 金币 / 个
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={save.coins < mat.price}
                          onClick={() => {
                            if (onBuyMaterial(mat.kind, 1)) {
                              setFeedback({ type: 'ok', text: `已购入 ${mat.name} ×1` });
                            }
                          }}
                          className={`h-9 rounded-lg text-xs font-semibold ${
                            save.coins >= mat.price
                              ? 'bg-slate-800 text-slate-100 hover:bg-amber-400 hover:text-slate-950'
                              : 'cursor-not-allowed bg-slate-800/60 text-slate-500'
                          }`}
                        >
                          购买 ×1
                        </button>
                        <button
                          type="button"
                          disabled={save.coins < mat.price * 3}
                          onClick={() => {
                            if (onBuyMaterial(mat.kind, 3)) {
                              setFeedback({ type: 'ok', text: `已购入 ${mat.name} ×3` });
                            }
                          }}
                          className={`h-9 rounded-lg text-xs font-semibold ${
                            save.coins >= mat.price * 3
                              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                              : 'cursor-not-allowed bg-slate-800/60 text-slate-500'
                          }`}
                        >
                          购买 ×3
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Equipment */}
              <section>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-100">
                    <Shield className="h-4 w-4 text-sky-300" />
                    装备打造与选购
                  </h3>
                  <div className="flex items-center gap-1.5">
                    {SLOT_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSlotFilter(f.id)}
                        className={`h-9 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition ${
                          slotFilter === f.id
                            ? 'bg-sky-400/20 text-sky-200 ring-1 ring-sky-300/40'
                            : 'bg-slate-800/70 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {filteredGear.map((item) => {
                    const owned = ownedSet.has(item.id);
                    const equipped = save.equipped[item.slot] === item.id;
                    const jobMismatch = Boolean(item.jobLock && item.jobLock !== save.job);
                    const canAfford = save.coins >= item.price;

                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                          equipped
                            ? 'border-amber-300/45 bg-amber-500/10'
                            : 'border-slate-800 bg-slate-950/55'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="truncate font-semibold text-slate-100">
                              {item.name}
                            </span>
                            <span className="shrink-0 text-xs text-slate-400 tabular-nums">
                              {SLOT_LABELS[item.slot]} · T{item.tier}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-sky-200/90 tabular-nums">
                            {formatGearStats(item)}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-slate-400">
                            {item.desc}
                            {item.jobLock ? `（限${JOBS[item.jobLock].name}）` : ''}
                          </div>
                        </div>

                        {equipped ? (
                          <span className="inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-lg bg-emerald-500/20 px-3.5 text-xs font-semibold text-emerald-200">
                            已装备
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            disabled={jobMismatch}
                            onClick={() => handleEquipGear(item.id)}
                            className={`h-10 shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition ${
                              jobMismatch
                                ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                                : 'bg-sky-500/25 text-sky-100 hover:bg-sky-400 hover:text-slate-950'
                            }`}
                          >
                            {jobMismatch ? '职业不符' : '装备'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuyGear(item.id)}
                            className={`h-10 shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold tabular-nums transition ${
                              canAfford
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                : 'cursor-not-allowed bg-slate-800 text-slate-500'
                            }`}
                          >
                            购买 · {item.price}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Awakening Card */}
              <section className="flex flex-col justify-between gap-4 rounded-xl border border-amber-300/30 bg-slate-950/65 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="text-sm font-bold text-amber-200">
                    职业觉醒：{currentJob.name} · {currentTierInfo.title}（{save.jobTier}转）
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {advanceReq
                      ? `当前等级 Lv.${save.level}，达到 Lv.${advanceReq} 后可觉醒晋升，解锁更高属性成长与强力技能倍率。`
                      : '你已达到最高三转巅峰境界，可以随时切换职业体验不同战斗风格。'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!readyToAdvance}
                  onClick={handleAdvance}
                  className={`h-11 shrink-0 whitespace-nowrap rounded-xl px-5 text-sm font-bold transition ${
                    readyToAdvance
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      : 'cursor-not-allowed bg-slate-800 text-slate-500'
                  }`}
                >
                  {advanceReq ? (readyToAdvance ? '立即觉醒转职' : `Lv.${advanceReq} 可觉醒`) : '已满转'}
                </button>
              </section>

              {/* Job Switch */}
              <section>
                <h3 className="mb-3 text-sm font-semibold text-amber-100">四大职业转职</h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {JOB_ORDER.map((jobId) => {
                    const job = JOBS[jobId];
                    const active = save.job === jobId;
                    const tierInfo = job.tiers[save.jobTier];
                    return (
                      <div
                        key={jobId}
                        className={`rounded-xl border p-4 ${
                          active
                            ? 'border-amber-300/50 bg-amber-500/10'
                            : 'border-slate-800 bg-slate-950/55'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-3 w-3 shrink-0 rounded-full"
                                style={{ backgroundColor: job.primaryColor }}
                              />
                              <span className="font-bold text-slate-100">{job.name}</span>
                              <span className="text-xs text-slate-400">{tierInfo.title}</span>
                            </div>
                            <p className="mt-1 text-xs text-slate-400">{job.tagline}</p>
                          </div>

                          <button
                            type="button"
                            disabled={active}
                            onClick={() => {
                              onSwitchJob(jobId);
                              setFeedback({ type: 'ok', text: `已转职为「${job.name}」` });
                            }}
                            className={`h-10 shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition ${
                              active
                                ? 'bg-emerald-500/20 text-emerald-200'
                                : 'bg-slate-800 text-slate-100 hover:bg-amber-400 hover:text-slate-950'
                            }`}
                          >
                            {active ? '当前职业' : '切换职业'}
                          </button>
                        </div>

                        <div className="mt-3 space-y-1.5">
                          {job.skills.map((skill) => (
                            <div
                              key={skill.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/75 px-3 py-1.5 text-xs"
                            >
                              <span className="truncate font-medium text-slate-200">
                                {skill.key} · {skill.name}
                              </span>
                              <span className="shrink-0 text-slate-400 tabular-nums">
                                {skill.mpCost} MP
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Companion Pets */}
              <section>
                <h3 className="mb-3 text-sm font-semibold text-amber-100">灵伴契约</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {COMPANION_PETS.map((pet) => {
                    const unlocked = save.unlockedPetIds.includes(pet.id);
                    const active = save.activePetId === pet.id;
                    const bonus = getPetBonus(pet.id);
                    const petLv = save.petLevels?.[pet.id] ?? 1;
                    const evoCost = getPetEvoCost(petLv);
                    const petSkill = getPetSkill(pet.id);
                    const canAfford = save.coins >= pet.unlockCostCoins;
                    const canEvolve = unlocked && petLv < MAX_PET_LEVEL && save.coins >= evoCost;
                    return (
                      <div
                        key={pet.id}
                        className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                          active
                            ? 'border-amber-300/50 bg-amber-500/10'
                            : 'border-slate-800 bg-slate-950/55'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {PET_SPRITE_URLS[pet.id] ? (
                                <span
                                  className="flex h-10 w-10 shrink-0 items-end justify-center overflow-hidden rounded-lg border border-white/15 p-0.5"
                                  style={{
                                    background: `radial-gradient(circle at 50% 65%, ${pet.accentColor}38, ${pet.primaryColor}22 70%, rgba(15,23,42,0.5))`,
                                  }}
                                >
                                  <img
                                    src={PET_SPRITE_URLS[pet.id]}
                                    alt={pet.name}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-contain"
                                  />
                                </span>
                              ) : (
                                <span
                                  className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white/15"
                                  style={{ backgroundColor: pet.primaryColor }}
                                />
                              )}
                              <span className="font-bold text-slate-100">{pet.name}</span>
                              {unlocked && (
                                <span className="rounded bg-amber-400/20 px-1 text-[10px] font-bold text-amber-300">
                                  Lv.{petLv}
                                </span>
                              )}
                            </div>
                            {!unlocked && <Lock className="h-3.5 w-3.5 text-slate-500" />}
                            {active && <Check className="h-4 w-4 text-emerald-300" />}
                          </div>
                          {unlocked && (
                            <p className="mt-0.5 text-[10px] text-sky-300">{getPetEvoTitle(petLv)}</p>
                          )}
                          <p className="mt-1 text-xs text-amber-200/90">{bonus.label}</p>
                          <p className="mt-1 text-[11px] text-slate-300">
                            主动技(G)：<span className="font-semibold" style={{ color: petSkill.color }}>{petSkill.name}</span>
                          </p>
                        </div>

                        <div className="mt-3 flex flex-col gap-1.5">
                          <button
                            type="button"
                            disabled={active || (!unlocked && !canAfford)}
                            onClick={() => handlePetAction(pet.id)}
                            className={`h-9 w-full whitespace-nowrap rounded-lg px-3 text-xs font-semibold tabular-nums transition ${
                              active
                                ? 'bg-emerald-500/20 text-emerald-200'
                                : unlocked
                                  ? 'bg-slate-800 text-slate-100 hover:bg-amber-400 hover:text-slate-950'
                                  : canAfford
                                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                    : 'cursor-not-allowed bg-slate-800 text-slate-500'
                            }`}
                          >
                            {active ? '同行中' : unlocked ? '召唤同行' : `契约 · ${pet.unlockCostCoins} 金币`}
                          </button>
                          {unlocked && (
                            <button
                              type="button"
                              disabled={!canEvolve}
                              onClick={() => {
                                if (onEvolvePet(pet.id)) {
                                  setFeedback({ type: 'ok', text: `「${pet.name}」已进化至 Lv.${petLv + 1}！` });
                                }
                              }}
                              className={`h-8 w-full rounded-lg text-[11px] font-bold transition ${
                                petLv >= MAX_PET_LEVEL
                                  ? 'bg-amber-500/15 text-amber-300'
                                  : canEvolve
                                    ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                                    : 'cursor-not-allowed bg-slate-800/80 text-slate-500'
                              }`}
                            >
                              {petLv >= MAX_PET_LEVEL ? '已觉醒满阶' : `喂养进化 · ${evoCost} 金币`}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
