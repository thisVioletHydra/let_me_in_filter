import type { Market } from '#market/snapshot';

import { withChancePreset } from '../../studio/rules/chance-preset.ts';
import { parseFilter, writeFilter } from '../core/studio.ts';
import { renderFilter } from './render.ts';

// The published filter takes the chance preset from the same unique prices as the site build,
// so it hides exactly the bases the site leaves unchecked by default.
export function publishFilter(market: Market, fallback: string): { filter: string, items: number } {
  const { filter: rendered, items } = renderFilter(market, fallback);

  return { filter: writeFilter(withChancePreset(parseFilter(rendered), true)), items };
}
