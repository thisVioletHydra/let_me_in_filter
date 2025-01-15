import type { Offer } from '../../@types/currency-json';
import { mkdir, readdir } from 'node:fs/promises';
import { normalize } from 'node:path';
import process from 'node:process';

const filterDir = './download/currency-history-filtered';

main().then().catch(console.error);

async function main() {
  await generateResultJSON();
}

function calculateEffectiveOffers(offers: Offer[]): [string | undefined, number] {
  // console.log('offers', offers[0]);
  const currencyName = offers[0]?.item.currency;
  const calculatedEffective = offers.map((offer) => {
    // console.log('offer', offer.item.currency);
    const effective = offer.item.stock / (offer.exchange.amount + offer.item.amount);
    // const courseEffective = offer.exchange.amount / offer.item.amount;

    return Math.floor(effective * 1000) / 1000;
  });
  const maxEffective = Math.max(...calculatedEffective);

  return [currencyName, maxEffective];
}

async function generateResultJSON() {
  const currentDate = new Date();
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' };
  const currentDateFolder = currentDate.toLocaleDateString('en-GB', options).replace(/\//g, '.');

  const currencyHistoryFolderFiles: string[] = await readdir(normalize(`${filterDir}/${currentDateFolder}`));
  const filteredOffersList = [];
  for (const currencyHistoryFolderFile of currencyHistoryFolderFiles) {
    const data = await Bun.file(normalize(`${filterDir}/${currentDateFolder}/${currencyHistoryFolderFile}`)).text();
    const offers = JSON.parse(data) as Offer[];
    // console.log('offers', offers);
    const filteredOffers = calculateEffectiveOffers(offers);

    filteredOffers[0] !== undefined && filteredOffersList.push(filteredOffers);
  }

  const sortedFilteredOffersList = filteredOffersList.sort((a, b) => b[1] - a[1]);

  const orderedObj = sortedFilteredOffersList.reduce((acc, [key, value]) => ({ ...acc, [key]: value }), {});
  await Bun.write('./result.json', JSON.stringify(orderedObj));
}
