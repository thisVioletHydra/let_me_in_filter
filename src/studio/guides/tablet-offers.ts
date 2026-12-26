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
// Gold and unique league mods identify their own tablet. Only what is worth 10 Chaos or more.
// A property that sells alone stands in both groups, the others need a partner:
// one from the first group and one from the second.
const universalTerms = {
  RU: ['литк', 'ды дополн|вый реликт|10%.*крист|(19|20)%.*глуб|2[456]%.*ов зерк|(6.|70)%.*предзн|предзн|35%.*зол|20%.*ва предметов', 'ды дополн|вый реликт|10%.*крист|(19|20)%.*глуб|2[456]%.*ов зерк|(6.|70)%.*предзн|в жертву|для обновл|30%.*оп оск|60%.*сти пред'],
  EN: ['tablet', 'allow rer|um rem|10%.*crystal|(19|20)%.*dept|2[456]%.*or sh|(6.|70)%.*omen|omen|35%.*gold f|20%.*ntity of items dr', 'allow rer|um rem|10%.*crystal|(19|20)%.*dept|2[456]%.*or sh|(6.|70)%.*omen|sacrif|^rerol|30%.*um spl|60%.*rarity of items dr'],
};

// A random property is expensive on a few tablets only, so it is a query of its own.
export const randomTabletQuery = {
  RU: '"случайн" "зараж|бездн|делириум|ое рунич"',
  EN: '"random" "irradiated|abyss|delirium|runic modif"',
};

export function universalTabletQuery(language: keyof typeof universalTerms) {
  const [tablet, first, second] = universalTerms[language];

  return `${tablet} "${first}" "${second}"`;
}
