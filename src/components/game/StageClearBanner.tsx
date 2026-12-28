import React from 'react';
import {
  Trophy,
  Skull,
  ArrowRight,
  RotateCcw,
  Map as MapIcon,
  Home,
  Volume2,
  Sparkles,
  Coins,
} from 'lucide-react';
import type { StageSummary } from '../../game/types';

interface StageClearBannerProps {
  summary: StageSummary;
  onNextStage: (stageId: string) => void;
  onEnterTower: (floor: number) => void;
  onRetry: () => void;
  onOpenWorldMap: () => void;
  onEnterTown: () => void;
  onOpenMentor: () => void;
  onSpeakWord: (word: string) => void;
}

export const StageClearBanner: React.FC<StageClearBannerProps> = ({
  summary,
  onNextStage,
  onEnterTower,
  onRetry,
  onOpenWorldMap,
  onEnterTown,
  onOpenMentor,
  onSpeakWord,
}) => {
  const win = summary.victory;

  return (
    <div className="pointer-events-auto fixed inset-0 z-35 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-2xl border border-amber-200/30 bg-slate-900/95 p-5 text-slate-100 shadow-2xl">
        {/* Title */}
        <div className="flex flex-col items-center gap-1.5 text-center">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
              win
                ? 'border-amber-300/60 bg-amber-400/20 text-amber-300'
                : 'border-rose-400/50 bg-rose-500/20 text-rose-300'
            }`}
          >
            {win ? <Trophy className="h-6 w-6" /> : <Skull className="h-6 w-6" />}
          </div>
          <h2 className="text-2xl font-bold text-white">
            {win ? '关卡突破！' : '惜败撤退'}
          </h2>
          <p className="text-xs text-slate-400">
            {summary.stageName}
            {summary.isFirstClear ? ' · 首次通关奖励加成' : ''}
          </p>
        </div>

        {/* Stat Grid */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-slate-950/70 p-2.5 text-center">
            <div className="text-[10px] text-slate-400">获得经验</div>
            <div className="mt-0.5 text-sm font-bold tabular-nums text-sky-300">
              +{summary.expGained}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/70 p-2.5 text-center">
            <div className="text-[10px] text-slate-400">获得金币</div>
            <div className="mt-0.5 flex items-center justify-center gap-1 text-sm font-bold tabular-nums text-amber-300">
              <Coins className="h-3.5 w-3.5" />+{summary.coinsGained}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/70 p-2.5 text-center">
            <div className="text-[10px] text-slate-400">讨伐 / 连击</div>
            <div className="mt-0.5 text-sm font-bold tabular-nums text-emerald-300">
              {summary.kills} / {summary.maxCombo}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/70 p-2.5 text-center">
            <div className="text-[10px] text-slate-400">词魂共鸣</div>
            <div className="mt-0.5 text-sm font-bold tabular-nums text-indigo-300">
              {summary.resonanceHits} 次
            </div>
          </div>
        </div>

        {/* Special Rewards (Scrolls / Stones / Boss Relic) */}
        {((summary.scrollsGained ?? 0) > 0 || (summary.stonesGained ?? 0) > 0 || summary.relicDroppedName) && (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-sky-300/30 bg-sky-500/10 px-3 py-2 text-xs">
            {(summary.scrollsGained ?? 0) > 0 && (
              <span className="font-bold text-sky-200">星辉强化卷 +{summary.scrollsGained}</span>
            )}
            {(summary.stonesGained ?? 0) > 0 && (
              <span className="font-bold text-purple-200">洗练星石 +{summary.stonesGained}</span>
            )}
            {summary.relicDroppedName && (
              <span className="font-bold text-amber-200">💎 首领魂核「{summary.relicDroppedName}」</span>
            )}
          </div>
        )}

        {/* Level up / Job advance notice */}
        {(summary.leveledUp || summary.canAdvanceJob) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/45 bg-amber-400/15 px-3 py-2 text-xs text-amber-100">
            <span className="flex items-center gap-1.5 font-semibold">
              <Sparkles className="h-4 w-4 text-amber-300" />
              {summary.canAdvanceJob
                ? '已达到转职觉醒等级，可前往导师处晋升职业！'
                : '等级提升，基础属性已增强！'}
            </span>
            {summary.canAdvanceJob && (
              <button
                type="button"
                onClick={onOpenMentor}
                className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-300"
              >
                去转职
              </button>
            )}
          </div>
        )}

        {/* Words resonance recap */}
        {summary.wordsMasteredInStage.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <div className="text-xs font-semibold text-slate-300">
              本关顺手记住的词魂（{summary.wordsMasteredInStage.length}）
            </div>
            <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-white/10 bg-slate-950/60 p-2">
              {summary.wordsMasteredInStage.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs hover:bg-white/5"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-bold text-white">{w.word}</span>
                    <span className="ml-2 text-slate-300">{w.meaning}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeakWord(w.word)}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-white/15 text-slate-300 hover:border-amber-300/60 hover:text-amber-200"
                  >
                    <Volume2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          {win && summary.isTowerFloor && summary.towerFloor ? (
            <button
              type="button"
              onClick={() => onEnterTower(summary.towerFloor! + 1)}
              className="col-span-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-400 text-sm font-bold text-slate-950 transition hover:from-sky-300 hover:to-cyan-300"
            >
              继续攀登第 {summary.towerFloor + 1} 层
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : win && summary.nextStageId ? (
            <button
              type="button"
              onClick={() => onNextStage(summary.nextStageId!)}
              className="col-span-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-sm font-bold text-slate-950 transition hover:from-amber-300 hover:to-amber-400"
            >
              前往下一关
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onRetry}
              className="col-span-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-sm font-bold text-slate-950 transition hover:from-amber-300 hover:to-amber-400"
            >
              <RotateCcw className="h-4 w-4" />
              再战一次
            </button>
          )}
          <button
            type="button"
            onClick={onOpenWorldMap}
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-800/80 text-xs font-semibold text-slate-100 hover:border-amber-300/50"
          >
            <MapIcon className="h-3.5 w-3.5 text-amber-300" />
            大陆选关
          </button>
          <button
            type="button"
            onClick={onEnterTown}
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-800/80 text-xs font-semibold text-slate-100 hover:border-emerald-300/50"
          >
            <Home className="h-3.5 w-3.5 text-emerald-300" />
            返回星语村
          </button>
        </div>
      </div>
    </div>
  );
};
