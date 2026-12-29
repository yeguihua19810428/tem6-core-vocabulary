import type { GameSave, PlayerTitleId, TrailSkinId } from './types';

export interface TrailSkinDef {
  id: TrailSkinId;
  name: string;
  desc: string;
  price: number;
  color: string;
  accent: string;
  filter: string;
}

export interface PlayerTitleDef {
  id: PlayerTitleId;
  label: string;
  englishTag: string;
  color: string;
  unlockHint: string;
  check: (save: GameSave, sprintBest: number) => boolean;
}

export const TRAIL_SKINS: TrailSkinDef[] = [
  {
    id: 'default',
    name: '星尘原光',
    desc: '经典淡蓝星辉残影',
    price: 0,
    color: '#93C5FD',
    accent: '#E0F2FE',
    filter: 'brightness(1.4) saturate(0.6)',
  },
  {
    id: 'flame',
    name: '烬炎流星',
    desc: '炽热金红拖尾与火星粒子',
    price: 300,
    color: '#FB923C',
    accent: '#FEF08A',
    filter: 'brightness(1.35) sepia(1) saturate(3.2) hue-rotate(-18deg)',
  },
  {
    id: 'thunder',
    name: '紫电雷影',
    desc: '高能电弧紫光残影',
    price: 520,
    color: '#C084FC',
    accent: '#E879F9',
    filter: 'brightness(1.35) sepia(1) saturate(3) hue-rotate(225deg)',
  },
  {
    id: 'aurora',
    name: '极光幻彩',
    desc: '青翠霓虹极光拖尾',
    price: 820,
    color: '#2DD4BF',
    accent: '#99F6E4',
    filter: 'brightness(1.4) sepia(1) saturate(2.6) hue-rotate(128deg)',
  },
];

export const PLAYER_TITLES: PlayerTitleDef[] = [
  {
    id: 'novice',
    label: '星旅学者',
    englishTag: 'VOYAGER',
    color: '#E2E8F0',
    unlockHint: '初始称号',
    check: () => true,
  },
  {
    id: 'dodger',
    label: '闪避艺术家',
    englishTag: 'PHANTOM',
    color: '#67E8F9',
    unlockHint: '累计极限闪避 3 次',
    check: (save) => (save.totalDodgeCounters ?? 0) >= 3,
  },
  {
    id: 'skyrunner',
    label: '云端飞人',
    englishTag: 'SKYRUNNER',
    color: '#6EE7B7',
    unlockHint: '跳跳乐 24s 内登顶',
    check: (save) => typeof save.bestJumpQuestSec === 'number' && save.bestJumpQuestSec <= 24,
  },
  {
    id: 'abyss',
    label: '星渊神话',
    englishTag: 'MYTHIC',
    color: '#FDE047',
    unlockHint: '星渊狂飙达 260 分',
    check: (_save, sprintBest) => sprintBest >= 260,
  },
  {
    id: 'sss',
    label: 'SSS 割草机',
    englishTag: 'GODLIKE',
    color: '#F0ABFC',
    unlockHint: '最高连击达到 50',
    check: (save) => (save.bestComboEver ?? 0) >= 50,
  },
];

export function getTrailSkin(id?: TrailSkinId): TrailSkinDef {
  return TRAIL_SKINS.find((t) => t.id === id) ?? TRAIL_SKINS[0];
}

export function getPlayerTitle(id?: PlayerTitleId): PlayerTitleDef {
  return PLAYER_TITLES.find((t) => t.id === id) ?? PLAYER_TITLES[0];
}

export function loadSprintBestScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem('cet6_sprint_best_v1');
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}
