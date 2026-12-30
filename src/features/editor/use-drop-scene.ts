import type { Ref } from 'vue';
import type { FilterDocument } from '#filter/core/studio';
import type { Market } from '#market/snapshot';
import type { Drop } from '../../shared/studio/drop-preview.ts';
import type { useRuleLibrary } from '../../shared/studio/use-rule-library.ts';
import type { Notify } from '../../shared/studio/use-studio-document.ts';
import type { extractItem } from '../../shared/studio/extractor.ts';

import { computed, onBeforeUnmount, reactive, ref, shallowRef, watch } from 'vue';
import { command, groupOf, marketGroup, rulePool, tags } from '#filter/core/studio';
import { findItemQuote } from '#market/economy';
import { poolLabels } from '#market/tiers';
import { previewDrop, previewSound } from '../../shared/studio/drop-preview.ts';
import { previewRules } from '../../shared/studio/base-rules.ts';
import { useGameAlert } from './studio-audio.ts';
import { itemInfo } from '../../shared/catalog/studio-item-info.ts';
import { groundSprite, minimapSizes, namedColor, labelStyle } from '../../shared/studio/studio-look.ts';
import { conditionalItem } from '../../market/price-tiers.ts';

import icons from '../../../public/item-icons/index.json';
import extraIcons from '../../shared/data/extra-icons.json';

type DropSceneOptions = {
  draft: Ref<FilterDocument>,
  library: ReturnType<typeof useRuleLibrary>,
  market: Readonly<Ref<Market | undefined>>,
  source: Readonly<Ref<string>>,
  convertPrice: (divines: number | undefined) => number | undefined,
  notify: Notify,
  pages: boolean,
};

const iconCatalogue = new Map(Object.entries({ ...extraIcons, ...icons }));
// These partial BaseType conditions match a family rather than one item.
iconCatalogue.set('Catalyst', icons['Adaptive Catalyst']);
iconCatalogue.set('Essence of', icons['Essence of Abrasion']);
iconCatalogue.set('Greater Essence of', icons['Greater Essence of Abrasion']);

export function useDropScene({ draft, library, market, source, convertPrice, notify, pages }: DropSceneOptions) {
  const { classes, itemName, ruleCategory, selected } = library;

  const testDrop = ref(false);
  const testName = ref('');
  const extracted = ref('');
  const pasted = shallowRef<ReturnType<typeof extractItem>>();
  watch(library.navigation, () => {
    if (extracted.value)
      testDrop.value = false;
  }, { flush: 'sync' });
  watch(testDrop, (active) => {
    if (!active) {
      extracted.value = '';
      testName.value = '';
    }
  }, { flush: 'sync' });
  const beamReplay = ref(0);
  const sample = reactive<Omit<Drop, 'base' | 'gemLevel' | 'waystoneTier' | 'unidentifiedItemTier'> & { gemLevel: number | string, waystoneTier: number | string, unidentifiedItemTier: number | string }>({
    itemClass: '',
    rarity: 'Normal',
    itemLevel: 80,
    areaLevel: 80,
    stack: 1,
    gemLevel: '',
    waystoneTier: '',
    unidentifiedItemTier: '',
    quality: 0,
    sockets: 0,
    identified: false,
  });
  const { playing: alertPlaying, play: playAlert, stop: stopGameAlert } = useGameAlert();

  const sceneName = computed(() => testDrop.value ? testName.value || itemName.value : itemName.value);
  // A rule without BaseType or Class still drops a real item: the ground label shows a game base, not the editor placeholder.
  const sceneLabel = computed(() => sceneName.value === conditionalItem ? 'Gold Ring' : sceneName.value);
  const itemSprite = computed(() => spriteFor(sceneLabel.value));
  const inferredWaystoneTier = computed(() => Number(/Waystone \(Tier (\d+)\)/u.exec(sceneName.value)?.[1] ?? 0));
  const inferredGemLevel = computed(() => selected.value ? Number(/^==\s+(\d+)$/u.exec(command(selected.value, 'GemLevel'))?.[1] ?? 0) : 0);
  const dropInput = computed(() => ({
    ...sample,
    base: sceneName.value,
    itemClass: (testDrop.value && sample.itemClass) || (inferredWaystoneTier.value > 0 ? 'Waystones' : classes.value[0] ?? (market.value?.quotes.some((quote) => quote.name === sceneName.value && quote.category === 'Currency') ? 'Stackable Currency' : '')),
    gemLevel: sample.gemLevel === '' ? inferredGemLevel.value : Number(sample.gemLevel),
    unidentifiedItemTier: sample.unidentifiedItemTier === '' ? 0 : Number(sample.unidentifiedItemTier),
    waystoneTier: sample.waystoneTier === '' ? inferredWaystoneTier.value : Number(sample.waystoneTier),
  }));
  const rules = computed(() => previewRules(draft.value.rules));
  function previewAt(areaLevel: number) {
    return previewDrop(rules.value, { ...dropInput.value, areaLevel });
  }

  const verdict = computed(() => previewAt(sample.areaLevel));
  const simulation = computed(() => testDrop.value ? verdict.value : undefined);
  const sceneRule = computed(() => simulation.value?.rule ?? selected.value);
  const sceneVisible = computed(() => sceneRule.value?.enabled === true && /^Show\b/u.test(sceneRule.value.header));
  const sceneBeam = computed(() => sceneRule.value ? command(sceneRule.value, 'PlayEffect').split(/\s+/u) : []);
  const sceneIcon = computed(() => sceneRule.value ? command(sceneRule.value, 'MinimapIcon').split(/\s+/u) : []);
  const sceneBeamOn = computed(() => Boolean(sceneBeam.value[0]) && sceneBeam.value[0] !== 'None');
  const sceneIconOn = computed(() => Boolean(sceneIcon.value[2]) && sceneIcon.value[0] !== '-1');
  const minimapDialog = ref<HTMLDialogElement>();
  const mapSize = computed(() => minimapSizes.find(({ id }) => id === sceneIcon.value[0]) ?? minimapSizes[1]);
  const mapIcon = computed(() => sceneVisible.value && sceneIconOn.value
    ? { shape: sceneIcon.value[2], color: sceneIcon.value[1] === 'White' ? '#dfedf1' : namedColor(sceneIcon.value[1]), pixels: mapSize.value.pixels }
    : undefined);

  const sceneSound = computed(() => sceneRule.value ? previewSound(sceneRule.value) : { label: 'Нет', volume: 0, id: undefined });
  const canPlayAlert = computed(() => {
    const { id, volume } = sceneSound.value;

    return pages === false && id !== undefined && Number.isInteger(id) && id >= 1 && id <= 16 && volume > 0;
  });
  watch([sceneName, () => sceneSound.value.id, () => sceneSound.value.volume, sceneVisible], stopGameAlert);
  watch([sceneName, sceneBeam], () => {
    beamReplay.value = 0;
  });

  const league = computed(() => /# League: (.+?) \|/u.exec(source.value)?.[1] || 'Локальный фильтр');
  const itemQuote = computed(() => {
    const snapshot = market.value;
    const rule = sceneRule.value;
    if (rule === undefined || snapshot === undefined || snapshot.league !== league.value)
      return undefined;

    const configured = /^==\s+(\d+)$/u.exec(command(rule, 'GemLevel'))?.[1];
    const level = testDrop.value && sample.gemLevel !== '' ? Number(sample.gemLevel) || undefined : configured === undefined ? undefined : Number(configured);

    return findItemQuote({ quotes: snapshot.quotes, name: sceneName.value, gemLevel: level });
  });
  const price = computed(() => {
    if (itemQuote.value === undefined || market.value === undefined)
      return undefined;

    const divines = itemQuote.value.divines * (testDrop.value ? Math.max(1, Number(sample.stack) || 1) : 1);

    return { amount: convertPrice(divines), divines };
  });
  const itemMechanic = computed(() => {
    const rule = sceneRule.value;
    const pool = (rule ? rulePool(rule) : undefined) ?? itemQuote.value?.category;

    return pool ? poolLabels[pool] ?? pool : '';
  });
  const itemCategory = computed(() => {
    if (itemQuote.value?.category === 'Currency')
      return 'Валюта';

    if (itemQuote.value?.category === 'UncutGems')
      return 'Неогранённый камень';

    if (itemQuote.value?.category === 'Forgemarks')
      return 'Материал перековки';

    if (itemQuote.value?.category === 'Ritual')
      return sceneName.value.startsWith('Omen of ') ? 'Знамение' : 'Награда Ритуала';

    if (itemQuote.value?.category === 'Verisium')
      return 'Материал рунического ремесла';

    const rule = sceneRule.value;

    return rule ? tags(rule, 'Class')[0] || (itemMechanic.value ? 'Награда механики' : groupOf(rule)) : 'Проверка дропа';
  });
  const description = computed(() => itemInfo(sceneName.value));
  const appearanceReason = computed(() => {
    const rule = sceneRule.value;
    if (rule === undefined || rule.id === 0 || Number.isNaN(rule.id))
      return 'Оформление по умолчанию';

    const size = command(rule, 'SetFontSize') || '32';
    if (rule.id < 0)
      return `Своё правило или настройка сайта · шрифт ${size}`;

    const market = marketGroup(rule);
    const order = draft.value.rules.findIndex(({ id }) => id === rule.id) + 1;
    const reason = market
      ? `Цвет задаёт рыночный тир ${market.tier} в пуле «${poolLabels[market.pool] ?? market.pool}»`
      : `Палитра из правила «${ruleCategory(rule)}»`;

    return `${reason} · №${order} · шрифт ${size}`;
  });

  const previewStyle = computed(() => sceneRule.value && labelStyle(sceneRule.value));

  async function playGameAlert(): Promise<void> {
    const { id, volume } = sceneSound.value;
    if (canPlayAlert.value === false || id === undefined)
      return;

    try {
      await playAlert({ id, volume });
    } catch {
      notify('error', `Не удалось проиграть игровой звук №${id}. Проверь локальную копию файла.`);
    }
  }

  function spriteFor(name: string): string | undefined {
    const filename = iconCatalogue.get(name);

    return filename === undefined
      ? groundSprite(name)
      : `${import.meta.env.BASE_URL}item-icons/${filename}`;
  }

  onBeforeUnmount(stopGameAlert);

  return {
    draft,
    rules,
    verdict,
    extracted,
    pasted,
    testDrop,
    testName,
    beamReplay,
    sample,
    alertPlaying,
    sceneLabel,
    sceneName,
    itemSprite,
    inferredWaystoneTier,
    inferredGemLevel,
    simulation,
    sceneRule,
    sceneVisible,
    sceneBeam,
    sceneBeamOn,
    minimapDialog,
    mapSize,
    mapIcon,
    sceneSound,
    spriteFor,
    canPlayAlert,
    price,
    itemQuote,
    itemMechanic,
    itemCategory,
    description,
    appearanceReason,
    previewStyle,
    playGameAlert,
  };
}
