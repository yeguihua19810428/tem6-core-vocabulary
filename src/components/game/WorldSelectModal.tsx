import React, { useMemo, useState } from 'react';
import { X, Home, Crown, CheckCircle2, Swords, TowerControl, Cloud, Flame } from 'lucide-react';
import { BUILTIN_UNIT_SUMMARIES, CONTINENTS } from '../../data';
import {
  getContinentTotalStages,
  isBossStageNumber,
} from '../../game/data';
import { getTodayKey } from '../../game/systems';
import type { GameSave } from '../../game/types';
import type { ContinentId } from '../../types';

interface WorldSelectModalProps {
  save: GameSave;
  currentMapId: string;
  onClose: () => void;
  onEnterTown: () => void;
  onEnterStage: (stageId: string) => void;
  onEnterTower: (floor: number, riskMode?: boolean) => void;
  onEnterJumpQuest: () => void;
  onEnterDailyRun: () => void;
}

export const WorldSelectModal: React.FC<WorldSelectModalProps> = ({
  save,
  currentMapId,
  onClose,
  onEnterTown,
  onEnterStage,
  onEnterTower,
  onEnterJumpQuest,
  onEnterDailyRun,
}) => {
  const dailyDone = save.lastDailyClearDate === getTodayKey();
  const initialContinent = useMemo<ContinentId>(() => {
    const cur = BUILTIN_UNIT_SUMMARIES.find((u) => u.id === currentMapId);
    return cur?.continentId ?? 'c1';
  }, [currentMapId]);

  const [activeContinent, setActiveContinent] = useState<ContinentId>(initialContinent);

  const continentMeta = CONTINENTS.find((c) => c.id === activeContinent) ?? CONTINENTS[0];
  const stages = useMemo(
    () =>
      BUILTIN_UNIT_SUMMARIES.filter((u) => u.continentId === activeContinent).sort(
        (a, b) => a.stageNumber - b.stageNumber
      ),
    [activeContinent]
  );
  const totalInContinent = getContinentTotalStages(activeContinent);
  const clearedInContinent = stages.filter((s) =>
    save.clearedStageIds.includes(s.id)
  ).length;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-amber-200/25 bg-slate-900/95 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-lg font-bold text-amber-100">
              七大大陆 · 自由选关
            </h2>
            <p className="text-xs text-slate-400 tabular-nums">
              全 132 关（2,562 个六级核心词）全部开放 · 已通关 {save.clearedStageIds.length}/132
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEnterTown}
              className="flex h-10 items-center gap-1.5 rounded-lg border border-emerald-300/40 bg-emerald-950/50 px-3 text-xs font-semibold text-emerald-200 whitespace-nowrap shrink-0 transition hover:bg-emerald-900/60"
            >
              <Home className="h-3.5 w-3.5" />
              返回星语村
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭地图"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-800/80 text-slate-200 hover:border-amber-300/50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Special Modes Strip */}
        <div className="grid grid-cols-1 gap-2 border-b border-white/10 bg-slate-950/60 px-4 py-2.5 sm:grid-cols-3 sm:px-5">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-sky-300/35 bg-sky-950/35 px-3.5 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-200">
                <TowerControl className="h-4 w-4 text-sky-300" />
                无尽星象塔
                <span className="text-[10px] font-medium text-sky-300/90 tabular-nums">
                  最高第 {save.bestTowerFloor ?? 0} 层
                </span>
              </div>
              <p className="truncate text-[10px] text-slate-400">
                每层可选补给门/赌命祭坛门 ×2
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {(save.bestTowerFloor ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => onEnterTower((save.bestTowerFloor ?? 0) + 1)}
                  className="h-8 rounded-lg bg-sky-400 px-2.5 text-[11px] font-bold text-slate-950 hover:bg-sky-300"
                >
                  续攀F{(save.bestTowerFloor ?? 0) + 1}
                </button>
              )}
              <button
                type="button"
                onClick={() => onEnterTower(1)}
                className="h-8 rounded-lg border border-sky-300/40 bg-slate-900 px-2.5 text-[11px] font-semibold text-sky-100 hover:bg-sky-900/50"
              >
                第1层
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300/35 bg-emerald-950/35 px-3.5 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                <Cloud className="h-4 w-4 text-emerald-300" />
                云端跳跳乐
                <span className="text-[10px] font-medium text-emerald-300/90 tabular-nums">
                  {save.bestJumpQuestSec ? `最快 ${save.bestJumpQuestSec}s` : `登顶 ${save.jumpQuestsCleared ?? 0} 次`}
                </span>
              </div>
              <p className="truncate text-[10px] text-slate-400">
                45秒机关跑酷冲榜
              </p>
            </div>
            <button
              type="button"
              onClick={onEnterJumpQuest}
              className="h-8 shrink-0 rounded-lg bg-emerald-400 px-3 text-[11px] font-bold text-slate-950 hover:bg-emerald-300"
            >
              出发
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-fuchsia-300/40 bg-fuchsia-950/35 px-3.5 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-fuchsia-200">
                <Flame className="h-4 w-4 text-amber-300" />
                每日挑战
                <span className="text-[10px] font-medium text-amber-200/90 tabular-nums">
                  连胜 {save.dailyStreak ?? 0} 天
                </span>
              </div>
              <p className="truncate text-[10px] text-slate-400">
                {dailyDone ? '今日已完成 · 可重复刷' : '首通奖+180金/+2卷/+1石'}
              </p>
            </div>
            <button
              type="button"
              onClick={onEnterDailyRun}
              className={`h-8 shrink-0 rounded-lg px-3 text-[11px] font-bold ${
                dailyDone
                  ? 'bg-emerald-400/90 text-slate-950 hover:bg-emerald-300'
                  : 'bg-fuchsia-400 text-slate-950 hover:bg-fuchsia-300'
              }`}
            >
              {dailyDone ? '再刷' : '开战'}
            </button>
          </div>
        </div>

        {/* Continent Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 bg-slate-950/50 px-4 py-2.5 sm:px-5">
          {CONTINENTS.map((c) => {
            const active = c.id === activeContinent;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveContinent(c.id)}
                className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'border-amber-300/75 bg-amber-400/20 text-amber-100'
                    : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: c.accentColor }}
                />
                {c.shortName}
              </button>
            );
          })}
        </div>

        {/* Continent Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 sm:px-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">{continentMeta.name}</span>
              <span className="text-xs text-slate-400">{continentMeta.subtitle}</span>
            </div>
          </div>
          <span className="text-xs tabular-nums text-amber-200/90">
            本大陆进度 {clearedInContinent}/{totalInContinent} 关 · {continentMeta.wordCount} 词
          </span>
        </div>

        {/* Stage Grid */}
        <div className="grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
          {stages.map((stage) => {
            const cleared = save.clearedStageIds.includes(stage.id);
            const isBoss = isBossStageNumber(stage.stageNumber, totalInContinent);
            const bestCombo = save.stageBestCombo[stage.id] ?? 0;
            const isCurrent = currentMapId === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onEnterStage(stage.id)}
                className={`flex flex-col gap-2 rounded-xl border p-3 text-left transition hover:-translate-y-0.5 ${
                  isCurrent
                    ? 'border-sky-300/80 bg-sky-950/40'
                    : isBoss
                      ? 'border-amber-300/50 bg-slate-950/85 hover:border-amber-300'
                      : 'border-white/10 bg-slate-950/65 hover:border-amber-200/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {isBoss ? (
                      <Crown className="h-4 w-4 text-amber-300" />
                    ) : (
                      <Swords className="h-3.5 w-3.5 text-slate-400" />
                    )}
                    <span className="text-xs font-bold text-amber-200 tabular-nums">
                      第 {stage.stageNumber} 关{isBoss ? ' · 首领' : ''}
                    </span>
                  </div>
                  {cleared && (
                    <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      已通关
                    </span>
                  )}
                </div>
                <div className="truncate text-sm font-semibold text-slate-100">
                  {stage.title}
                </div>
                <div className="truncate text-[11px] text-slate-400">
                  {stage.previewWords.slice(0, 4).join(' · ')}
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-1.5 text-[11px] tabular-nums text-slate-400">
                  <span>{stage.wordCount} 词魂</span>
                  <span>
                    {bestCombo > 0 ? `最高 ${bestCombo} 连击` : isCurrent ? '当前所在' : '点击出发'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
