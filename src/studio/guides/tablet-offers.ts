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

// Each quoted group must match some line of the item, the tablet name included.
// A property that is wanted alone stands in both groups. A pair has one half in each group,
// so «случайное свойство» lights a tablet only next to Irradiated, Depths, mirror shards, Wombgifts or a runic modifier.
const universalTerms = {
  RU: ['литк', 'ды дополн|вый реликт|10%.*крист|предзн|20%.*ва предметов|ое рунич|зараж|глубин|ов зерк|даров утробы', 'ды дополн|вый реликт|10%.*крист|в жертву|для обновл|60%.*сти пред|случайн|при стабилизации'],
  EN: ['tablet', 'allow rer|l verisium rem|10%.*crystal|omen|20%.*ntity of items dr|runic modif|irradiated|l depths|mirror sh|of wombg', 'allow rer|l verisium rem|10%.*crystal|sacrif|^rerol|60%.*rarity of items dr|random|when stabilised'],
};

export function universalTabletQuery(language: keyof typeof universalTerms) {
  const [tablet, first, second] = universalTerms[language];

  return `${tablet} "${first}" "${second}"`;
}

// A whole tablet has 10 uses or more (up to 18). The game line: «10 uses remaining», «Осталось зарядов: 10».
const wholeTerms = { RU: '"ов: 1[0-8]"', EN: '"(1[0-8]) use"' };

export function wholeOnly(query: string, language: keyof typeof wholeTerms, whole: boolean) {
  return whole && query ? `${query} ${wholeTerms[language]}` : query;
}
