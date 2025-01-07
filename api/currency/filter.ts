import type { Offer } from '@types/currency-json';
import { mkdir, readdir } from 'node:fs/promises';
import { normalize } from 'node:path';
import process from 'node:process';
import { CurrencyID } from '@types/currency';

const downloadDir = './download/currency-history';
const filterDir = './download/currency-history-filtered';

main().then().catch(console.error);

// normalizePath(process.cwd(), 'path', 'file.json');

async function main() {
  await getFilteredCurrencyData();
}

function getExaltedCostArray(offers: Offer[]): number[] {
  return offers.map((offer) => offer.item.amount / offer.exchange.amount);
}

function getFilteredOffers(offers: Offer[]): Offer[] {
  const exaltedCostArray = getExaltedCostArray(offers);
  const middleExaltedCost = exaltedCostArray.reduce((a, b) => a + b, 0) / exaltedCostArray.length;
  const exaltedCoefficient = middleExaltedCost * 0.333;

  return offers.filter((offer) => {
    const exaltedCost = offer.item.amount / offer.exchange.amount;

    // return exaltedCost <= middleExaltedCost + exaltedCoefficient && exaltedCost >= middleExaltedCost - exaltedCoefficient;
    return exaltedCost >= middleExaltedCost - exaltedCoefficient;
  });
}

async function writeFilteredOffers(filteredOffers: Offer[], currencyHistoryFolderFile: string, currencyHistoryFolder: string) {
  const files = await readdir(filterDir);

  const isFolderExist = files.includes(currencyHistoryFolder);

  if (!isFolderExist) {
    await mkdir(`${filterDir}/${currencyHistoryFolder}`);
  }

  await Bun.write(`${filterDir}/${currencyHistoryFolder}/${currencyHistoryFolderFile}.json`, JSON.stringify(filteredOffers));
}

async function getFilteredCurrencyData() {
  const currencyHistoryFolders: string[] = await readdir(normalize(downloadDir));

  for (const currencyHistoryFolder of currencyHistoryFolders) {
    const currencyHistoryFolderFiles: string[] = await readdir(normalize(`${downloadDir}/${currencyHistoryFolder}`));

    for (const currencyHistoryFolderFile of currencyHistoryFolderFiles) {
      const data = await Bun.file(normalize(`${downloadDir}/${currencyHistoryFolder}/${currencyHistoryFolderFile}`)).text();
      const offers = JSON.parse(data) as Offer[];

      const filteredOffers = getFilteredOffers(offers);
      await writeFilteredOffers(filteredOffers, currencyHistoryFolderFile, currencyHistoryFolder);
    }
  }
}
