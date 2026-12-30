import { iconSources } from '#studio/catalog/unique-art';
import { createModTranslator } from '../../studio/catalog/unique-mods.ts';
import { items } from '../../data/uniques.json';

import tablets from '../../data/tablet-uniques-ru.json';
import guides from '../../data/unique-guide.json';

type Guide = { title?: string, base?: string, mods?: Record<string, string> };

const byName = new Map<string, Guide>(Object.entries(guides));
const translate = createModTranslator([...byName.values(), tablets]);

// Text of a unique for the mini card. It needs the whole snapshot, so the card imports it on demand.
export function uniquePeek(name: string) {
  const item = items.find((entry) => entry.name === name);
  if (item === undefined)
    return undefined;

  const guide = byName.get(name);

  return {
    ru: guide?.title,
    icon: iconSources(item.icon)[0],
    kind: { en: item.base, ru: guide?.base },
    lines: item.mods.map((en) => ({ en, ru: translate(en, guide?.mods) })),
    divines: item.price > 0 ? item.price : undefined,
  };
}
