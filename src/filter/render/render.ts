import type { Market } from '#market/snapshot.ts';

import { acceptsExactBase } from '../core/base-compatibility.ts';
import { listExchange } from './tier-list.ts';
import { pinnacleFallback, pinnacleRules, withoutPinnacleFallback } from './pinnacle-keys.ts';
import { styleForgemarks } from './forgemarks.ts';
import { currencyLabels, currencyPool } from '#market/currency.ts';
import { marketPools, pooledTier, tiers } from '#market/tiers.ts';
import { corruptedEssenceActions, corruptedEssences, essenceActions, logbookActions, poolActions, skillGemActions, styleFamily, uncutGemColors } from './pool-style.ts';
import { followUrl, siteUrl } from '#shared/catalog/public-links.ts';

const iconSize = { Large: 0, Normal: 1, Small: 2 } as const;

const wombgifts = ['Lavish Wombgift', 'Ornate Wombgift', 'Banded Wombgift', 'Signet Wombgift', 'Revelatory Wombgift'];
const fixedStyle = new Set(['Vaal Orb', ...wombgifts]);
const alwaysVisible = new Set([...wombgifts, 'Vaal Orb', 'Orb of Alchemy', 'Exalted Orb', 'Greater Exalted Orb']);
const mapCurrency = ['Exalted Orb', 'Orb of Alchemy'];
const campaignCurrency = ['Orb of Transmutation', 'Orb of Augmentation', 'Regal Shard'];
const usefulCurrency = ['Glassblower\'s Bauble', 'Blacksmith\'s Whetstone', 'Armourer\'s Scrap'];
const maxVerisiumStack = 800;

const cutoffsByTier = new Map([
  ['F', { area: 71, below: 0.008 }],
  ['E', { area: 76, below: 0.012 }],
  ['D', { area: 80, below: 0.02 }],
]);

function hideFrom(tier: string, divines: number): number | undefined {
  const cutoff = cutoffsByTier.get(tier);

  return cutoff && divines < cutoff.below ? cutoff.area : undefined;
}

function displayRules(header: string, conditions: string[], actions: string[], hideAt?: number): string[] {
  if (hideAt === undefined)
    return [[header, ...conditions, ...actions].join('\n')];

  return [
    [header, ...conditions, `AreaLevel < ${hideAt}`, ...actions].join('\n'),
    [header.replace(/^Show # /u, 'Hide # Progression: '), ...conditions, `AreaLevel >= ${hideAt}`].join('\n'),
  ];
}

function levelingCurrencyRules(names: string[]): string[] {
  const explicit = new Set([...campaignCurrency, ...usefulCurrency, ...mapCurrency]);
  const pools = [
    { bases: campaignCurrency, area: 66 },
    { bases: names.filter((name) => !explicit.has(name)), area: 71 },
    { bases: usefulCurrency, area: 76 },
  ];
  const rules: string[] = [];

  for (const { bases, area } of pools) {
    const categories = Map.groupBy(bases, currencyPool);

    for (const [pool, entries] of categories) {
      for (let start = 0; start < entries.length; start += 20) {
        rules.push(...displayRules(`Show # Basic currency | ${pool}`, [
          'Class == "Stackable Currency"',
          `BaseType == ${entries.slice(start, start + 20).map((name) => `"${name}"`).join(' ')}`,
        ], [
          'SetFontSize 36',
          'SetTextColor 34 23 14 255',
          'SetBorderColor 236 188 112 255',
          'SetBackgroundColor 217 171 105 244',
        ], area));
      }
    }
  }

  return rules;
}

// The price tier Chaos Orb is in now; D when the market does not quote it.
function chaosTier(pools: ReturnType<typeof marketPools>): typeof tiers[number][0] {
  const currency = pools.get('Currency');
  const chaos = currency?.quotes.find(({ name }) => name === 'Chaos Orb');

  return currency && chaos ? pooledTier(chaos.divines, currency.cutoffs) : 'D';
}

// Vaal Orb keeps its fixed look, but sounds like Chaos Orb does now.
function withChaosSound(fallback: string, pools: ReturnType<typeof marketPools>): string {
  const sound = currencyActions(chaosTier(pools)).filter((line) => line.startsWith('PlayAlertSound '));

  return fallback.split(/\r?\n\r?\n/u).map((block) => {
    const lines = block.split(/\r?\n/u);
    if (!lines.some((line) => line.trim() === 'BaseType == "Vaal Orb"'))
      return block;

    return lines.flatMap((line) => line.trim().startsWith('PlayAlertSound ') ? sound : [line]).join('\n');
  }).join('\n\n');
}

function mapCurrencyRules(pools: ReturnType<typeof marketPools>): string[] {
  const tier = chaosTier(pools);
  const colors = currencyActions(tier).filter((line) => /^Set(?:Text|Border|Background)Color /u.test(line));

  return mapCurrency.map((name) => [
    `Show # Basic currency | ${currencyPool(name)}`,
    'Class == "Stackable Currency"',
    `BaseType == "${name}"`,
    'SetFontSize 36',
    ...colors,
  ].join('\n'));
}

// Splinters are cheap one by one, so their price tier hides or mutes them. A stack is still worth picking up.
const splinterStacks = [
  { name: 'Breach Splinter', pool: 'Breach', text: '255 255 255 255', border: '222 100 255 155', background: '100 15 120 244', color: 'Purple' },
  { name: 'Simulacrum Splinter', pool: 'Fragments', text: '205 209 227 255', border: '152 157 167 255', background: '21 32 50 244', color: 'Grey' },
];

function splinterStackRules(): string[] {
  return splinterStacks.map(({ name, pool, text, border, background, color }) => [
    `Show # ${name} stack | ${pool}`,
    `BaseType == "${name}"`,
    'StackSize >= 3',
    'SetFontSize 36',
    `SetTextColor ${text}`,
    `SetBorderColor ${border}`,
    `SetBackgroundColor ${background}`,
    'PlayAlertSound 2 100',
    `PlayEffect ${color}`,
    `MinimapIcon 2 ${color} Circle`,
  ].join('\n'));
}

function rgba(color: string, opaque: number): string {
  const [red, green, blue, alpha] = color.slice(5, -1).split(', ');

  return `${red} ${green} ${blue} ${alpha === '1' ? opaque : alpha}`;
}

// The S series looks the same in every mechanic: price, not the item's family, decides its colour.
const topTiers = new Set<string>(['SSS', 'SS', 'S']);

function currencyActions(tier: typeof tiers[number][0]): string[] {
  const style = listExchange[tier];
  const icon = 'minimap' in style ? style.minimap : undefined;

  return [
    `SetFontSize ${topTiers.has(tier) ? 45 : 36}`,
    `SetTextColor ${rgba(style.text, 255)}`,
    `SetBorderColor ${rgba(style.border, 255)}`,
    `SetBackgroundColor ${rgba(style.background, 244)}`,
    ...('playerSound' in style ? [`PlayAlertSound ${style.playerSound} 100`] : []),
    ...('playerEffect' in style ? [`PlayEffect ${style.playerEffect} Temp`] : []),
    ...(icon ? [`MinimapIcon ${iconSize[icon[2]]} ${icon[1]} ${icon[0]}`] : []),
  ];
}

// Below the S series a lineage gem wears the colours of its in-game tooltip; price shows in size, border, beam, sound and icon.
function lineageActions(tier: typeof tiers[number][0]): string[] {
  const rank = tiers.findIndex(([code]) => code === tier);
  const level = rank <= 5 ? 0 : 1;
  const { size, border, icon, sound } = [
    { size: 40, border: '109 154 151', icon: '1 Cyan Diamond', sound: '2 100' },
    { size: 36, border: '57 70 67', icon: '2 Cyan Diamond', sound: '2 55' },
  ][level];

  return [
    `SetFontSize ${size}`,
    'SetTextColor 116 201 190 255',
    `SetBorderColor ${border} 255`,
    'SetBackgroundColor 13 13 13 244',
    `MinimapIcon ${icon}`,
    ...(level === 0 ? ['PlayEffect Cyan Temp'] : []),
    `PlayAlertSound ${sound}`,
  ];
}

// Lineage gems known to poe2-base-types.json that the market may not quote. A class condition cannot
// tell them from ordinary supports, so they are listed by name.
const lineageExtras = ['Catha\'s Brilliance', 'Innocence\'s Ambition', 'Sin\'s Lament'];

function corruptedEssenceRule(market: Market): string {
  const cutoffs = marketPools(market.quotes).get('Essences')?.cutoffs ?? [];
  const expensive = new Set(market.quotes
    .filter(({ divines }) => topTiers.has(pooledTier(divines, cutoffs)))
    .map(({ name }) => name));

  return [
    'Show # Corrupted essences | Essences',
    `BaseType == ${corruptedEssences.filter((name) => !expensive.has(name)).map((name) => `"${name}"`).join(' ')}`,
    ...corruptedEssenceActions,
  ].join('\n');
}

function unpricedLineageRules(priced: Set<string>): string[] {
  const names = lineageExtras.filter((name) => !priced.has(name));
  if (names.length === 0)
    return [];

  return [[
    'Show # Lineage without price, check the market | LineageSupportGems',
    `BaseType == ${names.map((name) => `"${name}"`).join(' ')}`,
    ...lineageActions('F'),
  ].join('\n')];
}

export function renderFilter(market: Market, fallback: string): { filter: string, items: number } {
  const pools = marketPools(market.quotes);

  const header = [
    '# let_me_in_filter | Path of Exile 2 1.0',
    `# League: ${market.league} | Market snapshot (UTC): ${market.fetchedAt}`,
    `# Site: ${siteUrl}`,
    `# Follow in game: ${followUrl}`,
  ].join('\n');
  const lowCurrency = [...pools].filter(([pool]) => Object.hasOwn(currencyLabels, pool))
    .flatMap(([, currency]) => currency.quotes
      .filter(({ name }) => acceptsExactBase(name) && !alwaysVisible.has(name))
      .filter(({ divines }) => hideFrom(pooledTier(divines, currency.cutoffs), divines) === 71)
      .map(({ name }) => name));
  // Basic currency rules show and then hide these names at every area level, so market rules after them would never fire.
  const levelingNames = new Set([...campaignCurrency, ...usefulCurrency, ...mapCurrency, ...lowCurrency]);
  const blocks: string[] = [];
  const pinnacleBlocks: string[] = [];
  let items = 0;

  for (const [pool, { quotes: poolQuotes, cutoffs }] of pools) {
    // Preserve market cutoffs shared with Studio, excluding unsupported names only from the filter.
    const quotes = poolQuotes.filter(({ name }) => acceptsExactBase(name, pool));
    items += quotes.length;
    const groups = new Map<string, { names: string[], family: string, tier: typeof tiers[number][0], skill: boolean, uncut: boolean, level?: number, hideAt?: number }>();
    const verisium = pool === 'Verisium' ? quotes.find(({ name }) => name === 'Verisium') : undefined;
    if (verisium) {
      const stacks = new Set<number>();

      for (const [[tier], minimum] of tiers.map((entry, index) => [entry, cutoffs[index]] as const)) {
        const stack = Math.ceil(minimum / verisium.divines);
        if (stack <= 1 || stack > maxVerisiumStack || stacks.has(stack))
          continue;

        stacks.add(stack);
        blocks.push(...displayRules(`Show # Market tier ${tier} | ${pool}`, [
          'BaseType == "Verisium"',
          `StackSize >= ${stack}`,
        ], topTiers.has(tier) ? currencyActions(tier) : poolActions(pool, tier), hideFrom(tier, stack * verisium.divines)));
      }
    }

    for (const { name, gemLevel, divines } of quotes) {
      if (Object.hasOwn(currencyLabels, pool) && levelingNames.has(name))
        continue;

      const tier = pooledTier(divines, cutoffs);
      // A Divine-class price outranks every fixed look.
      if (!topTiers.has(tier) && (fixedStyle.has(name) || corruptedEssences.includes(name)))
        continue;

      const keepGem = pool === 'LineageSupportGems'
        || (gemLevel !== undefined && (gemLevel >= 19 || (pool === 'SupportGems' && gemLevel >= 4)));
      const logbook = name === 'Expedition Logbook';
      const hideAt = logbook || keepGem || pool === 'Essences' || alwaysVisible.has(name) ? undefined : hideFrom(tier, divines);
      const skill = name === 'Uncut Skill Gem';
      const uncut = /^Uncut (?:Skill|Spirit|Support) Gem$/u.test(name);
      const family = logbook ? 'Logbook' : styleFamily(pool, name);
      const key = JSON.stringify([family, tier, gemLevel, hideAt, skill, uncut]);
      const group = groups.get(key) ?? { names: [], family, tier, skill, uncut, level: gemLevel, hideAt };
      group.names.push(name);
      groups.set(key, group);
    }

    const suffix = pool === 'Currency' ? '' : ` | ${pool}`;

    for (const [tier] of tiers) {
      for (const group of groups.values()) {
        if (group.tier !== tier)
          continue;

        const top = topTiers.has(tier);
        const regular = top || Object.hasOwn(currencyLabels, pool) ? currencyActions(tier) : poolActions(group.family, tier);
        const own = !top && pool === 'LineageSupportGems' ? lineageActions(tier) : regular;
        const priced = pool === 'Essences' && !top ? essenceActions : own;
        const actions = group.family === 'Logbook' ? logbookActions : priced;
        const names = group.names.sort();

        for (let start = 0; start < names.length; start += 20) {
          const tokens = names.slice(start, start + 20).map((name) => `"${name}"`);
          const marketHeader = `Show # Market tier ${tier}${suffix}`;
          const marketActions = group.family === 'Logbook' || top || pool === 'LineageSupportGems' || pool === 'Essences' ? actions : group.skill ? skillGemActions(group.level ?? 0) : group.uncut ? [...actions.filter((line) => !/^Set(?:Text|Border|Background)Color /u.test(line)), ...uncutGemColors] : actions;
          pinnacleBlocks.push(...pinnacleRules(marketHeader, names.slice(start, start + 20), marketActions));
          blocks.push(...displayRules(marketHeader, [
            `BaseType${group.uncut ? '' : ' =='} ${tokens.join(' ')}`,
            ...(group.level === undefined ? [] : [`GemLevel == ${group.level}`]),
          ], marketActions, group.hideAt));
        }
      }
    }
  }

  blocks.push(...unpricedLineageRules(new Set(market.quotes.map(({ name }) => name))));

  const rest = withoutPinnacleFallback(fallback);

  return { filter: styleForgemarks([header, ...pinnacleBlocks, pinnacleFallback, ...splinterStackRules(), ...mapCurrencyRules(pools), ...levelingCurrencyRules(lowCurrency), corruptedEssenceRule(market), ...blocks, withChaosSound(rest, pools).trim(), ''].join('\n\n')), items };
}
