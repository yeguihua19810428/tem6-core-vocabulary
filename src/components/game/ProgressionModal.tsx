import React, { useMemo, useState } from 'react';
import {
  X,
  ClipboardList,
  BookOpen,
  Award,
  Check,
  Coins,
  ScrollText,
  Sparkles,
  Star,
} from 'lucide-react';
import type { GameSave } from '../../game/types';
import {
  ACHIEVEMENTS,
  computeAchievementStats,
  computeCodexStats,
  createDailyState,
  getDailyQuestById,
  getTodayKey,
  MONSTER_CODEX_CATALOG,
} from '../../game/systems';

interface ProgressionModalProps {
  save: GameSave;
  onClose: () => void;
  onClaimDailyQuest: (questId: string) => boolean;
  onClaimAchievement: (achId: string) => boolean;
}

type TabKey = 'daily' | 'codex' | 'achievements';

export const ProgressionModal: React.FC<ProgressionModalProps> = ({
  save,
  onClose,
  onClaimDailyQuest,
  onClaimAchievement,
}) => {
  const [tab, setTab] = useState<TabKey>('daily');

  const todayKey = getTodayKey();
  const dailyState = useMemo(
    () => (save.dailyState?.dateKey === todayKey ? save.dailyState : createDailyState(todayKey)),
    [save.dailyState, todayKey],
  );

  const codexStats = useMemo(() => computeCodexStats(save), [save]);
  const achStats = useMemo(() => computeAchievementStats(save), [save]);

  const dailyClaimable = dailyState.questIds.filter((qid) => {
    if (dailyState.claimedIds.includes(qid)) return false;
    const def = getDailyQuestById(qid);
    return def ? (dailyState.progress[def.metric] ?? 0) >= def.target : false;
  }).length;

  const achClaimable = ACHIEVEMENTS.filter((ach) => {
    if (save.claimedAchievements?.includes(ach.id)) return false;
    const { cur, target } = ach.check(save);
    return cur >= target;
  }).length;

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-200/25 bg-slate-900/95 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="text-lg font-bold text-white">冒险档案 · 委托 / 图鉴 / 徽章</h2>
            <p className="text-[11px] text-slate-400">
              图鉴星级 {codexStats.totalStars}/{codexStats.maxStars} · 成就 {save.claimedAchievements?.length ?? 0}/{ACHIEVEMENTS.length} · 今日日期 {todayKey}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-white/10 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setTab('daily')}
            className={`relative flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'daily'
                ? 'border-amber-300/60 bg-amber-400/20 text-amber-100'
                : 'border-white/10 bg-slate-950/50 text-slate-300 hover:bg-white/5'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            每日委托
            {dailyClaimable > 0 && (
              <span className="ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {dailyClaimable}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('codex')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'codex'
                ? 'border-sky-300/60 bg-sky-400/20 text-sky-100'
                : 'border-white/10 bg-slate-950/50 text-slate-300 hover:bg-white/5'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            怪物图鉴
          </button>
          <button
            type="button"
            onClick={() => setTab('achievements')}
            className={`relative flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'achievements'
                ? 'border-purple-300/60 bg-purple-400/20 text-purple-100'
                : 'border-white/10 bg-slate-950/50 text-slate-300 hover:bg-white/5'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            成就徽章
            {achClaimable > 0 && (
              <span className="ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {achClaimable}
              </span>
            )}
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'daily' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-300/20 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-100">
                每日零点自动轮换 3 项悬赏委托，完成后可领取金币、星辉强化卷与洗练星石。
              </div>
              {dailyState.questIds.map((qid) => {
                const def = getDailyQuestById(qid);
                if (!def) return null;
                const progress = Math.min(def.target, dailyState.progress[def.metric] ?? 0);
                const pct = Math.min(100, Math.round((progress / def.target) * 100));
                const done = progress >= def.target;
                const claimed = dailyState.claimedIds.includes(qid);
                return (
                  <div
                    key={qid}
                    className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                      claimed
                        ? 'border-emerald-400/20 bg-emerald-950/20 opacity-75'
                        : done
                          ? 'border-amber-300/50 bg-amber-500/10'
                          : 'border-white/10 bg-slate-950/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{def.title}</span>
                        <span className="text-xs text-slate-400">{def.desc}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full transition-all ${done ? 'bg-amber-400' : 'bg-sky-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold tabular-nums text-slate-300">
                          {progress}/{def.target}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                        <span className="flex items-center gap-1 text-amber-300">
                          <Coins className="h-3 w-3" />+{def.rewardCoins}
                        </span>
                        <span className="flex items-center gap-1 text-sky-300">
                          <ScrollText className="h-3 w-3" />强化卷+{def.rewardScrolls}
                        </span>
                        <span className="flex items-center gap-1 text-purple-300">
                          <Sparkles className="h-3 w-3" />洗练石+{def.rewardStones}
                        </span>
                        <span className="text-emerald-300">EXP+{def.rewardExp}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!done || claimed}
                      onClick={() => onClaimDailyQuest(qid)}
                      className={`flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg px-4 text-xs font-bold transition ${
                        claimed
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : done
                            ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                            : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {claimed ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          已领取
                        </>
                      ) : done ? (
                        '领取奖励'
                      ) : (
                        '进行中'
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'codex' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-sky-300/25 bg-sky-400/10 px-4 py-2.5 text-xs text-sky-100">
                <span className="font-bold">图鉴累计永久加成：</span>
                <span>攻击 +{codexStats.atkBonus}</span>
                <span>生命 +{codexStats.hpBonus}</span>
                <span>防御 +{codexStats.defBonus}</span>
                <span>金币 +{Math.round(codexStats.coinBonus * 100)}%</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {MONSTER_CODEX_CATALOG.map((entry) => {
                  const kills = save.monsterKills?.[entry.id] ?? 0;
                  const stars = entry.thresholds.filter((t) => kills >= t).length;
                  const nextTarget = entry.thresholds[stars] ?? entry.thresholds[2];
                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                        entry.isBoss
                          ? 'border-amber-300/30 bg-amber-950/20'
                          : 'border-white/10 bg-slate-950/60'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-8 w-8 shrink-0 rounded-lg border border-white/15"
                          style={{ backgroundColor: entry.color }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-white">{entry.name}</span>
                            {entry.isBoss && (
                              <span className="rounded bg-amber-400/20 px-1 text-[9px] font-bold text-amber-300">
                                首领
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {entry.biomeName} · {entry.bonusLabel}
                          </div>
                          <div className="mt-0.5 text-[10px] tabular-nums text-slate-300">
                            已击败 {kills} / {nextTarget}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        {[0, 1, 2].map((i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < stars ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'achievements' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-purple-300/25 bg-purple-400/10 px-4 py-2.5 text-xs text-purple-100">
                <span className="font-bold">徽章永久加成：</span>
                <span>攻击 +{achStats.atkBonus}</span>
                <span>生命 +{achStats.hpBonus}</span>
                <span>暴击 +{Math.round(achStats.critBonus * 100)}%</span>
                <span>移速 +{achStats.speedBonus}</span>
                <span>金币 +{Math.round(achStats.coinBonus * 100)}%</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {ACHIEVEMENTS.map((ach) => {
                  const { cur, target } = ach.check(save);
                  const done = cur >= target;
                  const claimed = save.claimedAchievements?.includes(ach.id) ?? false;
                  const pct = Math.min(100, Math.round((cur / target) * 100));
                  return (
                    <div
                      key={ach.id}
                      className={`flex flex-col gap-2 rounded-xl border p-3.5 ${
                        claimed
                          ? 'border-emerald-400/25 bg-emerald-950/20'
                          : done
                            ? 'border-amber-300/50 bg-amber-500/10'
                            : 'border-white/10 bg-slate-950/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: ach.color }} />
                            <span className="text-xs font-bold text-white">{ach.title}</span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">{ach.desc}</div>
                        </div>
                        <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                          {ach.statBonusLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full ${done ? 'bg-amber-400' : 'bg-purple-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[10px] tabular-nums text-slate-300">
                          {cur}/{target}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-slate-300">
                          +{ach.rewardCoins}金币 · +{ach.rewardScrolls}卷 · +{ach.rewardStones}石
                        </span>
                        <button
                          type="button"
                          disabled={!done || claimed}
                          onClick={() => onClaimAchievement(ach.id)}
                          className={`rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                            claimed
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : done
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {claimed ? '已达成' : done ? '领取' : '未达成'}
                        </button>
                      </div>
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
