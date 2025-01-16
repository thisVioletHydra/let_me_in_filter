import type { BaseType, Class, Rarity, TierList } from '../../@types/itemfilter';
import type { ValidObject } from '../schema/BaseRule.schema';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { combinedItems, getExchange, sortingTiers } from '../utils/combinedItems';
import { getPrice } from './price';

type ManifestResult = {
  [key: string]: {
    class: Class
    rarity: Rarity
    baseType: BaseType
  }[]
};

export async function socketable(): Promise<ValidObject[]> {
  const price = await getPrice();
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
