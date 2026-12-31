// The craft's own database: versioned files in ../data. Money is not here: see #market/cost.ts.
import type { CraftData } from './data.ts';

import presets from '../data/craft-presets.json' with { type: 'json' };
import rules from '../data/craft-rules.json' with { type: 'json' };
import json from '../data/craft-sim.json' with { type: 'json' };
import version from '../data/craft-version.json' with { type: 'json' };
import weights from '../data/craft-weights.json' with { type: 'json' };

export const craftData = { ...json, weights: weights.pages } as unknown as CraftData;
export const craftWeights = weights;
export const craftPresets = presets;
export const craftRules = rules;
// What the screen shows: the patch with the revision of the database, and the day it changed.
export const craftVersion = { name: `${rules.patch}.${version.revision}`, date: version.date };
