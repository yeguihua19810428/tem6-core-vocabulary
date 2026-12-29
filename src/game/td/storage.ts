import type { MistakeRecord } from '../../types';
import type { TechUpgradeDef, TdSave } from './types';
import type { WordMasteryEntry } from '../types';

const TD_STORAGE_KEY = 'rift_protocol_td_save_v1';
const LEGACY_RPG_SAVE_KEY = 'star_island_maple_cet6_save_v1';

export function createDefaultTechLevels(): Record<TechUpgradeDef['id'], number> {
  return {
    initDp: 0,
    atkBoost: 0,
    coreHp: 0,
    cipherBonus: 0,
    dpRate: 0,
    rangeBoost: 0,
  };
}

export function createDefaultTdSave(): TdSave {
  return {
    version: 2,
    shards: 80, // Start with enough shards to inspect Tech Tree right away after first clear
    opStars: {},
    totalKills: 0,
    totalCiphersSolved: 0,
    totalCiphersWrong: 0,
    bestCipherStreak: 0,
    lastOpId: 's1-01',
    onboardingDone: false,
    techLevels: createDefaultTechLevels(),
    wordMastery: {},
    mistakes: {},
    audio: {
      bgm: true,
      sfx: true,
      autoSpeak: true,
    },
  };
}

const isSafeKey = (k: string) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
const toNonNegInt = (v: unknown, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : fallback;

function sanitizeMastery(src: unknown): Record<string, WordMasteryEntry> {
  if (!src || typeof src !== 'object') return {};
  const out: Record<string, WordMasteryEntry> = {};
  for (const [k, v] of Object.entries(src as Record<string, unknown>)) {
    if (!isSafeKey(k) || !v || typeof v !== 'object') continue;
    const e = v as Partial<WordMasteryEntry>;
    out[k] = {
      correct: toNonNegInt(e.correct),
      wrong: toNonNegInt(e.wrong),
      seen: toNonNegInt(e.seen),
      lastSeenAt: toNonNegInt(e.lastSeenAt),
    };
  }
  return out;
}

function sanitizeMistakes(src: unknown): Record<string, MistakeRecord> {
  if (!src || typeof src !== 'object') return {};
  const out: Record<string, MistakeRecord> = {};
  for (const [k, v] of Object.entries(src as Record<string, unknown>)) {
    if (!isSafeKey(k) || !v || typeof v !== 'object') continue;
    const m = v as Partial<MistakeRecord>;
    if (typeof m.vocabId !== 'string' || typeof m.word !== 'string' || typeof m.meaning !== 'string') continue;
    out[k] = {
      ...(m as MistakeRecord),
      errorCount: toNonNegInt(m.errorCount, 1),
      streakCorrect: toNonNegInt(m.streakCorrect, 0),
      lastWrongAt: toNonNegInt(m.lastWrongAt, 0),
      mastered: Boolean(m.mastered),
    };
  }
  return out;
}

function sanitizeTdSave(raw: unknown): TdSave {
  const base = createDefaultTdSave();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<TdSave>;

  const opStars: Record<string, number> = {};
  if (obj.opStars && typeof obj.opStars === 'object') {
    for (const [k, v] of Object.entries(obj.opStars)) {
      if (isSafeKey(k) && typeof v === 'number' && Number.isFinite(v)) {
        opStars[k] = Math.max(1, Math.min(3, Math.floor(v)));
      }
    }
  }

  const techLevels = createDefaultTechLevels();
  if (obj.techLevels && typeof obj.techLevels === 'object') {
    for (const key of Object.keys(techLevels) as TechUpgradeDef['id'][]) {
      techLevels[key] = Math.min(5, toNonNegInt((obj.techLevels as Record<string, unknown>)[key], 0));
    }
  }

  return {
    version: 2,
    shards: toNonNegInt(obj.shards, base.shards),
    opStars,
    totalKills: toNonNegInt(obj.totalKills, 0),
    totalCiphersSolved: toNonNegInt(obj.totalCiphersSolved, 0),
    totalCiphersWrong: toNonNegInt(obj.totalCiphersWrong, 0),
    bestCipherStreak: toNonNegInt(obj.bestCipherStreak, 0),
    lastOpId: typeof obj.lastOpId === 'string' && obj.lastOpId ? obj.lastOpId : 's1-01',
    onboardingDone: Boolean(obj.onboardingDone),
    techLevels,
    wordMastery: sanitizeMastery(obj.wordMastery),
    mistakes: sanitizeMistakes(obj.mistakes),
    audio: {
      bgm: typeof obj.audio?.bgm === 'boolean' ? obj.audio.bgm : true,
      sfx: typeof obj.audio?.sfx === 'boolean' ? obj.audio.sfx : true,
      autoSpeak: typeof obj.audio?.autoSpeak === 'boolean' ? obj.audio.autoSpeak : true,
    },
  };
}

export function loadTdSave(): TdSave {
  if (typeof window === 'undefined') return createDefaultTdSave();
  try {
    const raw = window.localStorage.getItem(TD_STORAGE_KEY);
    if (raw) {
      return sanitizeTdSave(JSON.parse(raw));
    }
    // Seamless migration of CET-6 word mastery / mistakes / audio from earlier build
    const legacyRaw = window.localStorage.getItem(LEGACY_RPG_SAVE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Record<string, unknown>;
      const base = createDefaultTdSave();
      base.wordMastery = sanitizeMastery(legacy.wordMastery);
      base.mistakes = sanitizeMistakes(legacy.mistakes);
      if (legacy.audio && typeof legacy.audio === 'object') {
        const a = legacy.audio as Record<string, unknown>;
        base.audio = {
          bgm: typeof a.bgm === 'boolean' ? a.bgm : true,
          sfx: typeof a.sfx === 'boolean' ? a.sfx : true,
          autoSpeak: typeof a.autoSpeak === 'boolean' ? a.autoSpeak : true,
        };
      }
      saveTdSave(base);
      return base;
    }
  } catch {
    // Corrupted storage falls back cleanly
  }
  return createDefaultTdSave();
}

export function saveTdSave(save: TdSave): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TD_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors in restricted WebViews
  }
}

export function resetTdSave(): TdSave {
  const fresh = createDefaultTdSave();
  saveTdSave(fresh);
  return fresh;
}
