<template>
  <section class="emulator" aria-labelledby="emulator-title" @pointerdown="leavePicker" @pointermove="track" @pointerleave="pointer = undefined" @keydown.esc="release" @contextmenu="held && ($event.preventDefault(), release())">
    <div class="inner page-body">
      <header class="page-head chips modes">
        <h1 id="emulator-title">Крафт</h1>
        <button type="button" :aria-pressed="!preset" @click="start(undefined)">Свободный крафт</button>
        <details ref="picker" class="picker" @keydown.esc="closePicker">
          <summary :class="{ on: preset }"><span>{{ preset?.title ?? 'Пресеты' }}</span><ChevronDown :size="16" /></summary>
          <div class="preset-menu">
            <input v-model="presetQuery" type="search" placeholder="Найти пресет…" aria-label="Поиск пресета">
            <template v-for="group in presetGroups" :key="group.cls">
              <h2>{{ group.name }}</h2>
              <button v-for="entry in group.list" :key="entry.id" type="button" :aria-pressed="preset?.id === entry.id" @click="pickPreset(entry)">{{ entry.title }}</button>
            </template>
            <p v-if="!presetGroups.length" class="note">Ничего не нашлось.</p>
          </div>
        </details>
        <RouterLink class="craft-version" to="/crafting-rules">Патч {{ rules.patch }} · свойства от {{ dataDate }} · {{ rules.rules.length }} правил</RouterLink>
        <button class="back" title="Все предметы" aria-label="Все предметы" @click="emit('back')"><ArrowLeft :size="18" /></button>
      </header>

      <div class="bench">
        <div class="side">
          <div class="slot">
            <div v-if="!preset" class="base">
            <select v-model="cls" aria-label="Тип предмета"><option v-for="name in classes" :key="name">{{ name }}</option></select>
            <select v-model="baseIndex" aria-label="База"><option v-for="(entry, index) in bases" :key="index" :value="index">{{ entry.name }}</option></select>
            <label>ур. <input v-model.number="level" type="number" min="1" max="100" aria-label="Уровень предмета"></label>
            </div>
            <p v-else :key="at" class="step" aria-live="polite">
              <template v-if="lost"><b class="lost">Брик, начинай заново.</b> {{ lost }}</template>
              <template v-else-if="step">
                <b>{{ at + 1 }}/{{ preset.steps.length }}</b>
                <span v-if="step.use !== 'reveal'" class="term name" :data-peek="step.use">{{ step.use }}</span>
                <span v-for="omen in step.omens ?? []" :key="omen" class="term name" :data-peek="omen">+ {{ omen }}</span>
                <ItemText :text="step.text" />
              </template>
              <b v-else>Готово. Сравни результат и попробуй ещё раз через корзину.</b>
            </p>
          </div>

          <p class="message" :class="{ bad: !ok }" aria-live="polite">{{ message }}</p>

          <div class="stage">
            <article class="item" :class="[item.rarity, { gone: item.destroyed }]" tabindex="0" aria-label="Предмет: применить выбранное" @click="use(held)" @keydown.enter="use(held)" @dragover.prevent @drop.prevent="drop">
              <h2><ModTerm v-if="item.base.ru" :en="item.base.name" :ru="item.base.ru" /><template v-else>{{ item.base.name }}</template></h2>
              <p class="meta">Item Level {{ item.level }}<template v-if="item.quality || item.catalyst"> · Quality <b>+{{ item.quality }}%</b> / {{ maxQuality(item) }}%</template><template v-if="item.catalyst"> · <span class="term" :data-peek="item.catalyst">{{ item.catalyst }}</span></template></p>
              <p v-if="item.enchant" class="enchant">{{ item.enchant }}</p>
              <p v-for="(line, index) in item.base.implicits" :key="line" class="implicit"><ModTerm :en="line" :ru="item.base.implicitsRu[index] || line" /></p>
              <ul>
                <li v-for="(mod, index) in item.mods" :key="index" :class="{ changed: marked.has(lineKey(item, mod)), fractured: mod.fractured, desecrated: mod.desecrated, crafted: mod.crafted }">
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

          </div>

          <div class="actions">
            <button type="button" :disabled="!past.length" title="Отменить последнее действие" @click="undo"><Undo2 :size="17" /> Шаг назад</button>
            <button type="button" :class="{ primary: lost }" title="Выбросить и начать с новой базы" @click="start(preset)"><Trash2 :size="17" /> Выбросить</button>
            <span class="cost">≈ <Money unit="Divine">{{ amount(materials) }}</Money><template v-if="baseCost"> + базы <Money unit="Divine">{{ amount(baseCost) }}</Money></template></span>
          </div>
        </div>

        <div class="stash">
          <div class="chips" role="group" aria-label="Что применить">
            <button v-for="entry in tabs" :key="entry.name" :aria-pressed="tab === entry.name" @click="tab = entry.name">{{ entry.name }}</button>
          </div>
          <input v-model="query" type="search" placeholder="Найти…" aria-label="Поиск валюты">
          <div class="grid">
            <button v-for="name in shown" :key="name" type="button" draggable="true" :data-peek="name" :aria-pressed="held === name"
              :class="{ wanted: wanted.includes(name) }" @click="select(name)" @dblclick="use(name)" @dragstart="$event.dataTransfer?.setData('text/plain', name)">
              <img v-if="spriteFor(name)" :src="spriteFor(name)" alt="" draggable="false"><Gem v-else :size="22" /><span class="term">{{ name }}</span>
            </button>
          </div>
        </div>

        <div class="omens" role="group" aria-label="Омены">
          <h2>Омены<small v-if="omens.length">включено: {{ omens.length }}</small></h2>
          <div v-for="family in omenFamilies" :key="family" class="pair">
            <span>{{ family }}</span>
            <button v-for="[side, label] in sides" :key="side" type="button" :data-peek="`Omen of ${side} ${family}`" :aria-pressed="omens.includes(`Omen of ${side} ${family}`)"
              :class="{ wanted: wanted.includes(`Omen of ${side} ${family}`) }" @click="select(`Omen of ${side} ${family}`)">{{ label }}<i class="switch" aria-hidden="true" /></button>
          </div>
          <button v-for="name in omenSingles" :key="name" type="button" :data-peek="`Omen of ${name}`" :aria-pressed="omens.includes(`Omen of ${name}`)"
            :class="{ wanted: wanted.includes(`Omen of ${name}`) }" @click="select(`Omen of ${name}`)">{{ name }}<i class="switch" aria-hidden="true" /></button>
        </div>
      </div>

      <div class="below">
        <div>
          <div class="list">
          <ol v-if="preset" class="steps">
            <li v-for="(step, index) in preset.steps" :key="index" :class="{ done: index < at, now: index === at }" :aria-current="index === at ? 'step' : undefined">
              <Check v-if="index < at" :size="14" />
              <span>
                {{ step.use === 'reveal' ? 'Открыть свойство' : step.use }}
              </span>
            </li>
          </ol>
          <ol v-else-if="log.length" class="steps" :start="Math.max(1, log.length - 7)">
            <li v-for="(entry, index) in log.slice(-8)" :key="index"><span class="term" :data-peek="entry.name">{{ entry.name }}</span></li>
          </ol>
          <p v-if="preset?.source || preset?.note" class="note"><template v-if="preset.source">Метод: <a :href="preset.source.url" target="_blank" rel="noopener">{{ preset.source.label }}</a>. </template>{{ preset.note }}</p>
          </div>
          <div class="bill">
          <details v-if="spentTotal" class="note" open>
            <summary>Расчёт: {{ spentTotal }} шт., баз {{ attempts }}</summary>
            <p v-for="row in rows" :key="row.name"><span class="term" :data-peek="row.name">{{ row.name }}</span> ×{{ row.count }}: <Money v-if="row.cost !== undefined" unit="Divine">{{ amount(row.cost) }}</Money><template v-else>цены нет, в сумму не входит</template></p>
            <label>Цена одной базы, divine <input v-model.number="basePrice" type="number" min="0" step="0.1"></label>
            <p><a :href="baseLink" target="_blank" rel="noopener">Цена базы на трейде<TradeMark /></a></p>
            <p v-if="priceDate">Цены poe.ninja от {{ priceDate }}.</p>
          </details>
          </div>
        </div>
        <LevelChart title="Потрачено, divine" :height="160" :labels="line.map((_, index) => String(index))" :series="[{ tone: 'chosen', values: line }]" :tip="logTip" />
      </div>
    </div>
    <div v-if="held && pointer" class="hand" :style="{ transform: `translate(${pointer.x + 12}px, ${pointer.y + 12}px)` }" aria-hidden="true">
      <img v-if="spriteFor(held)" :src="spriteFor(held)" alt=""><span v-else>{{ held }}</span>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Market } from '#market/snapshot';

import { ArrowLeft, Check, ChevronDown, Gem, Trash2, Undo2 } from 'lucide-vue-next';
import { computed, ref, shallowRef, watch } from 'vue';
import { RouterLink } from 'vue-router';

import presets from '../../data/craft-presets.json';
import rules from '../../data/craft-rules.json';
import json from '../../data/craft-sim.json';
import { fits } from '../../studio/crafting-sim/data.ts';
import type { CraftData } from '../../studio/crafting-sim/data.ts';
import { apply } from '../../studio/crafting-sim/engine.ts';
import { brick } from '../../studio/crafting-sim/goal.ts';
import type { GoalStep } from '../../studio/crafting-sim/goal.ts';
import { catalysts, maxQuality, modText, newItem } from '../../studio/crafting-sim/item.ts';
import type { Item } from '../../studio/crafting-sim/item.ts';
import { purchaseLink } from '../farm/purchase-link.ts';
import ItemText from '../shared/ItemText.vue';
import ModTerm from '../shared/ModTerm.vue';
import LevelChart from '../level/LevelChart.vue';
import Money from '../shared/Money.vue';
import TradeMark from '../shared/TradeMark.vue';
import { lineKey, useCraftFeedback } from './craft-feedback.ts';
import { choose, reveal } from '../../studio/crafting-sim/reveal.ts';

const props = defineProps<{ market: Market | undefined, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
const data = json as unknown as CraftData;
// The date of the data itself, not of the site build: an old base must look old.
const dataDate = new Date(data.checked).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
type Step = GoalStep & { text: string, until?: string };
type Preset = { id: string, title: string, base: string, level: number, source?: { label: string, url: string }, note?: string, steps: Step[] };
const guides: Preset[] = presets;

// Presets are searched by title and base, and listed under the kind of item they make.
const kinds: Record<string, string> = {
  'Ring': 'Кольца', 'Amulet': 'Амулеты', 'Belt': 'Пояса', 'Body Armour': 'Нательные доспехи', 'Helmet': 'Шлемы', 'Gloves': 'Перчатки', 'Boots': 'Сапоги',
  'Shield': 'Щиты', 'Buckler': 'Баклеры', 'Focus': 'Фокусы', 'Quiver': 'Колчаны', 'Wand': 'Жезлы', 'Staff': 'Посохи', 'Sceptre': 'Скипетры', 'Bow': 'Луки',
  'Crossbow': 'Самострелы', 'Spear': 'Копья', 'Warstaff': 'Боевые посохи', 'Talisman': 'Талисманы', 'One Hand Mace': 'Одноручные булавы', 'Two Hand Mace': 'Двуручные булавы',
  'One Hand Sword': 'Одноручные мечи', 'Two Hand Sword': 'Двуручные мечи', 'One Hand Axe': 'Одноручные топоры', 'Two Hand Axe': 'Двуручные топоры', 'Flail': 'Цепы', 'Dagger': 'Кинжалы', 'Claw': 'Когти',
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
// The list closes on a press anywhere else.
function leavePicker(event: PointerEvent): void {
  if (picker.value?.contains(event.target as Node) === false)
    closePicker();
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
const { marked, clear, changed } = useCraftFeedback();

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
  clear();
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
  clear();
}
watch(cls, () => (baseIndex.value = 0));
watch([cls, baseIndex, level], () => {
  past.value = [];
  fresh();
});

const qualityNames = ['Blacksmith\'s Whetstone', 'Arcanist\'s Etcher', 'Armourer\'s Scrap', 'Vaal Catalysing Infuser', 'Vaal Blacksmith\'s Infuser', 'Vaal Armourer\'s Infuser', 'Vaal Arcanist\'s Infuser'];
const orbs = ['Orb of Transmutation', 'Orb of Augmentation', 'Regal Orb', 'Exalted Orb', 'Chaos Orb'];
const omenFamilies = ['Exaltation', 'Erasure', 'Annulment', 'Crystallisation', 'Necromancy'];
const sides = [['Sinistral', 'префикс'], ['Dextral', 'суффикс']] as const;
const omenSingles = ['Greater Exaltation', 'Catalysing Exaltation', 'Whittling', 'Light', 'Sanctification', 'Abyssal Echoes'];
const tabs = computed(() => {
  const target = item.value.base.cls;

  return [
    { name: 'Сферы', list: [...orbs.flatMap(orb => [orb, `Greater ${orb}`, `Perfect ${orb}`]), 'Orb of Alchemy', 'Orb of Annulment', 'Divine Orb', 'Fracturing Orb', 'Orb of Chance', 'Vaal Orb', 'Artificer\'s Orb', 'Mirror of Kalandra', 'Blazing Flux', 'Chilling Flux', 'Crackling Flux'] },
    { name: 'Качество', list: [...Object.keys(catalysts), ...qualityNames] },
    { name: 'Эссенции', list: data.essences.filter(entry => entry.effects.some(effect => fits(effect.on, target))).map(entry => entry.name) },
    { name: 'Кости', list: ['Jawbone', 'Rib', 'Collarbone'].flatMap(kind => ['Gnawed', 'Preserved', 'Ancient'].map(age => `${age} ${kind}`)) },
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
const lost = computed(() => preset.value === undefined ? undefined : brick(data, item.value, preset.value.steps, at.value));
// The tutorial opens the tab where the next thing lies.
function follow(): void {
  const name = step.value?.use;
  const found = tabs.value.find(entry => entry.list.includes(name ?? ''));
  if (found)
    tab.value = found.name;
  query.value = '';
  held.value = '';
}

const pointer = shallowRef<{ x: number, y: number }>();
function track(event: PointerEvent): void {
  pointer.value = event.pointerType === 'mouse' ? { x: event.clientX, y: event.clientY } : undefined;
}
function release(): void {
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
// The line starts at zero, so the chart keeps its place before the first use.
const line = computed(() => [0, ...log.value.map(entry => entry.total)]);
const logTip = (index: number) => {
  const entry = log.value[index - 1];

  return entry === undefined ? 'Пока ничего не потрачено' : `${index}. ${entry.name}: всего ${amount(entry.total)} divine`;
};

function advance(used: string): void {
  const current = step.value;
  const unfinished = current?.until === 'quality' && item.value.quality < maxQuality(item.value);
  if (current?.use !== used || unfinished)
    return;
  at.value++;
  follow();
}

// An omen that fired switches itself off, and the result says so.
function burn(used: string[]): void {
  const burnt = used.filter(name => omens.value.includes(name));
  if (burnt.length === 0)
    return;
  omens.value = omens.value.filter(omen => !burnt.includes(omen));
  message.value += ` Потрачен и выключен: ${burnt.join(', ')}.`;
}

function use(name: string): void {
  if (name === '')
    return;
  if (lost.value !== undefined) {
    ok.value = false;
    message.value = 'Брик: выброси вещь или сделай шаг назад.';

    return;
  }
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
  if (!result.ok) {

    return;
  }
  remember();
  changed(item.value, result.item);
  item.value = result.item;
  burn(result.used);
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
  if (lost.value !== undefined)
    return;
  const result = reveal(data, item.value, omens.value);
  ok.value = result.ok;
  message.value = result.message;
  if (!result.ok) {

    return;
  }
  remember();
  changed(item.value, result.item);
  item.value = result.item;
  burn(result.used);
  spend(result.used);
}
function take(index: number): void {
  remember();
  const chosen = choose(item.value, index);
  changed(item.value, chosen);
  item.value = chosen;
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
.emulator { grid-area: 2 / 2 / 3 / -1; overflow: auto; scrollbar-gutter: stable; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: radial-gradient(ellipse at 12% 24%, #30233b77, transparent 48%), var(--well); font-size: 14px; line-height: 1.5; }
.inner { max-width: 1320px; margin: 0 auto; padding: 14px clamp(16px, 2cqw, 32px) 64px; }
h1 { margin: 0 8px 0 0; font-size: 22px; }
#app .modes.page-head { justify-content: flex-start; gap: 8px; margin: 0; }
a { color: var(--text); text-underline-offset: 3px; }
button, select, input { font: inherit; color: inherit; }
button { cursor: pointer; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); padding: 6px 12px; }
button[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-wash); }
select, input { min-width: 0; padding: 7px 10px; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); }
.back { display: grid; place-items: center; flex: none; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 999px; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.steps { display: grid; gap: 4px; margin: 0; padding-left: 26px; color: var(--muted); }
.steps li.now { color: var(--text); font-weight: 700; }
.steps li.done { opacity: .6; }
.steps svg { margin-right: 6px; vertical-align: -2px; }
.term, .item :deep(.mod-term) { text-decoration: underline dashed; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: help; }
.reveal small { display: block; color: var(--muted); }
.cost { margin-left: auto; overflow: hidden; color: var(--muted); white-space: nowrap; }
details p { margin: 4px 0; }
details input { width: 90px; }
.modes { position: relative; flex-wrap: nowrap; align-items: center; }
.modes > button { flex: none; white-space: nowrap; }
.picker { min-width: 0; }
.picker summary span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.picker summary svg { flex: none; }
.picker summary { display: flex; align-items: center; gap: 6px; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); padding: 6px 12px; cursor: pointer; list-style: none; }
.picker summary.on { border-color: var(--accent); background: var(--accent-wash); }
.preset-menu { position: absolute; z-index: 5; top: calc(100% + 6px); left: 0; display: grid; gap: 6px; width: min(340px, calc(100vw - 40px)); max-height: 60vh; overflow: auto; padding: 10px; border: 1px solid var(--stroke); border-radius: 14px; background: var(--panel); }
.preset-menu input { box-sizing: border-box; width: 100%; max-width: none; }
.preset-menu h2 { margin: 6px 0 0; color: var(--muted); font-size: 12px; }
.preset-menu button { text-align: left; }
.note { color: var(--muted); font-size: 12.5px; }
.craft-version { min-width: 0; margin-left: auto; overflow: hidden; color: var(--muted); font-size: 12px; white-space: nowrap; text-overflow: ellipsis; }
.bench { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 9fr) 230px; gap: 14px; margin-top: 12px; align-items: start; }
.base { display: grid; grid-template-columns: 1fr 1.4fr auto; gap: 8px; margin-bottom: 10px; }
.base input { width: 62px; }
.item {
  --rim: #b59261;
  --shade: transparent;
  box-sizing: border-box;
  height: 290px;
  overflow: auto;
  scrollbar-width: thin;
  padding: 10px 14px;
  border: 1px solid var(--rim);
  border-radius: 14px;
  background: linear-gradient(var(--shade), var(--shade)), #060918 url('../../assets/forge.webp') center bottom / 100% 100% no-repeat;
  box-shadow: inset 0 0 0 3px #080a16, inset 0 0 0 4px color-mix(in srgb, var(--rim) 50%, transparent), 0 6px 24px #0004;
  text-align: center;
  text-shadow: 0 1px 3px #000;
  cursor: pointer;
}
.item:has(li, .sockets, .enchant, .corrupted, .implicit ~ .implicit) { --shade: #060916cf; }
.item.magic { --rim: #8888ff; }
.item.rare { --rim: #e6d36a; }
.item.unique { --rim: #af6025; }
.item:hover { box-shadow: inset 0 0 16px #ffc57429, 0 0 14px color-mix(in srgb, var(--rim) 25%, transparent); }
.item.gone { opacity: .4; }
.item h2 { margin: 0; font-size: 18px; color: #ffe1ac; }
.item.magic h2 { color: #8888ff; }
.item.rare h2 { color: #e6d36a; }
.item.unique h2 { color: #af6025; }
.item p { margin: 4px 0; }
.meta { color: var(--muted); font-size: 12.5px; }
.implicit { padding-bottom: 6px; border-bottom: 1px solid transparent; border-image: linear-gradient(90deg, transparent, #c99d6099, transparent) 1; color: #c6ceff; }
.item ul { margin: 6px 0; padding: 0; list-style: none; }
.item li { position: relative; padding: 1px 16px; color: #a9b4ff; white-space: pre-line; }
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
.message { height: 3em; overflow: auto; margin: 0 0 4px; }
.message.bad { color: #e8956a; }
.actions { display: flex; min-height: 40px; margin-top: 8px; justify-content: flex-start; align-items: center; gap: 10px; }
.actions button.primary { border-color: #e8956a; color: #e8956a; }
.actions button:disabled { opacity: .4; cursor: default; }
.actions button { flex: none; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; }
.stash { display: grid; gap: 10px; }
.grid { align-content: start; height: 336px; display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 6px; overflow: auto; }
.grid button { display: flex; align-items: center; gap: 8px; text-align: left; font-size: 12.5px; line-height: 1.25; }
.grid button:not([aria-pressed="true"]) { background: linear-gradient(115deg, #252b42, var(--card) 68%); }
.grid button:hover { border-color: #c49b68; }
.grid button.wanted { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-wash); }
.grid img { flex: none; width: 28px; height: 28px; object-fit: contain; filter: drop-shadow(0 2px 3px #0009); }
.grid svg { flex: none; }
/* Every block has a fixed height: nothing on the screen moves or resizes while crafting. */
.slot { height: 63px; overflow: auto; margin-bottom: 4px; }
.lost { color: #e8956a; }
.step { margin: 0; }
.step > * { margin-right: 6px; }
.step .name { color: #f3e3c8; font-weight: 700; }
.stage { position: relative; background: none; border-color: transparent; overflow: visible; }
.omens { display: grid; gap: 4px; align-content: start; font-size: 12px; }
.omens h2 { display: flex; justify-content: space-between; align-items: baseline; height: 20px; margin: 0; font-size: 13px; }
.omens h2 small { color: var(--accent); font-weight: 400; }
.omens button { display: flex; justify-content: space-between; align-items: center; gap: 6px; min-height: 28px; padding: 3px 7px; border-radius: 8px; text-align: left; }
.switch { position: relative; flex: none; width: 32px; height: 16px; border-radius: 999px; background: var(--stroke); }
.switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: var(--muted); }
button[aria-pressed="true"] .switch { background: var(--accent); }
button[aria-pressed="true"] .switch::after { left: 18px; background: var(--text); }
button[aria-pressed="true"] .switch::before { content: 'вкл'; position: absolute; top: 1px; left: 3px; color: var(--text); font-size: 9px; font-style: normal; line-height: 14px; }
.omens button.wanted { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-wash); }
.pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
.pair span { grid-column: 1 / -1; color: var(--muted); line-height: 1.2; }
.list { height: 260px; overflow: auto; }
.bill { height: 240px; overflow: auto; }
.below { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 20px; margin-top: 20px; align-items: start; }
.reveal { position: absolute; inset: auto 8px 8px; max-height: calc(100% - 16px); overflow: auto; }
.hand { position: fixed; top: 0; left: 0; z-index: 30; pointer-events: none; }
.hand img { width: 40px; height: 40px; object-fit: contain; filter: drop-shadow(0 2px 6px #000a); }
.hand span { padding: 3px 8px; border: 1px solid var(--accent); border-radius: 8px; background: var(--panel); font-size: 12px; white-space: nowrap; }
/* Quiet answers only: no flashes, nothing scales or shakes. */
.item li { transition: color .9s; }
.item li.changed.changed { color: var(--gold); transition-duration: .2s; }
@media (prefers-reduced-motion: reduce) {
  .item li { transition: none; }
}
@container (max-width: 940px) {
  .bench { grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); }
  .omens { grid-column: 1 / -1; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); align-items: end; }
  .omens h2, .pair { grid-column: 1 / -1; }
}
@container (max-width: 760px) { .below, .bench { grid-template-columns: minmax(0, 1fr); } .grid { height: 300px; } .modes { flex-wrap: wrap; } .craft-version { order: 5; margin-left: 0; } .back { order: 6; margin-left: auto; } .picker { flex: 1 1 100%; } .picker summary { justify-content: space-between; } }
@media (max-width: 800px) { .emulator { grid-area: 2 / 1; } }
</style>
