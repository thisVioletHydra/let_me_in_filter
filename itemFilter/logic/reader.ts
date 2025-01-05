import type { BaseType, TierList } from '../../@types/itemfilter';
import type { ValidObject } from '../schema/BaseRule.schema';
import fs from 'node:fs/promises';
import path from 'node:path';
import { itemFilter } from '..';
import { listExchange } from '../TierList';
import { getPrice } from './price';
import { tierList } from './tierList';

// Function to parse the file content and generate the objects
async function generateObjectsFromFile({
  filePath,
  priceCurrency,
}: {
  filePath: string
  priceCurrency: Map<string, TierList>
}) {
  try {
    const fileContent = await fs.readFile(filePath, 'utf-8');

    // Split the file content into individual item descriptions
    const itemDescriptions = fileContent.split(/\n\r?\n/).filter(Boolean);

    // Process each item description
    const generatedObjects = itemDescriptions.map((description) => {
      const classMatch = description.match(/Item Class: (.+)/);
      const rarityMatch = description.match(/Rarity: (.+)/);
      const baseTypeMatch = description.match(/Rarity: .+\r?\n([^\r\n]+)/);

      const [classArray] = classMatch ? [classMatch[1]] : [];

      const rarityArray = rarityMatch ? [rarityMatch[1]] : [];
      const baseType = baseTypeMatch ? [baseTypeMatch[1]] : [];

      const getTierList = (rarity: string) => {
        const tierList = priceCurrency.get(rarity);
        if (!tierList) {
          throw new Error(`Tier list not found for rarity: ${rarity}`);
        }

        return tierList;
      };

      const getExchange = (rarity: keyof typeof listExchange) => {
        const exchange = listExchange[rarity];
        if (typeof exchange === 'undefined') {
          throw new TypeError(`Exchange not found for rarity: ${rarity}`);
        }

        return exchange;
      };

      const tierList = getTierList(baseType[0]);

      const exchange = getExchange(tierList);

      return classArray === 'Stackable Currency'
        ? {
            [tierList]: {
              class: classArray,
              type: baseType,
              ...exchange,
            },
          }
        : undefined;
    });

    return generatedObjects;
  } catch (error) {
    console.error('Error reading file:', error);
    throw error;
  }
}

// Example usage

async function readChilds(dirPath: string): Promise<string[]> {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  const txtFiles: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      // Рекурсивно обходим поддиректории
      const nestedTxtFiles = await readChilds(fullPath);
      txtFiles.push(...nestedTxtFiles);
    } else if (entry.isFile() && path.extname(fullPath) === '.txt') {
      // Добавляем найденные .txt файлы в массив
      txtFiles.push(fullPath);
    }
  }

  return txtFiles;
}

function combinedItems(items: Record<TierList, ValidObject>[]) {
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

async function reader(): Promise<ValidObject[]> {
  const dirPath = path.join(__dirname, '..', 'rules');
  const list = await readChilds(dirPath);

  const priceCurrency = getPrice();

  const result = (
    await Promise.all(
      list.map(async (f) => generateObjectsFromFile({ filePath: f, priceCurrency })),
    )
  ).flat() as Record<TierList, ValidObject>[];

  const combineResult = combinedItems(result);
  const tierOrder: TierList[] = tierList;

  const sortedCombineResult = Object.fromEntries(
    tierOrder
      .map((f) => [f, combineResult[f]])
      .filter(([, value]) => value !== undefined),
  ) as Record<TierList, ValidObject>;

  return Object.values(sortedCombineResult);
}
export { reader };
