<template>
  <section class="contracts" aria-labelledby="contract-map-title">
    <header class="map-head">
      <span class="section-icon" aria-hidden="true"><GitFork :size="22" /></span>
      <div><h2 id="contract-map-title">{{ label('Схема контрактов', 'Contract map') }}</h2>
        <p>{{ label('Выбери валюту: что проверяет мастерская, что изменится и где остаются пробелы.', 'Choose a currency to see what the workshop checks, what changes, and where the gaps are.') }}</p></div>
      <a class="registry-link" :href="registryUrl" target="_blank" rel="noopener noreferrer"><FileJson :size="15" aria-hidden="true" />{{ label('JSON для ИИ', 'AI JSON') }}</a>
    </header>
    <div class="graph-switch" :aria-label="label('Вид схемы', 'Map view')" role="group">
      <button type="button" :aria-pressed="!example" @click="example = false">{{ label('Контракт валюты', 'Currency contract') }}</button>
      <button type="button" :aria-pressed="example" @click="example = true"><CornerDownRight :size="14" aria-hidden="true" /> {{ label('Разобрать Voodoo Focus', 'Trace Voodoo Focus') }}</button>
    </div>
    <CraftContractTrace v-if="example" />
    <template v-else>
    <div class="filters">
      <label><span>{{ label('Покрытие', 'Coverage') }}</span>
        <select v-model="coverageFilter" @change="pickFirst">
          <option value="all">{{ label('Все валюты', 'All currencies') }} · {{ craftContracts.length }}</option>
          <option v-for="entry in statusOptions" :key="entry.key" :value="entry.key">{{ entry.text }} · {{ entry.count }}</option>
          <option value="no-source">{{ label('Без источника', 'Missing source') }} · {{ noSource }}</option>
        </select>
      </label>
      <label><span>{{ label('Валюта', 'Currency') }}</span>
        <select v-model="selected" :disabled="listed.length === 0" @change="active = 'gate'">
          <option v-if="!listed.length" value="">{{ label('Нет совпадений', 'No matches') }}</option>
          <option v-for="entry in listed" :key="entry.id" :value="entry.id">{{ entry.id }}</option>
        </select>
      </label>
    </div>
    <template v-if="contract">
      <div class="map-status" role="status"><span class="tag" :data-tone="tone"><component :is="statusIcon" :size="14" />{{ statusText }}</span><small>{{ label('Патч', 'Patch') }} {{ contract.patch || '—' }}</small></div>
      <div class="board" :aria-label="label('Условия и исходы', 'Conditions and outcomes')">
        <div class="contract-stage">
          <button type="button" class="node start-node" :aria-pressed="active === 'start'" aria-controls="contract-inspector" @click="active = 'start'">
            <span class="kicker">01 · {{ label('Материал', 'Material') }}</span>
            <span class="currency-face"><img v-if="art" :src="art" alt="" draggable="false"><Gem v-else :size="27" aria-hidden="true" /><strong>{{ contract.id }}</strong></span>
            <span v-if="contract.family !== contract.id" class="slot-meta">{{ contract.family === 'reference' ? label('Справочная валюта', 'Reference currency') : contract.family === 'bone' ? label('Кости Бездны', 'Abyssal bones') : contract.family }}</span>
          </button>
        </div>
        <div class="contract-stage contract-gate">
          <button type="button" class="node" :aria-pressed="active === 'gate'" aria-controls="contract-inspector" @click="active = 'gate'">
            <span class="kicker">02 · {{ label('Условия', 'Conditions') }}</span>
            <span class="node-name"><ListChecks :size="19" /><strong>{{ gateTitle }}</strong></span>
            <span class="node-copy">{{ firstRequirement }}</span>
          </button>
        </div>
        <div class="outcomes">
          <div v-for="branch in branches" :key="branch.key" class="branch" :data-tone="branch.tone">
            <button type="button" class="node" :aria-pressed="active === branch.key" aria-controls="contract-inspector" @click="active = branch.key">
              <span class="kicker">{{ branch.tag }}</span>
              <span class="node-name"><component :is="branch.icon" :size="18" /><strong>{{ branch.title }}</strong></span>
              <span class="node-copy">{{ branch.copy }}</span>
            </button>
          </div>
        </div>
      </div>
      <section id="contract-inspector" class="inspector" aria-live="polite">
        <div class="inspection-title"><ScanLine :size="17" aria-hidden="true" /><h3>{{ detailTitle }}</h3></div>
        <ul><li v-for="line in detailLines" :key="line">{{ line }}</li></ul>
        <p v-if="active === 'gate' && contract.omens.length" class="omens">{{ label('Связанные омены', 'Related omens') }}: {{ contract.omens.join(' · ') }}</p>
      </section>
      <details :key="contract.id" class="provenance">
        <summary><BookOpenCheck :size="16" />{{ label('Источники и сценарии проверки', 'Sources and regression coverage') }}<ChevronDown :size="16" /></summary>
        <div>
          <p>{{ label('Источники механики', 'Mechanic sources') }}:</p>
          <p v-if="!urls.length" class="gap">{{ label('Проверяемой ссылки пока нет.', 'No verifiable source linked yet.') }}</p>
          <ul v-else><li v-for="url in urls" :key="url"><a :href="url" target="_blank" rel="noopener noreferrer">{{ sourceLabel(url) }} ↗</a></li></ul>
          <template v-if="contract.status === 'guarded'">
            <p>{{ label('Матрица CI требует разрешённый и запрещённый сценарии для этой валюты. Тесты проверяют симулятор, не шансы дропа в игре.', 'The CI matrix requires both an allowed and a refused case for this currency. It tests the simulator, not in-game odds.') }}</p>
            <a :href="testUrl" target="_blank" rel="noopener noreferrer">{{ label('Открыть регрессионные сценарии', 'Open regression scenarios') }} ↗</a>
          </template>
          <p v-else>{{ label('Матрица общего контракта эту операцию не покрывает.', 'The shared contract matrix does not cover this operation.') }}</p>
          <template v-if="contract.limitations.length">
            <p>{{ label('Ограничения модели', 'Model limitations') }}:</p>
            <ul><li v-for="line in contract.limitations" :key="line.en">{{ translated(line) }}</li></ul>
          </template>
        </div>
      </details>
    </template>
    <p v-else class="empty">{{ label('В этой группе нет валют. Выбери другой фильтр.', 'No currencies in this group. Choose a different filter.') }}</p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { Ban, BookOpenCheck, Check, ChevronDown, CornerDownRight, FileJson, Gem, GitFork, ListChecks, LockKeyhole, ScanLine, TriangleAlert, Workflow } from 'lucide-vue-next';
import { computed, defineAsyncComponent, ref } from 'vue';
import { label } from './audit-labels.ts';
import { craftContracts } from './sim/index.ts';

const CraftContractTrace = defineAsyncComponent(() => import('./CraftContractTrace.vue'));
const example = ref(false);
const registryUrl = import.meta.env.BASE_URL + 'craft-contracts.json';
const props = defineProps<{ spriteFor: (name: string) => string | undefined }>();
type Contract = typeof craftContracts[number];
type Status = Contract['status'];
type Stage = 'start' | 'gate' | 'effect' | 'blocked' | 'gap';
type Message = { ru: string, en: string };
const translated = (line: Message) => label(line.ru, line.en);
const testUrl = 'https://github.com/thisVioletHydra/let_me_in_filter/blob/main/src/features/crafting/tests/contract-currency-matrix.test.ts';
const statusLabels = {
  guarded: label('Общая проверка', 'Shared check'),
  legacy: label('Отдельная логика', 'Separate logic'),
  reference: label('Только справка', 'Reference only'),
};
const statusKeys = ['guarded', 'legacy', 'reference'] as const;
const statusOptions = statusKeys.map(key => ({ key, text: statusLabels[key], count: craftContracts.filter(entry => entry.status === key).length }));
const safeUrl = (value: string) => /^https?:\/\//iu.test(value);
const sourceLabel = (url: string) => {
  try {
    const { hostname, pathname } = new URL(url);
    const tail = decodeURIComponent(pathname.split('/').filter(Boolean).at(-1) ?? '').replaceAll('_', ' ');

    return tail ? hostname + ' · ' + tail : hostname;
  } catch { return url; }
};
const noSource = craftContracts.filter(entry => !entry.sources.some(safeUrl)).length;
const coverageFilter = ref<Status | 'all' | 'no-source'>('all');
const listed = computed(() => craftContracts.filter(entry => coverageFilter.value === 'all' || (coverageFilter.value === 'no-source' ? !entry.sources.some(safeUrl) : entry.status === coverageFilter.value)));
const selected = ref(craftContracts.find(entry => entry.id === 'Regal Orb')?.id ?? craftContracts[0]?.id ?? '');
const contract = computed(() => listed.value.find(entry => entry.id === selected.value));
const active = ref<Stage>('gate');
function pickFirst(): void {
  if (!listed.value.some(entry => entry.id === selected.value))
    selected.value = listed.value[0]?.id ?? '';

  active.value = 'gate';
}
const art = computed(() => contract.value && props.spriteFor(contract.value.id));
const urls = computed(() => contract.value?.sources.filter(safeUrl) ?? []);
const tone = computed(() => contract.value?.status === 'guarded' ? 'good' : 'gap');
const statusText = computed(() => contract.value && statusLabels[contract.value.status]);
const statusIcon = computed(() => contract.value?.status === 'guarded' ? Check : contract.value?.status === 'legacy' ? TriangleAlert : BookOpenCheck);
const gateTitle = computed(() => contract.value?.status === 'guarded' ? label('Можно применить?', 'Can it be applied?') : contract.value?.status === 'legacy' ? label('Где проверяется?', 'Where is it checked?') : label('Можно смоделировать?', 'Can it be simulated?'));
const firstRequirement = computed(() => contract.value?.requires[0] ? translated(contract.value.requires[0]) : label('Условия не описаны в контракте.', 'No contract conditions recorded.'));
const blockedLine = label('Предмет не меняется; валюта и омены не расходуются.', 'Item unchanged; currency and omens are not spent.');
const legacyLine = label('Правила операции остаются в отдельном обработчике.', 'The operation still uses a separate handler.');
const gapLine = label('Общая проверка ещё не подключена.', 'Not yet using the shared check.');
const refLine = label('Нет исполняемого действия. Симулятор не придумывает результат.', 'No executable action. The simulator does not invent an outcome.');
const branches = computed(() => {
  const row = contract.value;
  if (row === undefined) return [];

  if (row.status === 'reference') return [{ key: 'blocked' as const, tone: 'gap', tag: label('Только описание', 'Description only'), icon: LockKeyhole, title: label('Действие недоступно', 'Action unavailable'), copy: refLine }];

  if (row.status === 'legacy') return [
    { key: 'effect' as const, tone: 'neutral', tag: label('Доступно в мастерской', 'In the workshop'), icon: Workflow, title: label('Старая реализация', 'Existing handler'), copy: legacyLine },
    { key: 'gap' as const, tone: 'gap', tag: label('Пробел', 'Gap'), icon: TriangleAlert, title: label('Без общего контракта', 'Outside shared contract'), copy: gapLine },
  ];

  return [
    { key: 'effect' as const, tone: 'good', tag: label('Если условия выполнены', 'Conditions met'), icon: Check, title: label('Применить', 'Apply'), copy: row.effects[0] ? translated(row.effects[0]) : label('Эффект не описан.', 'No effect described.') },
    { key: 'blocked' as const, tone: 'stop', tag: label('Если условие нарушено', 'Failed condition'), icon: Ban, title: label('Отказ без расхода', 'Refuse without cost'), copy: blockedLine },
  ];
});
const detailTitle = computed(() => active.value === 'start' ? label('Что известно о валюте', 'About the currency') : active.value === 'gate' ? label('Условия применения', 'Application conditions') : branches.value.find(branch => branch.key === active.value)?.title ?? '');
const detailLines = computed(() => {
  const row = contract.value;
  if (row === undefined) return [];

  if (active.value === 'start') return [row.id, statusLabels[row.status], label('Источник и границы модели смотри ниже.', 'See sources and model limitations below.')];

  if (active.value === 'gate') return row.requires.length ? row.requires.map(translated) : [firstRequirement.value];

  if (active.value === 'effect') return row.effects.length ? row.effects.map(translated) : [legacyLine];

  if (active.value === 'gap') return [gapLine, ...row.limitations.map(translated)];

  return row.status === 'reference' ? [refLine, ...row.limitations.map(translated)] : [blockedLine, label('Сначала проверь требования к предмету в узле «Условия».', 'Check the item requirements in the Conditions node.')];
});
</script>

<style scoped src="./craft-contract-graph.css"></style>
