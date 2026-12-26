import snapshot from '../../data/tablet-offers.json' with { type: 'json' };

type Offer = typeof snapshot.offers[number];
type Price = Offer['prices'][number];

function divine(price: Price) {
  const rate = snapshot.rates[price.currency as keyof typeof snapshot.rates];

  return price.amount / rate;
}

export function displayPrice(price: Price) {
  const unit = { divine: 'Div', chaos: 'Chaos', exalted: 'Ex' };

  return price.amount.toLocaleString('ru') + ' ' + unit[price.currency as keyof typeof unit];
}

export function stashQuery(offer: Offer) {
  return [offer.item, ...offer.mods.map(mod => mod.EN)].map(term => '"' + term.toLowerCase() + '"').join(' ');
}

function tabletTrade(offer: Offer) {
  const filters = offer.mods.map(mod => ({
    id: 'explicit.stat_' + mod.id,
    ...(mod.min > 0 ? { value: { min: mod.min } } : {}),
  }));
  const query = {
    type: offer.item,
    status: { option: 'securable' },
    stats: [{ type: 'and', filters }],
    filters: { type_filters: { filters: { rarity: { option: 'nonunique' } } } },
  };

  return 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(snapshot.league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}

export const offers = snapshot.offers.map(offer => {
  const prices = [...offer.prices].sort((a, b) => divine(a) - divine(b));
  const median = prices[Math.floor(prices.length / 2)];

  return {
    ...offer,
    median,
    floor: prices[0],
    divines: divine(median),
    url: tabletTrade(offer),
  };
}).sort((a, b) => b.divines - a.divines);

// Each quoted group must match the item, even if the matches are on different lines.
// Unique league mods identify their own tablet. Gold and random modifiers require
// an explicit type check because they also roll on unrelated tablets.
// The same groups for each client: two tablet names, gold, the reward stat, the random modifier,
// then the first and the second property of the other pairs.
const universalTerms = {
  EN: ['tablet', 'um t', 'ted t', 'gold', 'simul|rity of i', 'random', 'omen|f wo|l ab|logb|crys|q.*f i', 'no tri|vel hi|m aby|arker|crys|q.*f i'],
  RU: ['литк', 'а дел', 'зараж', 'зол', 'муля|ти нах', 'случ', 'дзн|в ут|ю бе|урн|крист|ва пр', 'ть да|нь вы|^из|с ру|крист|ва пр'],
};

export function universalTabletQuery(language: keyof typeof universalTerms) {
  const [tablet, delirium, irradiated, gold, reward, random, first, second] = universalTerms[language];

  const groups = [
    [delirium, irradiated, first],
    [delirium, irradiated, second],
    [gold, irradiated, first],
    [reward, irradiated, first],
    [delirium, random, first],
  ].map(group => '"' + group.join('|') + '"');

  return [tablet, ...groups].join(' ');
}
