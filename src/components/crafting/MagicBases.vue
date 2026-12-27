<template>
  <section class="magic-bases">
    <CraftNavigator class="side-picker" :current="general ? '' : current" @choose="choose" />
    <div class="content"><div class="inner page-body">
      <header class="page-head">
        <div><h1>Базы под крафт</h1></div>
        <div class="tools">
          <button @click="emit('back')">← Все предметы</button>
        </div>
      </header>
      <CraftNavigator class="inline-picker" :current="general ? '' : current" @choose="choose" />
      <details :open="opened">
        <summary><ClipboardPaste /> Проверить находку <ChevronDown /></summary>
        <textarea aria-label="Описание предмета" v-model="raw" rows="3" placeholder="Вставь описание из игры · Ctrl / ⌘ + V"></textarea>
        <div class="tools">
          <button @click="raw = example">Пример · Attuned Wand</button>
          <button v-if="raw" @click="raw = ''">Очистить</button>
          <span role="status">{{ message }}</span>
        </div>
      </details>
      <CraftEarnings v-if="general" :snapshot="snapshot" @choose="choose" />
        <div v-else class="guide" ref="guide">
          <div class="found">
            <small>{{ displayName }} · ilvl {{ itemLevel }}+</small>
            <button @click="share"><Share2 />Ссылка на рецепт</button>
          </div>
          <template v-if="special">
            <h2>{{ special.title }}</h2>
            <p>{{ special.note }}</p>
            <CraftTree :key="current" :root="special.root" :market="market" :sprite-for="spriteFor" />
            <PhysLinks v-if="phys ?? current === khanda.base" :base="phys ?? khanda" :league="league" :source="special.source" />
          </template>
          <template v-else>
          <h2>{{ routes.length > 1 ? 'Выбор стратегии' : 'Стратегия' }}</h2>
          <nav class="routes" aria-label="Стратегии для выбранной базы">
            <button v-for="route in routes" :key="route.id" :aria-pressed="mode === route.id" @click="mode = route.id">
              <small>{{ route.label }}</small><strong>{{ route.goal }}</strong>
            </button>
          </nav>
          <CraftTree v-if="tree" :key="current + mode" :root="tree" :market="market" :sprite-for="spriteFor" />
          <template v-if="mode === 'phys' && phys && physRoute">
            <p>{{ physRoute.note }}</p>
            <CraftTree :key="current + mode" :root="physRoute.root" :market="market" :sprite-for="spriteFor" />
            <PhysLinks :base="phys" :league="league" :source="physRoute.source" />
          </template>
          <EssenceCrafts v-else-if="direct" :key="current" :found="current" :league="league" :snapshot="snapshot" :sprite-for="spriteFor" @copy="copy" />
          <template v-else-if="mode !== 'sell'">
            <article v-if="recipe" :key="current + mode">
              <div class="heading">
                <h2>{{ recipe.title }}</h2>
                <button @click="copy(title(active))"><Copy />{{ title(active) }}</button>
              </div>
              <p>{{ recipe.result }}</p>
              <CraftMarket :base="active" :league="league" :white="white"
                :snapshot="snapshot" :budget="numbers.budget" :success-cost="numbers.success" />
              <p class="risk">{{ recipe.outcomes }}</p>
              <details v-if="!white">
                <summary>Как оценить основу <ChevronDown /></summary>
                <p><b v-if="active.mods.length">{{ active.mods.join(' / ') }} · </b> {{ active.target }}. {{ active.tip }}</p>

              </details>
              <aside><AlertTriangle /><div><b>До крафта</b><p>{{ recipe.warning }}</p></div></aside>
              <CraftSieve v-if="sieveName" :name="sieveName" />
              <CraftSieve v-if="recipe === crafts.white" name="white" />
              <CraftSieve v-if="recipe === crafts.whiteBoots" name="whiteBoots" />
              <button class="trigger" :title="recipe.trigger[1]" @click="copy(trigger)"><Star />{{ trigger }} <Copy /></button>
              <details class="calculator"><summary>Расчёт прибыли <ChevronDown /></summary>
              <CraftProfit :key="[active.base, white, snapshot].join()" :white="white" :odds="odds"
                :initial-base="snapshot ? (white ? active.whiteCost : active.cost) : undefined"
                :initial-sale="snapshot ? numbers.sale : undefined"
                :initial-chance="numbers.chance" :initial-setup="snapshot ? numbers.setup : undefined"
                :initial-success="snapshot ? numbers.success : undefined"
                :initial-materials="snapshot ? numbers.materials : undefined" />
              </details>
              <div class="tools">
                <a v-if="active.kind === 'boots'" href="https://www.youtube.com/watch?v=IA2DFEFVfP4" target="_blank" rel="noopener">Метки · Belton на YouTube <ExternalLink /></a>
                <a :href="recipe.source" target="_blank" rel="noopener">{{ recipe.sourceName }} <ExternalLink /></a>
                <a href="https://poe2crafting.com/guides/poe2-reforging-bench-forgemarks" target="_blank" rel="noopener">Метки и исходы <ExternalLink /></a>
              </div>
            </article>
        </template>
        <section v-else class="resale">
          <h3>Продажа исходной базы</h3>
          <p>Магический предмет может стоить дороже редкого с теми же свойствами.</p>
          <CraftSieve v-if="current === 'Gemini Bow' || current === 'Ancestral Tiara'" :name="current === 'Gemini Bow' ? 'sell-bow' : 'sell-helm'" />
          <a v-for="base in resale.filter(row => row.base === current)" :key="base.base" :href="craftTrade(base, league, false)" target="_blank" rel="noopener">
            <img :src="art(base)" draggable="false" alt=""><span>{{ title(base) }} · {{ base.level }}+<small>{{ base.target }}</small></span>
            <strong v-if="snapshot">{{ base.prices }}</strong><TradeMark />
          </a>
        </section>
          </template>
          <button class="back" @click="guide?.scrollIntoView()">↑ К выбору стратегии</button>
          <details><summary>Обозначения лут-фильтра <ChevronDown /></summary>
      <div class="legend">
        <span class="normal"><Diamond /> Белая основа</span>
        <span class="priority"><Diamond /> Опознай первым</span>
        <span class="check"><Scan /> Проверь базу</span>
        <span class="affix"><Star /> Опознано с нужным свойством</span>
      </div>
          </details>
        </div>
      <output v-if="copied || copyError">{{ copyError || 'Скопировано · ' + copied }}</output>
    </div></div>
  </section>
</template>

<script setup lang="ts">
import type { Market } from '#market/snapshot';
import type { CraftNode } from '../../data/craft-trees.ts';

import { extractItem } from '#studio/preview/extractor';
import { AlertTriangle, ChevronDown, ClipboardPaste, Copy, Diamond, ExternalLink, Scan, Share2, Star } from 'lucide-vue-next';
import { computed, ref, watch } from 'vue';
import { craftTrees, khanda, khandaTree, physBases, physTree } from '../../data/craft-trees.ts';
import { baseRecipe } from '../../studio/crafting/base-recipe.ts';
import { craftNumbers } from '../../studio/crafting/earnings.ts';
import { recipeTree } from '../../studio/crafting/recipe-tree.ts';
import { sieves } from '../../studio/crafting/sieves.ts';
import { crossbow } from '../../studio/crafting/crossbow.ts';
import { targets } from '../../studio/crafting/targets.ts';
import { useRecipeLink } from '../../composables/use-recipe-link.ts';
import { readRecipe } from '../../router.ts';
import { pendingCraft } from '../../studio/crafting/pending.ts';
import { craftTrade, supportsWhite } from '../../studio/crafting/trade.ts';
import { essenceCrafts } from '../../studio/crafting/essences.ts';

import CraftEarnings from './CraftEarnings.vue';
import CraftNavigator from './CraftNavigator.vue';
import EssenceCrafts from './EssenceCrafts.vue';
import CraftMarket from './CraftMarket.vue';
import CraftProfit from './CraftProfit.vue';
import CraftTree from './CraftTree.vue';
import CraftSieve from './CraftSieve.vue';
import PhysLinks from './PhysLinks.vue';
import crafts from '../../data/magic-crafts.json';
import bases from '../../data/magic-bases.json';
import TradeMark from '../shared/TradeMark.vue';

const snapshotLeague = 'Conquerors of Wraeclast';
const { league = snapshotLeague } = defineProps<{ league?: string, market: Market | undefined, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const snapshot = computed(() => league === snapshotLeague);
type Base = typeof bases[number];
type Mode = 'blue' | 'white' | 'direct' | 'sell' | 'phys';
const guide = ref<HTMLElement>();

const mode = ref<Mode>('blue');
const direct = computed(() => mode.value === 'direct');
const white = computed(() => mode.value === 'white');
const current = ref(bases[0].base);
const copied = ref('');
const copyError = ref('');
const opened = pendingCraft.value !== '';
// «Общее» is the first view; a link to one recipe or a pasted find starts with the recipe itself.
const general = ref(!opened && !readRecipe()?.base);
const raw = ref(pendingCraft.value);
const example = `Item Class: Wands
Rarity: Magic
Sorceror's Attuned Wand of the Fox
--------
Item Level: 81`;
const resale = [
  { ...bases.find(base => base.kind === 'bow')!, stat: '1509134228', min: 160, target: 'От 160% физического урона', prices: '6 / 7 / 7 Divine' },
  ...bases.filter(base => !base.focus),
];
const phys = computed(() => physBases.find(row => row.base === current.value));
const physRoute = computed(() => phys.value ? physTree(phys.value) : undefined);
// У этих баз нет других рецептов, поэтому дерево занимает всю страницу.
const special = computed(() => {
  if (current.value === crossbow.base) return craftTrees[0];
  if (current.value === khanda.base) return khandaTree;

  return bases.some(row => row.base === current.value) ? undefined : physRoute.value;
});
const parsed = computed(() => extractItem(raw.value, [...bases, ...targets, ...physBases, crossbow, khanda].flatMap(base => [base.base, base.ru])));
const target = computed(() => targets.find(row => row.base === parsed.value?.base || row.ru === parsed.value?.base));
const match = computed(() => bases.find(base => base.base === parsed.value?.base || base.ru === parsed.value?.base));
const active = computed(() => bases.find(row => row.base === current.value) ?? bases[0]);
const single = computed(() => targets.find(row => row.base === current.value) ?? essenceCrafts.find(row => row.name === current.value));
const item = computed(() => {
  if (current.value === khanda.base) return khanda;
  if (special.value) return phys.value ?? crossbow;

  return targets.find(row => row.base === current.value) ?? active.value;
});
const displayName = computed(() => item.value.base);
const itemLevel = computed(() => mode.value === 'phys' && phys.value ? phys.value.level : item.value.level);
const routes = computed(() => {
  const list: { id: Mode, label: string, goal: string }[] = [];
  const base = active.value;

  if (base.base === current.value && base.focus) {
    const goal = crafts[base.kind as keyof typeof crafts].title;
    list.push({ id: 'blue', label: 'Синяя база', goal });

    if (supportsWhite(base)) {
      const result = base.kind === 'boots' ? '30% скорости и защита от охлаждения' : goal;
      list.push({ id: 'white', label: 'Белая база', goal: result });
    }
  }

  if (single.value) list.push({ id: 'direct', label: 'Синяя · одна сущность', goal: single.value.added.RU });

  if (resale.some(row => row.base === current.value)) list.push({ id: 'sell', label: 'Продажа', goal: 'Оценить исходную базу' });

  if (phys.value) list.push({ id: 'phys', label: 'Белая база', goal: '% физ. урона, продать синим' });

  return list;
});
const recipe = computed(() => baseRecipe(active.value, white.value));

// белый жезл и белая обувь отбираются внутри шагов
const sieveName = computed(() => {
  if (recipe.value === crafts.white || recipe.value === crafts.whiteBoots) return '';

  return active.value.kind;
});

// Дерево для выбранной стратегии: у «одной сущности» он из двух шагов, у остальных из рецепта.
const tree = computed<CraftNode | undefined>(() => {
  if (mode.value === 'sell' || mode.value === 'phys') return undefined;

  const start: CraftNode = {
    id: 'base',
    use: [],
    art: 'magic-bases/' + current.value.replaceAll(' ', '_') + '.webp',
    title: displayName.value,
    result: white.value ? 'Белая основа' : 'Синяя основа',
    details: [recipe.value.warning],
  };

  if (direct.value) {
    const row = single.value;
    if (row === undefined) return undefined;

    const essence = row.essence;
    const added = row.added.EN;

    return {
      ...start,
      find: [row.input],
      details: ['Нужен опознанный магический предмет без осквернения. Сущность сохранит исходные свойства.'],
      branches: [{ when: 'Шаг 1', node: {
        id: 'essence',
        use: [essence],
        result: 'Станет редким, добавится гарантированное свойство.',
        details: ['ПКМ по сущности, потом ЛКМ по синей основе. Применяется один раз.'],
        branches: [{ when: 'Всегда', node: { id: 'done', use: [], title: 'Готово', result: added, tone: 'good', details: ['Сравни цену с лотами с такими же свойствами.'] } }],
      } }],
    };
  }

  const goal = sieves[sieveName.value]?.goal;

  return recipeTree(recipe.value, goal ? { ...start, find: [{ EN: goal, RU: goal }] } : start, recipe.value === crafts.whiteBoots ? 3 : undefined);
});

const numbers = computed(() => craftNumbers(active.value, white.value));
const odds = computed(() => {
  if (active.value.compOnly) return '1 из 3 на свойство метки. Шанс нужного урона отдельно не оценён';

  if (active.value.kind === 'boots') return '1 из 3 на защиту от охлаждения после отбора';

  if (active.value.kind === 'ring') return '1 из 5 на тип свойства. Для значения от 8% шанс ниже, введи свою оценку';

  if (active.value.kind === 'physWand') return '1 из 3 на кровотечение после отбора';

  return active.value.kind === 'wand' ? '1 из 3 на триггер после отбора' : '1 из 4 на нужное свойство';
});
const trigger = computed(() => recipe.value?.trigger[0] ?? '');

const share = useRecipeLink({
  current,
  mode,
  general,
  routes,
  names: [...bases, ...targets, ...physBases, crossbow, khanda].map(row => row.base),
  select: name => selectBase(name, false),
  copy: text => void copy(text),
});

watch(parsed, result => {
  const base = match.value ?? target.value ?? [...physBases, khanda].find(row => row.base === parsed.value?.base || row.ru === parsed.value?.base);

  if (base) selectBase(base.base, result?.sample.rarity === 'Normal');
}, { immediate: true });
// A later paste can arrive while the page is already open.
watch(pendingCraft, (text) => {
  if (text) raw.value = text;

  pendingCraft.value = '';
}, { immediate: true });

function selectBase(name: string, normal: boolean) {
  general.value = false;
  current.value = name;
  mode.value = normal && routes.value.some(route => route.id === 'white') ? 'white' : routes.value[0]?.id ?? 'blue';
}

function choose(name: string) {
  raw.value = '';
  if (name === '') {
    general.value = true;

    return;
  }

  selectBase(name, false);
  if (guide.value && guide.value.getBoundingClientRect().top < 100) guide.value.scrollIntoView();
}

function art(base: Base) {
  return import.meta.env.BASE_URL + 'magic-bases/' + base.base.replaceAll(' ', '_') + '.webp';
}

const message = computed(() => {
  if (raw.value.trim() === '') return '';

  const item = parsed.value;
  const base = match.value;

  if (item === null || item === undefined) return 'Вставь описание целиком, включая редкость и уровень.';

  if (item.sample.corrupted) return 'Осквернённая база не подходит.';

  if (current.value === khanda.base) return 'Это Khanda. Порядок крафта ниже, цен на неё в расчёте нет.';

  if (phys.value && base === undefined) return 'Подходит по базе. Нужен уровень предмета ' + phys.value.level + '+ и % физического урона T1–T3.';

  if (target.value && (direct.value || base === undefined)) {
    if (item.sample.rarity !== 'Magic') return 'Для этого рецепта нужен магический предмет.';

    if (item.sample.itemLevel < target.value.level) return 'Уровень ниже порога поиска.';

    if (item.sample.identified === false) return 'Опознай предмет.';

    return 'Одна сущность → ' + target.value.label + '. Проверь исходное свойство.';
  }

  if (base === undefined) return 'Этой базы в подборке нет.';

  if (base.kind === 'boots' && item.sample.rarity === 'Normal' && !supportsWhite(base))
    return 'Эту пару выгоднее искать синей с 35% скорости. Проверь цены в разделе «Как оценить основу».';

  if (item.sample.rarity !== 'Magic' && !white.value) return 'Для этой основы выбери подходящую редкость из каталога.';

  if (item.sample.itemLevel < base.level) return 'Уровень предмета ниже порога фильтра или не указан.';

  if (direct.value) {
    if (item.sample.rarity !== 'Magic') return 'Для этого рецепта нужен магический предмет.';

    if (item.sample.identified === false) return 'Сначала опознай предмет.';

    if (base.kind === 'wand') return 'Проверь +3 ко всем чарам и отсутствие второго свойства из рецепта.';

    if (base.base === 'Chiming Staff') return 'Если есть +5 к чарам молнии, сначала оцени посох без крафта.';

    return 'Для этой базы нет рецепта с одной сущностью.';
  }

  if (white.value) return 'Подходит по базе и уровню. Проверь первый шаг перед покупкой материалов.';

  if (item.sample.identified === false) return 'Подходит по базе и уровню. Опознай предмет.';

  if (base.kind === 'boots' && item.sample.identified) {
    const roll = /^(\d+)(?:\([^)]+\))?% (?:increased Movement Speed|повышени[ея] скорости передвижения|увеличени[ея] скорости передвижения)/imu.exec(raw.value);

    if (roll && Number(roll[1]) < 35) return 'Для синего рецепта нужно 35% скорости. Эту пару оцени отдельно.';
  }

  if (base.kind === 'bow' && /Tyrannical|Merciless/u.test(item.sample.magicName ?? ''))
    return 'Проверь физический урон. При 160% и выше сначала оцени лук без крафта.';

  if (base.focus === false) return 'Сравни цену в разделе «Продажа исходной базы».';

  return base.mods.some(mod => item.sample.magicName?.includes(mod))
    ? 'Найдено нужное свойство. Сверь точное значение ниже.'
    : 'База подходит. Сравни свойства с ориентиром ниже.';
});

function title(base: Base): string {
  return base.base;
}

let timer: ReturnType<typeof setTimeout>;

async function copy(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    copied.value = text;
    copyError.value = '';
    clearTimeout(timer);
    timer = setTimeout(() => { copied.value = ''; }, 2300);
  } catch {
    copied.value = '';
    copyError.value = 'Скопируй название вручную из заголовка карточки.';
  }
}

</script>
<style scoped>
.magic-bases { grid-area:2 / 2 / 3 / -1; overflow:auto; color:var(--text); background:var(--well); line-height:1.5; font-size:15px }
.content { min-width:0; container-type:inline-size; background:var(--well) }
.inner { padding:clamp(14px,2cqw,28px) }
header,.heading,.tools,.legend,.legend span,button,a,summary,aside { display:flex; gap:10px; align-items:center }
header,.heading,.tools,.legend { flex-wrap:wrap }
header,.heading { justify-content:space-between }
h1,h2,h3,p { margin:0 }
h1 { font-size:26px; letter-spacing:-.5px }
h2 { font-size:25px }
h3 { font-size:18px }
small,summary,.tools span { font-size:13px; color:var(--muted) }
p { margin:6px 0; color:var(--text); max-width:82ch }
button,a,summary { cursor:pointer; font:inherit; font-size:14px; color:var(--text); text-decoration:none }
button { border:1px solid var(--stroke); background:var(--card); padding:7px 12px; border-radius:10px }
button:hover,button[aria-pressed=true] { background:var(--accent-wash); border-color:var(--accent) }
a,summary { color:var(--accent); width:fit-content }
a:hover,summary:hover { color:white }
svg { width:17px; height:17px; flex:none }
details { margin:14px 0 }
textarea { display:block; width:100%; background:var(--well); color:white; padding:14px; border:1px solid var(--stroke); border-radius:12px; margin:12px 0 }
.legend { gap:12px 24px; margin:22px 0 14px; font-size:13px }
.normal { --accent:#d2e1f5 }

.priority { --accent:#67dbff }
.check { --accent:#ba9bff }
.affix { --accent:#ffca74 }
.legend span { color:var(--accent); gap:6px }
article,.resale { margin-top:24px }
.guide { min-width:0; scroll-margin-top:20px }
.found { display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between }
.found small { color:#ffce93; font-size:15px; font-weight:600 }
.routes { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,178px),1fr)); gap:10px; margin:14px 0 24px }
.routes button { display:grid; align-content:start; text-align:left; padding:14px; gap:5px; line-height:1.35 }
.routes button[aria-pressed=true] { background:var(--panel-raised); border-color:var(--accent); box-shadow:inset 0 -3px #8fc3ff }
.routes button[aria-pressed=true] small { color:#bdddff }
.back { margin-top:22px }
.calculator { border-block:1px solid var(--stroke); padding:16px 0 }
.calculator summary { font-weight:600; font-size:16px }
@container(max-width:900px) {
  .guide { scroll-margin-top:110px }
  .routes button { padding:10px 12px }
}
aside { background:#312b2a; padding:15px 20px; border-radius:12px; color:#ffca85; align-items:flex-start; margin:20px 0 28px }
aside svg { margin-top:4px }
aside p { color:#e3d3c3; max-width:96ch }
.risk { font-size:14px; color:var(--text); margin-top:16px }
.resale small { display:block; margin-top:3px }
.resale a { width:100%; padding:12px 0; border-top:1px solid var(--stroke) }
.resale img { width:48px; height:52px; object-fit:contain }
.resale span { margin-right:auto }
.resale strong { color:#ffdaa1 }
.trigger { text-align:left; margin-bottom:18px }
output { position:sticky; bottom:15px; padding:12px; background:#d6ebff; color:#192235; border-radius:12px; display:block; width:fit-content }
@container(max-width:680px) {
  .tools h3 { width:100% }

}
@media(max-width:800px) { .magic-bases { grid-area:2 / 1 } }
/* Широкое окно: список баз становится второй боковой панелью на всю высоту. */
@media(min-width:1280px) {
  .magic-bases { display:grid; grid-template-columns:244px minmax(0,1fr); grid-template-rows:minmax(0,1fr); overflow:hidden }
  .content { grid-area:1 / 2; overflow:auto; color:var(--text); line-height:1.5; font-size:15px }
}
/* The picker is a column beside the content, or a select under the title on narrow screens. */
@media(max-width:1279px) { .magic-bases .side-picker { display:none } .inner .inline-picker { padding:0; margin-bottom:6px } }
@media(min-width:1280px) { .inner .inline-picker { display:none } }
</style>

