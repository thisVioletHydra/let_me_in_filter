import type { Market } from '#market/snapshot';

import { withUniqueSockets } from './unique-sockets.ts';
import { withChancePreset } from '../../features/chance/chance-preset.ts';
import { withCraftBases } from '../../features/craft-bases/craft-bases.ts';
import { parseFilter, writeFilter } from '../core/studio.ts';
import { renderFilter } from './render.ts';

// The published filter takes the chance preset from the same unique prices as the site build,
// so it hides exactly the bases the site leaves unchecked by default. Craft highlights start from the same defaults.
export function publishFilter(market: Market, fallback: string): { filter: string, items: number } {
  const { filter: rendered, items } = renderFilter(market, fallback);

  const draft = withUniqueSockets(parseFilter(rendered));

  return { filter: writeFilter(withCraftBases(withChancePreset(draft, true), true)), items };
}
