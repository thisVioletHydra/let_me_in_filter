import type { Offer } from '@types/currency-json';
import { mkdir, readdir } from 'node:fs/promises';
import { normalize } from 'node:path';
import process from 'node:process';
import { SingleBar } from 'cli-progress';
import { getCurrentDate } from './utils';

const downloadDir = './download/currency-history';
const filterDir = './download/currency-history-filtered';

main().then().catch(console.error);

// normalizePath(process.cwd(), 'path', 'file.json');

async function main() {
  await getFilteredCurrencyData();
}

function getExaltedCostArray(offers: Offer[]): number[] {
  return offers.map((offer) => offer.exchange.amount / offer.item.amount);
}

function getFilteredOffers(offers: Offer[]): Offer[] {
  const sortedExaltedCostArray = getExaltedCostArray(offers).sort((a, b) => a - b);
  let median;
  const mid = Math.floor(sortedExaltedCostArray.length / 2);
  if (sortedExaltedCostArray.length % 2 === 0) {
    median = (sortedExaltedCostArray[mid - 1] + sortedExaltedCostArray[mid]) / 2;
  } else {
    median = sortedExaltedCostArray[mid];
  }

  const exaltedCoefficient = median * 0.333;

  return offers.filter((offer) => {
    const exaltedCost = offer.exchange.amount / offer.item.amount;

    return exaltedCost <= median + exaltedCoefficient && exaltedCost >= median - exaltedCoefficient;
  });
}

async function writeFilteredOffers(filteredOffers: Offer[], currencyHistoryFolderFile: string, currencyHistoryFolder: string) {
  const files = await readdir(filterDir);

  const isFolderExist = files.includes(currencyHistoryFolder);

  if (!isFolderExist) {
    await mkdir(`${filterDir}/${currencyHistoryFolder}`);
  }

  await Bun.write(`${filterDir}/${currencyHistoryFolder}/${currencyHistoryFolderFile}`, JSON.stringify(filteredOffers));
}

async function getFilteredCurrencyData() {
  const currencyHistoryFolders: string[] = await readdir(normalize(downloadDir));
  const currentDateFolder = getCurrentDate();

  for (const currencyHistoryFolder of currencyHistoryFolders) {
    if (currencyHistoryFolder !== currentDateFolder)
      continue;
    const currencyHistoryFolderFiles: string[] = await readdir(normalize(`${downloadDir}/${currencyHistoryFolder}`));
    for (const currencyHistoryFolderFile of currencyHistoryFolderFiles) {
      const data = await Bun.file(normalize(`${downloadDir}/${currencyHistoryFolder}/${currencyHistoryFolderFile}`)).text();
      const offers = JSON.parse(data) as Offer[];

      const filteredOffers = getFilteredOffers(offers);
      if (filteredOffers[0]?.item.currency === 'divine')
        await writeFilteredOffers(filteredOffers, currencyHistoryFolderFile, currencyHistoryFolder);
    }
  }
}
