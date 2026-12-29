import type { JobId } from './types';

/**
 * Pure-static local asset registry & preloader aligned with
 * `public/game-assets/manifest.json` (Vite `base: './'`, zero external URLs).
 */
export const TITLE_HERO_URL = './game-assets/ui/title_hero.jpg';

export const JOB_SPRITE_URLS: Record<JobId, string> = {
  warrior: './game-assets/jobs/warrior_idle.png',
  mage: './game-assets/jobs/mage_idle.png',
  archer: './game-assets/jobs/archer_idle.png',
  thief: './game-assets/jobs/thief_idle.png',
};

export const JOB_ATTACK_SPRITE_URLS: Record<JobId, string> = {
  warrior: './game-assets/jobs/warrior_attack.png',
  mage: './game-assets/jobs/mage_attack.png',
  archer: './game-assets/jobs/archer_attack.png',
  thief: './game-assets/jobs/thief_attack.png',
};

export const JOB_WALK_SPRITE_URLS: Record<JobId, string> = {
  warrior: './game-assets/jobs/warrior_walk.png',
  mage: './game-assets/jobs/mage_walk.png',
  archer: './game-assets/jobs/archer_walk.png',
  thief: './game-assets/jobs/thief_walk.png',
};

export const PET_SPRITE_URLS: Record<string, string> = {
  'pet-squirrel': './game-assets/pets/pet-squirrel.png',
  'pet-sprout': './game-assets/pets/pet-sprout.png',
  'pet-cypress': './game-assets/pets/pet-cypress.png',
  'pet-bell': './game-assets/pets/pet-bell.png',
  'pet-fox': './game-assets/pets/pet-fox.png',
  'pet-dragon': './game-assets/pets/pet-dragon.png',
};

export const NPC_SPRITE_URLS: Record<string, string> = {
  'npc-shop': './game-assets/npcs/npc-shop.png',
  'npc-mentor': './game-assets/npcs/npc-mentor.png',
  'npc-codex': './game-assets/npcs/npc-codex.png',
};

export const MONSTER_SPRITE_URLS: Record<string, string> = {
  'c1-m1': './game-assets/monsters/c1-m1.png',
  'c1-m2': './game-assets/monsters/c1-m2.png',
  'c1-m3': './game-assets/monsters/c1-m3.png',
  'c2-m1': './game-assets/monsters/c2-m1.png',
  'c2-m2': './game-assets/monsters/c2-m2.png',
  'c2-m3': './game-assets/monsters/c2-m3.png',
  'c3-m1': './game-assets/monsters/c3-m1.png',
  'c3-m2': './game-assets/monsters/c3-m2.png',
  'c3-m3': './game-assets/monsters/c3-m3.png',
  'c4-m1': './game-assets/monsters/c4-m1.png',
  'c4-m2': './game-assets/monsters/c4-m2.png',
  'c4-m3': './game-assets/monsters/c4-m3.png',
  'c5-m1': './game-assets/monsters/c5-m1.png',
  'c5-m2': './game-assets/monsters/c5-m2.png',
  'c5-m3': './game-assets/monsters/c5-m3.png',
  'c6-m1': './game-assets/monsters/c6-m1.png',
  'c6-m2': './game-assets/monsters/c6-m2.png',
  'c6-m3': './game-assets/monsters/c6-m3.png',
  'c7-m1': './game-assets/monsters/c7-m1.png',
  'c7-m2': './game-assets/monsters/c7-m2.png',
  'c7-m3': './game-assets/monsters/c7-m3.png',
  'c1-boss': './game-assets/bosses/c1-boss.png',
  'c2-boss': './game-assets/bosses/c2-boss.png',
  'c3-boss': './game-assets/bosses/c3-boss.png',
  'c4-boss': './game-assets/bosses/c4-boss.png',
  'c5-boss': './game-assets/bosses/c5-boss.png',
  'c6-boss': './game-assets/bosses/c6-boss.png',
  'c7-boss': './game-assets/bosses/c7-boss.png',
  'b-m1': './game-assets/monsters/bonus-slime.png',
  'b-m2': './game-assets/monsters/bonus-slime.png',
  'b-m3': './game-assets/interactive/loot_chest.png',
};

export const BIOME_BACKDROP_URLS: Record<string, string> = {
  town: './game-assets/backgrounds/town_sky.jpg',
  c1: './game-assets/backgrounds/c1_sky.jpg',
  c2: './game-assets/backgrounds/c2_sky.jpg',
  c3: './game-assets/backgrounds/c3_sky.jpg',
  c4: './game-assets/backgrounds/c4_sky.jpg',
  c5: './game-assets/backgrounds/c5_sky.jpg',
  c6: './game-assets/backgrounds/c6_sky.jpg',
  c7: './game-assets/backgrounds/c7_sky.jpg',
  bonus: './game-assets/backgrounds/bonus_sky.jpg',
  jump: './game-assets/backgrounds/jump_sky.jpg',
  tower: './game-assets/backgrounds/tower_sky.jpg',
};

export const INTERACTIVE_SPRITE_URLS: Record<string, string> = {
  portal_gate: './game-assets/interactive/portal_gate.png',
  bounce_mushroom: './game-assets/interactive/bounce_mushroom.png',
  loot_chest: './game-assets/interactive/loot_chest.png',
  loot_coin: './game-assets/interactive/loot_coin.png',
  loot_gem: './game-assets/interactive/loot_gem.png',
  loot_potion_red: './game-assets/interactive/loot_potion_red.png',
  loot_potion_blue: './game-assets/interactive/loot_potion_blue.png',
  loot_scroll: './game-assets/interactive/loot_scroll.png',
  loot_stone: './game-assets/interactive/loot_stone.png',
  explosive_barrel: './game-assets/interactive/explosive_barrel.png',
  delayed_bomb: './game-assets/interactive/delayed_bomb.png',
  rune_orb: './game-assets/interactive/rune_orb.png',
};

export const PROP_SPRITE_URLS: Record<string, string> = {
  tree: './game-assets/props/prop_tree.png',
  house: './game-assets/props/prop_house.png',
  lamp: './game-assets/props/prop_lamp.png',
  crystal: './game-assets/props/prop_crystal.png',
  sign: './game-assets/props/prop_sign.png',
  books: './game-assets/props/prop_books.png',
  bush: './game-assets/props/prop_bush.png',
  flower: './game-assets/props/prop_flower.png',
  barrel: './game-assets/props/prop_barrel.png',
  banner: './game-assets/props/prop_banner.png',
  arch: './game-assets/props/prop_arch.png',
};

export const UI_ICON_URLS = {
  weapon: './game-assets/icons/icon_weapon.png',
  armor: './game-assets/icons/icon_armor.png',
  charm: './game-assets/icons/icon_charm.png',
  skill: './game-assets/icons/icon_skill.png',
  relic: './game-assets/icons/icon_relic.png',
  sprint: './game-assets/icons/icon_sprint.png',
  coin: './game-assets/interactive/loot_coin.png',
  gem: './game-assets/interactive/loot_gem.png',
  potionRed: './game-assets/interactive/loot_potion_red.png',
  potionBlue: './game-assets/interactive/loot_potion_blue.png',
  scroll: './game-assets/interactive/loot_scroll.png',
  stone: './game-assets/interactive/loot_stone.png',
} as const;

export type UiIconKey = keyof typeof UI_ICON_URLS;

/** Optional multi-frame hook ready for future walk/jump/attack sprite sheets. */
export type JobAnimFrame = 'idle' | 'walk_0' | 'walk_1' | 'jump' | 'attack';

const imageCache = new Map<string, HTMLImageElement>();
const failedSet = new Set<string>();
let preloaded = false;

function getOrLoad(url: string): HTMLImageElement | null {
  if (!url || failedSet.has(url) || typeof Image === 'undefined') {
    return null;
  }
  let img = imageCache.get(url);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.onerror = () => {
      failedSet.add(url);
    };
    img.src = url;
    imageCache.set(url, img);
  }
  if (img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

/** Kick off eager background preloading for all known game sprites. */
export function preloadGameAssets(): void {
  if (preloaded || typeof Image === 'undefined') return;
  preloaded = true;

  getOrLoad(TITLE_HERO_URL);
  for (const url of Object.values(JOB_SPRITE_URLS)) getOrLoad(url);
  for (const url of Object.values(JOB_ATTACK_SPRITE_URLS)) getOrLoad(url);
  for (const url of Object.values(JOB_WALK_SPRITE_URLS)) getOrLoad(url);
  for (const url of Object.values(PET_SPRITE_URLS)) getOrLoad(url);
  for (const url of Object.values(NPC_SPRITE_URLS)) getOrLoad(url);
  for (const url of Object.values(MONSTER_SPRITE_URLS)) getOrLoad(url);
  for (const url of Object.values(BIOME_BACKDROP_URLS)) getOrLoad(url);
  for (const url of Object.values(INTERACTIVE_SPRITE_URLS)) getOrLoad(url);
  for (const url of Object.values(PROP_SPRITE_URLS)) getOrLoad(url);
  for (const url of Object.values(UI_ICON_URLS)) getOrLoad(url);
}

export function getPropSprite(kind: string): HTMLImageElement | null {
  const url = PROP_SPRITE_URLS[kind];
  return url ? getOrLoad(url) : null;
}

export function getInteractiveSprite(id: string): HTMLImageElement | null {
  const url = INTERACTIVE_SPRITE_URLS[id];
  return url ? getOrLoad(url) : null;
}

export function getBiomeBackdrop(biomeId: string): HTMLImageElement | null {
  const url = BIOME_BACKDROP_URLS[biomeId];
  return url ? getOrLoad(url) : null;
}

export function getJobSprite(jobId: JobId, frame: JobAnimFrame = 'idle'): HTMLImageElement | null {
  if (frame === 'attack') {
    const atkImg = getOrLoad(JOB_ATTACK_SPRITE_URLS[jobId]);
    if (atkImg) return atkImg;
  }
  if (frame === 'walk_0' || frame === 'jump') {
    const walkImg = getOrLoad(JOB_WALK_SPRITE_URLS[jobId]);
    if (walkImg) return walkImg;
  }
  return getOrLoad(JOB_SPRITE_URLS[jobId]);
}

export function getPetSprite(petId: string): HTMLImageElement | null {
  const url = PET_SPRITE_URLS[petId];
  return url ? getOrLoad(url) : null;
}

export function getNpcSprite(npcId: string): HTMLImageElement | null {
  const url = NPC_SPRITE_URLS[npcId];
  return url ? getOrLoad(url) : null;
}

export function getMonsterSprite(monsterId: string): HTMLImageElement | null {
  const url = MONSTER_SPRITE_URLS[monsterId];
  return url ? getOrLoad(url) : null;
}

// Start preloading immediately on client module evaluation.
if (typeof window !== 'undefined') {
  preloadGameAssets();
}
