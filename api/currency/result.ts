import type { Offer } from '../../@types/currency-json';
import { mkdir, readdir } from 'node:fs/promises';
import { normalize } from 'node:path';
import process from 'node:process';
import { getCurrentDate } from './utils';

const filterDir = './download/currency-history-filtered';
const generateDir = './generate';

main().then().catch(console.error);

async function main() {
  await generateResultJSON();
}

function calculateEffectiveOffers(offers: Offer[]): [string | undefined, number] {
  const currencyName = offers[0]?.item.currency;
  const calculatedEffective = offers.map((offer) => {
    const effective = offer.item.stock / (offer.exchange.amount + offer.item.amount);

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
  });
}

function calculateCurrencyQuotes(offers: Offer[]): string {
  const allOffersStockCount = offers.reduce((acc, offer) => acc + offer.item.stock, 0);

  const offersEffective = offers.map((offer) => {
    const priceCoefficient = offer.exchange.amount / offer.item.amount;
    const stockCoefficient = Math.floor((offer.item.stock / allOffersStockCount) * 100);

    return {
      priceCoefficient,
      stockCoefficient,
      stock: offer.item.stock,
    };
  });

  const findBest = offersEffective.find((offer) => offer.stockCoefficient >= 51);

  if (findBest) {
    return findBest.priceCoefficient.toFixed(3);
  } else {
    const percentForOffer = (100 / allOffersStockCount) - (100 / allOffersStockCount) * 0.333;
    const filteredOffers = offersEffective.filter((offer) => offer.stockCoefficient >= percentForOffer);
    const filteredOffersStockCount = filteredOffers.reduce((acc, offer) => acc + offer.stock, 0);
    const recalculateStock = filteredOffers.map((offer) => {
      return {
        ...offer,
        stockCoefficient: Math.floor((offer.stock / filteredOffersStockCount) * 100),
      };
    });
    const middleRecalculateStock = recalculateStock.reduce((acc, offer) => acc + offer.priceCoefficient, 0) / recalculateStock.length;

    return middleRecalculateStock.toFixed(3);
  }
}

async function generateResultJSON() {
  // const currentDate = new Date();
  // const options = { year: 'numeric', month: '2-digit', day: '2-digit' };
  // const currentDateFolder = currentDate.toLocaleDateString('en-GB', options).replace(/\//g, '.');
  const currentDateFolder = getCurrentDate();

  const currencyHistoryFolderFiles: string[] = await readdir(normalize(`${filterDir}/${currentDateFolder}`));
  const generateOffers: { currency: string, quotes: string }[] = [];
  for (const currencyHistoryFolderFile of currencyHistoryFolderFiles) {
    const data = await Bun.file(normalize(`${filterDir}/${currentDateFolder}/${currencyHistoryFolderFile}`)).text();
    const offers = JSON.parse(data) as Offer[];

    const resultCurrencyQuotes = offers.length && calculateCurrencyQuotes(offers);
    generateOffers.push({
      currency: offers[0]?.item.currency,
      quotes: resultCurrencyQuotes === 0 ? '' : resultCurrencyQuotes,
    });
  }
  const generateFileName = 'exchange-currency';
  await Bun.write(`./${generateDir}/${generateFileName}.json`, JSON.stringify(generateOffers));
}
