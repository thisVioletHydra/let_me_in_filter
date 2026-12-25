<template>
  <section class="crystals" ref="stages">
    <GuideStages v-model="spending" v-model:client="client" start-label="Атлас" end-label="Храм"
      start="Собрать кристаллы" end="Потратить кристаллы" art="cinematic"
      :title="spending ? '6 кристаллов → 1 вход в храм' : 'От карты до шести зарядов'" />
    <div v-show="!spending">
      <div class="flow">
        <span><MapPinned />Карта</span><ChevronRight />
        <span><RadioTower />Маяки</span><ChevronRight />
        <span class="gems"><span><Gem v-for="i in 6" :key="i" :class="{ lit: validStock >= i }" /></span>{{ Math.min(6, validStock) }} / 6</span>
      </div>
      <div class="counter">
        <span>Укажи свой запас</span>
        <button aria-label="Убрать кристалл" :disabled="validStock === 0" @click="stock = validStock - 1">−</button>
        <b>{{ validStock }}</b>
        <button aria-label="Добавить кристалл" :disabled="validStock === 60" @click="stock = validStock + 1">+</button>
        <strong aria-live="polite">{{ validStock >= 6 ? 'Доступно входов · ' + Math.floor(validStock / 6) : 'Осталось собрать · ' + (6 - validStock) }}</strong>
      </div>
      <h3>Подготовка в убежище</h3>
      <div class="group">
        <details>
          <summary><KeyRound />Первое открытие храма <small>Акт 3</small></summary>
          <p>Найди шесть древних маяков, убей охрану и активируй каждый. После шестого войди в портал в {{ names.ruins }}. Открой точку перемещения и подойди к пульту храма. Плитки для этого задания не нужны.</p>
        </details>
        <div class="row">
          <h4><MapPinned />Выбери карту в {{ names.device }}</h4>
          <div class="paths">
            <button :aria-pressed="city" @click="city = true"><Castle /> Лира Ваал · без покупки</button>
            <button :aria-pressed="!city" @click="city = false"><Layers /> Другая карта · 1 плитка</button>
          </div>
          <p v-if="city">Найди Lira Vaal к северо-востоку от старта Атласа. Нажми на карту в городе. Маяки там уже есть.</p>
          <p v-else>Выбери обычную карту. Чтобы добавить маяки за пределами Лира Ваал, купи одну плитку.</p>
        </div>
        <div v-if="!city" class="row">
          <h4><ShoppingBag />Купить на трейде <small>{{ league }}</small></h4>
          <a class="buy" :href="trade(5)" target="_blank" rel="noopener"><Layers />{{ names.tablet }} · от 5%<TradeMark /></a>
          <p>Для старта хватит 5–6% шанса на второй кристалл. При равной цене выбирай больше оставшихся применений.</p>
        </div>
        <details v-if="!city">
          <summary><Copy />Ручной поиск и копирование <small>{{ client }}</small></summary>
          <p>Вставь название в поиск предмета на сайте торговли PoE 2. Добавь свойство из второй строки и задай минимум 5.</p>
          <CopyTerm label="Название предмета" :text="names.tablet" />
          <CopyTerm label="Свойство на торговом сайте" :text="names.mod" />
          <small v-if="client === 'RU'">В русском поиске «кристала» написано с одной «л». Оставь как есть.</small>
        </details>
      </div>
      <h3>Устройство карт</h3>
      <div class="group">
        <div class="row"><h4><Square />Большая ячейка</h4><ItemText text="Перетащи сюда один путевой камень доступного уровня." /></div>
        <div v-if="!city" class="row"><h4><Layers />Малая ячейка</h4><ItemText :text="`Положи ${names.tablet} рядом с камнем. Остальные ячейки оставь пустыми.`" /></div>
        <details>
          <summary><Info />{{ city ? 'Какой камень выбрать для Атзири?' : 'Как открыть ячейки для плиток?' }}</summary>
          <p>Редкий камень с шестью свойствами открывает три ячейки. Для Атзири подойдёт T15, если ты уверенно проходишь карты этого уровня.</p>
          <CopyTerm label="Камень для поиска" :text="names.stone" />
        </details>
        <div class="row"><h4><DoorOpen />Запуск</h4>Проверь свойства карты. Если персонаж их выдержит, открой карту и войди в портал.</div>
      </div>
      <h3>На карте</h3>
      <div class="group">
        <div class="row"><h4><RadioTower />{{ names.beacon }}</h4>Найди маяк на мини-карте. Убей отмеченных врагов и подойди к маяку вплотную.</div>
        <div class="row"><h4><Gem />{{ names.crystal }}</h4>Проверь счётчик храма. Заряд добавляется сразу. Повтори у каждого маяка.</div>
        <div class="row"><h4><LogOut />Когда выходить</h4>После последнего маяка можешь выйти без полной зачистки. В Лира Ваал заверши карту, если нужны очки дерева Ваал.</div>
        <div class="row">
          <h4><Repeat />Следующий шаг</h4>
          <p v-if="validStock < 6">Если зарядов меньше шести, открой следующую карту с новым камнем. <template v-if="!city">Проверь остаток применений плитки.</template></p>
          <p v-else>Запаса хватает на вход в храм.</p>
          <button class="buy" @click="showTemple"><img draggable="false" :src="base + 'queen.webp'" alt="">К запуску храма <ArrowRight /></button>
        </div>
      </div>
      <h3>Фарм сериями</h3>
      <div class="group">
        <details>
          <summary><Layers />Усиление плиток <small>7–10%</small></summary>
          <p><ItemText text="После первого запуска попробуй редкий путевой камень 15-го уровня с шестью свойствами. Поставь по одной плитке в каждую из трёх ячеек. Для полного комплекта докупи две, если одна уже есть. Проверь суммарный бонус в машине перед запуском." /></p>
          <a class="buy" :href="trade(7)" target="_blank" rel="noopener"><Layers />от 7%<TradeMark /></a> <a class="buy" :href="trade(10)" target="_blank" rel="noopener"><Layers />10%<TradeMark /></a>
          <p>Сравни две серии по пять карт. Цена одного применения равна цене плитки, делённой на число применений при покупке. Для каждой серии раздели стоимость израсходованных применений на число собранных зарядов. Если карты с восемью свойствами проходишь медленно, вернись к шести.</p>
        </details>
        <details>
          <summary><Network />Пассивки Атласа</summary>
          <p>Открой дерево Атласа и вставляй названия по одному в поиск. Первый узел усиливает плитки. Два следующих ищи в ветке Ваал за очки карт Лира Ваал.</p>
          <CopyTerm label="+5% к эффекту явных свойств за каждую плитку" :text="names.power" />
          <CopyTerm label="+1 к уровню храма" :text="names.training" />
          <CopyTerm label="Меньше дестабилизации комнат после запуска" :text="names.stability" />
          <p>Для быстрого сбора пропусти {{ names.military }}. С этим узлом у маяков чаще появляются дополнительные враги. Радиус освещения помогает раньше видеть маяки на мини-карте.</p>
        </details>
        <details>
          <summary><Calculator />Калькулятор карт</summary>
          <p>За вход списывается 6 кристаллов. Если Архитектор и Атзири требуют двух заходов, укажи 2 входа. В запас помещается 60 зарядов, этого хватает на 10 входов.</p>
          <div class="options">
            <label>Входов в храм<input v-model="runs" type="number" min="1" max="10" required></label>
            <label>Уже собрано<input v-model="stock" type="number" min="0" max="60" required></label>
            <label>Кристаллов за карту<input v-model="average" type="number" min="0.1" step="any" required></label>
          </div>
          <output>{{ estimate }}</output>
          <small>Для примера взято 2 кристалла за карту. Подставь среднее по своим картам, включая пустые. Последнюю карту округляем вверх.</small>
        </details>
      </div>
      <a href="https://mobalytics.gg/poe-2/guides/vaal-crystal-farming-temple" target="_blank" rel="noopener">Маршрут Mobalytics ↗</a> ·
      <a href="https://poe2db.tw/us/Tablet" target="_blank" rel="noopener">Свойства скрижалей ↗</a>
    </div>
    <div v-if="spending">
      <p>Через точку перемещения отправляйся в {{ names.ruins }}. На пульте храма проверь уровень зоны, расставь комнаты по схеме ниже и запусти храм.</p>
      <div v-if="rush" class="flow rooms">
        <span><img draggable="false" :src="base + 'architect.webp'" alt="">Архитектор</span><ChevronRight />
        <span><img draggable="false" :src="base + 'access.webp'" alt="">Царская приёмная</span><ChevronRight />
        <span><img draggable="false" :src="base + 'queen.webp'" alt="">Атзири</span>
      </div>
      <div v-if="rush" class="group">
        <div class="row"><h4>1 · {{ names.architect }}</h4>Убей Архитектора и открой его пульт.</div>
        <div class="row"><h4>2 · {{ names.room }}</h4>Поставь приёмную на доступную клетку и соедини её с главным проходом.</div>
        <div class="row"><h4>3 · {{ names.queen }}</h4>Пройди приёмную, затем иди к двери Атзири. Если путь не достроен, на следующий вход понадобится ещё 6 зарядов.</div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ArrowRight, Calculator, Castle, ChevronRight, Copy, DoorOpen, Gem, Info, KeyRound, Layers, LogOut, MapPinned, Network, RadioTower, Repeat, ShoppingBag, Square } from 'lucide-vue-next';
import { computed, ref, useTemplateRef } from 'vue';

import CopyTerm from './CopyTerm.vue';
import ItemText from '../shared/ItemText.vue';
import GuideStages from './GuideStages.vue';
import TradeMark from '../shared/TradeMark.vue';

const spending = defineModel<boolean>({ required: true });
const city = ref(false);
const base = import.meta.env.BASE_URL + 'farm-guides/';
const stages = useTemplateRef('stages');

function showTemple(): void {
  spending.value = true;
  stages.value?.scrollIntoView({ block: 'start' });
}

const client = defineModel<'EN' | 'RU'>('client', { required: true });

const names = computed(() => client.value === 'EN' ? {
  device: 'Map Device',
  stone: 'Waystone (Tier 15)',
  tablet: 'Temple Tablet',
  mod: '#% chance to gain an additional Crystal from Vaal Beacons in Map',
  beacon: 'Vaal Beacon',
  crystal: 'Energised Crystal',
  ruins: 'Vaal Ruins',
  architect: 'Xipocado, Royal Architect',
  room: 'Royal Access Chamber',
  queen: 'Atziri’s Chamber',
  power: "Matriarch's Power",
  training: 'Training and Preparation',
  stability: 'Reduced Destabilization',
  military: 'Military Reinforcements',
} : {
  device: '«Машина картоходца»',
  stone: 'Путевой камень (Ур. 15)',
  tablet: 'Плитка Храма',
  mod: '#% шанс получения дополнительного кристала от маяков ваал на карте',
  beacon: 'Маяк ваал',
  crystal: '«Заряженный кристалл»',
  ruins: 'Руины ваал',
  architect: 'Шипокадо, царский архитектор',
  room: 'Царская приёмная',
  queen: 'Покои Атзири',
  power: 'Сила Матриарха',
  training: 'Тренировка и подготовка',
  stability: 'Уменьшенная дестабилизация',
  military: 'Военные подкрепления',
});
const { league = 'Conquerors of Wraeclast' } = defineProps<{ league?: string, rush: boolean }>();
const runs = ref(1);
const stock = ref(0);
const validStock = computed(() => Number.isInteger(stock.value) && stock.value >= 0 && stock.value <= 60 ? stock.value : 0);
const average = ref(2);
const estimate = computed(() => {
  const count = runs.value;
  const saved = stock.value;
  const yieldPerMap = average.value;

  if (!Number.isInteger(count) || count < 1 || count > 10) return 'Укажи от 1 до 10 входов за одну серию.';

  if (!Number.isInteger(saved) || saved < 0 || saved > 60) return 'Запас должен быть целым числом от 0 до 60.';

  if (!Number.isFinite(yieldPerMap) || yieldPerMap < 0.1) return 'Укажи средний выход от 0,1 кристалла за карту.';

  const missing = Math.max(0, count * 6 - saved);

  return missing ? `Кристаллов не хватает — ${missing} · Карт потребуется ≈ ${Math.ceil(missing / yieldPerMap)}` : 'Запаса хватает · Карт нужно 0';
});

function trade(min: number): string {
  const query = {
    status: { option: 'securable' },
    type: names.value.tablet,
    stats: [{ type: 'and', filters: [{ id: 'explicit.stat_1940774881', value: { min } }] }],
  };

  const host = client.value === 'EN' ? 'www' : 'ru';

  return 'https://' + host + '.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}
</script>

<style scoped src="./planner.css"></style>
