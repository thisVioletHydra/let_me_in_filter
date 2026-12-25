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

export function stashQuery(offer: Offer, language: 'EN' | 'RU') {
  const type = language === 'EN' ? offer.item : offer.ru;

  return [type, ...offer.mods.map(mod => mod[language])].map(term => '"' + term.toLowerCase() + '"').join(' ');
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
export function universalTabletQuery(language: 'EN' | 'RU') {
  const [delirium, irradiated, gold, reward, random, first, second] = language === 'EN'
    ? ['um t', 'ted t', 'gold', 'simul|rity of i', 'random', 'omen|f wo|l ab|logb|crys|q.*f i', 'no tri|vel hi|m aby|arker|crys|q.*f i']
    : ['а дел', 'ная п', 'золот', 'симул|сти нах', 'случай', 'предз|даро|ю бе|жур|крис|ва пре', 'стоить|нь вы|из бе|меток|крис|ва пре'];

  const groups = [
    [delirium, irradiated, first],
    [delirium, irradiated, second],
    [gold, irradiated, first],
    [reward, irradiated, first],
    [delirium, random, first],
  ].map(group => '"' + group.join('|') + '"');

  return [language === 'EN' ? 'tablet' : 'плитка', ...groups].join(' ');
}
