import React, { useMemo, useState } from 'react';
import { X, Star, Shield, Cpu, ArrowRight, Check } from 'lucide-react';
import { BUILTIN_UNIT_SUMMARIES, CONTINENTS } from '../../data';
import { BOSS_ABILITY_LABELS, getTechCost, MAP_LAYOUTS, OPERATIONS, TECH_UPGRADES } from '../../game/td/data';
import type { TdSave, TechUpgradeDef } from '../../game/td/types';
import type { ContinentId } from '../../types';

interface TdSectorSelectProps {
  save: TdSave;
  activeOpId: string;
  initialTab?: 'sectors' | 'tech';
  onClose: () => void;
  onDeploy: (opId: string) => void;
  onUpgradeTech: (id: TechUpgradeDef['id']) => void;
}

export const TdSectorSelect: React.FC<TdSectorSelectProps> = ({
  save,
  activeOpId,
  initialTab = 'sectors',
  onClose,
  onDeploy,
  onUpgradeTech,
}) => {
  const [tab, setTab] = useState<'sectors' | 'tech'>(initialTab);
  const [selectedSector, setSelectedSector] = useState<ContinentId>(() => {
    const found = OPERATIONS.find((o) => o.id === activeOpId);
    return found?.continentId ?? CONTINENTS[0].id;
  });

  const sectorOps = useMemo(
    () => OPERATIONS.filter((o) => o.continentId === selectedSector),
    [selectedSector],
  );

  const totalStars = useMemo(
    () => Object.values(save.opStars).reduce((acc, s) => acc + s, 0),
    [save.opStars],
  );

  const unitWordCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const u of BUILTIN_UNIT_SUMMARIES) {
      map.set(u.id, u.wordCount);
    }
    return map;
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070d]/82 p-3 backdrop-blur-sm sm:p-6">
      <div className="clip-tactical flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden border border-slate-400/20 bg-[#0b111e] text-slate-100 shadow-2xl">
        {/* Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#080d17] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-4">
            <div>
              <div className="font-mono text-[10px] tracking-[0.24em] text-slate-400 uppercase">
                COMMAND TERMINAL · 战略部署
              </div>
              <h2 className="mt-0.5 text-lg font-bold tracking-[0.1em] text-slate-50">
                {tab === 'sectors' ? '战区行动列表 · 21 关' : '指挥部科技矩阵'}
              </h2>
            </div>

            <div className="hidden h-7 w-px bg-white/10 sm:block" />

            <div className="flex border border-white/10 bg-[#060911]">
              <button
                type="button"
                onClick={() => setTab('sectors')}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold tracking-wider transition ${
                  tab === 'sectors'
                    ? 'bg-cyan-400/15 text-cyan-200 border-b-2 border-cyan-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>战区部署</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('tech')}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold tracking-wider transition ${
                  tab === 'tech'
                    ? 'bg-amber-400/15 text-amber-200 border-b-2 border-amber-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>指挥部科技</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
              <div className="flex items-center gap-1.5 text-amber-300">
                <Star className="h-3.5 w-3.5 fill-amber-300" />
                <span>{totalStars} / {OPERATIONS.length * 3}</span>
              </div>
              <div className="border-l border-white/10 pl-4 text-cyan-300">
                <span className="text-[10px] tracking-wider text-slate-500">SHARDS </span>
                <span className="font-bold">{save.shards}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center border border-white/10 bg-[#101829] text-slate-300 transition hover:border-slate-300/40 hover:text-white"
              aria-label="关闭"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'sectors' ? (
            <div className="flex flex-col gap-5">
              {/* Sector selector strip */}
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
                {CONTINENTS.map((c) => {
                  const ops = OPERATIONS.filter((o) => o.continentId === c.id);
                  const sectorStars = ops.reduce((sum, o) => sum + (save.opStars[o.id] ?? 0), 0);
                  const sectorMistakes = Object.values(save.mistakes).filter(
                    (m) => !m.mastered && m.continentId === c.id,
                  ).length;
                  const isActive = c.id === selectedSector;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedSector(c.id)}
                      className={`border px-3 py-2.5 text-left transition ${
                        isActive
                          ? 'border-cyan-400/70 bg-cyan-400/10 text-slate-50'
                          : 'border-white/10 bg-[#0d1424] text-slate-400 hover:border-white/25 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] tracking-wider">
                        <span className={isActive ? 'text-cyan-300' : 'text-slate-500'}>
                          SEC-0{c.index}
                        </span>
                        <span className="tabular-nums text-amber-300/90">{sectorStars}/9★</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-semibold">{c.shortName}</span>
                        {sectorMistakes > 0 && (
                          <span className="shrink-0 font-mono text-[10px] text-rose-300 tabular-nums">
                            生词 {sectorMistakes}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 3 Operation cards for active sector */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {sectorOps.map((op) => {
                  const stars = save.opStars[op.id] ?? 0;
                  const layout = MAP_LAYOUTS[op.mapLayoutId];
                  const isCurrent = op.id === activeOpId;
                  const opWordCount = op.unitIds.reduce((sum, id) => sum + (unitWordCountMap.get(id) ?? 0), 0);
                  const bossShort = BOSS_ABILITY_LABELS[op.bossAbility].split('（')[0];
                  return (
                    <div
                      key={op.id}
                      className={`clip-tactical-sm flex flex-col justify-between border bg-[#0d1526] p-5 transition ${
                        isCurrent
                          ? 'border-amber-400/60 shadow-[0_0_24px_rgba(245,158,11,0.12)]'
                          : 'border-white/12 hover:border-cyan-400/45'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-mono text-[11px] font-semibold tracking-[0.18em]"
                            style={{ color: op.accentColor }}
                          >
                            {op.code}
                          </span>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3].map((i) => (
                              <Star
                                key={i}
                                className={`h-3.5 w-3.5 ${
                                  i <= stars
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-700'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <h3 className="mt-2.5 text-base font-bold tracking-wide text-slate-50">
                          {op.name}
                        </h3>

                        <div className="mt-3 space-y-1.5 border-t border-white/10 pt-3 font-mono text-[11px] text-slate-400">
                          <div className="flex items-center justify-between">
                            <span>地形 / 波次特性</span>
                            <span className="text-slate-200">
                              {layout?.name ?? op.mapLayoutId} · {op.themeLabel}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>波次 / 起始DP</span>
                            <span className="tabular-nums text-slate-200">
                              {op.waves.length} W · {op.startingDp} DP
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>仲裁者词缀</span>
                            <span className="text-rose-300/95">{bossShort}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>覆盖 CET-6 词池</span>
                            <span className="tabular-nums text-emerald-300">
                              {op.unitIds.length} 单元 · {opWordCount} 词
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>危险等级</span>
                            <span className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((d) => (
                                <span
                                  key={d}
                                  className={`h-2 w-3 ${
                                    d <= op.difficulty ? 'bg-rose-400' : 'bg-slate-800'
                                  }`}
                                />
                              ))}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>首次通关奖励</span>
                            <span className="tabular-nums text-cyan-300">+{op.shardReward} SHARDS</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeploy(op.id)}
                        className="clip-tactical-sm mt-5 flex w-full items-center justify-center gap-2 bg-slate-100 px-4 py-2.5 text-xs font-bold tracking-[0.16em] text-[#060911] transition hover:bg-amber-400"
                      >
                        <span>{isCurrent ? '重新部署' : '投入行动'}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-white/10 pt-3 font-mono text-[11px] text-slate-500">
                所有战区已开放自由部署 · 每个战区绑定独立 CET-6 核心词单元，战斗词频流自动沉浸展示并支持 [B] 随时标生词、[C] 主动破译超频。
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between border border-cyan-400/20 bg-cyan-400/5 px-4 py-3 text-xs text-slate-300">
                <span>使用战区结算获得的战术碎片永久强化全队战力与破译超频协议。</span>
                <span className="font-mono font-bold text-cyan-300 tabular-nums">
                  可用碎片：{save.shards}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {TECH_UPGRADES.map((def) => {
                  const lv = save.techLevels[def.id] ?? 0;
                  const maxed = lv >= def.maxLevel;
                  const cost = getTechCost(def, lv);
                  const canAfford = !maxed && save.shards >= cost;
                  return (
                    <div
                      key={def.id}
                      className="clip-tactical-sm flex flex-col justify-between border border-white/12 bg-[#0d1526] p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span
                            className="font-mono text-[10px] font-semibold tracking-[0.2em]"
                            style={{ color: def.accent }}
                          >
                            {def.code}
                          </span>
                          <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                            {def.perLevelLabel}
                          </span>
                        </div>

                        <div className="mt-1.5 flex items-baseline justify-between gap-2">
                          <h3 className="text-sm font-bold text-slate-50">{def.name}</h3>
                          <span className="font-mono text-xs text-slate-400 tabular-nums">
                            LV {lv}/{def.maxLevel}
                          </span>
                        </div>

                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{def.desc}</p>

                        {/* Pip progress bar */}
                        <div className="mt-3 flex gap-1.5">
                          {Array.from({ length: def.maxLevel }).map((_, i) => (
                            <span
                              key={i}
                              className="h-1.5 flex-1 transition"
                              style={{
                                backgroundColor: i < lv ? def.accent : 'rgba(148,163,184,0.16)',
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                        <span className="font-mono text-[11px] text-slate-400">
                          {maxed ? '已达最高阶' : `升级消耗 ${cost} SHARDS`}
                        </span>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUpgradeTech(def.id)}
                          className={`clip-tactical-sm flex items-center gap-1.5 px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-wider transition ${
                            maxed
                              ? 'cursor-default border border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                              : canAfford
                                ? 'bg-amber-400 text-[#060911] hover:bg-amber-300'
                                : 'cursor-not-allowed border border-white/10 bg-slate-900 text-slate-600'
                          }`}
                        >
                          {maxed ? (
                            <>
                              <Check className="h-3 w-3" />
                              <span>MAX</span>
                            </>
                          ) : (
                            <span>UPGRADE</span>
                          )}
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
