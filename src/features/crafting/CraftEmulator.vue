<template>
  <section class="emulator" :class="{ blueprint }" :data-update-blocked="held || undefined" @dragstart="keepPictures" aria-labelledby="emulator-title" @pointermove="track" @pointerleave="pointer = undefined" @keydown.esc="release" @contextmenu="held && ($event.preventDefault(), release())">
    <div class="inner page-body">
      <header class="page-head modes" :class="{ roomy }">
        <div class="mode-group">
          <h1 id="emulator-title">Крафт</h1>
          <button class="free-mode" type="button" :aria-pressed="!preset" @click="preset && start(undefined)"><Hammer :size="16" /> Свободный крафт</button>
          <PresetPicker :current="preset" :presets="presets" :bases="data.bases" :dirty="Boolean(past.length || log.length || imported)" @pick="pickPreset" />
        </div>
        <div class="item-tools">
          <PasteItem :active="empty ? undefined : item" :data="data" @take="load" />
        </div>
        <div class="base-tools">
          <GearToggles v-if="!empty" v-model:exceptional="exceptional" v-model:quality="fullQuality" :cls="item.base.cls" :sprite-for="icon" />
          <RouterLink class="craft-version" to="/crafting-rules" :title="`База крафта ${craftVersion.name} · ${dataDate}`">База крафта {{ craftVersion.name }} · {{ dataDate }}</RouterLink>
          <button class="back" title="Все предметы" aria-label="Все предметы" @click="emit('back')"><ArrowLeft :size="18" /></button>
        </div>
      </header>

      <div class="bench" :class="{ roomy, 'empty-workspace': empty }">
        <div class="side">
          <!-- Currency may land on the card or the result/hint laid over it. Route both through one handler. -->
          <div class="stage" @click="use(held, $event.shiftKey)" @contextmenu="!empty && lineMenu($event)" @dragover.prevent @drop.prevent="drop">
            <article v-if="!empty" ref="card" class="item" :data-item-state="frameStates[0]" :class="[item.rarity, { gone: item.destroyed, socketed: item.sockets.length, holding: held }]" tabindex="0" aria-label="Предмет: применить выбранное" @mousedown.prevent @keydown.enter.self="use(held, $event.shiftKey)">
              <LeaderLines v-if="blueprint" />
              <div v-if="art" class="halo" aria-hidden="true"><img class="art" :src="`${baseUrl}base-art/${art}`" alt="" draggable="false"></div>
              <CraftStateBurst v-if="burst" :key="burst.id" :state="burst.state" />
              <div ref="words" class="words">
              <div class="card-meta">
                <span class="stamp left" title="Item Level"><abbr title="Item Level">ILVL</abbr> {{ item.level }}</span>
                <b class="rarity">{{ rarityNames[item.rarity] }}</b>
                <span class="stamp right" :title="item.catalyst || 'Quality'" :data-peek="item.catalyst || undefined"><img v-if="item.catalyst && icon(item.catalyst)" :src="icon(item.catalyst)" alt="" draggable="false"><abbr title="Quality">Q</abbr> +{{ item.quality }}% /{{ maxQuality(item) }}%<span v-if="item.catalyst" class="catalyst-name">{{ item.catalyst }}</span></span>
              </div>
              <ItemStateFrame v-if="frameStates.length" :key="frameStates[0]" :states="frameStates" />
              <p v-if="item.name" class="named">{{ item.name }}</p>
              <h2><ModTerm v-if="item.base.ru" :en="item.base.name" :ru="item.base.ru" /><template v-else>{{ item.base.name }}</template></h2>
              <ItemStats :data="data" :item="item" />
              <p v-if="item.enchant" class="enchant">{{ item.enchant }}</p>
              <p v-for="(line, index) in item.base.implicits" :key="line" class="implicit"><ModTerm :en="implicitText(item, index)" :ru="implicitText(item, index, item.base.implicitsRu[index] || line)" /></p>
              <ItemSockets part="lines" :data="data" :item="item" :held="held" :sprite-for="icon" @put="(name, socket, keep) => use(name, keep, socket)" />
              <TransitionGroup name="line" tag="ul">
                <li v-for="mod in ordered" :key="modIdentity(mod)" :class="{ changed: marked.has(lineKey(item, mod)), fractured: mod.fractured, desecrated: mod.desecrated, crafted: mod.crafted, blood: mod.blood, forge: mod.forge, vaal: mod.vaal, target: takesLine(data, held, item, mod) && targetMatches(item, step, item.mods.indexOf(mod)) }" @click="pickSuffix($event, mod)" @contextmenu="lineMenu($event, mod)" @pointerdown="lines?.press($event, mod)" @pointerup="lines?.release()" @pointercancel="lines?.release()" @pointerleave="lines?.release()">
                  <FractureStrike v-if="strike?.key === modIdentity(mod)" :key="strike.id" />
                  <ModTier class="affix" :data="data" :item="item" :mod="shown(mod)" :sprite-for="icon" />
                  <button v-if="shown(mod).hidden" type="button" class="hidden-mod" @click.stop="open" @contextmenu.prevent.stop="open">Скрытое свойство: открыть</button>
                  <ModTerm v-else :class="{ peeked: mod.hidden }" :en="modText(item, shown(mod)) + (mod.forge === 'Upgrading Forgemark' ? ' · Upgrading Forgemark' : '')" :ru="modText(item, shown(mod), shown(mod).ru ?? shown(mod).text) + (mod.forge === 'Upgrading Forgemark' ? ' · Повышающая метка' : '')" />
                </li>
              </TransitionGroup>
              <button v-if="item.mods.some(mod => mod.forge)" type="button" class="hidden-mod bench-button" @click.stop="use(bench)">Перековать у кузнеца</button>
              <p v-if="item.flavour" class="flavour">{{ item.flavour }}</p>
              </div>
              <ItemSockets part="row" :data="data" :item="item" :held="held" :sprite-for="icon" @put="(name, socket, keep) => use(name, keep, socket)" />
            </article>
            <article v-else class="item empty-item" data-empty-item aria-label="Предмет не выбран">
              <div class="empty-content"><PackageOpen :size="42" aria-hidden="true" /><h2>Рабочая карточка пуста</h2><p>Выбери базу, вставь вещь или открой пресет, чтобы начать крафт.</p><button type="button" @click="basePicker?.show()">Выбрать базу</button></div>
            </article>
            <CraftResult v-if="!empty && (!hiddenMod?.options || lost)" :message="message" :ok="ok" :lost="lost" :outcome="outcome" :sprite-for="icon" @trash="start(preset)" />
            <NextOdds v-if="!empty && !hiddenMod && (ok || !message)" :data="data" :item="item" :held="held" :omens="omens" />
          </div>

          <LineMenu ref="lines" :add-blocked="manualBlocked" @remove="removeLine" @add="manualPicker?.show()" />
          <ManualAffixPicker v-if="!empty" ref="manual-picker" :data="data" :item="item" :blocked="manualBlocked" @add="addLine" @release="release" />
          <AbyssReveal v-if="!empty && hiddenMod?.options && !lost" :anchor="card" :undo-anchor="undoButton" :can-undo="Boolean(past.length)" :data="data" :item="item" :options="hiddenMod.options" :echo="omens.includes('Omen of Abyssal Echoes') && !hiddenMod?.rerolled" @take="take" @again="open" @look="item = lookAgain(data, item)" @back="undo" @peek="peeked = $event" />

          <div class="strip" :class="{ guided: preset }">
            <StepRibbon v-if="preset" :steps="preset.steps" :at="at" :lost="Boolean(lost)" :sprite-for="icon" />
            <BasePicker v-else ref="base-picker" :level="level" :bases="data.bases" :current="empty ? undefined : bases[baseIndex] ?? bases[0]!" @update:level="setLevel" @pick="pickBase" />
          </div>

          <div class="actions">
            <button ref="undo-button" type="button" :class="{ 'reveal-placeholder': !empty && hiddenMod?.options && !lost }" :disabled="empty || !past.length" title="Отменить последнее действие" @click="undo"><Undo2 :size="17" /> Шаг назад</button>
            <button type="button" :disabled="empty" :class="{ primary: lost }" title="Выбросить и начать с новой базы" @click="start(preset)"><Trash2 :size="17" /> Выбросить</button>
            <button type="button" class="delete-item" :disabled="empty" title="Удалить предмет и очистить карточку" aria-label="Удалить предмет" @click="deleteItem"><X :size="18" aria-hidden="true" /></button>
            <span v-if="!empty" class="cost">≈ <Money unit="Divine">{{ amount(materials) }}</Money><template v-if="price"> + база <Money unit="Divine">{{ amount(price) }}</Money></template><small v-if="attempts > 1">всего <Money unit="Divine">{{ amount(allAttempts(burned, materials, price, attempts)) }}</Money></small><small v-if="attempts > 1">попыток {{ attempts }}</small></span>
          </div>
          <CraftHistory v-if="!empty" v-model:price="basePrice" class="below" :log="log" :bill="{ total: spentTotal, rows, date: priceDate, link: baseLink }" :source="preset?.source" :note="preset?.note" :roomy="roomy" :sprite-for="icon" />
        </div>

        <CurrencyBoard v-if="!empty" v-model:tab="tab" v-model:socket="socket" v-model:query="query" class="stash" :part="roomy ? 'main' : undefined" :marks="marksOf(data, item, held)" :shelves="tabs" :extra="bones" :cls="item.base.cls" :roomy="roomy" :held="held" :wanted="wanted" :sprite-for="icon"
          @take="select" @use="use" @hover="hovered = $event" />

        <div v-if="!empty" class="wing">
          <ResourcePanel class="resources" :omens="omens" :wanted="wanted" :fires="fires" :fired="fired" :held="held" :bones="bones" :unique="item.rarity === 'unique'" :cls="item.base.cls" :sprite-for="icon"
            @refuse="reason => { release(); ok = false; message = reason }" @take="select" @use="use" @hover="hovered = $event" />
          <CurrencyBoard v-if="roomy" v-model:tab="tab" v-model:socket="socket" v-model:query="query" class="sockets" part="sockets" :shelves="tabs" :extra="bones" :cls="item.base.cls" roomy :held="held" :wanted="wanted" :sprite-for="icon"
            @take="select" @use="use" @hover="hovered = $event" />
        </div>

      </div>
    </div>
    <Transition name="dock">
      <aside v-if="held" class="selection-dock" aria-label="Выбранная валюта">
        <img v-if="icon(held)" :src="icon(held)" alt="">
        <Gem v-else :size="22" />
        <span>{{ held }}</span>
        <button type="button" title="К предмету" aria-label="К предмету" @click="card?.scrollIntoView({ block: 'center' })"><ArrowUp :size="20" /></button>
        <button type="button" title="Отмена" aria-label="Отмена" @click="release"><X :size="19" /></button>
      </aside>
    </Transition>
    <div v-if="held && pointer" class="hand" :style="{ transform: `translate(${pointer.x + 12}px, ${pointer.y + 12}px)` }" aria-hidden="true">
      <img v-if="icon(held)" :src="icon(held)" alt=""><span v-else>{{ held }}</span>
      <small>Shift: кидать подряд</small>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Market } from '#market/snapshot.ts';
import type { Base, Item, Preset } from './sim/index.ts';
import type { Snapshot } from './craft-session.ts';

import { useAbyssPeek } from './abyss-peek.ts';
import { ArrowLeft, ArrowUp, Gem, Hammer, PackageOpen, Trash2, Undo2, X } from 'lucide-vue-next';
import { computed, ref, shallowRef, watch, useTemplateRef } from 'vue';
import { RouterLink } from 'vue-router';
import { apply, bench, blockedCurrency, brick, choose, craftData as data, craftPresets as presets, craftVersion, guidedRefusal, implicitText, lookAgain, maxQuality, modText, newItem, presetItem, reveal, targetMatches } from './sim/index.ts';
import { blueprint } from './blueprint.ts';
import { marksOf, takesLine, useVialPick } from './vial-pick.ts';
import { purchaseLink } from '#features/farm/purchase-link.ts';
import { useCraftShelf } from './craft-shelf.ts';
import { useCardFit } from './card-fit.ts';
import { usePastedItem } from './pasted-item.ts';
import { useOmenFeedback } from './omen-feedback.ts';
import { keepPictures, useCursorHold, usePointer } from './cursor-hold.ts';
import { useLineMenu } from './line-menu.ts';
import { useCraftBill } from './craft-bill.ts';
import { allAttempts, amount } from '#market/cost.ts';
import { lineKey, modIdentity, useCraftFeedback } from './craft-feedback.ts';
import { useGear } from './gear-state.ts';
import { keepCraft, readCraft } from './craft-session.ts';
import { itemFrameStates } from './item-frame.ts';
import { useCraftBurst } from './craft-burst.ts';
import { captureCraft, clearCraftCard } from './craft-clear.ts';

import AbyssReveal from './AbyssReveal.vue';
import ModTerm from '#shared/components/ModTerm.vue';
import Money from '#shared/components/Money.vue';
import BasePicker from './BasePicker.vue';
import NextOdds from './NextOdds.vue';
import PasteItem from './PasteItem.vue';
import PresetPicker from './PresetPicker.vue';
import CraftResult from './CraftResult.vue';
import ModTier from './ModTier.vue';
import LineMenu from './LineMenu.vue';
import ManualAffixPicker from './ManualAffixPicker.vue';
import LeaderLines from './LeaderLines.vue';
import ItemSockets from './ItemSockets.vue';
import ItemStats from './ItemStats.vue';
import CraftStateBurst from './CraftStateBurst.vue';
import FractureStrike from './FractureStrike.vue';
import ItemStateFrame from './ItemStateFrame.vue';
import GearToggles from './GearToggles.vue';
import CraftHistory from './CraftHistory.vue';
import CurrencyBoard from './CurrencyBoard.vue';
import ResourcePanel from './ResourcePanel.vue';
import StepRibbon from './StepRibbon.vue';

const baseUrl = import.meta.env.BASE_URL;
const rarityNames = { normal: 'Обычный', magic: 'Магический', rare: 'Редкий', unique: 'Уникальный' };
const props = defineProps<{ market: Market | undefined, spriteFor: (name: string) => string | undefined }>();
const emit = defineEmits<{ back: [] }>();
// The date of the data itself, not of the site build: an old base must look old.
const dataDate = new Date(craftVersion.date).toLocaleDateString('ru-RU');
const pickPreset = (entry: Preset) => (imported.value = undefined, start(entry));

const stored = readCraft();
const saved = stored?.preset === undefined || presets.some(entry => entry.id === stored.preset) ? stored : undefined;
const empty = ref(saved?.empty ?? false);
const basePicker = useTemplateRef<InstanceType<typeof BasePicker>>('base-picker');
const cls = ref(saved?.cls ?? 'Ring');
const bases = computed(() => data.bases.filter(base => base.cls === cls.value));
const baseIndex = ref(saved?.baseIndex ?? Math.max(0, bases.value.findIndex(base => base.name === 'Breach Ring')));
const level = ref(saved?.level ?? 82);

const preset = ref<Preset | undefined>(presets.find(entry => entry.id === saved?.preset));
const at = ref(saved?.at ?? 0);
const { exceptional, fullQuality, dress, skipReady, onMark } = useGear(saved);
const item = shallowRef<Item>(saved?.item ?? dress(newItem(bases.value[baseIndex.value]!, level.value)));
const frameStates = computed(() => itemFrameStates(item.value));
const { burst, clearBurst, playBurst } = useCraftBurst();
const held = ref(empty.value ? '' : saved?.held ?? '');
const omens = ref<string[]>(empty.value ? [] : saved?.omens ?? []);
const spent = ref<Record<string, number>>(saved?.spent ?? {});
const { totalWith, spentTotal, rows, materials, priceDate } = useCraftBill(() => props.market, spent);
const message = ref(saved?.message ?? '');
const ok = ref(saved?.ok ?? true);
const { marked, strike, clear, changed } = useCraftFeedback();

const past = shallowRef<Snapshot[]>(saved?.past ?? []);
function remember(): void {
  past.value = [...past.value, { item: item.value, at: at.value, omens: [...omens.value], spent: { ...spent.value }, log: log.value, attempts: attempts.value, burned: burned.value }];
}
function undo(): void {
  clearBurst();
  forget();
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
  burned.value = last.burned ?? 0;
  message.value = '';
  ok.value = true;
  follow();
  clear();
}

const skip = () => skipReady(item.value, preset.value?.steps ?? [], at);
onMark(item, () => (skip(), follow()));

function fresh(): void {
  clearFeedback();
  const base = preset.value ? data.bases.find(entry => entry.name === preset.value!.base)! : bases.value[baseIndex.value] ?? bases.value[0]!;
  // A pasted item comes back as it was, so the same step can be tried again.
  item.value = dress(preset.value ? presetItem(data, base, preset.value) : imported.value ?? newItem(base, Math.min(100, Math.max(1, level.value || 1))));
  at.value = 0;
  skip();
  omens.value = [];
  message.value = '';
  ok.value = true;
}
function start(next: Preset | undefined): void {
  if (!empty.value && preset.value?.id === next?.id) {
    // A thrown away item can be taken back too, with its bill.
    remember();
    // The new item starts at zero; what the thrown ones cost stays in the small total.
    if (spentTotal.value) {
      attempts.value++;
      burned.value += log.value.at(-1)?.total ?? 0;
    }
  } else {
    attempts.value = 1;
    burned.value = 0;
    past.value = [];
  }

  spent.value = {};
  log.value = [];
  preset.value = next;
  empty.value = false;
  fresh();
  follow();
  clear();
}
const { imported, load, setLevel } = usePastedItem(saved?.imported, { exceptional, fullQuality, cls, baseIndex, level, bases, restart: () => {
  start(undefined);
  past.value = [];
  attempts.value = 1;
  burned.value = 0;
} });
function pickBase(base: Base): void {
  const wasEmpty = empty.value;
  imported.value = undefined;
  const same = cls.value === base.cls && bases.value[baseIndex.value] === base;
  cls.value = base.cls;
  baseIndex.value = bases.value.indexOf(base);
  empty.value = false;
  if (wasEmpty && same)
    fresh();
}
watch([cls, baseIndex, level], () => {
  if (empty.value)
    return;

  past.value = [];
  fresh();
});

const { tabs, bones, tab, socket, query, roomy, icon, select, release, followShelf } = useCraftShelf(data, item, held, omens, saved, name => props.spriteFor(name), () => { if (ok.value === false) message.value = ''; });
const follow = () => followShelf(step.value?.use);
// A craft saved by an older build has a base without a picture, so it is looked up by name.
const card = useTemplateRef<HTMLElement>('card');
const words = useTemplateRef<HTMLElement>('words');
useCardFit(card, words);
const art = computed(() => item.value.base.art ?? data.bases.find(base => base.name === item.value.base.name)?.art);
const ordered = computed(() => [...item.value.mods].sort((a, b) => a.affix.localeCompare(b.affix) || Number(b.fractured ?? false) - Number(a.fractured ?? false)));
const step = computed(() => preset.value?.steps[at.value]);
const wanted = computed(() => step.value === undefined ? [] : [step.value.use, ...step.value.omens ?? []]);
const lost = computed(() => preset.value === undefined ? undefined : brick(data, item.value, preset.value, at.value));
const { pointer, track } = usePointer();
function spend(names: string[], got?: string): void {
  for (const name of names) {
    spent.value[name] = (spent.value[name] ?? 0) + 1;
    log.value = [...log.value, { name, total: totalWith(log.value.at(-1)?.total, name), ...name === names[0] && got ? { got } : {} }];
  }
}
// Every thing used on this item, with the running bill.
const log = shallowRef<{ name: string, total: number, got?: string }[]>(saved?.log ?? []);
function advance(used: string): void {
  const current = step.value;
  const unfinished = current?.until === 'quality' && item.value.quality < maxQuality(item.value);
  if (current?.use !== used || unfinished)
    return;

  at.value++;
  skip();
  follow();
}

const { hovered, fires, fired, outcome, forget, thrown } = useOmenFeedback(data, item, omens, () => held.value || (step.value?.use ?? ''));

const afterThrow = useCursorHold(held);

function use(name: string, keep = false, socket?: number): void {
  if (empty.value || name === '' || blockedCurrency(item.value, name))
    return;

  if (lost.value !== undefined) {
    ok.value = false;
    message.value = 'Брик: выброси вещь или сделай шаг назад.';

    return;
  }

  // A guided step may also require a particular modifier row, not only a currency.
  const refusal = guidedRefusal(item.value, step.value, name, omens.value, socket);
  if (refusal !== undefined) {
    ok.value = false;
    message.value = refusal;

    return;
  }

  const result = apply(data, item.value, name, omens.value, undefined, socket);
  forget();
  ok.value = result.ok;
  message.value = result.message;
  if (!result.ok) {
    release();

    return;
  }

  remember();
  changed(item.value, result.item, name);
  thrown(name, result.used, result.item);
  const known = new Set(item.value.mods.map(mod => lineKey(item.value, mod)));
  const added = result.item.mods.map(mod => lineKey(result.item, mod)).filter(line => !known.has(line));
  playBurst(item.value, result.item);
  item.value = result.item;
  spend([name, ...result.used], name === 'Orb of Annulment' ? result.message : added.join(', ').replace('hidden', 'скрытое свойство') || result.message);
  afterThrow(keep);
  advance(name);
}

const pickSuffix = useVialPick(held, item, use);
const { lines, lineMenu, removeLine, manualPicker, manualBlocked, addLine } = useLineMenu({ data, guided: () => Boolean(step.value), held, item, log, message, ok, remember: () => (forget(), remember()) });
function drop(event: DragEvent): void {
  const name = event.dataTransfer?.getData('text/plain') ?? '';
  if (!name.startsWith('Omen'))
    use(name);
}

const hiddenMod = computed(() => item.value.mods.find(mod => mod.hidden));
const undoButton = useTemplateRef<HTMLButtonElement>('undo-button');
const { peeked, shown } = useAbyssPeek();
function open(): void {
  if (lost.value !== undefined)
    return;

  const result = reveal(data, item.value, omens.value);
  forget();
  ok.value = result.ok;
  message.value = result.message;
  if (!result.ok)
    return;

  remember();
  changed(item.value, result.item);
  omens.value = omens.value.filter(omen => !result.used.includes(omen));
  item.value = result.item;
  spend(result.used);
}
function take(index: number): void {
  peeked.value = undefined;
  forget();
  remember();
  const chosen = choose(item.value, index);
  changed(item.value, chosen);
  message.value = hiddenMod.value?.markReplacement ? 'Свойство открыто (приблизительная модель).' : 'Свойство открыто.';
  item.value = chosen;
  ok.value = true;
  advance('reveal');
}

const attempts = ref(saved?.attempts ?? 1);
const burned = ref(saved?.burned ?? 0);
const basePrice = ref<number | undefined>(saved?.basePrice);
function clearFeedback(): void {
  clearBurst();
  forget();
  clear();
  release();
  peeked.value = undefined;
}
const craftState = { empty, item, level, imported, preset, at, past, spent, log, omens, attempts, burned, basePrice, message, ok, clear: clearFeedback };
const deleteItem = () => clearCraftCard(craftState);
keepCraft(() => captureCraft(craftState, { cls, baseIndex, exceptional, fullQuality, held, tab, socket, query }));
const price = computed(() => Number(basePrice.value) || 0);
const baseLink = computed(() => purchaseLink({ label: item.value.base.name, type: item.value.base.name, price: '' }));
</script>

<style scoped>
.emulator { grid-area: 2 / 2 / 3 / -1; overflow: auto; scrollbar-width: thin; min-width: 0; min-height: 0; container-type: inline-size; color: var(--text); background: var(--well); font-size: 14px; line-height: 1.5; }
.inner { max-width: 1320px; margin: 0 auto; padding: 14px clamp(16px, 2cqw, 32px) 64px; }
h1 { margin: 0 8px 0 0; font-size: 22px; }
#app .modes.page-head { display: grid; grid-template-columns: minmax(0, 10fr) minmax(0, 8fr) 190px; gap: 14px; align-items: center; margin: 0; }
#app .modes.page-head.roomy { grid-template-columns: minmax(0, 1fr) clamp(390px, 30cqw, 470px) minmax(0, 1fr); }
.mode-group, .item-tools, .base-tools { min-width: 0; display: flex; align-items: center; gap: 6px; }
.mode-group { flex-wrap: wrap; }
.item-tools { justify-content: center; flex-wrap: wrap; }
.base-tools { justify-content: flex-end; flex-wrap: wrap; }
#app .modes h1 { margin: 0; font-size: 22px; }
.modes .free-mode[aria-pressed=true], .modes :deep(.preset-trigger[aria-pressed=true]) { background: transparent; }
.modes .free-mode, .modes :deep(.preset-trigger) { font-size: 12px; padding-inline: 7px; min-height: 32px; }
.item-tools :deep(button.open) { order: -1; justify-content: center; padding: 8px 14px; min-height: 40px; font-weight: 700; background: var(--accent-wash); color: var(--text); border-color: var(--accent); }
.item-tools :deep(.lab-entry) { font-size: 12px; padding: 5px 8px; color: var(--muted); border-color: var(--stroke); background: transparent; }
.base-tools :deep(.gear) { margin: 0; padding: 0; border: 0; min-width: 0; }
.base-tools :deep(.gear button) { padding: 3px 5px; height: 30px; gap: 4px; font-size: 11px; border-width: 1px; box-shadow: none; background: transparent; }
.base-tools :deep(.gear button img) { width: 18px; height: 18px; }
.base-tools :deep(.gear small) { display: none; }
.base-tools :deep(.gear .switch) { width: 18px; height: 12px; }
.base-tools :deep(.gear .switch::before) { width: 8px; }
.base-tools :deep(.gear button[aria-pressed=true] .switch::before) { transform: translateX(6px); }
.base-tools .craft-version { font-size: 10px; margin: 0; flex: 1; text-align: right; }
.base-tools .back { width: 30px; height: 30px; }
@container (min-width: 941px) {
  .modes:not(.roomy) .base-tools { min-height: 66px; }
  .modes:not(.roomy) .base-tools :deep(.gear img) { display: none; }
}
@container (min-width: 761px) and (max-width: 940px) {
  #app .modes.page-head { grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 8px 14px; }
  .item-tools { grid-area: 1 / 1; }
  .mode-group { grid-area: 1 / 2; }
  .base-tools { grid-column: 1 / -1; min-height: 30px; }
}
a { color: var(--text); text-underline-offset: 3px; }
button, select, input { font: inherit; color: inherit; }
button { cursor: pointer; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); padding: 6px 12px; }
button[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-wash); }
select, input { min-width: 0; padding: 7px 10px; border: 1px solid var(--stroke); border-radius: 12px; background: var(--card); }
.back { display: grid; place-items: center; flex: none; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 999px; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.item :deep(.mod-term) { text-decoration: none; }
.item :deep(.mod-term:is(:hover, :focus-visible)) { text-decoration: underline dotted; }
.cost small { display: block; font-size: 11px; }
.cost { margin-left: auto; line-height: 1.15; overflow: hidden; color: var(--muted); white-space: nowrap; }
.modes { position: relative; flex-wrap: nowrap; align-items: center; }
.modes > button { flex: none; white-space: nowrap; }
.modes :deep(.picker) { min-width: 0; }
.note { color: var(--muted); font-size: 12.5px; }
@container (max-width: 760px) { .modes { flex-wrap: wrap; } }
.craft-version { min-width: 0; margin: 0 20px 0 auto; overflow: hidden; color: var(--muted); font-size: 12px; white-space: nowrap; text-overflow: ellipsis; }
.bench { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 9fr) 210px; gap: 14px; margin-top: 12px; align-items: start; }
/* Clicking fast must not select the words on the card, the currency or the steps. */
.bench { -webkit-user-select: none; user-select: none; }
/* The same height with a recipe and without, so the buttons under it stay put. */
.strip { height: 52px; margin-top: 10px; }
.strip.guided { height: 113px; }
.item {
  --rim: #b59261;
  --shade: transparent;
  box-sizing: border-box;
  height: max(366px, min(440px, 100dvh - 440px));
  overflow: hidden;
  padding: 9px 14px 48px;
  border: 1px solid var(--rim);
  border-radius: 14px;
  background: linear-gradient(var(--shade), var(--shade)), #060918 url('../../assets/forge.webp') center bottom / 100% 100% no-repeat;
  box-shadow: inset 0 0 0 3px #080a16, inset 0 0 0 4px color-mix(in srgb, var(--rim) 50%, transparent), 0 6px 24px #0004;
  text-align: center;
  text-shadow: 0 1px 3px #000;
  cursor: pointer;
}
.item:has(li, .enchant, .corrupted, .implicit ~ .implicit) { --shade: #060916cf; }
/* The base itself in a soft halo of its rarity, behind the words; it steps back once there is much to read.
   The anvil of the card's background is left for a base without a picture. */
.item { position: relative; isolation: isolate; --halo: #cfd6e6; }
.item.magic { --halo: #6f7bff; }
.item.rare { --halo: #f0cf55; }
.item.unique { --halo: #e07a35; }
.item:has(.corrupted) { --halo: #e0453f; }
.item:has(.art) { background: linear-gradient(180deg, color-mix(in srgb, var(--halo) 10%, var(--canvas)), transparent 32%), var(--well); }
.halo { position: absolute; z-index: -1; top: 53%; left: 50%; width: 270px; height: 270px; transform: translate(-50%, -50%); pointer-events: none; }
.halo::before, .halo::after { content: ''; position: absolute; inset: 0; border-radius: 50%; }
.halo::before { background: radial-gradient(circle, color-mix(in srgb, var(--halo) 34%, transparent), color-mix(in srgb, var(--halo) 14%, transparent) 42%, transparent 68%); animation: breathe 5s ease-in-out infinite; }
.halo::after { inset: 34px; border: 1px solid color-mix(in srgb, var(--halo) 18%, transparent); box-shadow: 0 0 0 14px color-mix(in srgb, var(--halo) 3%, transparent); }
.art { position: absolute; top: 50%; left: 50%; z-index: 1; max-width: 190px; max-height: 210px; min-width: 96px; object-fit: contain; transform: translate(-50%, -50%); filter: brightness(1.3) drop-shadow(0 6px 12px #000c); }
.item:has(li, .enchant, .implicit ~ .implicit) .art { opacity: .4; }
.item:has(li, .enchant, .implicit ~ .implicit) .halo { opacity: .55; }
@keyframes breathe { 50% { opacity: .75; transform: scale(1.03); } }
@media (prefers-reduced-motion: reduce) {
  .halo::before { animation: none; }
}
.item.magic { --rim: #8888ff; }
.item.rare { --rim: #e6d36a; }
.item.unique { --rim: #af6025; }
/* The card does not change under the mouse: no hover, and a click never focuses it (nor does Shift after one).
   The thin outline is for the keyboard only. */
.item:focus { outline: none; }
.item:focus-visible { outline: 1px solid var(--accent); outline-offset: 2px; }
/* Override the blueprint rarity frame as well, but preserve rarity on the name. */
.item[data-item-state="sanctified"] { --seal-ink: #ffdc9b; }
.item[data-item-state="corrupted"] { --seal-ink: #ed6e78; }
.item[data-item-state="mirrored"] { --seal-ink: #9de8ff; }
.item[data-item-state="destroyed"] { --seal-ink: #c4adb4; }
#app .emulator .item[data-item-state] { --halo: var(--seal-ink); --rim: var(--seal-ink); border-color: var(--seal-ink); box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--seal-ink) 64%, #090d18), inset 0 0 0 4px #090d18, inset 0 0 0 5px color-mix(in srgb, var(--seal-ink) 50%, transparent), inset 0 0 26px color-mix(in srgb, var(--seal-ink) 13%, transparent); }
/* The travelling holy/destroyed light paints its own frame. Corruption and
   glass impact need an immediate permanent rim around their spreading effects. */
@media (prefers-reduced-motion: no-preference) {
  #app .emulator .item[data-item-state]:has(.craft-burst[data-craft-burst="sanctified"], .craft-burst[data-craft-burst="destroyed"]) { --halo: #758398; --rim: #758398; border-color: #758398; box-shadow: inset 0 0 0 3px #090d18, inset 0 0 0 4px #75839870; }
  .item:has(.craft-burst[data-craft-burst="sanctified"], .craft-burst[data-craft-burst="destroyed"]) :deep(.edge-art) { animation: paint-seal 1.06s cubic-bezier(.25,.11,.25,1) both; }
  .item:has(.craft-burst[data-craft-burst="sanctified"]) :deep(.edge-art) { animation-duration: .84s; }
  .item:has(.craft-burst[data-craft-burst="corrupted"]) :deep(.edge-art) { animation: infect-seal .12s ease-out both; }
  .item:has(.craft-burst[data-craft-burst="mirrored"]) :deep(.edge-art) { animation: shatter-seal .12s ease-out both; }
}
@keyframes infect-seal { from { opacity: .8; } to { opacity: 1; } }
@keyframes shatter-seal { from { opacity: .8; } to { opacity: 1; } }
@keyframes paint-seal {
  0% { clip-path: polygon(0 0,0 0,0 0,0 0,0 0); }
  50% { clip-path: polygon(0 0,100% 0,100% 0,0 100%,0 100%); }
  100% { clip-path: polygon(0 0,100% 0,100% 100%,100% 100%,0 100%); }
}
.item.gone .art { filter: grayscale(.9); }
.item.gone .rarity { text-decoration: line-through; }
.rarity { color: #fff; }
.item.magic .rarity { color: #8888ff; }
.item.rare .rarity { color: #e6d36a; }
.item.unique .rarity { color: #af6025; }
.item h2 { margin: 0; font-size: 20px; color: #ffe1ac; }
.item .named { margin: 0; font-size: 20px; font-weight: 700; color: #e07a35; }
.item.unique li { color: #a9b4ff; }
.item li.vaal.vaal { color: #ff6b6b; }
.item .flavour { display: none; }
.item.magic h2 { color: #8888ff; }
.item.rare h2 { color: #e6d36a; }
.item.unique h2 { color: #af6025; }
.item p { margin: 2px 0; }
.words { display: flow-root; }
.card-meta { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 4px; margin: 0 0 4px; min-width: 0; text-shadow: none; }
.card-meta .rarity { font-size: 10.5px; line-height: 1.25; font-weight: 650; }
.card-meta .stamp, #app .blueprint .item .card-meta .stamp { display: flex; align-items: center; gap: 3px; position: static; min-width: 0; padding: 2px 5px; border: 1px solid var(--stroke); color: var(--quiet); font: 10px/1.3 ui-monospace, Menlo, monospace; letter-spacing: 0; white-space: nowrap; pointer-events: auto; }
.card-meta .stamp.left { justify-self: start; }
.card-meta .stamp.right { justify-self: end; }
.card-meta .stamp abbr { text-decoration: none; }
.card-meta .stamp img { width: 15px; height: 15px; object-fit: contain; }
.catalyst-name { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.item h2, .item .named { overflow-wrap: anywhere; line-height: 1.2; }
.implicit { padding-bottom: 6px; border-bottom: 1px solid transparent; border-image: linear-gradient(90deg, transparent, #c99d6099, transparent) 1; color: #c6ceff; }
.item ul { position: relative; margin: 8px 0 0; padding: 0; list-style: none; }
/* The mark has a column of its own, as wide as its ranges: words and numbers never overlap. */
.item li { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 8px; align-items: center; padding: 5px 4px; text-align: left; border-top: 1px solid color-mix(in srgb, var(--stroke) 70%, transparent); color: #a9b4ff; white-space: pre-line; }
.item li > * { grid-area: 1 / 1; }
.item li > .affix { grid-area: 1 / 2; min-width: 96px; }
.item li, .item.socketed li { font-size: 13.5px; line-height: 1.35; }
.item[data-tight] li { padding-block: 2px; }
.item[data-tight] :is(ul, p) { margin-block: 1px 0; }
/* With something in hand nothing pops up over the card: the words let the mouse through to their line. */
.item.holding .words :deep(:is(span, b, small, img)) { pointer-events: none; }
/* The bench stands at the foot of the card, far from the last line. */
.item .bench-button { position: absolute; bottom: 48px; left: 50%; transform: translateX(-50%); white-space: nowrap; }
.item.socketed .bench-button { bottom: 92px; }
.item:has(.bench-button) { padding-bottom: 88px; }
.item.socketed:has(.bench-button) { padding-bottom: 134px; }
.item li.fractured { color: #c9b98b; }
.item li.desecrated { color: #8fe08f; }
.item li.crafted:not(.fractured) { color: #b4d8ff; }
.item li.blood { color: #ff8a98; }
.item li.forge { color: #ffb070; }
.item li.target:hover { background: #ff5a6e26; }
.hidden-mod { border-color: #4c8a4c; color: #8fe08f; }
.enchant { color: #b4b4ff; }
.corrupted { color: #e05a5a; font-weight: 700; }
/* Room for the row of sockets and the line above it. */
.item.socketed { padding-bottom: 104px; }
.stage:has(.item.socketed) :deep(:is(.result, .odds)) { bottom: 58px; }
.item.socketed ul { margin: 8px 0 0; }
.actions { display: flex; height: 46px; margin-top: 8px; justify-content: flex-start; align-items: center; gap: 10px; }
.actions .reveal-placeholder { visibility: hidden; }
.actions button.primary { border-color: #e8956a; color: #e8956a; }
.actions button:disabled { opacity: .4; cursor: default; }
.actions button { flex: none; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; }
.below { margin-top: 6px; }
/* A large window: everything at once by the height of the window, nothing under the fold. */
#app .emulator .inner:has(.roomy) { display: flex; flex-direction: column; height: 100%; box-sizing: border-box; padding-block: 14px; }
.roomy .resources, .roomy .stash, .roomy .sockets { background: var(--panel); border: 1px solid var(--stroke); border-radius: 16px; padding: 12px; }
/* The card stands in the middle, what is thrown most lies on both sides of it. */
.bench.roomy { grid-template-columns: minmax(0, 1fr) clamp(390px, 30cqw, 470px) minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); flex: 1; min-height: 0; }
.roomy .side { grid-area: 1 / 2; min-width: 0; }
.wing { display: contents; }
.roomy .wing { display: flex; grid-area: 1 / 3 / 3 / 4; flex-direction: column; align-self: stretch; gap: 14px; min-height: 0; }
.roomy .item { height: clamp(370px, 100dvh - 462px, 520px); }
.roomy .item ul { font-size: 14px; line-height: 1.4; }
.roomy .item li { padding-block: clamp(4px, 3dvh - 20px, 8px); }
.roomy .actions { margin-top: 5px; }
.item :deep(.runed) { line-height: 1.45; font-size: 12.5px; }
.item :deep(.stats) { margin-block: 6px; }
.item :deep(.affix) { font-variant-numeric: tabular-nums; }
.actions button:hover:not(:disabled), .modes > button:hover, .modes :deep(.preset-trigger:hover) { background: var(--panel-raised); }
.actions button:nth-child(2):hover { color: var(--loss); }
@container (min-width: 941px) {
  .bench:not(.roomy) { grid-template-columns: minmax(0, 10fr) minmax(0, 8fr) 190px; }
  .bench:not(.roomy) .side { grid-area: 1 / 2; }
  .bench:not(.roomy) .stash { grid-area: 1 / 1; }
  .bench:not(.roomy) .resources { grid-area: 1 / 3; }
  .bench:not(.roomy) .item li { padding-block: 3px; }
}
@media (max-height: 725px) {
  #app .emulator .inner { padding-block: 10px; }
  .bench { margin-top: 8px; }
}
.roomy .cost { color: var(--gold); font-size: 16px; font-weight: 700; }
.roomy .cost small { color: var(--muted); font-weight: 500; }
@media (max-height: 760px) { .strip.guided { height: 94px; } }
.roomy .stash { grid-area: 1 / 1 / 3 / 2; align-self: stretch; }
.roomy .sockets { flex: 1; min-height: 0; }
/* Every block has a fixed height: nothing on the screen moves or resizes while crafting. */
.stage { position: relative; background: none; border-color: transparent; overflow: visible; }
.hand { position: fixed; top: 0; left: 0; z-index: 30; pointer-events: none; }
.hand img { width: 40px; height: 40px; object-fit: contain; filter: drop-shadow(0 2px 6px #000a); }
.hand small { display: block; width: max-content; margin-top: 2px; padding: 2px 8px; border: 1px solid var(--accent); border-radius: 8px; background: var(--panel); color: var(--text); font-size: 11.5px; }
.hand span { padding: 3px 8px; border: 1px solid var(--accent); border-radius: 8px; background: var(--panel); font-size: 12px; white-space: nowrap; }
/* Quiet answers only: no flashes, nothing scales or shakes. */
.item li { transition: color .9s; }
.item li.changed.changed { color: var(--gold); transition-duration: .2s; }
@media (prefers-reduced-motion: reduce) {
  .item li { transition: none; }
}
@container (max-width: 940px) {
  .bench { grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); }
  .resources { grid-column: 1 / -1; }
}
@container (max-width: 760px) { .bench { grid-template-columns: minmax(0, 1fr); } .bench > * { grid-column: 1; } }
@media (max-width: 800px) { .emulator { grid-area: 2 / 1; } }
.peeked { color: #8fe08f; text-decoration: underline dashed; text-underline-offset: 3px; }
/* Nothing may move when a tab is switched: the room for a scrollbar is always kept, and the side
   columns take the height of the window whatever they hold, scrolling inside. */
.emulator { scrollbar-gutter: stable; }
.roomy .stash, .roomy .wing { contain: size; }
/* One line at the foot of the card at a time: the hint about what is in hand stands for the last
   message, and nothing hanging by the cursor covers it. */
.stage:has(.odds) :deep(.result:not(.lost):not(.bad)) { visibility: hidden; }
.emulator:has(.stage:hover) .hand small { display: none; }
.free-mode { display: inline-flex; align-items: center; gap: 6px; }

.selection-dock { display: none; }
@container (max-width: 760px) {
  #app .modes.page-head { grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .mode-group { justify-content: flex-start; flex-wrap: nowrap; gap: 5px; }
  .mode-group h1 { margin-right: auto !important; }
  .mode-group :deep(.picker) { flex: none; }
  .item-tools { justify-content: flex-start; flex-wrap: nowrap; }
  .item-tools :deep(button.open) { flex: 1; min-width: 0; min-height: 44px; padding-inline: 5px; font-size: 13px; }
  .item-tools :deep(.lab-entry) { flex: none; padding-inline: 6px; min-height: 44px; font-size: 11px; }
  .base-tools { justify-content: space-between; flex-wrap: nowrap; gap: 4px; min-height: 44px; }
  .base-tools :deep(.gear) { gap: 4px; }
  .base-tools :deep(.gear img) { display: none; }
  .base-tools :deep(.gear button) { min-height: 44px; font-size: 10px; }
  .base-tools .craft-version { margin: 0; overflow: visible; white-space: normal; line-height: 1.2; overflow-wrap: anywhere; }
  .base-tools .back { flex: none; width: 32px; height: 44px; }
  .inner { padding-bottom: 92px; }
  .item { height: 320px; }
  #app .emulator.blueprint .halo { width: 210px; height: 210px; }
  .bench { gap: 10px; margin-top: 8px; }
  .selection-dock { position: fixed; z-index: 24; bottom: max(10px, env(safe-area-inset-bottom)); left: 10px; right: 10px; display: flex; align-items: center; gap: 8px; padding: 8px 10px; background: var(--canvas); border: 1px solid var(--accent); border-radius: 16px; box-shadow: 0 8px 32px #0009; }
  .selection-dock span { flex: 1; font-size: 13px; line-height: 1.25; min-width: 0; overflow-wrap: anywhere; }
  .selection-dock img { width: 32px; height: 32px; object-fit: contain; flex: none; }
  .selection-dock button { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 10px; padding: 0; }
  .dock-enter-active, .dock-leave-active { transition: transform .24s cubic-bezier(.2,.8,.2,1), opacity .2s; }
  .dock-enter-from, .dock-leave-to { transform: translateY(16px) scale(.97); opacity: 0; }
}
@container (max-width: 350px) {
  .mode-group { flex-wrap: wrap; }
  .mode-group h1 { flex: 1 0 100%; }
  .base-tools :deep(.gear button) { font-size: 10px; gap: 2px; padding-inline: 3px; }
}
@media (prefers-reduced-motion: reduce) { .dock-enter-active, .dock-leave-active { transition: none; } }

.actions .delete-item { width: 38px; min-height: 36px; justify-content: center; padding: 5px; color: #f58a93; border-color: #9f3b4b; background: #a4354520; }
.actions .delete-item:hover:not(:disabled) { background: #a4354540; }
.bench.empty-workspace { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto; justify-items: center; }
.bench.empty-workspace .side { grid-area: 1 / 1; width: min(100%, 470px); }
.item.empty-item { display: grid; place-items: center; cursor: default; border-style: dashed; padding: 22px; }
.empty-content { display: grid; justify-items: center; gap: 12px; text-align: center; max-width: 280px; }
.empty-content > svg { color: var(--muted); opacity: .85; }
.empty-content p { color: var(--muted); font-size: 13px; }
.empty-content button { color: var(--accent); border-color: var(--accent); padding: 8px 15px; }
@container (max-width: 760px) {
  .actions { height: auto; min-height: 44px; flex-wrap: wrap; gap: 6px; }
  .actions button { padding-inline: 8px; }
  .actions .delete-item { width: 44px; min-height: 44px; }
}
</style>
<style src="./blueprint.css"></style>
<style src="./motion.css"></style>
