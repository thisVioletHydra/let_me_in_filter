<template>
  <section class="magic-bases">
    <div class="inner">
      <header>
        <div><small>LOOT STUDIO　/　КРАФТ</small><h1>Магические базы</h1></div>
        <div class="tools">
          <button v-for="lang in languages" :key="lang" :aria-pressed="language === lang" @click="language = lang">{{ lang }}</button>
          <button @click="emit('back')">← Все предметы</button>
        </div>
      </header>
      <details>
        <summary><ClipboardPaste /> Проверить находку <ChevronDown /></summary>
        <textarea aria-label="Описание предмета" v-model="raw" rows="3" placeholder="Вставь описание из игры · Ctrl / ⌘ + V"></textarea>
        <div class="tools">
          <button @click="raw = example">Пример · Attuned Wand</button>
          <button v-if="raw" @click="raw = ''">Очистить</button>
          <span role="status">{{ message }}</span>
        </div>
      </details>
      <div class="legend">
        <span class="normal"><Diamond /> Белая основа</span>
        <span class="priority"><Diamond /> Опознай первым</span>
        <span class="check"><Scan /> Проверь базу</span>
        <span class="affix"><Star /> Опознано с нужным свойством</span>
      </div>
      <div class="tools">
        <h3>Что выпало?</h3>
        <button :aria-pressed="!white && !direct" @click="switchMode(false)">Синяя база</button>
        <button :aria-pressed="white && !direct" @click="switchMode(true)">Белая база</button>
        <button :aria-pressed="direct" @click="direct = true">Без крови</button>
      </div>
      <EssenceCrafts v-if="direct" :found="target?.base" :league="league" :language="language" :snapshot="snapshot" :sprite-for="spriteFor" @copy="copy" />
      <template v-else>
        <p>{{ white ? 'Белая рамка · оружие с уровня предмета 80 и Blacksteel Sabatons с 82. Проверь основу до покупки крови.' : 'Начни с обуви или жезла. На посохе и самостреле сначала оцени урон. У лука и кинжалов четыре исхода, у кольца пять.' }}</p>
        <div class="gallery">
          <button v-for="base in candidates" :key="base.base" :aria-pressed="active === base" :class="white ? 'normal' : base.priority ? 'priority' : 'check'" @click="choose(base)">
            <span><img draggable="false" :src="art(base)" alt=""><small>{{ base.level }}+</small></span>
            <strong>{{ title(base) }}</strong>
            <small>{{ white ? 'Белая · ilvl ' + base.level + '+' : base.target }}</small>
            <em v-if="snapshot && floor(base)">Готовые от {{ div(floor(base) ?? 0) }}</em>
            <em v-else>{{ base.compOnly ? 'Сверь урон' : 'Проверить рынок' }}</em>
          </button>
        </div>
        <article v-if="recipe">
          <div class="heading">
            <div><small>{{ title(active) }}　/　ilvl {{ active.level }}+</small><h2>{{ recipe.title }}</h2></div>
            <button @click="copy(title(active))"><Copy />{{ title(active) }}</button>
          </div>
          <p>{{ recipe.result }}</p>
          <div class="sequence" aria-label="Последовательность крафта">
            <template v-for="(item, index) in sequence" :key="index">
              <ChevronRight v-if="index" aria-hidden="true" />
              <button v-if="item" :title="local(item, language)" @click="copy(local(item, language))">
                <img draggable="false" :src="spriteFor(item)" :alt="local(item, language)">
              </button>
              <Scan v-else-if="white && index === 1" aria-label="Проверка" /><Hammer v-else aria-label="Перековка" />
            </template>
          </div>
          <CraftMarket :base="active" :league="league" :language="language" :white="white"
            :snapshot="snapshot" :budget="budget" :success-cost="successCost" />
          <p class="risk">{{ recipe.outcomes }}</p>
          <details v-if="!white">
            <summary>Как оценить основу <ChevronDown /></summary>
            <p><b v-if="active.mods.length">{{ active.mods.join(' / ') }} · </b> {{ active.target }}. {{ active.tip }}</p>

          </details>
          <aside><AlertTriangle /><div><b>До крафта</b><p>{{ recipe.warning }}</p></div></aside>
          <CraftSteps :steps="recipe.steps" :language="language" :snapshot="snapshot" :sprite-for="spriteFor"
            :success-from="recipe === crafts.whiteBoots ? 3 : undefined" @copy="copy" />
          <button class="trigger" @click="copy(trigger)"><Star />{{ trigger }} <Copy /></button>
          <CraftProfit :key="[active.base, white, snapshot].join()" :white="white" :odds="odds"
            :initial-base="snapshot ? (white ? active.whiteCost : active.cost) : undefined"
            :initial-sale="snapshot ? floor(active) : undefined"
            :initial-chance="initialChance" :initial-setup="snapshot ? setupCost : undefined"
            :initial-success="snapshot ? successCost : undefined"
            :initial-materials="snapshot ? Number((budget - setupCost - successCost).toFixed(6)) : undefined" />
          <div class="tools">
            <a v-if="active.kind === 'boots'" href="https://www.youtube.com/watch?v=IA2DFEFVfP4" target="_blank" rel="noopener">Метки · Belton на YouTube <ArrowUpRight /></a>
            <a :href="recipe.source" target="_blank" rel="noopener">{{ recipe.sourceName }} <ArrowUpRight /></a>
            <a href="https://poe2crafting.com/guides/poe2-reforging-bench-forgemarks" target="_blank" rel="noopener">Метки и исходы <ArrowUpRight /></a>
          </div>
        </article>
        <section class="resale">
          <h3>Сначала оцени без крафта</h3>
          <p>Эти основы могут потерять в цене при переходе в редкость.</p>
          <a v-for="base in resale" :key="base.base" :href="craftTrade(base, league, language, false)" target="_blank" rel="noopener">
            <img :src="art(base)" draggable="false" alt=""><span>{{ title(base) }} · {{ base.level }}+<small>{{ base.target }}</small></span>
            <strong v-if="snapshot">{{ base.prices }}</strong><ArrowUpRight />
          </a>
        </section>
      </template>
      <output v-if="copied || copyError">{{ copyError || 'Скопировано · ' + copied }}</output>
    </div>
  </section>
</template>

<script setup lang="ts">
import { extractItem } from '#studio/extractor';
import { AlertTriangle, ArrowUpRight, ChevronDown, ChevronRight, ClipboardPaste, Copy, Diamond, Hammer, Scan, Star } from 'lucide-vue-next';
import { computed, ref, shallowRef, watch } from 'vue';
import { targets } from '../../studio/crafting/targets.ts';
import { craftTrade, supportsWhite } from '../../studio/crafting/trade.ts';
import { div, parts, price, stepCost } from '../../studio/crafting/materials.ts';
import { local } from './material-name.ts';

import EssenceCrafts from './EssenceCrafts.vue';
import CraftMarket from './CraftMarket.vue';
import CraftProfit from './CraftProfit.vue';
import CraftSteps from './CraftSteps.vue';
import crafts from '../../data/magic-crafts.json';
import bases from '../../data/magic-bases.json';

const snapshotLeague = 'Conquerors of Wraeclast';
const { league = snapshotLeague } = defineProps<{ league?: string, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const snapshot = computed(() => league === snapshotLeague);
const languages = ['EN', 'RU'] as const;
const language = ref<typeof languages[number]>('EN');
type Base = typeof bases[number];
const direct = ref(false);
const copied = ref('');
const copyError = ref('');
const raw = ref('');
const example = `Item Class: Wands
Rarity: Magic
Sorceror's Attuned Wand of the Fox
--------
Item Level: 81`;
const white = ref(false);
const candidates = computed(() => bases.filter(base => base.focus && (!white.value || supportsWhite(base))));
const resale = [
  { ...bases.find(base => base.kind === 'bow')!, stat: '1509134228', min: 160, target: 'От 160% физического урона', prices: '6 / 7 / 7 Divine' },
  ...bases.filter(base => !base.focus),
];
const parsed = computed(() => extractItem(raw.value, [...bases, ...targets].flatMap(base => [base.base, base.ru])));
const target = computed(() => targets.find(row => row.base === parsed.value?.base || row.ru === parsed.value?.base));
const match = computed(() => bases.find(base => base.base === parsed.value?.base || base.ru === parsed.value?.base));
const selected = shallowRef<Base>(bases[0]);
const active = computed(() => match.value ?? selected.value);
const recipe = computed(() => {
  if (white.value && active.value.kind === 'boots') return crafts.whiteBoots;

  if (white.value && active.value.kind === 'wand') return crafts.white;

  if (white.value && active.value.compOnly) {
    const weapon = active.value.kind === 'staff' ? crafts.staff : crafts.crossbow;
    const prepare = [ 'Greater Orb of Transmutation', 'Проверь два свойства до траты крови', 'Примени сферу превращения и сферу усиления. Зажми Alt. Слабый префикс урона — остановись. Если скорости ещё нет и один суффикс можно заменить, переходи к сущности.' ];

    return { ...weapon, steps: [prepare, ...weapon.steps] };
  }

  return crafts[active.value.kind as keyof typeof crafts];
});

function floor(base: Base) {
  if (base.compOnly) return undefined;

  const label = white.value ? base.whiteFinish : base.finishPrice;
  const amount = Number.parseFloat(label ?? '');

  return Number.isFinite(amount) && label?.endsWith('Divine') ? amount : undefined;
}

const sequence = computed(() => recipe.value?.steps.flatMap(([item]) => parts(item)) ?? []);
const odds = computed(() => {
  if (active.value.compOnly) return '1 из 3 на свойство метки. Шанс нужного урона отдельно не оценён';

  if (active.value.kind === 'boots') return '1 из 3 на защиту от охлаждения после отбора';

  if (active.value.kind === 'ring') return '1 из 5 на тип свойства. Для значения от 8% шанс ниже, введи свою оценку';

  return active.value.kind === 'wand' ? '1 из 3 на триггер после отбора' : '1 из 4 на нужное свойство';
});
const initialChance = computed(() => {
  if (active.value.kind === 'ring') return undefined;

  return ['dagger', 'bow'].includes(active.value.kind) ? 25 : 33.3333;
});

const setupCost = computed(() => white.value ? stepCost(recipe.value.steps.slice(0, 1)) : 0);
const successCost = computed(() => recipe.value === crafts.whiteBoots ? Number(stepCost(recipe.value.steps.slice(3)).toFixed(6)) : 0);

function switchMode(normal: boolean) {
  direct.value = false;
  white.value = normal;
  choose(normal && !supportsWhite(active.value) ? bases[0] : active.value);
}
const budget = computed(() => sequence.value.reduce((total, item) => total + price(item), 0));
const trigger = computed(() => recipe.value?.trigger[language.value === 'EN' ? 0 : 1] ?? '');

watch([match, parsed], ([base, item]) => {
  if (base) white.value = supportsWhite(base) && item?.sample.rarity === 'Normal';

  if (base?.focus) selected.value = base;
});

function choose(base: Base) {
  selected.value = base;
  raw.value = '';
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

  if (target.value && (direct.value || base === undefined)) {
    if (item.sample.rarity !== 'Magic') return 'Без крови нужна синяя база.';

    if (item.sample.itemLevel < target.value.level) return 'Уровень ниже порога поиска.';

    if (item.sample.identified === false) return 'Опознай предмет.';

    return 'Без крови → ' + target.value.label + '. Сверь первое свойство и цену до крафта.';
  }

  if (base === undefined) return 'Этой базы в подборке нет.';

  if (base.kind === 'boots' && item.sample.rarity === 'Normal' && !supportsWhite(base))
    return 'Эту пару выгоднее искать синей с 35% скорости. Проверь цены в разделе «Как оценить основу».';

  if (item.sample.rarity !== 'Magic' && !white.value) return 'Для этой основы выбери подходящую редкость из каталога.';

  if (item.sample.itemLevel < base.level) return 'Уровень предмета ниже порога фильтра или не указан.';

  if (direct.value) {
    if (item.sample.rarity !== 'Magic') return 'Для крафта без крови нужна синяя база.';

    if (item.sample.identified === false) return 'Сначала опознай предмет.';

    if (base.kind === 'wand') return 'Проверь +3 ко всем чарам и отсутствие второго свойства из рецепта.';

    if (base.base === 'Chiming Staff') return 'Если есть +5 к чарам молнии, сначала оцени посох без крафта.';

    return 'Для этой базы нет проверенного рецепта без крови.';
  }

  if (white.value) return 'Подходит по базе и уровню. Проверь первый шаг перед покупкой материалов.';

  if (item.sample.identified === false) return 'Подходит по базе и уровню. Опознай предмет.';

  if (base.kind === 'boots' && item.sample.identified) {
    const roll = /^(\d+)(?:\([^)]+\))?% (?:increased Movement Speed|повышени[ея] скорости передвижения|увеличени[ея] скорости передвижения)/imu.exec(raw.value);

    if (roll && Number(roll[1]) < 35) return 'Для синего рецепта нужно 35% скорости. Эту пару оцени отдельно.';
  }

  if (base.kind === 'bow' && /Tyrannical|Merciless/u.test(item.sample.magicName ?? ''))
    return 'Проверь физический урон. При 160% и выше сначала оцени лук без крафта.';

  if (base.focus === false) return 'Сравни цену в разделе «Сначала оцени без крафта».';

  return base.mods.some(mod => item.sample.magicName?.includes(mod))
    ? 'Найдено нужное свойство. Сверь точное значение ниже.'
    : 'База подходит. Сравни свойства с ориентиром ниже.';
});

function title(base: Base): string {
  return language.value === 'EN' ? base.base : base.ru;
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
.magic-bases { grid-area:2 / 2 / 3 / -1; overflow:auto; container-type:inline-size; color:#eff4ff; background:#131c2c; line-height:1.5; font-size:15px }
.inner { max-width:1120px; padding:clamp(16px,3cqw,40px); margin:auto }
header,.heading,.tools,.legend,.legend span,button,a,summary,aside { display:flex; gap:10px; align-items:center }
header,.heading,.tools,.legend { flex-wrap:wrap }
header,.heading { justify-content:space-between }
h1,h2,h3,p { margin:0 }
h1 { font-size:clamp(24px,3cqw,33px) }
h2 { font-size:25px }
h3 { font-size:18px }
small,summary,.tools span { font-size:13px; color:#adbed5 }
p { margin:6px 0; color:#c6d2e6; max-width:82ch }
button,a,summary { cursor:pointer; font:inherit; font-size:14px; color:#dceaff; text-decoration:none }
button { border:1px solid #374760; background:#1b293d; padding:7px 12px; border-radius:10px }
button:hover,button[aria-pressed=true] { background:#31435e; border-color:#83bdfc }
a,summary { color:#9ccaff; width:fit-content }
a:hover,summary:hover { color:white }
svg { width:17px; height:17px; flex:none }
details { margin:17px 0 }
textarea { display:block; width:100%; background:#0e1725; color:white; padding:14px; border:1px solid #40516d; border-radius:12px; margin:12px 0 }
.legend { gap:12px 24px; margin:22px 0 14px; font-size:13px }
.normal { --accent:#d2e1f5 }

.priority { --accent:#67dbff }
.check { --accent:#ba9bff }
.affix { --accent:#ffca74 }
.legend span { color:var(--accent); gap:6px }
.gallery { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,165px),1fr)); gap:18px 14px }
.gallery button { padding:0; text-align:left; display:block; border:none; background:none; align-content:start }
.gallery span { display:grid; place-items:center; position:relative; background:radial-gradient(ellipse,#2b3a51,#1d293d); border:1px solid transparent; border-radius:12px; height:116px; margin-bottom:10px }
.gallery button:hover span,.gallery button[aria-pressed=true] span { border-color:var(--accent); background:radial-gradient(ellipse,#324960,#1c2a3c) }
.gallery img { max-height:96px; max-width:78%; filter:drop-shadow(0 5px 6px #0008) }
.gallery span small { position:absolute; right:8px; bottom:6px; color:var(--accent) }
.gallery strong,.gallery small { display:block }
article { border-top:1px solid #334157; margin-top:26px; padding:23px 0 50px }
.sequence { display:flex; flex-wrap:wrap; gap:clamp(3px,1.2cqw,14px); align-items:center; margin-top:15px; color:#91aaca }
.sequence button { padding:4px }
.sequence img { width:clamp(30px,6cqw,44px); aspect-ratio:1; object-fit:contain }
.sequence svg:last-child { width:24px; height:24px; color:#ffce93 }
aside { background:#312b2a; padding:15px 20px; border-radius:12px; color:#ffca85; align-items:flex-start; margin:20px 0 28px }
aside svg { margin-top:4px }
aside p { color:#e3d3c3; max-width:96ch }
em { display:block; color:#f2c994; font-style:normal; font-size:13px; margin-top:5px }
.gallery { margin-top:14px }
.risk { font-size:14px; color:#c3d1e7; margin-top:16px }
.resale small { display:block; margin-top:3px }
.resale a { width:100%; padding:12px 0; border-top:1px solid #2a3950 }
.resale img { width:48px; height:52px; object-fit:contain }
.resale span { margin-right:auto }
.resale strong { color:#ffdaa1 }
.trigger { text-align:left; margin-bottom:18px }
output { position:sticky; bottom:15px; padding:12px; background:#d6ebff; color:#192235; border-radius:12px; display:block; width:fit-content }
@container(max-width:680px) {
  .gallery { grid-template-columns:none; grid-auto-flow:column; grid-auto-columns:min(43%,155px); overflow-x:auto; scroll-snap-type:x proximity; padding-bottom:10px }
  .gallery button { scroll-snap-align:start }
  .tools h3 { width:100% }
  .gallery span { height:86px }
  .gallery img { max-height:75px }

}
@media(max-width:800px) { .magic-bases { grid-area:2 / 1 } }
</style>
