import type { BaseType, Class, Rarity, TierList } from '../../@types/itemfilter';
import type { ValidObject } from '../schema/BaseRule.schema';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { listExchange } from '../TierList';
import { getPrice } from './price';
import { tierList } from './tierList';

type ManifestResult = {
  [key: string]: {
    class: Class
    rarity: Rarity
    baseType: BaseType
  }[]
};

function getExchange(rarity: keyof typeof listExchange): typeof listExchange[keyof typeof listExchange] {
  const exchange = listExchange[rarity];
  if (typeof exchange === 'undefined') {
    throw new TypeError(`Exchange not found for rarity: ${rarity}`);
  }

  return exchange;
}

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

export async function socketable(): Promise<ValidObject[]> {
  const price = getPrice();
  const listItems = await fs.readFile(
    path.join(process.cwd(), 'itemFilter', 'manifest.json'),
    { encoding: 'utf-8' },
  );

  const list = Object.values(
    JSON.parse(listItems) as ManifestResult,
  )
    .flat()
    .filter((f) => f.class.includes('Socketable'));

  const result: Record<TierList, ValidObject>[] = [];

  for (const f of list) {
    const tier = price.get(f.baseType);
    if (tier === undefined)
      continue;

    const props: Record<TierList, ValidObject> = {
      [tier]: {
        class: String(f.class),
        type: [f.baseType],
        ...getExchange(tier),
      },
    } as Record<TierList, ValidObject>;

    result.push(props);
  }

  return sortingTiers(combinedItems(result));
}
