import colors from 'ansi-colors';
import { db } from 'db/connect';
import { main as filterCurrencyOffers } from './filter';
import { main as getCurrencyOffers } from './index';
import { main as getExchangeCurrency } from './result';

/**
 * This is an entry point for currency api
 * Is screening data, filtered them and calculating currency rates
 */
async function start() {
  console.log(colors.bgGreen('...Starting script...'));

  console.log(colors.bgYellow('...Getting currency offers...'));
  await getCurrencyOffers();
  console.log(colors.bgYellow('...Currency offers got...'));

  console.log(colors.bgBlueBright('...Filtering currency offers...'));
  await filterCurrencyOffers();
  console.log(colors.bgBlueBright('...Currency offers filtered...'));

  console.log(colors.bgMagenta('...Calculating currency rates...'));
  await getExchangeCurrency();
  console.log(colors.bgMagenta('...Currency rates calculated...'));

  db.close();
}

start().then().catch(console.error);
