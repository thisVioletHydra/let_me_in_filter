import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { isFileExist } from '../utils/combinedItems';

const MISSING_CURRENCY: string[] = [];

export async function generateManifestPrice(market: {
  currency: string
  quotes: string
}[]) {
  if (market === undefined) {
    throw new Error('Market is undefined');
  }

  const data = market;
  const manifest = await isFileExist(path.join(process.cwd(), 'itemFilter', 'manifest.json'));

  if (manifest) {
    const getManifest = await fs.readFile(path.join(process.cwd(), 'itemFilter', 'manifest.json'), { encoding: 'utf-8' });

    const manifestJson = JSON.parse(getManifest) as {
      class: string
      rarity: string
      baseType: string
    }[];

    const listManifet = Object.values(manifestJson).flat();

    const mergeManifest = listManifet.map((f) => {
      const find = data.find((item) => item.currency === f.baseType);

      if (find?.quotes === undefined) {
        MISSING_CURRENCY.push(f.baseType);

        return {
          class: f.class,
          rarity: f.rarity,
          baseType: f.baseType,
          quotes: '__empty__',
        };
      }

      return {
        class: f.class,
        rarity: f.rarity,
        baseType: f.baseType,
        quotes: find.quotes,
      };
    });

    console.log('MISSING_CURRENCY', MISSING_CURRENCY);
    await fs.writeFile(path.join(process.cwd(), 'itemFilter', 'manifestPrice.json'), JSON.stringify(mergeManifest, null, 2));
  }
}
