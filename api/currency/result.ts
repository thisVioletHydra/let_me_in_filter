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

function findBestOffer(offers: Offer[], allOffersStockCount: number) {
  const offersEffective = offers.map((offer) => {
    const priceCoefficient = offer.exchange.amount / offer.item.amount;
    const stockCoefficient = Math.floor((offer.item.stock / allOffersStockCount) * 100);
    console.log('stockCoefficient', stockCoefficient);
    if (stockCoefficient >= 51) {
      console.log('!!!\', stockCoefficient', stockCoefficient);
    } else {
      const percentForOffer = (100 / allOffersStockCount) - (100 / allOffersStockCount) * 0.333;
      console.log('percentForOffer', percentForOffer);
    }
  // if (Math)
  });
}

function calculateCurrencyQuotes(offers: Offer[]): [string, number] {
  const allOffersStockCount = offers.reduce((acc, offer) => acc + offer.item.stock, 0);

  const offersEffective = offers.map((offer) => {
    const priceCoefficient = offer.exchange.amount / offer.item.amount;
    const stockCoefficient = Math.floor((offer.item.stock / allOffersStockCount) * 100);
    // console.log('stockCoefficient', stockCoefficient);

    return {
      priceCoefficient,
      stockCoefficient,
      stock: offer.item.stock,
    };
  });

  const findBest = offersEffective.find((offer) => offer.stockCoefficient >= 51);

  // console.log('offersEffective', offersEffective);
  if (findBest) {
    console.log('!!!\', stockCoefficient', findBest);
  } else {
    const percentForOffer = (100 / allOffersStockCount) - (100 / allOffersStockCount) * 0.333;
    // console.log('percentForOffer', percentForOffer);
    const filteredOffers = offersEffective.filter((offer) => offer.stockCoefficient >= percentForOffer);
    // console.log('filteredOffers', filteredOffers);
    const filteredOffersStockCount = filteredOffers.reduce((acc, offer) => acc + offer.stock, 0);
    const recalculateStock = filteredOffers.map((offer) => {
      return {
        ...offer,
        stockCoefficient: Math.floor((offer.stock / filteredOffersStockCount) * 100),
      };
    });
    const middleRecalculateStock = recalculateStock.reduce((acc, offer) => acc + offer.priceCoefficient, 0) / recalculateStock.length;
    console.log('middleRecalculateStock', middleRecalculateStock);
  }
  // const offersEffective = findBestOffer(offers, allOffersStockCount);
}

async function generateResultJSON() {
  const currentDate = new Date();
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' };
  const currentDateFolder = currentDate.toLocaleDateString('en-GB', options).replace(/\//g, '.');

  const currencyHistoryFolderFiles: string[] = await readdir(normalize(`${filterDir}/${currentDateFolder}`));
  // const filteredOffersList = [];
  // const offers = [];
  for (const currencyHistoryFolderFile of currencyHistoryFolderFiles) {
    const data = await Bun.file(normalize(`${filterDir}/${currentDateFolder}/${currencyHistoryFolderFile}`)).text();
    const offers = JSON.parse(data) as Offer[];
    console.log('offers', offers[0]?.item.currency);

    // const filteredOffers = calculateEffectiveOffers(offers);
    // filteredOffers[0] !== undefined && filteredOffersList.push(filteredOffers);

    const resultCurrencyQuotes = offers.length && calculateCurrencyQuotes(offers);
  }

  // const sortedFilteredOffersList = filteredOffersList.sort((a, b) => b[1] - a[1]);

  // const orderedObj = sortedFilteredOffersList.reduce((acc, [key, value]) => ({ ...acc, [key]: value }), {});
  // await Bun.write('./result.json', JSON.stringify(orderedObj));
}
