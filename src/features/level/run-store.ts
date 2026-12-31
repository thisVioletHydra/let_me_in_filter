import type { BuildTier, Point, Sample } from './roadmap.ts';

import { defineStore } from 'pinia';
import { ref } from 'vue';
import { pinia } from '#shared/pinia.ts';

type SavedRun = {
  point: Point,
  tier: BuildTier,
  mode: 'sample' | 'rate',
  rate: number,
  sample: Sample,
  baseline?: { rate: number, level: number },
  checked: Record<BuildTier, boolean[]>,
};

const storageKey = 'loot.level-100-roadmap';

function read(): SavedRun {
  const initial: SavedRun = {
    point: { level: 95, filled: 0 },
    tier: 'casual',
    mode: 'sample',
    rate: 0,
    sample: { before: { level: 95, filled: 0 }, after: { level: 95, filled: 0 }, minutes: 0, maps: 0, deaths: 0 },
    checked: { casual: [false, false, false], sturdy: [false, false, false], hard: [false, false, false] },
  };
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved)
      return { ...initial, ...JSON.parse(saved) as Partial<SavedRun> };

    // Keep former progress for players already 95+, but never reuse guessed XP rates.
    const old = JSON.parse(localStorage.getItem('loot.level-100') ?? '{}') as Partial<Point>;
    const knownLevel = typeof old.level === 'number' && old.level >= 95 && old.level <= 99;
    if (knownLevel && old.level !== undefined && Number.isFinite(old.filled)) {
      initial.point = { level: old.level, filled: Math.min(99.99, Math.max(0, old.filled ?? 0)) };
      initial.sample.before = { ...initial.point };
      initial.sample.after = { ...initial.point };
    }
  } catch { /* Storage is optional. */ }

  return initial;
}

const defineLevelRun = defineStore('level-run', () => {
  const saved = ref(read());

  function save(run: SavedRun): void {
    saved.value = run;
    try {
      localStorage.setItem(storageKey, JSON.stringify(run));
    } catch { /* Keep the numbers in memory. */ }
  }

  return { saved, save };
});

export const useLevelRunStore = () => defineLevelRun(pinia);
