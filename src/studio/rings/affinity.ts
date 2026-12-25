import affinities from '../../data/affinities.json' with { type: 'json' };

export const tiers = ['Lesser', 'Moderate', 'Greater'];
export const pools = tiers.map(tier => affinities.filter(item => item.name.startsWith(tier + ' ')));
export const jewelName = "Pale Sovereign's Demand";

export function readJewel(text: string) {
  const normalized = text.replaceAll('’', "'").replace(/\s+/gu, ' ').trim().toLowerCase();
  const matches = pools.map(pool => pool.filter(item => normalized.includes(item.name.toLowerCase())));
  const count = normalized.match(/\bAffinity\b/giu)?.length ?? 0;

  if (!normalized.includes(jewelName.toLowerCase()) && !count)
    return { error: 'Скопируй Pale Sovereign’s Demand из игры вместе со свойствами.' };

  if (matches.some(group => group.length > 1) || count !== matches.flat().length)
    return { error: 'Есть неизвестное или повторное свойство. Проверь строки Affinity.' };

  if (!matches[0].length || !matches[1].length)
    return { error: 'Для разбора нужны Lesser и Moderate. Greater может отсутствовать.' };

  return { names: matches.map(group => group[0]?.name ?? '') };
}
