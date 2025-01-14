import type { Offer } from '@types/currency-json';
import { mkdir, readdir } from 'node:fs/promises';
import { normalize } from 'node:path';
import process from 'node:process';

const filterDir = './download/currency-history-filtered';

main().then().catch(console.error);

async function main() {
  await generateResultJSON();
}

function calculateEffectiveOffers(offers: Offer[]) {
  return offers.map((offer) => {
    const effective = offer.item.stock / (offer.exchange.amount + offer.item.amount);

    return Math.floor(effective * 1000) / 1000;
  });
}

async function generateResultJSON() {
  const currencyHistoryFolders: string[] = await readdir(normalize(filterDir));
  // console.log('currencyHistoryFolders', currencyHistoryFolders);
  const currentDate = new Date();
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' };
  const currentDateFolder = currentDate.toLocaleDateString('en-GB', options).replace(/\//g, '.');

  // console.log(currentDateFolder); // Output: Current date in the format DD.MM.YYYY
  // return
  // for (const currencyHistoryFolder of currencyHistoryFolders) {
  const currencyHistoryFolderFiles: string[] = await readdir(normalize(`${filterDir}/${currentDateFolder}`));
  // console.log('currencyHistoryFolderFiles', currencyHistoryFolderFiles);
  for (const currencyHistoryFolderFile of currencyHistoryFolderFiles) {
    const data = await Bun.file(normalize(`${filterDir}/${currentDateFolder}/${currencyHistoryFolderFile}`)).text();
    const offers = JSON.parse(data) as Offer[];

    // console.log('offers', offers);
    const filteredOffers = calculateEffectiveOffers(offers);
    console.log('filteredOffers,', filteredOffers);
    // await writeFilteredOffers(filteredOffers, currencyHistoryFolderFile, currencyHistoryFolder);
  }
  // }
}
