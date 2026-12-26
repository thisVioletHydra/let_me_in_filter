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
// Only what is worth 10 Chaos or more. A property that sells alone stands in both groups,
// the others need a partner: one from the first group and one from the second.
const universalTerms = {
  RU: ['литк', 'ды дополн|вый реликт|случайн|10%.*кристал|предзн|зол|20%.*ва предметов', 'ды дополн|вый реликт|случайн|10%.*кристал|в жертву|для обновл|снова на|стать редк|стопок оск|сти находим|60%.*сти предметов'],
  EN: ['tablet', 'allow rer|l verisium rem|random|10%.*crystal|omen|gold f|20%.*ntity of items dr', 'allow rer|l verisium rem|random|10%.*crystal|sacrif|^rerol|sooner|evived.*rare|um spl|ty of items f|60%.*rarity of items dr'],
};

export function universalTabletQuery(language: keyof typeof universalTerms) {
  const [tablet, first, second] = universalTerms[language];

  return `${tablet} "${first}" "${second}"`;
}
