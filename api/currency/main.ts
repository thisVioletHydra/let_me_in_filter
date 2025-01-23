import colors from 'ansi-colors';
import { main as filterOffersAndRecordDb } from '~~api/currency/filter';
import { main as getOffersAndRecordDb } from '~~api/currency/index';
import { main as calculateExchangeAndRecordDb } from '~~api/currency/result';
import { getCurrentDate, goods, singleBar, tableNames } from '~~api/currency/utils';
import { db } from '~~db/connect';
import { sleep } from '~~utils/sleep';
/**
 * This is an entry point for currency api
 * Is screening data, filtered them and calculating currency rates
 */
async function start() {
  const date = getCurrentDate();

  const progressBar = singleBar(`Goods screening ${date}`, 'blue');
  progressBar.start(100, 0);

  for (const good of goods) {
    console.log(colors.green(`\n 🚀 🚀 Starting script 🚀 🚀`));

    console.log(colors.yellow(`\n ☘️ ☘️ Getting offers for: ${good.title} ☘️ ☘️`));
    await getOffersAndRecordDb(good, date);
    console.log(colors.yellow(`\n 🐳 🐳 ${good.title} offers got 🐳 🐳`));

    console.log(colors.blue(`\n 🦅 🦅 Filtering ${good.title} offers 🦅 🦅`));
    await filterOffersAndRecordDb(good, date);
    console.log(colors.blue(`\n 🐳 🐳 ${good.title} offers filtered 🐳 🐳`));

    console.log(colors.magenta(`\n 🏎 🏎 Calculating ${good.title} rates 🏎 🏎`));
    await calculateExchangeAndRecordDb(good, date);
    console.log(colors.magenta(`\n 🐳 🐳 ${good.title} rates calculated 🐳 🐳`));

    const indexOfCurrency = goods.findIndex((f) => f.title === good.title);
    progressBar.update(100 / goods.length * (indexOfCurrency + 1));

    if (indexOfCurrency + 1 !== goods.length) {
      const timer = 60_000;
      console.log(`\n 📦 📦 Please, stand by ... timer: ${timer} ms  ... 📦 📦`);
      await sleep(timer);
    }
  }

  db.close();
  progressBar.stop();
  console.log('Script stopped!');
}

start().then().catch(console.error);
