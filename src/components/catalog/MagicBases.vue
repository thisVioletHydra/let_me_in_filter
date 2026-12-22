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
        <span class="priority"><Diamond /> Опознай первым</span>
        <span class="check"><Scan /> Проверь базу</span>
        <span class="affix"><Star /> Опознано с нужным свойством</span>
      </div>
      <div class="tools">
        <h3>Что выпало?</h3>
        <button :aria-pressed="!white" @click="switchMode(false)">Синяя база</button>
        <button :aria-pressed="white" @click="switchMode(true)">Белая база</button>
      </div>
      <p>{{ white ? 'Белая рамка · жезлы с уровня предмета 80. После алхимии отбракуй слабые варианты.' : 'Сначала опознай вещь. Для сценария 1 из 3 выбирай жезлы. У лука и кинжалов 4 исхода, у кольца 5.' }}</p>
      <div class="gallery">
        <button v-for="base in candidates" :key="base.base" :aria-pressed="active === base" :class="white ? 'normal' : base.priority ? 'priority' : 'check'" @click="choose(base)">
          <span><img draggable="false" :src="art(base)" alt=""><small>{{ base.level }}+</small></span>
          <strong>{{ title(base) }}</strong>
          <small>{{ white ? 'Обычный · без свойств' : base.target }}</small>
          <em v-if="snapshot && !white">{{ base.kind === 'ring' ? 'Проверить рынок' : 'Готовые от ' + base.finishPrice?.split(' ')[0] + ' Div' }}</em>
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
            <button v-if="item" :title="local(item)" @click="copy(local(item))">
              <img draggable="false" :src="spriteFor(item)" :alt="local(item)">
            </button>
            <Scan v-else-if="white && index === 1" aria-label="Проверка" /><Hammer v-else aria-label="Перековка" />
          </template>
        </div>
        <div class="market">
          <a :href="trade(active)" target="_blank" rel="noopener"><span>База {{ snapshot && !white ? '· лотов ' + active.offers : '' }} <ArrowUpRight /></span><strong>{{ snapshot && !white ? active.prices : 'Сравнить' }}</strong></a>
          <div v-if="snapshot"><span>{{ white ? "Материалы до и после отбора" : "База + материалы" }}</span><strong>≈ {{ div((white ? 0 : active.cost ?? 0) + budget) }}</strong><small v-if="!white">Расходники ≈ {{ div(budget) }}</small></div>
          <a :href="trade(active, 'finish')" target="_blank" rel="noopener"><span>Готовые {{ snapshot && !white ? '· лотов ' + active.offersEnd : '' }} <ArrowUpRight /></span><strong>{{ snapshot && !white ? active.finishPrice : 'Сравнить' }}</strong></a>
        </div>
        <small>Instant Buyout · {{ league }}{{ snapshot ? ' · 23.12.2026 · цены объявлений и курс poe.ninja. Алхимия по курсу 18.12. Для синих баз взята первая цена до проверки второго свойства. Продажи не подтверждены.' : '' }}</small>
        <p class="risk">{{ recipe.outcomes }}</p>
        <details v-if="!white">
          <summary>Как оценить основу <ChevronDown /></summary>
          <p><b>{{ active.mods.join(' / ') }}</b> · {{ active.target }}. {{ active.tip }}</p>

        </details>
        <CraftProfit :key="[active.base, white, snapshot].join()" :white="white" :odds="odds"
          :initial-base="snapshot && !white ? active.cost : undefined"
          :initial-sale="snapshot && !white && active.kind !== 'ring' ? Number.parseFloat(active.finishPrice ?? '') : undefined"
          :initial-chance="initialChance" :initial-setup="snapshot ? price('Orb of Alchemy') : undefined"
          :initial-materials="snapshot ? (white ? price('Bloodvial of Komaki') : budget) : undefined" />
        <aside><AlertTriangle /><div><b>До крафта</b><p>{{ recipe.warning }}</p></div></aside>
        <div class="heading"><h3>Порядок крафта</h3><small>Нажми на материал, чтобы скопировать</small></div>
        <ol>
          <li v-for="([item, label, hint], index) in recipe.steps" :key="label">
            <small>0{{ index + 1 }}</small>
            <div v-if="item" class="stack">
              <button v-for="part in parts(item)" :key="part" class="material" @click="copy(local(part))">
              <img draggable="false" :src="spriteFor(part)" alt=""><span>{{ local(part) }}<small v-if="snapshot">≈ {{ div(price(part)) }}</small></span><Copy />
              </button>
            </div>
            <div v-else-if="white && index === 1" class="material"><Scan />Отбор</div>
            <div v-else class="material"><Hammer />{{ language === 'EN' ? 'Reforging Bench' : 'Верстак для перековки' }}</div>
            <div><strong>{{ label }}</strong><p>{{ hint }}</p></div>
          </li>
        </ol>
        <button class="trigger" @click="copy(trigger)"><Star />{{ trigger }} <Copy /></button>
        <div class="tools">
          <a :href="recipe.source" target="_blank" rel="noopener">{{ recipe.sourceName }} <ArrowUpRight /></a>
          <a href="https://poe2crafting.com/guides/poe2-reforging-bench-forgemarks" target="_blank" rel="noopener">Метки и исходы <ArrowUpRight /></a>
        </div>
      </article>
      <section class="resale">
        <h3>Сначала оцени без крафта</h3>
        <p>Эти основы могут потерять в цене при переходе в редкость.</p>
        <a v-for="base in resale" :key="base.base" :href="trade(base)" target="_blank" rel="noopener">
          <img :src="art(base)" draggable="false" alt=""><span>{{ title(base) }} · {{ base.level }}+<small>{{ base.target }}</small></span>
          <strong v-if="snapshot">{{ base.prices }}</strong><ArrowUpRight />
        </a>
      </section>
      <output v-if="copied || copyError">{{ copyError || 'Скопировано · ' + copied }}</output>
    </div>
  </section>
</template>

<script setup lang="ts">
import { extractItem } from '#studio/extractor';
import { AlertTriangle, ArrowUpRight, ChevronDown, ChevronRight, ClipboardPaste, Copy, Diamond, Hammer, Scan, Star } from 'lucide-vue-next';
import { computed, ref, shallowRef, watch } from 'vue';

import CraftProfit from './CraftProfit.vue';

import descriptions from '../../data/item-descriptions.ru.json';
import crafts from '../../data/magic-crafts.json';
import bases from '../../data/magic-bases.json';

const snapshotLeague = 'Conquerors of Wraeclast';
const { league = snapshotLeague } = defineProps<{ league?: string, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const snapshot = computed(() => league === snapshotLeague);
const languages = ['EN', 'RU'] as const;
const language = ref<typeof languages[number]>('EN');
type Base = typeof bases[number];
const copied = ref('');
const copyError = ref('');
const raw = ref('');
const example = `Item Class: Wands
Rarity: Magic
Sorceror's Attuned Wand of the Fox
--------
Item Level: 81`;
const white = ref(false);
const candidates = computed(() => bases.filter(base => base.focus && (!white.value || base.kind === 'wand')));
const resale = [
  { ...bases.find(base => base.kind === 'bow')!, stat: '1509134228', min: 160, target: 'От 160% физического урона', prices: '6 / 7 / 7 Divine' },
  ...bases.filter(base => !base.focus),
];
const prices = new Map([
  ['Orb of Alchemy', 0.004354],
  ['Greater Essence of Alacrity', 0.008355],
  ['Greater Essence of Seeking', 0.005062],
  ['Greater Essence of Grounding', 0.006598],
  ['Omen of Sinistral Crystallisation', 0.1381],
  ['Perfect Essence of Battle', 0.1075],
  ['Bloodvial of Komaki', 0.5053],
  ['Bloodvial of Rithva', 0.04252],
]);

function price(name: string) {
  return prices.get(name) ?? 0;
}

function div(value: number) {
  return value.toLocaleString('ru', { maximumFractionDigits: value < 0.1 ? 3 : 2 }) + ' Div';
}

const parsed = computed(() => extractItem(raw.value, bases.flatMap(base => [base.base, base.ru])));
const match = computed(() => bases.find(base => base.base === parsed.value?.base || base.ru === parsed.value?.base));
const selected = shallowRef<Base>(bases[0]);
const active = computed(() => match.value ?? selected.value);
const recipe = computed(() => white.value ? crafts.white : crafts[active.value.kind as keyof typeof crafts]);
const sequence = computed(() => recipe.value?.steps.flatMap(([item]) => parts(item)) ?? []);
const odds = computed(() => {
  if (active.value.kind === 'ring') return '1 из 5 на тип свойства. Для значения от 8% шанс ниже, введи свою оценку';
  return active.value.kind === 'wand' ? '1 из 3 на триггер после отбора' : '1 из 4 на нужное свойство';
});
const initialChance = computed(() => {
  if (active.value.kind === 'ring') return undefined;
  return active.value.kind === 'wand' ? 33.3333 : 25;
});

function parts(item: string) {
  return item === 'Omen of Sinistral Crystallisation' ? [item, 'Perfect Essence of Battle'] : [item];
}

function switchMode(normal: boolean) {
  white.value = normal;
  choose(normal && active.value.kind !== 'wand' ? bases[0] : active.value);
}
const budget = computed(() => sequence.value.reduce((total, item) => total + price(item), 0));
const trigger = computed(() => recipe.value?.trigger[language.value === 'EN' ? 0 : 1] ?? '');

watch([match, parsed], ([base, item]) => {
  if (base) white.value = base.kind === 'wand' && item?.sample.rarity === 'Normal';
  if (base?.focus) selected.value = base;
});

function choose(base: Base) {
  selected.value = base;
  raw.value = '';
}

function local(item: string) {
  return language.value === 'EN' ? item : descriptions[item as keyof typeof descriptions]?.ru ?? item;
}

function art(base: Base) {
  return import.meta.env.BASE_URL + 'magic-bases/' + base.base.replaceAll(' ', '_') + '.webp';
}

const message = computed(() => {
  if (raw.value.trim() === '') return '';

  const item = parsed.value;
  const base = match.value;

  if (item === null || item === undefined) return 'Вставь описание целиком, включая редкость и уровень.';

  if (base === null || base === undefined) return 'Этой базы в подборке нет.';

  if (item.sample.corrupted) return 'Осквернённая база не подходит.';
  if (item.sample.rarity !== 'Magic' && !white.value) return 'Выбери магическую основу или обычный жезл.';

  if (item.sample.itemLevel < base.level) return 'Уровень предмета ниже порога фильтра или не указан.';

  if (white.value) return 'Белый жезл подходит для отбора через алхимию.';

  if (item.sample.identified === false) return 'Подходит по базе и уровню. Опознай предмет.';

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

function trade(base: Base, mode: 'base' | 'finish' = 'base'): string {
  const filters: { id: string, value?: { min: number } }[] = [{ id: 'explicit.stat_' + base.stat, value: { min: base.min } }];

  if (white.value && base.kind === 'wand') {
    filters.length = 0;
    if (mode === 'finish') filters.push({ id: 'explicit.stat_2083919829' });
  } else if (mode === 'finish' && base.finishStat && base.finishMin) {
    filters.push({ id: 'explicit.stat_' + base.finishStat, value: { min: base.finishMin } });

    if (base.blood) filters.push({ id: 'explicit.stat_' + base.blood });
  }

  const query = {
    type: title(base),
    status: { option: 'securable' },
    stats: [{ type: 'and', filters }],
    filters: {
      type_filters: { filters: { rarity: { option: mode === 'finish' ? 'rare' : white.value && base.kind === 'wand' ? 'normal' : 'magic' }, ilvl: { min: base.level } } },
      misc_filters: { filters: { corrupted: { option: 'false' }, mirrored: { option: 'false' } } },
    },
  };
  const host = language.value === 'EN' ? 'www' : 'ru';

  return 'https://' + host + '.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}
</script>
<style scoped>
.magic-bases { grid-area:2 / 2 / 3 / -1; overflow:auto; container-type:inline-size; color:#eff4ff; background:#131c2c; line-height:1.5; font-size:15px }
.inner { max-width:1120px; padding:clamp(16px,3cqw,40px); margin:auto }
header,.heading,.tools,.legend,.legend span,button,a,summary,aside,.material,.market span { display:flex; gap:10px; align-items:center }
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
.stack { display:grid; gap:8px; min-width:0 }
.priority { --accent:#67dbff }
.check { --accent:#ba9bff }
.affix { --accent:#ffca74 }
.legend span { color:var(--accent); gap:6px }
.gallery { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr)); gap:18px 14px }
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
.market { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,195px),1fr)); margin:18px 0 6px; gap:12px }
.market a,.market>div { border-radius:12px; padding:14px 18px; display:grid; gap:3px; background:#202e43; width:auto; font-size:14px }
.market a:hover { background:#2b3c55 }
.market strong { color:#ffdaa1; font-size:19px }
aside { background:#312b2a; padding:15px 20px; border-radius:12px; color:#ffca85; align-items:flex-start; margin:20px 0 28px }
aside svg { margin-top:4px }
aside p { color:#e3d3c3; max-width:96ch }
ol { padding:0; margin:14px 0 }
li { display:grid; grid-template-columns:24px minmax(185px,28%) 1fr; gap:16px; align-items:start; padding:21px 0; border-top:1px solid #2a3950 }
li small { margin-top:13px }
.material { color:#ffdaa1; font-size:14px; text-align:left; padding:8px 10px; background:#302921; border:1px solid #655039; border-radius:12px }
.material img { width:38px; height:38px; object-fit:contain }
.material svg:last-child { margin-left:auto }
em { display:block; color:#f2c994; font-style:normal; font-size:13px; margin-top:5px }
.gallery { margin-top:14px }
.risk { font-size:14px; color:#c3d1e7; margin-top:16px }
.material span small,.resale small { display:block; margin-top:3px }
.resale a { width:100%; padding:12px 0; border-top:1px solid #2a3950 }
.resale img { width:48px; height:52px; object-fit:contain }
.resale span { margin-right:auto }
.resale strong { color:#ffdaa1 }
.trigger { text-align:left; margin-bottom:18px }
output { position:sticky; bottom:15px; padding:12px; background:#d6ebff; color:#192235; border-radius:12px; display:block; width:fit-content }
@container(max-width:680px) {
  li { grid-template-columns:20px 1fr; gap:10px }
  li>div:last-child { grid-column:2 }
  .gallery { grid-template-columns:repeat(2,1fr) }
  .gallery span { height:86px }
  .gallery img { max-height:75px }
}
@media(max-width:800px) { .magic-bases { grid-area:2 / 1 } }
</style>
