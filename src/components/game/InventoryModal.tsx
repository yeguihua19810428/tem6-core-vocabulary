import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Download,
  Heart,
  Lock,
  Shield,
  Sparkles,
  Sword,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { COMPANION_PETS, getPetBonus, getPetById } from '../../data/index';
import { UI_ICON_URLS } from '../../game/assets';
import {
  canAdvanceJob,
  computePlayerStats,
  EQUIPMENT_ITEMS,
  getAvailableSkillPoints,
  getEquipmentById,
  getExpToNextLevel,
  getJobAdvanceRequirement,
  getPassiveLevel,
  getSkillLevel,
  JOB_ORDER,
  JOBS,
  POTIONS,
} from '../../game/data';
import {
  BOSS_RELICS,
  getPetEvoCost,
  getPetEvoTitle,
  getPetSkill,
  getStarCoinCost,
  getStarSuccessRate,
  MAX_PET_LEVEL,
  MAX_STAR_LEVEL,
} from '../../game/systems';
import {
  loadSprintBestScore,
  PLAYER_TITLES,
  TRAIL_SKINS,
} from '../../game/cosmetics';
import type { EquipmentItem, GameSave, GearSlot, JobId, PlayerTitleId, TrailSkinId } from '../../game/types';

export type InventoryTab = 'gear' | 'skills' | 'class' | 'cosmetics' | 'save';

interface InventoryModalProps {
  save: GameSave;
  initialTab?: InventoryTab;
  onClose: () => void;
  onEquipGear: (gearId: string) => boolean;
  onEnhanceGear: (gearId: string) => { ok: boolean; success: boolean; message: string; newStar: number };
  onReforgeGear: (gearId: string) => { ok: boolean; label: string };
  onEquipBossRelic: (relicId: string | null) => boolean;
  onSwitchJob: (jobId: JobId) => void;
  onAdvanceJob: () => boolean;
  onSelectOrUnlockPet: (petId: string) => boolean;
  onEvolvePet: (petId: string) => boolean;
  onUpgradeSkill: (skillId: string) => boolean;
  onUpgradePassive: (passiveId: string) => boolean;
  onResetSkillPoints: () => void;
  onBuyOrEquipTrail: (id: TrailSkinId) => { ok: boolean; message: string };
  onSelectTitle: (id: PlayerTitleId) => { ok: boolean; message: string };
  onImportSave: (json: string) => boolean;
  onExportSave: () => void;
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

function renderStatChips(item: EquipmentItem) {
  const parts: string[] = [];
  if (item.atkBonus) parts.push(`攻击 +${item.atkBonus}`);
  if (item.defBonus) parts.push(`防御 +${item.defBonus}`);
  if (item.hpBonus) parts.push(`生命 +${item.hpBonus}`);
  if (item.mpBonus) parts.push(`魔力 +${item.mpBonus}`);
  if (item.critBonus) parts.push(`暴击 +${Math.round(item.critBonus * 100)}%`);
  if (item.speedBonus) parts.push(`移速 +${item.speedBonus}`);
  return parts.join(' · ');
}

export function InventoryModal({
  save,
  initialTab = 'gear',
  onClose,
  onEquipGear,
  onEnhanceGear,
  onReforgeGear,
  onEquipBossRelic,
  onSwitchJob,
  onAdvanceJob,
  onSelectOrUnlockPet,
  onEvolvePet,
  onUpgradeSkill,
  onUpgradePassive,
  onResetSkillPoints,
  onBuyOrEquipTrail,
  onSelectTitle,
  onImportSave,
  onExportSave,
}: InventoryModalProps) {
  const [tab, setTab] = useState<InventoryTab>(initialTab);
  const [slotFilter, setSlotFilter] = useState<SlotFilter>('all');
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => computePlayerStats(save), [save]);
  const availableSp = getAvailableSkillPoints(save);
  const currentJob = JOBS[save.job];
  const currentTierInfo = currentJob.tiers[save.jobTier];
  const expNeed = getExpToNextLevel(save.level);
  const expPct = Math.min(100, Math.round((save.exp / Math.max(1, expNeed)) * 100));
  const advanceReq = getJobAdvanceRequirement(save.jobTier);
  const readyToAdvance = canAdvanceJob(save.level, save.jobTier);
  const activePet = getPetById(save.activePetId);

  const ownedGearItems = useMemo(() => {
    const ownedSet = new Set(save.ownedGear);
    return EQUIPMENT_ITEMS.filter((item) => {
      if (!ownedSet.has(item.id)) return false;
      if (slotFilter !== 'all' && item.slot !== slotFilter) return false;
      return true;
    });
  }, [save.ownedGear, slotFilter]);

  const showFeedback = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
  };

  const handleEquip = (gearId: string) => {
    const ok = onEquipGear(gearId);
    if (ok) {
      const item = getEquipmentById(gearId);
      showFeedback('ok', item ? `已装备「${item.name}」` : '装备成功');
    } else {
      showFeedback('err', '当前职业无法装备该物品');
    }
  };

  const handleAdvance = () => {
    if (onAdvanceJob()) {
      showFeedback('ok', '转职觉醒成功，战力与技能已提升！');
    } else {
      showFeedback('err', advanceReq ? `需达到 Lv.${advanceReq} 才可转职` : '已达最高转职阶位');
    }
  };

  const handlePetAction = (petId: string) => {
    const pet = getPetById(petId);
    const alreadyUnlocked = save.unlockedPetIds.includes(petId);
    const ok = onSelectOrUnlockPet(petId);
    if (ok) {
      showFeedback('ok', alreadyUnlocked ? `已召唤「${pet.name}」同行` : `已解锁并召唤「${pet.name}」`);
    } else {
      showFeedback('err', `金币不足，需要 ${pet.unlockCostCoins} 金币`);
    }
  };

  const handleImportText = () => {
    const trimmed = importText.trim();
    if (!trimmed) {
      showFeedback('err', '请先粘贴存档 JSON 内容或选择本地文件');
      return;
    }
    if (onImportSave(trimmed)) {
      setImportText('');
      showFeedback('ok', '存档导入成功，角色状态已更新');
    } else {
      showFeedback('err', '存档格式无效，请确认是本游戏导出的 JSON 文件');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (onImportSave(content)) {
        showFeedback('ok', `已从「${file.name}」恢复存档`);
      } else {
        showFeedback('err', '文件格式无效，无法读取存档');
      }
    };
    reader.onerror = () => {
      showFeedback('err', '读取本地文件失败');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="角色背包"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-amber-200/25 bg-slate-900/95 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/70 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 ring-1 ring-amber-400/30">
              <img src={UI_ICON_URLS.relic} alt="行囊" className="h-7 w-7 object-contain" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold tracking-wide text-amber-100">
                冒险者行囊
              </h2>
              <p className="flex items-center gap-1 truncate text-xs text-slate-400 tabular-nums">
                <span>{currentTierInfo.title} · Lv.{save.level} ·</span>
                <img src={UI_ICON_URLS.coin} alt="" className="inline h-3.5 w-3.5 object-contain" />
                <span>{save.coins.toLocaleString()}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/70 text-slate-300 transition hover:border-amber-300/40 hover:text-amber-200"
            aria-label="关闭背包"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-950/40 px-5 py-2.5">
          {[
            { id: 'gear' as const, label: '角色装备' },
            { id: 'skills' as const, label: availableSp > 0 ? `技能加点 (+${availableSp})` : '技能加点' },
            { id: 'class' as const, label: '职业与灵伴' },
            { id: 'cosmetics' as const, label: '外观称号' },
            { id: 'save' as const, label: '存档管理' },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setFeedback(null);
                }}
                className={`h-10 shrink-0 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition ${
                  active
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-amber-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'gear' && (
            <div className="space-y-5">
              {/* Top Stats Summary */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/55 p-4 md:grid-cols-12">
                <div className="md:col-span-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-base font-bold text-amber-200">
                      {save.playerName}
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      Lv.{save.level} · {currentTierInfo.badge} {currentTierInfo.title}
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <div className="mb-1 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                      <span>经验值 EXP</span>
                      <span>
                        {save.exp} / {expNeed} ({expPct}%)
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-transform duration-300 origin-left"
                        style={{ transform: `scaleX(${expPct / 100})` }}
                      />
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 tabular-nums">
                    <span>击杀 {save.totalKills}</span>
                    <span>共鸣 {save.totalResonanceHits}</span>
                    <span>通关 {save.clearedStageIds.length} 关</span>
                    <span>灵伴 {activePet.name}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:col-span-7">
                  {[
                    { label: '生命上限', value: stats.maxHp, icon: Heart, color: 'text-rose-300' },
                    { label: '魔力上限', value: stats.maxMp, icon: Zap, color: 'text-sky-300' },
                    { label: '攻击力', value: stats.atk, icon: Sword, color: 'text-amber-300' },
                    { label: '防御力', value: stats.def, icon: Shield, color: 'text-emerald-300' },
                  ].map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <div
                        key={stat.label}
                        className="flex flex-col justify-between rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2.5"
                      >
                        <div className="flex items-center gap-1.5 text-xs text-slate-400">
                          <Icon className={`h-3.5 w-3.5 ${stat.color}`} />
                          <span>{stat.label}</span>
                        </div>
                        <div className="mt-1 text-lg font-bold text-slate-100 tabular-nums">
                          {stat.value}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Equipped 3 Slots + Star Force / Reforge */}
              <div>
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-amber-100/90">
                    当前装备 · 星之力强化与词缀洗练
                  </h3>
                  <div className="flex items-center gap-3 text-xs tabular-nums">
                    <span className="flex items-center gap-1 text-sky-300">
                      <img src={UI_ICON_URLS.scroll} alt="卷轴" className="h-4 w-4 object-contain" />
                      星辉强化卷：{save.starScrolls ?? 0}
                    </span>
                    <span className="flex items-center gap-1 text-purple-300">
                      <img src={UI_ICON_URLS.stone} alt="星石" className="h-4 w-4 object-contain" />
                      洗练星石：{save.reforgeStones ?? 0}
                    </span>
                  </div>
                </div>

                {stats.activeSetName && (
                  <div className="mb-3 rounded-xl border border-amber-300/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-100">
                    <span className="font-bold">✨ 套装共鸣「{stats.activeSetName}」</span>
                    <span className="ml-2 text-amber-200/90">{stats.activeSetSummary}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(['weapon', 'armor', 'charm'] as GearSlot[]).map((slot) => {
                    const equippedItem = getEquipmentById(save.equipped[slot]);
                    const star = equippedItem ? (save.gearEnhancements?.[equippedItem.id] ?? 0) : 0;
                    const pity = equippedItem ? (save.starPity?.[equippedItem.id] ?? 0) : 0;
                    const affix = equippedItem ? save.gearAffixes?.[equippedItem.id] : undefined;
                    const ratePct = Math.round(getStarSuccessRate(star, pity) * 100);
                    const starCost = getStarCoinCost(star);
                    const canEnhance =
                      Boolean(equippedItem) &&
                      star < MAX_STAR_LEVEL &&
                      (save.starScrolls ?? 0) >= 1 &&
                      save.coins >= starCost;
                    const canReforge = Boolean(equippedItem) && (save.reforgeStones ?? 0) >= 1;
                    return (
                      <div
                        key={slot}
                        className="flex flex-col justify-between gap-2.5 rounded-xl border border-amber-200/20 bg-slate-950/50 p-3.5"
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs text-slate-400">
                            <span className="flex items-center gap-1.5 font-medium text-slate-300">
                              <img
                                src={
                                  slot === 'weapon'
                                    ? UI_ICON_URLS.weapon
                                    : slot === 'armor'
                                    ? UI_ICON_URLS.armor
                                    : UI_ICON_URLS.charm
                                }
                                alt={SLOT_LABELS[slot]}
                                className="h-5 w-5 object-contain"
                              />
                              {SLOT_LABELS[slot]}
                            </span>
                            {equippedItem && (
                              <span className="tabular-nums text-amber-300/90">
                                T{equippedItem.tier} {star > 0 ? `· +${star}★` : ''}
                              </span>
                            )}
                          </div>
                          {equippedItem ? (
                            <>
                              <div className="mt-1.5 flex items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: equippedItem.color }}
                                />
                                <span className="truncate font-semibold text-slate-100">
                                  {equippedItem.name}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-amber-200/85 tabular-nums">
                                {renderStatChips(equippedItem)}
                              </p>
                              <div className="mt-1.5 text-[11px]">
                                {affix ? (
                                  <span className="font-medium" style={{ color: affix.color }}>
                                    词缀：{affix.label}
                                  </span>
                                ) : (
                                  <span className="text-slate-500">尚未洗练词缀</span>
                                )}
                              </div>
                            </>
                          ) : (
                            <div className="mt-2 text-xs text-slate-500">未装备</div>
                          )}
                        </div>

                        {equippedItem && (
                          <div className="space-y-1.5 border-t border-white/10 pt-2">
                            <button
                              type="button"
                              disabled={!canEnhance}
                              onClick={() => {
                                const res = onEnhanceGear(equippedItem.id);
                                showFeedback(res.ok && res.success ? 'ok' : 'err', res.message);
                              }}
                              className={`h-8 w-full rounded-lg text-[11px] font-bold transition ${
                                star >= MAX_STAR_LEVEL
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : canEnhance
                                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                    : 'cursor-not-allowed bg-slate-800 text-slate-500'
                              }`}
                            >
                              {star >= MAX_STAR_LEVEL
                                ? '已满级 +10★'
                                : `强化 (${ratePct}% · ${starCost}金)`}
                            </button>
                            <button
                              type="button"
                              disabled={!canReforge}
                              onClick={() => {
                                const res = onReforgeGear(equippedItem.id);
                                showFeedback(res.ok ? 'ok' : 'err', res.label);
                              }}
                              className={`h-7 w-full rounded-lg border text-[11px] font-semibold transition ${
                                canReforge
                                  ? 'border-purple-300/45 bg-purple-500/20 text-purple-100 hover:bg-purple-500/35'
                                  : 'cursor-not-allowed border-slate-800 bg-slate-900 text-slate-500'
                              }`}
                            >
                              洗练词缀（1石）
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Boss Soul Relics */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-amber-100/90">
                    首领魂核（{save.unlockedBossRelics?.length ?? 0}/{BOSS_RELICS.length}）
                  </h3>
                  {save.activeBossRelicId && (
                    <button
                      type="button"
                      onClick={() => onEquipBossRelic(null)}
                      className="text-[11px] text-slate-400 hover:text-amber-200"
                    >
                      卸下当前魂核
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {BOSS_RELICS.map((relic) => {
                    const unlocked = save.unlockedBossRelics?.includes(relic.id) ?? false;
                    const active = save.activeBossRelicId === relic.id;
                    return (
                      <button
                        key={relic.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          onEquipBossRelic(active ? null : relic.id);
                          showFeedback('ok', active ? '已卸下魂核' : `已嵌合「${relic.name}」`);
                        }}
                        title={`${relic.name}（${relic.sourceBoss}）：${relic.desc}`}
                        className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-amber-300 bg-amber-500/20'
                            : unlocked
                              ? 'border-white/15 bg-slate-950/60 hover:border-amber-300/60'
                              : 'cursor-not-allowed border-slate-800/80 bg-slate-950/35 opacity-55'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: unlocked ? relic.color : '#475569' }}
                          />
                          {!unlocked && <Lock className="h-3 w-3 text-slate-500" />}
                          {active && <Check className="h-3.5 w-3.5 text-amber-300" />}
                        </div>
                        <div className="truncate text-[11px] font-bold text-slate-100">
                          {relic.name}
                        </div>
                        <div className="line-clamp-2 text-[9px] text-slate-400">
                          {relic.effectTag}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Owned Gear List */}
              <div>
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-amber-100/90">
                    已拥有装备 ({ownedGearItems.length})
                  </h3>
                  <div className="flex items-center gap-1.5">
                    {SLOT_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSlotFilter(f.id)}
                        className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition ${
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

                {ownedGearItems.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/35 px-4 py-6 text-center text-sm text-slate-400">
                    当前筛选下暂无已拥有装备，可前往星语村杂货铺选购。
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {ownedGearItems.map((item) => {
                      const isEquipped = save.equipped[item.slot] === item.id;
                      const lockedByJob = Boolean(item.jobLock && item.jobLock !== save.job);
                      return (
                        <div
                          key={item.id}
                          className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                            isEquipped
                              ? 'border-amber-300/45 bg-amber-500/10'
                              : 'border-slate-800 bg-slate-950/45'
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
                              {renderStatChips(item)}
                            </div>
                            <div className="mt-0.5 truncate text-xs text-slate-400">
                              {item.desc}
                              {lockedByJob && item.jobLock ? `（限${JOBS[item.jobLock].name}）` : ''}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={isEquipped || lockedByJob}
                            onClick={() => handleEquip(item.id)}
                            className={`h-10 shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition ${
                              isEquipped
                                ? 'bg-emerald-500/20 text-emerald-200'
                                : lockedByJob
                                  ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                            }`}
                          >
                            {isEquipped ? '已装备' : lockedByJob ? '职业不符' : '装备'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Potion Pouch */}
              <div>
                <h3 className="mb-2.5 text-sm font-semibold text-amber-100/90">随身药袋</h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  {POTIONS.map((potion) => {
                    const count = save.potions[potion.id] ?? 0;
                    return (
                      <div
                        key={potion.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: potion.color }}
                          />
                          <span className="text-sm font-bold text-slate-100 tabular-nums">
                            ×{count}
                          </span>
                        </div>
                        <div className="mt-1.5 truncate text-xs font-semibold text-slate-200">
                          {potion.name}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{potion.desc}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'skills' && (
            <div className="space-y-5">
              {/* Top SP Bar */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-sky-300/25 bg-slate-950/60 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-sky-200">
                    <Sparkles className="h-4 w-4 text-sky-300" />
                    <span>
                      {currentJob.name} · 机动与构筑（剩余技能点：
                      <span className="ml-1 text-base text-amber-300 tabular-nums">{availableSp}</span>）
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    每次升级自动获 +2 技能点，可强化主动技能与专属被动，随时免费洗点切换流派。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onResetSkillPoints();
                    showFeedback('ok', '技能点已全部免费重置！');
                  }}
                  className="h-10 shrink-0 whitespace-nowrap rounded-lg border border-sky-300/35 bg-sky-500/15 px-4 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/30"
                >
                  免费重置技能点
                </button>
              </div>

              {/* Job Unique Mobility Card */}
              <div className="rounded-xl border border-emerald-300/25 bg-emerald-950/20 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <kbd className="rounded bg-emerald-500/25 px-2 py-0.5 font-mono text-xs font-bold text-emerald-200">
                      Shift / L
                    </kbd>
                    <span className="font-bold text-emerald-100">{currentJob.mobility.name}</span>
                    <span className="text-xs text-emerald-300/90">· {currentJob.mobility.airTrait}</span>
                  </div>
                  <span className="text-xs text-slate-300 tabular-nums">
                    冷却 {(currentJob.mobility.cooldown * stats.dashCdMul).toFixed(1)}s
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-300">{currentJob.mobility.desc}</p>
              </div>

              {/* Active Skills Upgrades */}
              <div>
                <h3 className="mb-2.5 text-sm font-semibold text-amber-100/90">
                  主动技能强化（最高 Lv.5 · 每级伤害+20% / 冷却-5%）
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {currentJob.skills.map((sk) => {
                    const lv = getSkillLevel(save, sk.id);
                    const locked = save.jobTier < sk.minTier;
                    const canUp = availableSp > 0 && lv < 5;
                    return (
                      <div
                        key={sk.id}
                        className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/55 p-3.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-100">
                              <kbd className="mr-1.5 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                                {sk.key}
                              </kbd>
                              {sk.name}
                            </span>
                            <span className="text-xs font-bold tabular-nums text-sky-300">
                              Lv.{lv}/5
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-400">{sk.desc}</p>
                          <div className="mt-2 text-[11px] text-amber-200/85 tabular-nums">
                            当前伤害倍率 +{Math.round((lv - 1) * 20)}% · MP {Math.max(6, sk.mpCost - Math.floor((lv - 1) / 2))}
                            {locked ? ` · ${sk.minTier}转解锁` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canUp}
                          onClick={() => {
                            if (onUpgradeSkill(sk.id)) showFeedback('ok', `「${sk.name}」升至 Lv.${lv + 1}`);
                          }}
                          className={`mt-3 h-9 w-full rounded-lg text-xs font-semibold transition ${
                            lv >= 5
                              ? 'bg-emerald-500/20 text-emerald-200 cursor-default'
                              : canUp
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {lv >= 5 ? '已满级' : '投入 1 SP 强化'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Passive Tree */}
              <div>
                <h3 className="mb-2.5 text-sm font-semibold text-amber-100/90">
                  职业专属被动（最高 Lv.5 · 自由组合流派）
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {currentJob.passives.map((ps) => {
                    const lv = getPassiveLevel(save, ps.id);
                    const canUp = availableSp > 0 && lv < ps.maxLevel;
                    return (
                      <div
                        key={ps.id}
                        className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/55 p-3.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold" style={{ color: ps.accent }}>
                              {ps.name}
                            </span>
                            <span className="text-xs font-bold tabular-nums text-amber-300">
                              Lv.{lv}/{ps.maxLevel}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-400">{ps.desc}</p>
                          <div className="mt-2 text-[11px] font-medium text-emerald-300/90">
                            每级：{ps.perLevelLabel}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canUp}
                          onClick={() => {
                            if (onUpgradePassive(ps.id)) showFeedback('ok', `「${ps.name}」升至 Lv.${lv + 1}`);
                          }}
                          className={`mt-3 h-9 w-full rounded-lg text-xs font-semibold transition ${
                            lv >= ps.maxLevel
                              ? 'bg-emerald-500/20 text-emerald-200 cursor-default'
                              : canUp
                                ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {lv >= ps.maxLevel ? '已满级' : '投入 1 SP 学习'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'class' && (
            <div className="space-y-6">
              {/* Advancement Banner */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-300/25 bg-slate-950/60 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                    <Sparkles className="h-4 w-4 text-amber-300" />
                    <span>
                      当前职业：{currentJob.name} · {currentTierInfo.title}（{save.jobTier}转）
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {advanceReq
                      ? `下一阶转职需要达到 Lv.${advanceReq}（当前 Lv.${save.level}），转职后全属性与技能倍率显著提升。`
                      : '已达成三转巅峰觉醒！仍可自由切换体验四大职业。'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!readyToAdvance}
                  onClick={handleAdvance}
                  className={`h-10 shrink-0 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition ${
                    readyToAdvance
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      : 'cursor-not-allowed bg-slate-800 text-slate-500'
                  }`}
                >
                  {advanceReq ? (readyToAdvance ? '立即转职觉醒' : `Lv.${advanceReq} 可转职`) : '已满转'}
                </button>
              </div>

              {/* 4 Classes */}
              <div>
                <h3 className="mb-2.5 text-sm font-semibold text-amber-100/90">四大职业自由切换</h3>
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
                            : 'border-slate-800 bg-slate-950/50'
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
                              showFeedback('ok', `已切换职业为「${job.name}」`);
                            }}
                            className={`h-9 shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition ${
                              active
                                ? 'bg-emerald-500/20 text-emerald-200'
                                : 'bg-slate-800 text-slate-200 hover:bg-amber-400 hover:text-slate-950'
                            }`}
                          >
                            {active ? '当前职业' : '切换'}
                          </button>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2">
                          {job.skills.map((sk) => (
                            <div
                              key={sk.id}
                              className="rounded-lg border border-slate-800/80 bg-slate-900/75 px-2.5 py-2"
                            >
                              <div className="truncate text-xs font-semibold text-amber-100">
                                {sk.key} · {sk.name}
                              </div>
                              <div className="mt-0.5 truncate text-[11px] text-slate-400">
                                {sk.mpCost} MP
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Companion Pets */}
              <div>
                <h3 className="mb-2.5 flex items-center justify-between text-sm font-semibold text-amber-100/90">
                  <span>同行灵伴</span>
                  <span className="flex items-center gap-1 text-xs font-medium text-amber-300 tabular-nums">
                    <Coins className="h-3.5 w-3.5" />
                    {save.coins.toLocaleString()} 金币
                  </span>
                </h3>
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
                            : 'border-slate-800 bg-slate-950/50'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white/15"
                                style={{ backgroundColor: pet.primaryColor }}
                              />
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
                            <p className="mt-1 text-[10px] text-sky-300">{getPetEvoTitle(petLv)}</p>
                          )}
                          <p className="mt-1 text-xs text-amber-200/90">{bonus.label}</p>
                          <p className="mt-1 text-[11px] text-slate-300">
                            主动技(G)：<span className="font-semibold" style={{ color: petSkill.color }}>{petSkill.name}</span> · {petSkill.desc}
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
                            {active ? '同行中' : unlocked ? '设为同行' : `解锁 · ${pet.unlockCostCoins} 金币`}
                          </button>
                          {unlocked && (
                            <button
                              type="button"
                              disabled={!canEvolve}
                              onClick={() => {
                                if (onEvolvePet(pet.id)) {
                                  showFeedback('ok', `「${pet.name}」进化至 Lv.${petLv + 1}！`);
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
              </div>
            </div>
          )}

          {tab === 'save' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/55 p-4">
                <h3 className="text-sm font-bold text-amber-100">导出本地存档</h3>
                <p className="mt-1 text-xs text-slate-400">
                  所有进度自动保存在浏览器本地存储中。你可以随时导出 JSON 备份文件，方便跨设备迁移或防丢失。
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onExportSave();
                    showFeedback('ok', '已触发本地 JSON 存档导出');
                  }}
                  className="mt-3 inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg bg-amber-400 px-4 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
                >
                  <Download className="h-4 w-4" />
                  导出 JSON 存档
                </button>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/55 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-amber-100">导入存档备份</h3>
                    <p className="mt-1 text-xs text-slate-400">
                      上传此前导出的 .json 文件，或在下方直接粘贴存档文本覆盖当前进度。
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-sky-400/35 bg-sky-500/15 px-4 text-sm font-semibold text-sky-200 transition hover:bg-sky-500/25"
                  >
                    <Upload className="h-4 w-4" />
                    选择 .json 文件
                  </button>
                </div>

                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  rows={5}
                  placeholder="在此粘贴导出的 JSON 存档内容..."
                  className="mt-3 w-full rounded-xl border border-slate-700/80 bg-slate-900 p-3 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
                />

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleImportText}
                    className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                  >
                    <Check className="h-4 w-4" />
                    导入粘贴的存档
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'cosmetics' && (() => {
            const unlockedTrails = save.unlockedTrails ?? ['default'];
            const activeTrail = save.activeTrailId ?? 'default';
            const activeTitle = save.activeTitleId ?? 'novice';
            const sprintBest = loadSprintBestScore();
            return (
              <div className="space-y-6">
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-amber-200">
                      闪避残影拖尾（纯金币解锁，零氪可拿满）
                    </h3>
                    <span className="text-xs text-slate-400 tabular-nums">
                      当前金币：{save.coins}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {TRAIL_SKINS.map((skin) => {
                      const unlocked = unlockedTrails.includes(skin.id);
                      const equipped = activeTrail === skin.id;
                      return (
                        <div
                          key={skin.id}
                          className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                            equipped
                              ? 'border-amber-300/75 bg-amber-400/10'
                              : 'border-white/10 bg-slate-950/60'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className="h-10 w-10 shrink-0 rounded-xl border border-white/20"
                              style={{
                                background: `linear-gradient(135deg, ${skin.color}, ${skin.accent})`,
                              }}
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white">{skin.name}</div>
                              <div className="truncate text-xs text-slate-400">
                                {unlocked ? (equipped ? '当前使用中' : '已拥有') : `${skin.price} 金币`}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const res = onBuyOrEquipTrail(skin.id);
                              setFeedback({ type: res.ok ? 'ok' : 'err', text: res.message });
                            }}
                            disabled={equipped}
                            className={`h-9 shrink-0 rounded-lg px-3.5 text-xs font-bold transition ${
                              equipped
                                ? 'bg-emerald-500/20 text-emerald-200'
                                : unlocked
                                  ? 'bg-slate-800 text-amber-200 hover:bg-slate-700'
                                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                            }`}
                          >
                            {equipped ? '已装备' : unlocked ? '装备' : `${skin.price}G 购买`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section>
                  <h3 className="mb-3 text-sm font-bold text-sky-200">
                    头顶成就称号（达成挑战自动解锁）
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {PLAYER_TITLES.map((t) => {
                      const unlocked = t.check(save, sprintBest);
                      const active = activeTitle === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            const res = onSelectTitle(t.id);
                            setFeedback({ type: res.ok ? 'ok' : 'err', text: res.message });
                          }}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition ${
                            active
                              ? 'border-amber-300/75 bg-amber-400/10'
                              : unlocked
                                ? 'border-white/15 bg-slate-950/60 hover:border-sky-300/50'
                                : 'border-white/10 bg-slate-950/35 opacity-60'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-black" style={{ color: t.color }}>
                              {t.label}
                            </div>
                            <div className="truncate text-[11px] text-slate-400">
                              {t.unlockHint}
                            </div>
                          </div>
                          <span className="shrink-0 text-xs font-bold text-slate-200">
                            {active ? '佩戴中' : unlocked ? '点击佩戴' : '未解锁'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
