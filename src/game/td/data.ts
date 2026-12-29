import { BUILTIN_UNIT_SUMMARIES, CONTINENTS } from '../../data';
import type { ContinentId } from '../../types';
import type {
  BossAbility,
  EnemyDef,
  EnemyKind,
  GridCoord,
  MapLayoutDef,
  OperationDef,
  OperatorDef,
  OperatorId,
  TechUpgradeDef,
  TdSave,
  TileKind,
  WaveDef,
} from './types';

export const TD_KEYART_URL = './game-assets/ui/rift_keyart.jpg';

export const OPERATOR_ORDER: OperatorId[] = ['vanguard', 'sniper', 'arcanist', 'cryo', 'reaper'];

export const OPERATOR_BADGES: Record<OperatorId, string> = {
  vanguard: '回费 · 阻2',
  sniper: '远距点杀',
  arcanist: '真伤群攻',
  cryo: '范围减速',
  reaper: '阻3 · 斩杀',
};

export const ENEMY_HINTS: Record<EnemyKind, string> = {
  runner: '高速',
  trooper: '标准',
  swarm: '蜂群',
  armored: '重甲怕术师',
  cipher: '密盾怕破译',
  boss: '首领',
};

export const OPERATORS: Record<OperatorId, OperatorDef> = {
  vanguard: {
    id: 'vanguard',
    code: 'OP-01',
    name: '破阵卫士',
    roleLabel: 'VANGUARD · 近战回费',
    placement: 'ground',
    cost: 12,
    color: '#f59e0b',
    accent: '#fef08a',
    range: 1.35,
    damage: 34,
    attackInterval: 0.78,
    blockMax: 2,
    splashRadius: 0,
    slowFactor: 0,
    slowDuration: 0,
    isTrueDmg: false,
    dpPerAttack: 1,
    executeRatio: 0,
    skillName: '战术回能',
    skillDesc: '立即回复 +12 部署费，并对周围敌人造成 2.4× 震荡斩击',
    skillMaxSp: 100,
    priority: 'first',
    summary: '阻挡 2 名 · 每次攻击额外产费，开局必放',
  },
  sniper: {
    id: 'sniper',
    code: 'OP-02',
    name: '游隼狙击',
    roleLabel: 'SNIPER · 远程点杀',
    placement: 'high',
    cost: 14,
    color: '#38bdf8',
    accent: '#bae6fd',
    range: 3.85,
    damage: 56,
    attackInterval: 0.85,
    blockMax: 0,
    splashRadius: 0,
    slowFactor: 0,
    slowDuration: 0,
    isTrueDmg: false,
    dpPerAttack: 0,
    executeRatio: 0,
    skillName: '穿甲连射',
    skillDesc: '瞬间向射程内目标倾泻 4 发高暴击穿甲弹',
    skillMaxSp: 95,
    priority: 'low_hp',
    summary: '超远射程优先收割残血与突袭单位',
  },
  arcanist: {
    id: 'arcanist',
    code: 'OP-03',
    name: '裂隙术师',
    roleLabel: 'ARCANIST · 真伤群攻',
    placement: 'high',
    cost: 18,
    color: '#a855f7',
    accent: '#e9d5ff',
    range: 3.1,
    damage: 62,
    attackInterval: 1.42,
    blockMax: 0,
    splashRadius: 1.25,
    slowFactor: 0,
    slowDuration: 0,
    isTrueDmg: true,
    dpPerAttack: 0,
    executeRatio: 0,
    skillName: '天基裂解',
    skillDesc: '引爆大范围真伤等离子柱，瞬间蒸发重甲阵线',
    skillMaxSp: 110,
    priority: 'armored',
    summary: '无视护甲范围轰炸，重装单位天敌',
  },
  cryo: {
    id: 'cryo',
    code: 'OP-04',
    name: '凝霜控场',
    roleLabel: 'CRYO · 减速支援',
    placement: 'high',
    cost: 15,
    color: '#22d3ee',
    accent: '#cffafe',
    range: 3.25,
    damage: 28,
    attackInterval: 0.95,
    blockMax: 0,
    splashRadius: 0.95,
    slowFactor: 0.45,
    slowDuration: 2.2,
    isTrueDmg: true,
    dpPerAttack: 0,
    executeRatio: 0,
    skillName: '绝对零域',
    skillDesc: '全场敌人冻结减速 75% 持续 4 秒并受到碎冰真伤',
    skillMaxSp: 105,
    priority: 'first',
    summary: '范围减速 45%，拐角处控制核心',
  },
  reaper: {
    id: 'reaper',
    code: 'OP-05',
    name: '夜刃处决',
    roleLabel: 'REAPER · 阻挡收割',
    placement: 'ground',
    cost: 20,
    color: '#f43f5e',
    accent: '#fecdd3',
    range: 1.45,
    damage: 74,
    attackInterval: 1.12,
    blockMax: 3,
    splashRadius: 0.95,
    slowFactor: 0,
    slowDuration: 0,
    isTrueDmg: false,
    dpPerAttack: 0,
    executeRatio: 0.35,
    skillName: '终结斩域',
    skillDesc: '大范围猩红横斩，对低于 45% 血量目标直接造成 3.2× 处决',
    skillMaxSp: 105,
    priority: 'low_hp',
    summary: '阻挡 3 名 · 范围横扫 + 残血 2.2× 斩杀',
  },
};

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  runner: {
    kind: 'runner',
    name: '疾影突袭体',
    color: '#f97316',
    accent: '#fed7aa',
    radius: 0.24,
    maxHp: 120,
    speed: 1.65,
    armor: 0.05,
    dpReward: 2,
    coreDmg: 1,
    score: 10,
  },
  trooper: {
    kind: 'trooper',
    name: '裂隙步兵',
    color: '#e11d48',
    accent: '#fda4af',
    radius: 0.28,
    maxHp: 210,
    speed: 0.95,
    armor: 0.14,
    dpReward: 2,
    coreDmg: 1,
    score: 15,
  },
  swarm: {
    kind: 'swarm',
    name: '涌潮畸变体',
    color: '#ec4899',
    accent: '#fbcfe8',
    radius: 0.21,
    maxHp: 95,
    speed: 1.18,
    armor: 0.0,
    dpReward: 1,
    coreDmg: 1,
    score: 8,
  },
  armored: {
    kind: 'armored',
    name: '黑曜重装',
    color: '#64748b',
    accent: '#cbd5e1',
    radius: 0.34,
    maxHp: 560,
    speed: 0.62,
    armor: 0.58,
    dpReward: 4,
    coreDmg: 2,
    score: 35,
  },
  cipher: {
    kind: 'cipher',
    name: '加密精英',
    color: '#8b5cf6',
    accent: '#22d3ee',
    radius: 0.34,
    maxHp: 640,
    speed: 0.72,
    armor: 0.35,
    dpReward: 6,
    coreDmg: 2,
    score: 60,
    hasCipherShield: true,
  },
  boss: {
    kind: 'boss',
    name: '裂隙仲裁者',
    color: '#dc2626',
    accent: '#fbbf24',
    radius: 0.43,
    maxHp: 2600,
    speed: 0.44,
    armor: 0.38,
    dpReward: 15,
    coreDmg: 5,
    score: 250,
    hasCipherShield: true,
  },
};

export const TECH_UPGRADES: TechUpgradeDef[] = [
  {
    id: 'initDp',
    code: 'CHIP-01',
    name: '先遣空降协议',
    desc: '开局可用 DP 提升；LV3 起首位部署的地面干员返还 4 DP',
    maxLevel: 5,
    baseCost: 40,
    costStep: 35,
    perLevelLabel: '+3 DP / 级',
    accent: '#f59e0b',
  },
  {
    id: 'atkBoost',
    code: 'CHIP-02',
    name: '阻击穿甲校准',
    desc: '干员基础攻击小幅校准，且攻击被阻挡敌人时额外造成破甲追伤',
    maxLevel: 5,
    baseCost: 50,
    costStep: 45,
    perLevelLabel: '+5% ATK & +5% 阻挡追伤',
    accent: '#f43f5e',
  },
  {
    id: 'dpRate',
    code: 'CHIP-03',
    name: '动态换防回收',
    desc: '加快自然回费，并大幅提高战中撤离干员时的 DP 返还率（最高 95%）',
    maxLevel: 5,
    baseCost: 45,
    costStep: 40,
    perLevelLabel: '+0.12/s & 撤离返费 +5%',
    accent: '#22d3ee',
  },
  {
    id: 'cipherBonus',
    code: 'CHIP-04',
    name: '轨道共振破译',
    desc: '答对词题额外回 DP 并附带全屏真实震荡波 + 0.8s 晕眩脉冲',
    maxLevel: 5,
    baseCost: 45,
    costStep: 40,
    perLevelLabel: '+2 DP & 3% 震荡真伤',
    accent: '#a855f7',
  },
  {
    id: 'coreHp',
    code: 'CHIP-05',
    name: '中枢损管修复',
    desc: '提升防线核心耐久上限；LV3 起每波清除自动修复 1 点受损耐久',
    maxLevel: 5,
    baseCost: 35,
    costStep: 35,
    perLevelLabel: '+1 HP / 级',
    accent: '#34d399',
  },
  {
    id: 'rangeBoost',
    code: 'CHIP-06',
    name: '速充战术矩阵',
    desc: '干员部署初始技力大幅提升，技能充能加快且高台射程微幅扩张',
    maxLevel: 5,
    baseCost: 55,
    costStep: 50,
    perLevelLabel: '+8 初始SP & +6%充能',
    accent: '#38bdf8',
  },
];

export function getTechCost(def: TechUpgradeDef, currentLv: number): number {
  return def.baseCost + currentLv * def.costStep;
}

export function getOpUpgradeCost(op: OperatorDef, currentLevel: 1 | 2 | 3): number | null {
  if (currentLevel === 1) return Math.round(op.cost * 0.95);
  if (currentLevel === 2) return Math.round(op.cost * 1.45);
  return null;
}

export function getOpStatsAtLevel(
  op: OperatorDef,
  level: 1 | 2 | 3,
  save: TdSave,
): { damage: number; attackInterval: number; range: number; blockMax: number } {
  const atkTech = 1 + (save.techLevels.atkBoost ?? 0) * 0.05;
  const rangeTech = op.placement === 'high' ? 1 + (save.techLevels.rangeBoost ?? 0) * 0.03 : 1;
  const lvDmg = level === 1 ? 1 : level === 2 ? 1.42 : 1.92;
  const lvSpd = level === 1 ? 1 : level === 2 ? 0.9 : 0.8;
  const lvRange = level === 1 ? 0 : level === 2 ? 0.25 : 0.5;
  return {
    damage: Math.round(op.damage * lvDmg * atkTech),
    attackInterval: Math.max(0.28, op.attackInterval * lvSpd),
    range: Math.round((op.range + lvRange) * rangeTech * 100) / 100,
    blockMax: op.blockMax > 0 ? op.blockMax + (level === 3 ? 1 : 0) : 0,
  };
}

function buildGridFromRows(rows: string[]): TileKind[][] {
  const map: Record<string, TileKind> = {
    '.': 'void',
    G: 'ground',
    H: 'high',
    S: 'spawn',
    C: 'core',
  };
  return rows.map((row) => row.split('').map((ch) => map[ch] ?? 'void'));
}

const LAYOUT_ALPHA: MapLayoutDef = {
  id: 'alpha',
  name: '折线要塞',
  cols: 14,
  rows: 8,
  tiles: buildGridFromRows([
    '..............',
    '...HHHH..HHHH.',
    'SGGGGGH.GGGGG.',
    '..HHHGH.GHHHG.',
    '..HHGGGGGHHHG.',
    '...HH..HHHHHC.',
    '..............',
    '..............',
  ]),
  lanes: [
    [
      { c: 0, r: 2 },
      { c: 5, r: 2 },
      { c: 5, r: 4 },
      { c: 8, r: 4 },
      { c: 8, r: 2 },
      { c: 12, r: 2 },
      { c: 12, r: 5 },
    ],
  ],
};

const LAYOUT_BETA: MapLayoutDef = {
  id: 'beta',
  name: '双线夹击',
  cols: 14,
  rows: 8,
  tiles: buildGridFromRows([
    '..............',
    'SGGGGGH..HHH..',
    '.HHHHGH.HHHH..',
    '..HH.GGGGGGGC.',
    '.HHHHGH.HHHH..',
    'SGGGGGH..HHH..',
    '..............',
    '..............',
  ]),
  lanes: [
    [
      { c: 0, r: 1 },
      { c: 5, r: 1 },
      { c: 5, r: 3 },
      { c: 12, r: 3 },
    ],
    [
      { c: 0, r: 5 },
      { c: 5, r: 5 },
      { c: 5, r: 3 },
      { c: 12, r: 3 },
    ],
  ],
};

const LAYOUT_GAMMA: MapLayoutDef = {
  id: 'gamma',
  name: '回廊绞杀',
  cols: 14,
  rows: 8,
  tiles: buildGridFromRows([
    '..............',
    '.GGGGGGGGGGG..',
    '.GH..HHHH..G..',
    'SGHH.HHHH..G..',
    '..HH..HH...GC.',
    '..HHH.HH.HH...',
    '..HHHH..HHH...',
    '..............',
  ]),
  lanes: [
    [
      { c: 0, r: 3 },
      { c: 1, r: 3 },
      { c: 1, r: 1 },
      { c: 11, r: 1 },
      { c: 11, r: 4 },
      { c: 12, r: 4 },
    ],
  ],
};

const LAYOUT_DELTA: MapLayoutDef = {
  id: 'delta',
  name: '十字交汇',
  cols: 14,
  rows: 8,
  tiles: buildGridFromRows([
    '.S............',
    '.GH.H.HHHH.H..',
    '.GGGGGG.HHHH..',
    '..HHHHG.HHHH..',
    'SGGGGGGGGGGGC.',
    '..HHHH.HHHH...',
    '..HHHH..HHH...',
    '..............',
  ]),
  lanes: [
    [
      { c: 0, r: 4 },
      { c: 6, r: 4 },
      { c: 12, r: 4 },
    ],
    [
      { c: 1, r: 0 },
      { c: 1, r: 2 },
      { c: 6, r: 2 },
      { c: 6, r: 4 },
      { c: 12, r: 4 },
    ],
  ],
};

const LAYOUT_EPSILON: MapLayoutDef = {
  id: 'epsilon',
  name: '裂隙分流',
  cols: 14,
  rows: 8,
  tiles: buildGridFromRows([
    '..............',
    '...GGGGGGGG...',
    '..HGHHHHHHGH..',
    'SGGGHHHHHHGGGC',
    '..HGHHHHHHGH..',
    '...GGGGGGGG...',
    '..............',
    '..............',
  ]),
  lanes: [
    [
      { c: 0, r: 3 },
      { c: 3, r: 3 },
      { c: 3, r: 1 },
      { c: 10, r: 1 },
      { c: 10, r: 3 },
      { c: 13, r: 3 },
    ],
    [
      { c: 0, r: 3 },
      { c: 3, r: 3 },
      { c: 3, r: 5 },
      { c: 10, r: 5 },
      { c: 10, r: 3 },
      { c: 13, r: 3 },
    ],
  ],
};

const LAYOUT_ZETA: MapLayoutDef = {
  id: 'zeta',
  name: '深渊回环',
  cols: 14,
  rows: 8,
  tiles: buildGridFromRows([
    '..............',
    'SGGGG.H.GGGGG.',
    '..HHG.H.GHHHG.',
    '..HHG.H.GHHHG.',
    '..HHG.H.GHHHG.',
    '..HHG.H.GHHHGC',
    '..HHGGGGG.....',
    '..............',
  ]),
  lanes: [
    [
      { c: 0, r: 1 },
      { c: 4, r: 1 },
      { c: 4, r: 6 },
      { c: 8, r: 6 },
      { c: 8, r: 1 },
      { c: 12, r: 1 },
      { c: 12, r: 5 },
    ],
  ],
};

const LAYOUT_OMEGA: MapLayoutDef = {
  id: 'omega',
  name: '终局双核',
  cols: 14,
  rows: 8,
  tiles: buildGridFromRows([
    '..............',
    'SGGGG.H.GGG...',
    '..HHG.H.G.G...',
    '..HHGGGGG.GGGC',
    '..HHGGGGG.G...',
    '..HHG.H.G.G...',
    'SGGGG.H.GGG...',
    '..............',
  ]),
  lanes: [
    [
      { c: 0, r: 1 },
      { c: 4, r: 1 },
      { c: 4, r: 3 },
      { c: 8, r: 3 },
      { c: 8, r: 1 },
      { c: 10, r: 1 },
      { c: 10, r: 3 },
      { c: 13, r: 3 },
    ],
    [
      { c: 0, r: 6 },
      { c: 4, r: 6 },
      { c: 4, r: 4 },
      { c: 8, r: 4 },
      { c: 8, r: 6 },
      { c: 10, r: 6 },
      { c: 10, r: 3 },
      { c: 13, r: 3 },
    ],
  ],
};

// Guarantee every single tile along a lane is walkable and strip any unreachable ground clutter!
function finalizeLayout(raw: MapLayoutDef): MapLayoutDef {
  const tiles: TileKind[][] = raw.tiles.map((row) => row.map((t): TileKind => (t === 'ground' ? 'void' : t)));
  const setTile = (c: number, r: number, kind: TileKind) => {
    if (r >= 0 && r < raw.rows && c >= 0 && c < raw.cols) {
      tiles[r][c] = kind;
    }
  };
  for (const lane of raw.lanes) {
    for (let i = 0; i < lane.length - 1; i++) {
      const a = lane[i];
      const b = lane[i + 1];
      const dc = Math.sign(b.c - a.c);
      const dr = Math.sign(b.r - a.r);
      let c = a.c;
      let r = a.r;
      while (c !== b.c || r !== b.r) {
        if (tiles[r][c] !== 'spawn' && tiles[r][c] !== 'core') {
          setTile(c, r, 'ground');
        }
        if (c !== b.c) c += dc;
        else if (r !== b.r) r += dr;
      }
    }
  }
  for (const lane of raw.lanes) {
    const start = lane[0];
    const end = lane[lane.length - 1];
    setTile(start.c, start.r, 'spawn');
    setTile(end.c, end.r, 'core');
  }
  return { ...raw, tiles };
}

export const MAP_LAYOUTS: Record<string, MapLayoutDef> = {
  alpha: finalizeLayout(LAYOUT_ALPHA),
  beta: finalizeLayout(LAYOUT_BETA),
  gamma: finalizeLayout(LAYOUT_GAMMA),
  delta: finalizeLayout(LAYOUT_DELTA),
  epsilon: finalizeLayout(LAYOUT_EPSILON),
  zeta: finalizeLayout(LAYOUT_ZETA),
  omega: finalizeLayout(LAYOUT_OMEGA),
};

export const BOSS_ABILITY_LABELS: Record<BossAbility, string> = {
  shield_pulse: '密盾再构（每 14s 重建护盾）',
  emp_stun: '电磁震荡（周期瘫痪近战干员 2.2s）',
  swarm_call: '母体裂变（血线召唤极速蜂群）',
};

type WaveThemeKind = 'balanced' | 'rush' | 'armor' | 'cipher' | 'swarm';

const THEME_LABELS: Record<WaveThemeKind, string> = {
  balanced: '均衡警戒',
  rush: '疾影突袭',
  armor: '钢铁重甲',
  cipher: '密盾风暴',
  swarm: '蜂群狂潮',
};

const SECTOR_THEMES: Record<
  ContinentId,
  { accent: string; bgTint: string; pathGlow: string; opNames: [string, string, string]; bossAbility: BossAbility }
> = {
  c1: {
    accent: '#38bdf8',
    bgTint: '#07111e',
    pathGlow: 'rgba(56, 189, 248, 0.25)',
    opNames: ['外环观测哨', '星轨断层', '核心校准战'],
    bossAbility: 'shield_pulse',
  },
  c2: {
    accent: '#f59e0b',
    bgTint: '#140f08',
    pathGlow: 'rgba(245, 158, 11, 0.25)',
    opNames: ['议事长廊', '黄金封锁线', '裁决仲裁局'],
    bossAbility: 'emp_stun',
  },
  c3: {
    accent: '#2dd4bf',
    bgTint: '#061414',
    pathGlow: 'rgba(45, 212, 191, 0.25)',
    opNames: ['冷却塔入口', '高压反应炉', '机甲破袭战'],
    bossAbility: 'emp_stun',
  },
  c4: {
    accent: '#34d399',
    bgTint: '#071611',
    pathGlow: 'rgba(52, 211, 153, 0.25)',
    opNames: ['潮汐防波堤', '雾港交叉口', '深海巨钳潮'],
    bossAbility: 'swarm_call',
  },
  c5: {
    accent: '#f43f5e',
    bgTint: '#15080f',
    pathGlow: 'rgba(244, 63, 94, 0.25)',
    opNames: ['禁书外厅', '绯红回廊', '终卷守夜人'],
    bossAbility: 'shield_pulse',
  },
  c6: {
    accent: '#a855f7',
    bgTint: '#0e081a',
    pathGlow: 'rgba(168, 85, 247, 0.26)',
    opNames: ['镜面裂隙', '认知迷宫', '潜意识暴走'],
    bossAbility: 'swarm_call',
  },
  c7: {
    accent: '#fb923c',
    bgTint: '#160b07',
    pathGlow: 'rgba(251, 146, 60, 0.26)',
    opNames: ['穹顶外环街', '全球中枢', '终局协议战'],
    bossAbility: 'emp_stun',
  },
};

function makeThemedWaves(progIndex: number, dualLane: boolean, theme: WaveThemeKind): WaveDef[] {
  // Smooth tactical curve from 0.85x (op 0) up to 2.29x (op 20) — skill-driven rather than tech-grind gated
  const hpScale = 0.85 + progIndex * 0.072;
  const laneB = dualLane ? 1 : 0;

  if (theme === 'rush') {
    return [
      {
        dpBonus: 8,
        groups: [{ enemy: 'runner', count: 6, interval: 1.05, laneIndex: 0, startDelay: 0.4, hpMul: hpScale * 0.82 }],
      },
      {
        dpBonus: 10,
        groups: [
          { enemy: 'runner', count: 7, interval: 0.82, laneIndex: laneB, startDelay: 0.3, hpMul: hpScale * 0.92 },
          { enemy: 'swarm', count: 6, interval: 0.55, laneIndex: 0, startDelay: 2.2, hpMul: hpScale * 0.9 },
        ],
      },
      {
        dpBonus: 12,
        groups: [
          { enemy: 'trooper', count: 5, interval: 1.15, laneIndex: 0, startDelay: 0.3, hpMul: hpScale },
          { enemy: 'runner', count: 8, interval: 0.72, laneIndex: laneB, startDelay: 1.4, hpMul: hpScale },
        ],
      },
      {
        dpBonus: 14,
        groups: [
          { enemy: 'cipher', count: 1, interval: 2.5, laneIndex: 0, startDelay: 0.7, hpMul: hpScale },
          { enemy: 'runner', count: 10, interval: 0.65, laneIndex: laneB, startDelay: 1.5, hpMul: hpScale * 1.05 },
        ],
      },
      {
        dpBonus: 0,
        groups: [
          { enemy: 'boss', count: 1, interval: 1.0, laneIndex: 0, startDelay: 1.0, hpMul: hpScale * 1.02 },
          { enemy: 'runner', count: 10, interval: 0.75, laneIndex: laneB, startDelay: 2.0, hpMul: hpScale * 1.08 },
          { enemy: 'cipher', count: 1, interval: 3.0, laneIndex: laneB, startDelay: 5.5, hpMul: hpScale * 1.05 },
        ],
      },
    ];
  }

  if (theme === 'armor') {
    return [
      {
        dpBonus: 9,
        groups: [{ enemy: 'trooper', count: 5, interval: 1.35, laneIndex: 0, startDelay: 0.4, hpMul: hpScale * 0.9 }],
      },
      {
        dpBonus: 11,
        groups: [
          { enemy: 'armored', count: 2, interval: 2.4, laneIndex: 0, startDelay: 0.5, hpMul: hpScale * 0.95 },
          { enemy: 'trooper', count: 5, interval: 1.2, laneIndex: laneB, startDelay: 1.8, hpMul: hpScale },
        ],
      },
      {
        dpBonus: 13,
        groups: [
          { enemy: 'armored', count: 3, interval: 2.0, laneIndex: laneB, startDelay: 0.4, hpMul: hpScale * 1.04 },
          { enemy: 'cipher', count: 1, interval: 3.0, laneIndex: 0, startDelay: 2.6, hpMul: hpScale },
        ],
      },
      {
        dpBonus: 15,
        groups: [
          { enemy: 'armored', count: 4, interval: 1.9, laneIndex: 0, startDelay: 0.4, hpMul: hpScale * 1.08 },
          { enemy: 'swarm', count: 10, interval: 0.55, laneIndex: laneB, startDelay: 1.8, hpMul: hpScale },
          { enemy: 'cipher', count: 1, interval: 3.0, laneIndex: laneB, startDelay: 4.2, hpMul: hpScale * 1.06 },
        ],
      },
      {
        dpBonus: 0,
        groups: [
          { enemy: 'boss', count: 1, interval: 1.0, laneIndex: 0, startDelay: 1.0, hpMul: hpScale * 1.08 },
          { enemy: 'armored', count: 3, interval: 2.5, laneIndex: laneB, startDelay: 2.6, hpMul: hpScale * 1.1 },
          { enemy: 'trooper', count: 6, interval: 1.1, laneIndex: 0, startDelay: 5.5, hpMul: hpScale * 1.06 },
        ],
      },
    ];
  }

  if (theme === 'cipher') {
    return [
      {
        dpBonus: 9,
        groups: [
          { enemy: 'trooper', count: 4, interval: 1.3, laneIndex: 0, startDelay: 0.4, hpMul: hpScale * 0.9 },
          { enemy: 'cipher', count: 1, interval: 2.0, laneIndex: 0, startDelay: 2.8, hpMul: hpScale * 0.85 },
        ],
      },
      {
        dpBonus: 11,
        groups: [
          { enemy: 'runner', count: 6, interval: 0.95, laneIndex: laneB, startDelay: 0.3, hpMul: hpScale * 0.95 },
          { enemy: 'cipher', count: 1, interval: 3.0, laneIndex: 0, startDelay: 2.5, hpMul: hpScale * 0.95 },
        ],
      },
      {
        dpBonus: 13,
        groups: [
          { enemy: 'cipher', count: 2, interval: 3.2, laneIndex: 0, startDelay: 0.6, hpMul: hpScale },
          { enemy: 'swarm', count: 10, interval: 0.5, laneIndex: laneB, startDelay: 1.6, hpMul: hpScale },
        ],
      },
      {
        dpBonus: 15,
        groups: [
          { enemy: 'cipher', count: 2, interval: 3.0, laneIndex: laneB, startDelay: 0.5, hpMul: hpScale * 1.06 },
          { enemy: 'armored', count: 2, interval: 2.3, laneIndex: 0, startDelay: 2.0, hpMul: hpScale * 1.05 },
          { enemy: 'runner', count: 6, interval: 0.85, laneIndex: 0, startDelay: 4.5, hpMul: hpScale * 1.05 },
        ],
      },
      {
        dpBonus: 0,
        groups: [
          { enemy: 'boss', count: 1, interval: 1.0, laneIndex: 0, startDelay: 1.0, hpMul: hpScale * 1.06 },
          { enemy: 'cipher', count: 2, interval: 3.6, laneIndex: laneB, startDelay: 2.5, hpMul: hpScale * 1.08 },
          { enemy: 'trooper', count: 6, interval: 1.0, laneIndex: 0, startDelay: 5.5, hpMul: hpScale * 1.05 },
        ],
      },
    ];
  }

  if (theme === 'swarm') {
    return [
      {
        dpBonus: 8,
        groups: [{ enemy: 'swarm', count: 9, interval: 0.55, laneIndex: 0, startDelay: 0.4, hpMul: hpScale * 0.88 }],
      },
      {
        dpBonus: 10,
        groups: [
          { enemy: 'swarm', count: 14, interval: 0.46, laneIndex: laneB, startDelay: 0.3, hpMul: hpScale * 0.94 },
          { enemy: 'trooper', count: 4, interval: 1.2, laneIndex: 0, startDelay: 2.2, hpMul: hpScale },
        ],
      },
      {
        dpBonus: 12,
        groups: [
          { enemy: 'swarm', count: 16, interval: 0.4, laneIndex: 0, startDelay: 0.3, hpMul: hpScale },
          { enemy: 'armored', count: 2, interval: 2.4, laneIndex: laneB, startDelay: 2.6, hpMul: hpScale },
        ],
      },
      {
        dpBonus: 14,
        groups: [
          { enemy: 'cipher', count: 1, interval: 2.5, laneIndex: 0, startDelay: 0.6, hpMul: hpScale * 1.04 },
          { enemy: 'swarm', count: 18, interval: 0.38, laneIndex: laneB, startDelay: 1.4, hpMul: hpScale * 1.04 },
          { enemy: 'runner', count: 5, interval: 0.9, laneIndex: 0, startDelay: 4.5, hpMul: hpScale * 1.05 },
        ],
      },
      {
        dpBonus: 0,
        groups: [
          { enemy: 'boss', count: 1, interval: 1.0, laneIndex: 0, startDelay: 1.0, hpMul: hpScale * 1.04 },
          { enemy: 'swarm', count: 20, interval: 0.36, laneIndex: laneB, startDelay: 2.0, hpMul: hpScale * 1.08 },
          { enemy: 'armored', count: 2, interval: 2.8, laneIndex: laneB, startDelay: 6.2, hpMul: hpScale * 1.08 },
        ],
      },
    ];
  }

  // 'balanced' (6 waves)
  return [
    {
      dpBonus: 8,
      groups: [
        { enemy: 'trooper', count: 5, interval: 1.4, laneIndex: 0, startDelay: 0.4, hpMul: hpScale * 0.85 },
      ],
    },
    {
      dpBonus: 10,
      groups: [
        { enemy: 'runner', count: 5, interval: 1.0, laneIndex: laneB, startDelay: 0.3, hpMul: hpScale * 0.9 },
        { enemy: 'trooper', count: 4, interval: 1.3, laneIndex: 0, startDelay: 2.0, hpMul: hpScale },
      ],
    },
    {
      dpBonus: 12,
      groups: [
        { enemy: 'swarm', count: 10, interval: 0.52, laneIndex: 0, startDelay: 0.2, hpMul: hpScale },
        { enemy: 'armored', count: 2, interval: 2.5, laneIndex: laneB, startDelay: 2.4, hpMul: hpScale },
      ],
    },
    {
      dpBonus: 14,
      groups: [
        { enemy: 'cipher', count: 1, interval: 3.0, laneIndex: 0, startDelay: 0.8, hpMul: hpScale * 1.04 },
        { enemy: 'runner', count: 6, interval: 0.9, laneIndex: laneB, startDelay: 1.6, hpMul: hpScale },
        { enemy: 'trooper', count: 5, interval: 1.05, laneIndex: 0, startDelay: 3.2, hpMul: hpScale },
      ],
    },
    {
      dpBonus: 16,
      groups: [
        { enemy: 'armored', count: 3, interval: 2.2, laneIndex: 0, startDelay: 0.4, hpMul: hpScale * 1.08 },
        { enemy: 'swarm', count: 12, interval: 0.46, laneIndex: laneB, startDelay: 1.5, hpMul: hpScale * 1.06 },
        { enemy: 'cipher', count: 1, interval: 3.0, laneIndex: laneB, startDelay: 4.5, hpMul: hpScale * 1.08 },
      ],
    },
    {
      dpBonus: 0,
      groups: [
        { enemy: 'boss', count: 1, interval: 1.0, laneIndex: 0, startDelay: 1.2, hpMul: hpScale * 1.05 },
        { enemy: 'runner', count: 6, interval: 1.05, laneIndex: laneB, startDelay: 2.4, hpMul: hpScale * 1.08 },
        { enemy: 'armored', count: 2, interval: 3.1, laneIndex: laneB, startDelay: 4.8, hpMul: hpScale * 1.1 },
      ],
    },
  ];
}

const OP_LAYOUT_ROTATION: string[][] = [
  ['alpha', 'delta', 'gamma'],
  ['beta', 'alpha', 'epsilon'],
  ['gamma', 'zeta', 'beta'],
  ['delta', 'epsilon', 'zeta'],
  ['epsilon', 'gamma', 'omega'],
  ['zeta', 'beta', 'delta'],
  ['alpha', 'epsilon', 'omega'],
];

const OP_WAVE_THEME_ROTATION: WaveThemeKind[][] = [
  ['balanced', 'rush', 'cipher'],
  ['balanced', 'armor', 'cipher'],
  ['rush', 'armor', 'swarm'],
  ['swarm', 'rush', 'armor'],
  ['cipher', 'balanced', 'armor'],
  ['rush', 'swarm', 'cipher'],
  ['armor', 'cipher', 'balanced'],
];

export const OPERATIONS: OperationDef[] = CONTINENTS.flatMap((c, cIdx) => {
  const theme = SECTOR_THEMES[c.id];
  const units = BUILTIN_UNIT_SUMMARIES.filter((u) => u.continentId === c.id);
  const chunkSize = Math.ceil(units.length / 3);
  return [0, 1, 2].map((opIdx): OperationDef => {
    const sliceUnits = units.slice(opIdx * chunkSize, (opIdx + 1) * chunkSize);
    const unitIds = sliceUnits.length > 0 ? sliceUnits.map((u) => u.id) : [units[0]?.id ?? 'c1-s1'];
    const layoutId = OP_LAYOUT_ROTATION[cIdx]?.[opIdx] ?? 'alpha';
    const layout = MAP_LAYOUTS[layoutId] ?? MAP_LAYOUTS.alpha;
    const waveTheme = OP_WAVE_THEME_ROTATION[cIdx]?.[opIdx] ?? 'balanced';
    const progIndex = cIdx * 3 + opIdx; // 0..20 strictly ascending
    const diff = Math.min(5, Math.max(1, Math.floor(progIndex / 4.2) + 1)) as 1 | 2 | 3 | 4 | 5;
    return {
      id: `s${c.index}-0${opIdx + 1}`,
      code: `SEC-0${c.index} // 0${opIdx + 1}`,
      continentId: c.id,
      sectorIndex: c.index,
      opIndex: opIdx + 1,
      unitId: unitIds[0],
      unitIds,
      name: `${c.shortName} · ${theme.opNames[opIdx]}`,
      themeLabel: THEME_LABELS[waveTheme],
      bossAbility: theme.bossAbility,
      mapLayoutId: layoutId,
      difficulty: diff,
      accentColor: theme.accent,
      bgTint: theme.bgTint,
      pathGlow: theme.pathGlow,
      startingDp: progIndex === 0 ? 34 : 28 + Math.min(8, Math.floor(progIndex / 3)),
      startingCoreHp: 12,
      shardReward: 48 + progIndex * 7,
      waves: makeThemedWaves(progIndex, layout.lanes.length > 1, waveTheme),
    };
  });
});

export function getOperationById(id: string): OperationDef {
  return OPERATIONS.find((o) => o.id === id) ?? OPERATIONS[0];
}

export function getNextOperationId(currentId: string): string | null {
  const idx = OPERATIONS.findIndex((o) => o.id === currentId);
  if (idx < 0 || idx + 1 >= OPERATIONS.length) return null;
  return OPERATIONS[idx + 1].id;
}

export function tileCenterPx(coord: GridCoord, tileSize: number, offsetX: number, offsetY: number) {
  return {
    x: offsetX + (coord.c + 0.5) * tileSize,
    y: offsetY + (coord.r + 0.5) * tileSize,
  };
}
