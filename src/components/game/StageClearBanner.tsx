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
  Download,
  Shield,
  Flame,
} from 'lucide-react';
import { JOB_SPRITE_URLS } from '../../game/assets';
import { exportBattlePosterPng } from '../../game/poster';
import type { GameSave, JobId, StageSummary } from '../../game/types';

interface StageClearBannerProps {
  summary: StageSummary;
  save: GameSave;
  jobId: JobId;
  onNextStage: (stageId: string) => void;
  onEnterTower: (floor: number, riskMode?: boolean) => void;
  onRetry: () => void;
  onOpenWorldMap: () => void;
  onEnterTown: () => void;
  onOpenMentor: () => void;
  onSpeakWord: (word: string) => void;
}

export const StageClearBanner: React.FC<StageClearBannerProps> = ({
  summary,
  save,
  jobId,
  onNextStage,
  onEnterTower,
  onRetry,
  onOpenWorldMap,
  onEnterTown,
  onOpenMentor,
  onSpeakWord,
}) => {
  const win = summary.victory;

  const rank = summary.styleRank ?? (win ? 'A' : 'D');
  const rankColor =
    rank === 'SSS'
      ? 'text-fuchsia-300'
      : rank === 'SS'
        ? 'text-rose-300'
        : rank === 'S'
          ? 'text-amber-300'
          : rank === 'A'
            ? 'text-orange-300'
            : 'text-sky-200';

  return (
    <div className="pointer-events-auto fixed inset-0 z-35 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-2xl border border-amber-200/35 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 p-5 text-slate-100 shadow-2xl">
        {/* Battle Poster Header */}
        <div className="relative flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/70 p-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-16 w-16 shrink-0 items-end justify-center overflow-hidden rounded-xl border border-amber-300/35 bg-gradient-to-b from-amber-400/15 to-slate-900/90 p-1">
              <img
                src={JOB_SPRITE_URLS[jobId]}
                alt=""
                className="h-full w-full object-contain drop-shadow"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.2em] text-amber-300/90">
                {win ? <Trophy className="h-3.5 w-3.5" /> : <Skull className="h-3.5 w-3.5 text-rose-300" />}
                {summary.isNewSpeedRecord ? 'NEW SPEED RECORD!' : win ? 'STAGE CLEAR POSTER' : 'RUN OVER'}
              </div>
              <h2 className="mt-0.5 truncate text-xl font-black text-white">
                {win ? (summary.stageId === 'jump-quest' ? '云端登顶！' : '关卡突破！') : '惜败撤退'}
              </h2>
              <p className="truncate text-xs text-slate-400">
                {summary.stageName}
                {summary.clearTimeSec ? ` · 用时 ${summary.clearTimeSec}s` : ''}
                {summary.isFirstClear ? ' · 首通加成' : ''}
                {summary.towerRiskMode ? ' · 祭坛 RISK ×2' : ''}
                {summary.isDailyRun && (summary.dailyStreak ?? 0) > 0
                  ? ` · 每日连胜 ${summary.dailyStreak} 天`
                  : ''}
              </p>
            </div>
          </div>
          {win && (
            <div className="flex shrink-0 flex-col items-center px-2">
              <span className="text-[9px] font-bold tracking-widest text-slate-400">RANK</span>
              <span className={`text-4xl font-black italic leading-none drop-shadow ${rankColor}`}>
                {rank}
              </span>
            </div>
          )}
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
            <div className="text-[10px] text-slate-400">
              {summary.stageId === 'jump-quest' ? '最佳速通' : '闪避 / 觉醒'}
            </div>
            <div className="mt-0.5 text-sm font-bold tabular-nums text-indigo-300">
              {summary.stageId === 'jump-quest'
                ? `${summary.bestJumpQuestSec ?? summary.clearTimeSec ?? '--'}s`
                : `${summary.dodgeCounters ?? 0} / ${summary.resonanceHits}`}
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
              战利品 · 顺手解锁 {summary.wordsMasteredInStage.length} 个词魂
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
            <>
              <button
                type="button"
                onClick={() => onEnterTower(summary.towerFloor! + 1, false)}
                className="flex h-12 flex-col items-center justify-center rounded-xl bg-gradient-to-r from-sky-400 to-cyan-400 px-2 text-slate-950 transition hover:from-sky-300 hover:to-cyan-300"
              >
                <span className="flex items-center gap-1 text-xs font-black">
                  <Shield className="h-3.5 w-3.5" />
                  稳妥补给门 F{summary.towerFloor + 1}
                </span>
                <span className="text-[10px] font-semibold opacity-80">满血稳攀</span>
              </button>
              <button
                type="button"
                onClick={() => onEnterTower(summary.towerFloor! + 1, true)}
                className="flex h-12 flex-col items-center justify-center rounded-xl bg-gradient-to-r from-fuchsia-500 to-amber-500 px-2 text-white transition hover:from-fuchsia-400 hover:to-amber-400"
              >
                <span className="flex items-center gap-1 text-xs font-black">
                  <Flame className="h-3.5 w-3.5" />
                  赌命祭坛门 F{summary.towerFloor + 1}
                </span>
                <span className="text-[10px] font-bold text-amber-100">满能开局 · 奖 ×2</span>
              </button>
            </>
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
            onClick={() => exportBattlePosterPng(summary, save)}
            className="col-span-2 flex h-10 items-center justify-center gap-1.5 rounded-xl border border-amber-300/45 bg-amber-400/15 text-xs font-bold text-amber-100 transition hover:bg-amber-400/25"
          >
            <Download className="h-3.5 w-3.5 text-amber-300" />
            保存战绩海报 PNG（可晒抖音/群聊）
          </button>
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
