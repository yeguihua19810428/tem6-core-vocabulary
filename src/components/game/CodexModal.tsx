import React, { useEffect, useMemo, useState } from 'react';
import { X, Volume2, Search, BookOpen, AlertCircle, CheckCircle2 } from 'lucide-react';
import { CONTINENTS, loadContinentUnits } from '../../data';
import type { GameSave } from '../../game/types';
import type { ContinentId, VocabItem } from '../../types';

interface CodexModalProps {
  save: GameSave;
  onClose: () => void;
  onSpeakWord: (word: string) => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({
  save,
  onClose,
  onSpeakWord,
}) => {
  const [tab, setTab] = useState<'codex' | 'mistakes'>('codex');
  const [continentId, setContinentId] = useState<ContinentId>('c1');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [wordsByContinent, setWordsByContinent] = useState<Partial<Record<ContinentId, VocabItem[]>>>({});

  useEffect(() => {
    if (tab !== 'codex') return;
    if (wordsByContinent[continentId]) return;
    let alive = true;
    setLoading(true);
    loadContinentUnits(continentId)
      .then((units) => {
        if (!alive) return;
        const flat: VocabItem[] = [];
        for (const u of units) {
          for (const w of u.words) flat.push(w);
        }
        setWordsByContinent((prev) => ({ ...prev, [continentId]: flat }));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [tab, continentId, wordsByContinent]);

  const activeWords = useMemo(() => {
    const list = wordsByContinent[continentId] ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (w) =>
        w.word.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q)
    );
  }, [wordsByContinent, continentId, search]);

  const mistakes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.values(save.mistakes)
      .filter((m) =>
        !q
          ? true
          : m.word.toLowerCase().includes(q) || m.meaning.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(a.mastered) - Number(b.mastered) || b.errorCount - a.errorCount || b.lastWrongAt - a.lastWrongAt);
  }, [save.mistakes, search]);

  const masteredTotal = useMemo(
    () => Object.values(save.wordMastery).filter((m) => m.correct > 0).length,
    [save.wordMastery]
  );

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-amber-200/25 bg-slate-900/95 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-lg font-bold text-amber-100">星象词典 · 错题温习</h2>
            <p className="text-xs text-slate-400 tabular-nums">
              已共鸣掌握 {masteredTotal}/2562 词 · 错题本 {Object.keys(save.mistakes).length} 词
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭词典"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-800/80 text-slate-200 hover:border-amber-300/50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/50 px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('codex')}
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                tab === 'codex'
                  ? 'border-amber-300/75 bg-amber-400/20 text-amber-100'
                  : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              六级词库图鉴
            </button>
            <button
              type="button"
              onClick={() => setTab('mistakes')}
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                tab === 'mistakes'
                  ? 'border-rose-300/75 bg-rose-500/20 text-rose-100'
                  : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5" />
              错题温习 ({Object.keys(save.mistakes).length})
            </button>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索英文或中文释义..."
              className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950/90 pl-8 pr-3 text-xs text-slate-100 outline-none focus:border-amber-300/65"
            />
          </div>
        </div>

        {/* Continent Selector (codex tab) */}
        {tab === 'codex' && (
          <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2 sm:px-5">
            {CONTINENTS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setContinentId(c.id)}
                className={`h-8 rounded-lg border px-2.5 text-xs whitespace-nowrap shrink-0 transition ${
                  continentId === c.id
                    ? 'border-sky-300/70 bg-sky-400/20 font-semibold text-sky-100'
                    : 'border-white/10 bg-slate-950/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                {c.shortName} ({c.wordCount})
              </button>
            ))}
          </div>
        )}

        {/* Word List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'codex' ? (
            loading ? (
              <div className="py-12 text-center text-sm text-slate-400">
                正在载入本大陆六级词典...
              </div>
            ) : activeWords.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                未找到匹配词汇
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeWords.map((w) => {
                  const rec = save.wordMastery[w.id];
                  return (
                    <div
                      key={w.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/65 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="text-sm font-bold text-white">{w.word}</span>
                          {w.phonetic && (
                            <span className="text-[11px] text-slate-400">{w.phonetic}</span>
                          )}
                          {rec && rec.correct > 0 && (
                            <span className="flex items-center gap-0.5 text-[10px] text-emerald-300 tabular-nums">
                              <CheckCircle2 className="h-3 w-3" />
                              ×{rec.correct}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-slate-200">
                          {w.pos && (
                            <span className="mr-1 font-mono text-[10px] text-amber-300">
                              {w.pos}
                            </span>
                          )}
                          {w.meaning}
                        </div>
                        {w.exampleEn && (
                          <p className="mt-1 text-[11px] text-slate-400">
                            {w.exampleEn}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onSpeakWord(w.word)}
                        title="朗读"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 transition hover:border-amber-300/60 hover:text-amber-200"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          ) : mistakes.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              错题本目前为空。在冒险中不小心点错的六级词魂会自动收录到这里。
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {mistakes.map((m) => (
                <div
                  key={m.vocabId}
                  className="flex items-start justify-between gap-2 rounded-xl border border-rose-300/20 bg-slate-950/65 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-bold text-white">{m.word}</span>
                      {m.phonetic && (
                        <span className="text-[11px] text-slate-400">{m.phonetic}</span>
                      )}
                      <span className="text-[10px] tabular-nums text-rose-300">
                        错 {m.errorCount} 次
                      </span>
                      {m.mastered && (
                        <span className="text-[10px] text-emerald-300">已复习掌握</span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-200">{m.meaning}</div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      来源：{m.unitLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeakWord(m.word)}
                    title="朗读"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 transition hover:border-amber-300/60 hover:text-amber-200"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
