import { currencyLabels } from '#market/currency.ts';

const clusters = [
  { label: 'Валюта', pools: Object.keys(currencyLabels) },
  { label: 'Материалы', pools: ['Forgemarks', 'Verisium', 'Essences', 'Runes', 'SoulCores'] },
  { label: 'Камни', pools: ['SkillGems', 'SpiritGems', 'SupportGems', 'LineageSupportGems', 'UncutGems'] },
  { label: 'Механики и награды', pools: ['Fragments', 'Abyss', 'Ritual', 'Expedition', 'Delirium', 'Breach', 'Idols'] },
];
const known = new Set(clusters.flatMap(({ pools }) => pools));

// Groups the pools present in the filter into the library's sections; unknown pools land in «Прочее».
export function librarySections(present: string[]): { label: string, pools: string[] }[] {
  return [
    ...clusters.map(({ label, pools }) => ({ label, pools: pools.filter((pool) => present.includes(pool)) })),
    { label: 'Прочее', pools: present.filter((pool) => !known.has(pool)) },
  ].filter(({ pools }) => pools.length > 0);
}
