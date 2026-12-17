import type { Ref } from 'vue';
import type { FilterDocument, Rule } from '#filter/studio';

import { parseLookup } from './extractor.ts';
import { computed, ref } from 'vue';
import { command, conditions, groupOf, marketGroup, parseFilter, rulePool, tags, writeFilter } from '#filter/studio';
import { currencyLabels } from '#market/currency';
import { poolLabels } from '#market/tiers';

export function useRuleLibrary(draft: Ref<FilterDocument>) {
  const navigation = ref(0);
  const query = ref('');
  const lookup = computed(() => parseLookup(query.value));
  const activeGroup = ref('Все правила');
  const selectedId = ref(1);
  const mobilePane = ref<'library' | 'editor' | 'properties'>('editor');
  const example = ref('');

  const groups = computed(() => {
    const counts = new Map<string, number>();

    for (const rule of draft.value.rules) {
      const name = groupOf(rule);
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }

    return Array.from(counts, ([name, count]) => ({ name, count }));
  });
  const categoryPanel = ref<'pools' | 'static'>();
  const selectedPool = ref('Currency');
  const marketPoolOptions = computed(() => [...new Set(draft.value.rules.flatMap((rule) => {
    const group = rulePool(rule);

    return group ? [group] : [];
  }))]);
  const poolCounts = computed(() => {
    const counts = new Map<string, number>();

    for (const rule of draft.value.rules) {
      const pool = rulePool(rule);
      if (pool)
        counts.set(pool, (counts.get(pool) ?? 0) + 1);
    }

    return counts;
  });
  const marketSections = computed(() => {
    const clusters = [
      { label: 'Валюта', pools: Object.keys(currencyLabels) },
      { label: 'Материалы', pools: ['Forgemarks', 'Verisium', 'Essences', 'Runes', 'SoulCores'] },
      { label: 'Камни', pools: ['SkillGems', 'SpiritGems', 'SupportGems', 'LineageSupportGems', 'UncutGems'] },
      { label: 'Механики и награды', pools: ['Fragments', 'Abyss', 'Ritual', 'Expedition', 'Delirium', 'Breach', 'Idols'] },
    ];
    const known = new Set(clusters.flatMap(({ pools }) => pools));

    return [
      ...clusters.map(({ label, pools }) => ({ label, pools: pools.filter((pool) => marketPoolOptions.value.includes(pool)) })),
      { label: 'Прочее', pools: marketPoolOptions.value.filter((pool) => !known.has(pool)) },
    ].filter(({ pools }) => pools.length > 0);
  });
  const marketPool = computed({
    get: () => marketPoolOptions.value.includes(selectedPool.value) ? selectedPool.value : marketPoolOptions.value[0] ?? 'Currency',
    set: (pool: string) => {
      selectedPool.value = pool;
    },
  });
  const marketGroups = computed(() => groups.value.filter(({ name }) => {
    if (!name.startsWith('Рынок ·'))
      return false;

    return (name.split(' · ')[2] ?? 'Currency') === marketPool.value;
  }));
  const staticGroups = computed(() => groups.value.filter((group) => !group.name.startsWith('Рынок ·')));
  const libraryCategory = computed(() => {
    const group = activeGroup.value;
    if (group === 'Все правила')
      return 'all';

    if (group.startsWith('pool:'))
      return group;

    if (group.startsWith('Рынок ·'))
      return `pool:${group.split(' · ')[2] ?? 'Currency'}`;

    return `static:${group}`;
  });
  const libraryResultsTitle = computed(() => {
    if (query.value.trim())
      return 'Результаты поиска';

    if (libraryCategory.value.startsWith('static:'))
      return activeGroup.value;

    if (libraryCategory.value.startsWith('pool:')) {
      const pool = poolLabels[marketPool.value] ?? marketPool.value;
      const tier = activeGroup.value.split(' · ')[1];

      return tier ? `${pool} · тир ${tier}` : pool;
    }

    return 'Все правила';
  });
  const status = ref<'all' | 'show' | 'hide' | 'off'>('show');

  function ruleStatus(rule: Rule) {
    if (rule.enabled === false)
      return 'off' as const;

    return /^\s*Hide\b/u.test(rule.header) ? 'hide' as const : 'show' as const;
  }

  const matchingRules = computed(() => {
    const search = lookup.value.name;
    const group = activeGroup.value;

    const ruleNumberMatch = /^#(\d+)$/u.exec(search);
    if (ruleNumberMatch) {
      const rule = draft.value.rules[Number(ruleNumberMatch[1]) - 1];

      return rule ? [rule] : [];
    }

    const matches = draft.value.rules.filter((rule) => {
      const tier = lookup.value.tier;
      if (tier && !/^\d+$/u.test(tier) && marketGroup(rule)?.tier !== tier)
        return false;

      if (search)
        return [rule.header, ...rule.lines].join(' ').toLocaleLowerCase().includes(search);

      if (group === 'Все правила')
        return true;

      if (group.startsWith('pool:'))
        return rulePool(rule) === group.slice(5);

      return groupOf(rule) === group;
    });

    if (search) {
      const exact = matches.filter((rule) => tags(rule, 'BaseType').some((name) => name.toLowerCase() === search));
      if (exact.length)
        return exact;
    }

    return matches;
  });
  const totals = computed(() => {
    const counts = { all: matchingRules.value.length, show: 0, hide: 0, off: 0 };

    for (const rule of matchingRules.value)
      counts[ruleStatus(rule)]++;

    return counts;
  });
  const visibleRules = computed(() => status.value === 'all'
    ? matchingRules.value
    : matchingRules.value.filter((rule) => ruleStatus(rule) === status.value));
  const selected = computed(() => draft.value.rules.find((rule) => rule.id === selectedId.value));
  const bases = computed(() => selected.value ? tags(selected.value, 'BaseType') : []);
  const itemsPerPage = 8;
  const itemPage = ref(0);
  const itemPageCount = computed(() => Math.max(1, Math.ceil(bases.value.length / itemsPerPage)));
  const pagedItems = computed(() => bases.value.slice(itemPage.value * itemsPerPage, (itemPage.value + 1) * itemsPerPage));
  const classes = computed(() => selected.value ? tags(selected.value, 'Class') : []);
  const itemName = computed(() => example.value || bases.value[0] || classes.value[0] || 'Предмет по условиям');

  const selectedIndex = computed(() => draft.value.rules.findIndex((rule) => rule.id === selectedId.value));

  const selectedCode = computed(() => selected.value
    ? writeFilter({ preamble: [], rules: [selected.value] }).trimEnd()
    : '');

  function selectRule(rule: Rule, name = ''): void {
    if (status.value !== 'all' && status.value !== ruleStatus(rule))
      status.value = ruleStatus(rule);

    navigation.value++;
    selectedId.value = rule.id;
    const names = tags(rule, 'BaseType');
    example.value = name || (names.includes('Divine Orb') ? 'Divine Orb' : '');
    itemPage.value = Math.max(0, Math.floor(names.indexOf(example.value) / itemsPerPage));
  }

  function ruleName(rule: Rule): string {
    const names = tags(rule, 'BaseType');
    const term = lookup.value.name;

    return names.find((name) => name.toLowerCase() === term)
      ?? (term ? names.find((name) => name.toLocaleLowerCase().includes(term)) : undefined)
      ?? names[0] ?? tags(rule, 'Class')[0] ?? conditions(rule)[0] ?? 'Без условий';
  }

  function ruleCategory(rule: Rule): string {
    const market = marketGroup(rule);

    const pool = rulePool(rule);
    if (!market && pool)
      return poolLabels[pool] ?? pool;

    return market ? `${poolLabels[market.pool] ?? market.pool} · ${market.tier}` : groupOf(rule);
  }

  function ruleSummary(rule: Rule): string {
    const stack = /^>=\s*(\d+)$/u.exec(command(rule, 'StackSize'))?.[1];
    const market = marketGroup(rule);
    const category = market && libraryCategory.value === `pool:${market.pool}` && !query.value
      ? `Тир ${market.tier}`
      : ruleCategory(rule);

    const limit = /^(>=|<)\s*(\d+)$/u.exec(command(rule, 'AreaLevel'));
    const zone = limit && (limit[1] === '<' ? 'зоны до ' + (Number(limit[2]) - 1) : 'зоны от ' + limit[2]);

    return [category, zone, stack && 'стопка от ' + stack].filter(Boolean).join(' · ');
  }

  function chooseCategory(category: string): void {
    if (category.startsWith('pool:')) {
      marketPool.value = category.slice(5);
      categoryPanel.value = undefined;
      selectGroup(category);

      return;
    }

    categoryPanel.value = undefined;
    selectGroup(category === 'all' ? 'Все правила' : category.slice(7));
  }

  function pickRule(rule: Rule): void {
    selectRule(rule, query.value.trim() ? ruleName(rule) : '');
    mobilePane.value = 'editor';
  }

  function selectGroup(name: string): void {
    activeGroup.value = name;
    status.value = name === 'Скрытие' ? 'hide' : 'show';
    query.value = '';
    const rule = visibleRules.value[0];
    if (rule)
      selectRule(rule);
  }

  function setDocument(text: string): void {
    const next = parseFilter(text);
    draft.value = next;
    activeGroup.value = 'Все правила';
    status.value = 'show';
    query.value = '';
    const first = visibleRules.value.find((rule) => tags(rule, 'BaseType').includes('Divine Orb')) ?? visibleRules.value[0] ?? next.rules[0];
    if (first)
      selectRule(first);
  }

  return {
    status,
    totals,
    ruleStatus,
    navigation,
    lookup,
    activeGroup,
    bases,
    categoryPanel,
    classes,
    example,
    itemName,
    itemPage,
    itemPageCount,
    libraryCategory,
    libraryResultsTitle,
    marketGroups,
    marketPool,
    marketPoolOptions,
    marketSections,
    mobilePane,
    pagedItems,
    poolCounts,
    query,
    selected,
    selectedCode,
    selectedId,
    selectedIndex,
    staticGroups,
    visibleRules,
    chooseCategory,
    pickRule,
    ruleCategory,
    ruleName,
    ruleSummary,
    selectGroup,
    selectRule,
    setDocument,
  };
}
