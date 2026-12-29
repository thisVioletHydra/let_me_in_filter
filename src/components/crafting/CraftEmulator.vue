<template>
  <section class="emulator" aria-labelledby="emulator-title">
    <div class="inner page-body">
      <header class="page-head">
        <h1 id="emulator-title">Крафт</h1>
        <button class="back" title="Все предметы" aria-label="Все предметы" @click="emit('back')"><ArrowLeft :size="18" /></button>
      </header>

      <div class="chips">
        <button type="button" :aria-pressed="!preset" @click="start(undefined)">Свободный крафт</button>
        <details ref="picker" class="picker" @keydown.esc="closePicker">
          <summary :class="{ on: preset }">{{ preset?.title ?? 'Пресеты' }}<ChevronDown :size="16" /></summary>
          <div class="menu">
            <input v-model="presetQuery" type="search" placeholder="Найти пресет…" aria-label="Поиск пресета">
            <template v-for="group in presetGroups" :key="group.cls">
              <h2>{{ group.name }}</h2>
              <button v-for="entry in group.list" :key="entry.id" type="button" :aria-pressed="preset?.id === entry.id" @click="pickPreset(entry)">{{ entry.title }}</button>
            </template>
            <p v-if="!presetGroups.length" class="note">Ничего не нашлось.</p>
          </div>
        </details>
      </div>

      <div class="top">
        <div>
          <ol v-if="preset" class="steps">
            <li v-for="(step, index) in preset.steps" :key="index" :class="{ done: index < at, now: index === at }" :aria-current="index === at ? 'step' : undefined">
              <Check v-if="index < at" :size="14" />
              <span>
                <template v-if="index === at">
                  <b v-if="step.use !== 'reveal'" class="term" :data-peek="step.use">{{ step.use }}</b>
                  <b v-for="omen in step.omens ?? []" :key="omen" class="term" :data-peek="omen">+ {{ omen }}</b>
                  <ItemText :text="step.text" />
                </template>
                <template v-else>{{ step.use === 'reveal' ? 'Открыть свойство' : step.use }}</template>
              </span>
            </li>
          </ol>
          <ol v-else-if="log.length" class="steps" :start="Math.max(1, log.length - 7)">
            <li v-for="(entry, index) in log.slice(-8)" :key="index"><span class="term" :data-peek="entry.name">{{ entry.name }}</span></li>
          </ol>
          <p v-if="preset && at >= preset.steps.length" class="finish">Готово. Сравни результат и попробуй ещё раз через корзину.</p>
          <p v-if="preset?.source" class="note">Метод: <a :href="preset.source.url" target="_blank" rel="noopener">{{ preset.source.label }}</a>.</p>
        </div>
        <LevelChart v-if="log.length" title="Потрачено, divine" :height="160" :labels="log.map((_, index) => String(index + 1))" :series="[{ tone: 'chosen', values: log.map(entry => entry.total) }]" :tip="logTip" />
      </div>

      <div class="bench">
        <div class="side">
          <div v-if="!preset" class="base">
            <select v-model="cls" aria-label="Тип предмета"><option v-for="name in classes" :key="name">{{ name }}</option></select>
            <select v-model="baseIndex" aria-label="База"><option v-for="(entry, index) in bases" :key="index" :value="index">{{ entry.name }}</option></select>
            <label>ур. <input v-model.number="level" type="number" min="1" max="100" aria-label="Уровень предмета"></label>
          </div>

          <article class="item" :class="[item.rarity, { gone: item.destroyed }]" tabindex="0" aria-label="Предмет: применить выбранное" @click="use(held)" @keydown.enter="use(held)" @dragover.prevent @drop.prevent="drop">
            <h2><ModTerm v-if="item.base.ru" :en="item.base.name" :ru="item.base.ru" /><template v-else>{{ item.base.name }}</template></h2>
            <p class="meta">Item Level {{ item.level }}<template v-if="item.quality || item.catalyst"> · Quality <b>+{{ item.quality }}%</b> / {{ maxQuality(item) }}%</template><template v-if="item.catalyst"> · <span class="term" :data-peek="item.catalyst">{{ item.catalyst }}</span></template></p>
            <p v-if="item.enchant" class="enchant">{{ item.enchant }}</p>
            <p v-for="(line, index) in item.base.implicits" :key="line" class="implicit"><ModTerm :en="line" :ru="item.base.implicitsRu[index] || line" /></p>
            <ul>
              <li v-for="(mod, index) in item.mods" :key="index" :class="{ fractured: mod.fractured, desecrated: mod.desecrated, crafted: mod.crafted }">
                <small>{{ mod.affix === 'p' ? 'P' : 'S' }}</small>
                <button v-if="mod.hidden" type="button" class="hidden-mod" @click.stop="open" @contextmenu.prevent.stop="open">Скрытое свойство: открыть</button>
                <ModTerm v-else :en="modText(item, mod)" :ru="modText(item, mod, mod.ru ?? mod.text)" />
              </li>
            </ul>
            <p v-if="item.sockets.length" class="sockets"><span v-for="(rune, index) in item.sockets" :key="index" :data-peek="rune ?? undefined" :class="{ term: rune }">{{ rune ?? 'пустое гнездо' }}</span></p>
            <p v-if="item.corrupted" class="corrupted">Corrupted</p>
            <p v-if="item.sanctified" class="corrupted">Sanctified</p>
            <p v-if="item.mirrored" class="corrupted">Mirrored</p>
            <p v-if="item.destroyed" class="corrupted">Уничтожен</p>
          </article>

          <div v-if="options" class="reveal" role="group" aria-label="Выбери свойство">
            <button v-for="(option, index) in options" :key="index" type="button" @click="take(index)">{{ modText(item, option) }}<small>{{ modText(item, option, option.ru ?? '') }}</small></button>
            <button v-if="omens.includes('Omen of Abyssal Echoes') && !rerolled" type="button" class="again" @click="open">Перебросить</button>
          </div>

          <p class="message" :class="{ bad: !ok }" aria-live="polite">{{ message }}</p>
          <div class="actions">
            <button type="button" :disabled="!past.length" title="Отменить последнее действие" @click="undo"><Undo2 :size="17" /> Шаг назад</button>
            <button type="button" title="Выбросить и начать с новой базы" @click="start(preset)"><Trash2 :size="17" /> Выбросить</button>
            <span class="cost">≈ <Money unit="Divine">{{ amount(materials) }}</Money><template v-if="baseCost"> + базы <Money unit="Divine">{{ amount(baseCost) }}</Money></template></span>
          </div>
          <details v-if="spentTotal" class="note" open>
            <summary>Расчёт: {{ spentTotal }} шт., баз {{ attempts }}</summary>
            <p v-for="row in rows" :key="row.name"><span class="term" :data-peek="row.name">{{ row.name }}</span> ×{{ row.count }}: <Money v-if="row.cost !== undefined" unit="Divine">{{ amount(row.cost) }}</Money><template v-else>цены нет, в сумму не входит</template></p>
            <label>Цена одной базы, divine <input v-model.number="basePrice" type="number" min="0" step="0.1"></label>
            <p><a :href="baseLink" target="_blank" rel="noopener">Цена базы на трейде<TradeMark /></a></p>
            <p v-if="priceDate">Цены poe.ninja от {{ priceDate }}.</p>
          </details>
        </div>

        <div class="stash">
          <div class="chips" role="group" aria-label="Что применить">
            <button v-for="entry in tabs" :key="entry.name" :aria-pressed="tab === entry.name" @click="tab = entry.name">{{ entry.name }}</button>
          </div>
          <input v-model="query" type="search" placeholder="Найти…" aria-label="Поиск валюты">
          <div class="grid">
            <button v-for="name in shown" :key="name" type="button" draggable="true" :data-peek="name" :aria-pressed="tab === 'Омены' ? omens.includes(name) : held === name"
              :class="{ wanted: wanted.includes(name) }" @click="select(name)" @dblclick="use(name)" @dragstart="$event.dataTransfer?.setData('text/plain', name)">
              <img v-if="spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false"><Gem v-else :size="22" /><span class="term">{{ name }}</span>
            </button>
          </div>
        </div>
      </div>

    </div>
  </section>
</template>

<script setup lang="ts">
import type { Market } from '#market/snapshot';

import { ArrowLeft, Check, ChevronDown, Gem, Trash2, Undo2 } from 'lucide-vue-next';
import { computed, ref, shallowRef, watch } from 'vue';

import presets from '../../data/craft-presets.json';
import json from '../../data/craft-sim.json';
import { fits } from '../../studio/crafting-sim/data.ts';
import type { CraftData } from '../../studio/crafting-sim/data.ts';
import { apply } from '../../studio/crafting-sim/engine.ts';
import { catalysts, maxQuality, modText, newItem } from '../../studio/crafting-sim/item.ts';
import type { Item } from '../../studio/crafting-sim/item.ts';
import { purchaseLink } from '../farm/purchase-link.ts';
import ItemText from '../shared/ItemText.vue';
import ModTerm from '../shared/ModTerm.vue';
import LevelChart from '../level/LevelChart.vue';
import Money from '../shared/Money.vue';
import TradeMark from '../shared/TradeMark.vue';
import { choose, reveal } from '../../studio/crafting-sim/reveal.ts';

const props = defineProps<{ market: Market | undefined, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const data = json as unknown as CraftData;
type Step = { use: string, text: string, omens?: string[], until?: string };
type Preset = { id: string, title: string, base: string, level: number, source?: { label: string, url: string }, steps: Step[] };
const guides: Preset[] = presets;

// Presets are searched by title and base, and listed under the kind of item they make.
const kinds: Record<string, string> = {
  'Ring': 'Кольца', 'Amulet': 'Амулеты', 'Belt': 'Пояса', 'Body Armour': 'Нательные доспехи', 'Helmet': 'Шлемы', 'Gloves': 'Перчатки', 'Boots': 'Сапоги',
  'Shield': 'Щиты', 'Buckler': 'Баклеры', 'Focus': 'Фокусы', 'Quiver': 'Колчаны', 'Wand': 'Жезлы', 'Staff': 'Посохи', 'Sceptre': 'Скипетры', 'Bow': 'Луки',
  'Crossbow': 'Самострелы', 'Spear': 'Копья', 'Warstaff': 'Боевые посохи', 'Talisman': 'Талисманы', 'One Hand Mace': 'Одноручные булавы', 'Two Hand Mace': 'Двуручные булавы',
};
const picker = ref<HTMLDetailsElement>();
const presetQuery = ref('');
const presetGroups = computed(() => {
  const text = presetQuery.value.trim().toLowerCase();
  const found = guides.filter(entry => `${entry.title} ${entry.base}`.toLowerCase().includes(text));
  const groups = Map.groupBy(found, entry => data.bases.find(base => base.name === entry.base)!.cls);

  return [...groups].map(([cls, list]) => ({ cls, name: kinds[cls] ?? cls, list }));
});
function closePicker(): void {
  if (picker.value !== undefined)
    picker.value.open = false;
}
function pickPreset(entry: Preset): void {
  closePicker();
  presetQuery.value = '';
  start(entry);
}

const classes = [...new Set(data.bases.map(base => base.cls))];
const cls = ref('Ring');
const bases = computed(() => data.bases.filter(base => base.cls === cls.value));
const baseIndex = ref(Math.max(0, bases.value.findIndex(base => base.name === 'Breach Ring')));
const level = ref(82);

const preset = ref<Preset>();
const at = ref(0);
const item = shallowRef<Item>(newItem(bases.value[baseIndex.value]!, level.value));
const held = ref('');
const omens = ref<string[]>([]);
const spent = ref<Record<string, number>>({});
const message = ref('');
const ok = ref(true);

// What one step back restores. Items are never changed in place, so keeping them is enough.
type Snapshot = { item: Item, at: number, omens: string[], spent: Record<string, number>, log: { name: string, total: number }[], attempts: number };
const past = shallowRef<Snapshot[]>([]);
function remember(): void {
  past.value = [...past.value, { item: item.value, at: at.value, omens: [...omens.value], spent: { ...spent.value }, log: log.value, attempts: attempts.value }];
}
function undo(): void {
  const last = past.value.at(-1);
  if (last === undefined)
    return;
  past.value = past.value.slice(0, -1);
  item.value = last.item;
  at.value = last.at;
  omens.value = last.omens;
  spent.value = last.spent;
  log.value = last.log;
  attempts.value = last.attempts;
  message.value = '';
  ok.value = true;
  follow();
}

function fresh(): void {
  const base = preset.value ? data.bases.find(entry => entry.name === preset.value!.base)! : bases.value[baseIndex.value] ?? bases.value[0]!;
  item.value = newItem(base, preset.value?.level ?? Math.min(100, Math.max(1, level.value || 1)));
  at.value = 0;
  omens.value = [];
  message.value = '';
  ok.value = true;
}
function start(next: Preset | undefined): void {
  // Trashed attempts stay in the bill until another preset is chosen.
  if (preset.value?.id !== next?.id) {
    spent.value = {};
    log.value = [];
    attempts.value = 1;
    past.value = [];
  } else {
    // A thrown away item can be taken back too.
    remember();
    attempts.value++;
  }
  preset.value = next;
  fresh();
  follow();
}
watch(cls, () => (baseIndex.value = 0));
watch([cls, baseIndex, level], () => {
  past.value = [];
  fresh();
});

const qualityNames = ['Blacksmith\'s Whetstone', 'Arcanist\'s Etcher', 'Armourer\'s Scrap', 'Vaal Catalysing Infuser', 'Vaal Blacksmith\'s Infuser', 'Vaal Armourer\'s Infuser', 'Vaal Arcanist\'s Infuser'];
const orbs = ['Orb of Transmutation', 'Orb of Augmentation', 'Regal Orb', 'Exalted Orb', 'Chaos Orb'];
const tabs = computed(() => {
  const target = item.value.base.cls;

  return [
    { name: 'Сферы', list: [...orbs.flatMap(orb => [orb, `Greater ${orb}`, `Perfect ${orb}`]), 'Orb of Alchemy', 'Orb of Annulment', 'Divine Orb', 'Fracturing Orb', 'Orb of Chance', 'Vaal Orb', 'Artificer\'s Orb', 'Mirror of Kalandra', 'Blazing Flux', 'Chilling Flux', 'Crackling Flux'] },
    { name: 'Качество', list: [...Object.keys(catalysts), ...qualityNames] },
    { name: 'Эссенции', list: data.essences.filter(entry => entry.effects.some(effect => fits(effect.on, target))).map(entry => entry.name) },
    { name: 'Кости', list: ['Jawbone', 'Rib', 'Collarbone'].flatMap(kind => ['Gnawed', 'Preserved', 'Ancient'].map(age => `${age} ${kind}`)) },
    { name: 'Омены', list: ['Exaltation', 'Erasure', 'Annulment', 'Crystallisation', 'Necromancy'].flatMap(family => [`Omen of Sinistral ${family}`, `Omen of Dextral ${family}`])
      .concat(['Omen of Greater Exaltation', 'Omen of Catalysing Exaltation', 'Omen of Whittling', 'Omen of Light', 'Omen of Sanctification', 'Omen of Abyssal Echoes']) },
    { name: 'Руны', list: data.augments.filter(entry => entry.effects.some(effect => fits(effect.on, target))).map(entry => entry.name) },
  ];
});
const tab = ref('Сферы');
const query = ref('');
const shown = computed(() => {
  const text = query.value.trim().toLowerCase();
  if (text)
    return tabs.value.flatMap(entry => entry.list).filter(name => name.toLowerCase().includes(text));

  return tabs.value.find(entry => entry.name === tab.value)!.list;
});

const step = computed(() => preset.value?.steps[at.value]);
const wanted = computed(() => step.value === undefined ? [] : [step.value.use, ...step.value.omens ?? []]);
// The tutorial opens the tab where the next thing lies.
function follow(): void {
  const name = step.value?.use;
  const found = tabs.value.find(entry => entry.list.includes(name ?? ''));
  if (found)
    tab.value = found.name;
  query.value = '';
  held.value = '';
}

function select(name: string): void {
  if (name.startsWith('Omen'))
    omens.value = omens.value.includes(name) ? omens.value.filter(entry => entry !== name) : [...omens.value, name];
  else
    held.value = name;
}

function spend(names: string[]): void {
  for (const name of names) {
    spent.value[name] = (spent.value[name] ?? 0) + 1;
    // Something without a market price adds nothing to the line.
    log.value = [...log.value, { name, total: (log.value.at(-1)?.total ?? 0) + (priceOf(name) ?? 0) }];
  }
}
const priceOf = (name: string) => props.market?.quotes.find(quote => quote.name === name)?.divines;
// Every thing used, thrown away attempts included, with the running bill.
const log = shallowRef<{ name: string, total: number }[]>([]);
const logTip = (index: number) => {
  const entry = log.value[index];

  return entry === undefined ? '' : `${index + 1}. ${entry.name}: всего ${amount(entry.total)} divine`;
};

function advance(used: string): void {
  const current = step.value;
  const unfinished = current?.until === 'quality' && item.value.quality < maxQuality(item.value);
  if (current?.use !== used || unfinished)
    return;
  at.value++;
  follow();
}

function use(name: string): void {
  if (name === '')
    return;
  const current = step.value;
  // In a preset only the next step is allowed, with its omens switched on.
  if (preset.value !== undefined && current !== undefined) {
    const missing = (current.omens ?? []).filter(omen => !omens.value.includes(omen));
    if (current.use !== name || missing.length) {
      ok.value = false;
      message.value = missing.length ? `Сначала включи: ${missing.join(', ')}.` : 'Сейчас по шагу нужно другое.';

      return;
    }
  }
  const result = apply(data, item.value, name, omens.value);
  ok.value = result.ok;
  message.value = result.message;
  if (!result.ok)
    return;
  remember();
  item.value = result.item;
  omens.value = omens.value.filter(omen => !result.used.includes(omen));
  spend([name, ...result.used]);
  advance(name);
}

function drop(event: DragEvent): void {
  const name = event.dataTransfer?.getData('text/plain') ?? '';
  if (!name.startsWith('Omen'))
    use(name);
}

const hiddenMod = computed(() => item.value.mods.find(mod => mod.hidden));
const options = computed(() => hiddenMod.value?.options);
const rerolled = computed(() => hiddenMod.value?.rerolled);
function open(): void {
  const result = reveal(data, item.value, omens.value);
  ok.value = result.ok;
  message.value = result.message;
  if (!result.ok)
    return;
  remember();
  item.value = result.item;
  omens.value = omens.value.filter(omen => !result.used.includes(omen));
  spend(result.used);
}
function take(index: number): void {
  remember();
  item.value = choose(item.value, index);
  message.value = 'Свойство открыто.';
  ok.value = true;
  advance('reveal');
}

const spentTotal = computed(() => Object.values(spent.value).reduce((sum, count) => sum + count, 0));
const rows = computed(() => Object.entries(spent.value).map(([name, count]) => {
  const price = priceOf(name);

  return { name, count, cost: price === undefined ? undefined : price * count };
}));
const materials = computed(() => rows.value.reduce((sum, row) => sum + (row.cost ?? 0), 0));
const attempts = ref(1);
const basePrice = ref<number>();
const baseCost = computed(() => (Number(basePrice.value) || 0) * attempts.value);
const amount = (value: number) => value.toLocaleString('ru', { maximumFractionDigits: value < 1 ? 3 : 1 });
const priceDate = computed(() => props.market === undefined ? '' : new Date(props.market.fetchedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }));
const baseLink = computed(() => purchaseLink({ label: item.value.base.name, type: item.value.base.name, price: '' }));
</script>

<style scoped>
.emulator { grid-area: 2 / 2 / 3 / -1; overflow: auto; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.5; }
.inner { max-width: 1180px; margin: 0 auto; padding: 20px clamp(16px, 3cqw, 40px) 64px; }
.page-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
#app .page-head { margin-bottom: 16px; }
h1 { margin: 0; font-size: 22px; }
a { color: var(--text); text-underline-offset: 3px; }
button, select, input { font: inherit; color: inherit; }
button { cursor: pointer; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); padding: 6px 12px; }
button[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-wash); }
select, input { min-width: 0; padding: 7px 10px; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); }
.back { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 999px; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.steps { display: grid; gap: 4px; margin: 14px 0 0; padding-left: 26px; color: var(--muted); }
.steps li.now { color: var(--text); font-size: 15px; }
.steps li.done { opacity: .6; }
.steps svg { margin-right: 6px; vertical-align: -2px; }
.steps b { margin-right: 6px; color: #f3e3c8; }
.term, .item :deep(.mod-term) { text-decoration: underline dashed; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: help; }
.reveal small { display: block; color: var(--muted); }
.cost { margin-left: auto; color: var(--muted); }
details p { margin: 4px 0; }
details input { width: 90px; }
.picker { position: relative; }
.picker summary { display: flex; align-items: center; gap: 6px; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); padding: 6px 12px; cursor: pointer; list-style: none; }
.picker summary.on { border-color: var(--accent); background: var(--accent-wash); }
.menu { position: absolute; z-index: 5; top: calc(100% + 6px); left: 0; display: grid; gap: 6px; width: min(340px, calc(100vw - 40px)); max-height: 60vh; overflow: auto; padding: 10px; border: 1px solid var(--stroke); border-radius: 14px; background: var(--panel); }
.menu input { box-sizing: border-box; width: 100%; max-width: none; }
.menu h2 { margin: 6px 0 0; color: var(--muted); font-size: 12px; }
.menu button { text-align: left; }
.finish { font-weight: 700; }
.top { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 20px; margin-top: 14px; align-items: start; }
.top .steps { margin-top: 0; }
.note { color: var(--muted); font-size: 12.5px; }
.bench { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 20px; margin-top: 16px; align-items: start; }
.base { display: grid; grid-template-columns: 1fr 1.4fr auto; gap: 8px; margin-bottom: 10px; }
.base input { width: 62px; }
.item { min-height: 220px; padding: 14px 18px; border: 2px solid #8a8a8a; border-radius: 14px; background: #07080d; text-align: center; cursor: pointer; }
.item.magic { border-color: #8888ff; }
.item.rare { border-color: #e6d36a; }
.item.unique { border-color: #af6025; }
.item.gone { opacity: .4; }
.item h2 { margin: 0; font-size: 18px; }
.item.magic h2 { color: #8888ff; }
.item.rare h2 { color: #e6d36a; }
.item.unique h2 { color: #af6025; }
.item p { margin: 6px 0; }
.meta { color: var(--muted); font-size: 12.5px; }
.implicit { padding-bottom: 6px; border-bottom: 1px solid var(--stroke); color: #b8c4ff; }
.item ul { margin: 8px 0; padding: 0; list-style: none; }
.item li { position: relative; padding: 2px 20px; color: #a9b4ff; white-space: pre-line; }
.item li small { position: absolute; left: 0; color: var(--muted); }
.item li.fractured { color: #c9b98b; }
.item li.desecrated { color: #8fe08f; }
.item li.crafted:not(.fractured) { color: #b4d8ff; }
.hidden-mod { border-color: #4c8a4c; color: #8fe08f; }
.enchant { color: #b4b4ff; }
.corrupted { color: #e05a5a; font-weight: 700; }
.sockets { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; }
.sockets span { padding: 2px 10px; border: 1px solid var(--stroke); border-radius: 999px; font-size: 12px; }
.reveal { display: grid; gap: 6px; margin-top: 10px; }
.reveal button { color: #8fe08f; }
.reveal .again { color: var(--text); }
.message { min-height: 1.5em; margin: 8px 0; }
.message.bad { color: #e8956a; }
.actions { display: flex; flex-wrap: wrap; justify-content: flex-start; align-items: center; gap: 10px; }
.actions button:disabled { opacity: .4; cursor: default; }
.actions button { display: inline-flex; align-items: center; gap: 6px; }
.stash { display: grid; gap: 10px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 6px; max-height: 560px; overflow: auto; }
.grid button { display: flex; align-items: center; gap: 8px; text-align: left; font-size: 12.5px; line-height: 1.25; }
.grid button.wanted { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-wash); }
.grid img { flex: none; width: 28px; height: 28px; object-fit: contain; }
.grid svg { flex: none; }
@container (max-width: 760px) { .top, .bench { grid-template-columns: minmax(0, 1fr); } .grid { max-height: 320px; } }
@media (max-width: 800px) { .emulator { grid-area: 2 / 1; } }
</style>
