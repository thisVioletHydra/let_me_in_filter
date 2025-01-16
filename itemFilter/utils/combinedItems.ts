import type { BaseType, TierList } from '../../@types/itemfilter';
import type { ValidObject } from '../schema/BaseRule.schema';
import fs from 'node:fs/promises';
import { tierList } from '../logic/tierList';
import { listExchange } from '../TierList';

function combinedItems(items: Record<TierList, ValidObject>[]): Record<TierList, ValidObject> {
  return items.reduce<Record<TierList, ValidObject>>((acc, f) => {
    if (f === undefined)
      return acc;

    const tier = Object.keys(f)[0] as TierList;
    const type = typeof acc[tier] !== 'undefined'
      ? [...acc[tier].type!, ...f[tier].type!] as BaseType[]
      : f[tier].type;

    acc[tier] = { ...Object.values(f)[0], type };

    return acc;
  }, {} as Record<TierList, ValidObject>);
}

function sortingTiers(combineResult: Record<TierList, ValidObject>): ValidObject[] {
  const sortedCombineResult = Object.fromEntries(
    tierList
      .map((f) => [f, combineResult[f]])
      .filter(([, value]) => value !== undefined),
  ) as Record<TierList, ValidObject>;

  return Object.values(sortedCombineResult);
}

function getExchange(rarity: keyof typeof listExchange): typeof listExchange[keyof typeof listExchange] {
  const exchange = listExchange[rarity];
  if (typeof exchange === 'undefined') {
    throw new TypeError(`Exchange not found for rarity: ${rarity}`);
  }

  return exchange;
}
const isFileExist = async (path: string) => fs.stat(path).then((f) => true).catch((f) => false);

export { combinedItems, getExchange, isFileExist, sortingTiers };
