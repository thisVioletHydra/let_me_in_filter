import type { CatalogItem } from '../catalog/catalog.ts';

import { mechanicHome } from '../catalog/mechanic-home.ts';

import known from './item-sources.json' with { type: 'json' };

const globalDrop = 'Глобальный дроп';
const unknownSource = 'Источник не подтверждён';

const sources: Record<string, string> = known;

// Unique sources in the guide are boss names or a ready sentence; a bare boss name gets a lead-in.
const bosses = /^(?:Sevira|The Arbiter|The Bodach|The Aberration|The Raven|Olroth|The King|Zarokh|The Skittermind|The Eater|The Pale|Xesht|It That|Atziri|Uhtred|The Trialmaster|Kosis)/u;

export function uniqueSource(source: string | undefined): string {
  if (source === undefined || source === '')
    return globalDrop;

  return bosses.test(source) ? 'С босса: ' + source : source;
}

// Kinds of items that come from one league mechanic. Checked in order.
const mechanics: [RegExp, string][] = [
  [/^Omen of .*(?:Necromancy|Abyssal Echoes)$/u, 'Бездна (Abyss)'],
  [/^Omen of Chaotic/u, unknownSource],
  [/^Omen of /u, 'Ритуал (Ritual)'],
  [/Essence of (?:the Abyss|the Breach|Delirium|Horror|Hysteria|Insanity)$/u, unknownSource],
  [/Essence of /u, 'Монстры, заточённые в эссенциях'],
  [/(?:Collarbone|Jawbone|Rib|Cranium)$|'s Gaze$|^Kulemak's Invitation$/u, 'Бездна (Abyss)'],
  [/Catalyst$/u, 'Разлом (Breach): Древо Генезиса'],
  [/Wombgift$/u, 'Разлом (Breach): маршалы Ксешта'],
  [/^Breach(?: Splinter|stone)$/u, 'Разлом (Breach)'],
  [/Liquid (?!Verisium)|^Simulacrum/u, 'Делириум (Delirium)'],
  [/Soul Core/u, 'Испытание Хаоса, чаще всего с боссов'],
  [/Verisium$|Starlit Ore$|'s Saga$|'s Crest of |^Expedition Logbook$/u, 'Экспедиция (Expedition)'],
  [/^(?:Cowardly|Deadly|Victorious) Fate$/u, 'Испытание Хаоса'],
  [/^Fracturing Orb$/u, 'Очищенные карты'],
  [/ Relic$/u, 'Испытание Сехем'],
  [/^(?:(?:Lesser|Greater) )?(?:Adept|Body|Desert|Glacial|Inspiration|Iron|Mind|Rebirth|Resolve|Robust|Stone|Storm) Rune$/u, globalDrop],
  [/^(?:(?:Greater|Perfect) )?(?:(?:Chaos|Exalted|Regal) Orb|Orb of (?:Augmentation|Transmutation)|Jeweller's Orb)$/u, globalDrop],
  [/^(?:Divine Orb|Orb of (?:Alchemy|Annulment|Chance)|Mirror of Kalandra|Vaal Orb|Scroll of Wisdom|Armourer's Scrap|Blacksmith's Whetstone|Arcanist's Etcher|Glassblower's Bauble|Gemcutter's Prism|Artificer's (?:Orb|Shard)|(?:Chance|Regal|Transmutation) Shard|Gold)$/u, globalDrop],
  [/^(?:Uncut (?:Skill|Spirit|Support) Gem|Waystones)$|Tablet$|Djinn Barya/u, globalDrop],
];

const mechanicSources: Record<string, string> = {
  Abyss: 'Бездна (Abyss)',
  Expedition: 'Экспедиция (Expedition)',
  Ritual: 'Ритуал (Ritual)',
  Delirium: 'Делириум (Delirium)',
  Breach: 'Разлом (Breach)',
  Wombgifts: 'Разлом (Breach)',
};

export function itemSource(item: Pick<CatalogItem, 'name' | 'group'>): string {
  const name = item.name.replace(/ \(Level \d+\)$/u, '');

  const home = mechanicHome(name);
  const source = home === undefined ? undefined : mechanicSources[home];

  return sources[name] ?? source
    ?? mechanics.find(([pattern]) => pattern.test(name))?.[1]
    // Plain equipment bases have no source of their own.
    ?? (item.group === 'Экипировка' ? globalDrop : unknownSource);
}
