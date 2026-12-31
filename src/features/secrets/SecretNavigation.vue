<template>
  <nav ref="nav" class="secret-nav" :aria-label="t('Навигация по секретам', 'Secret navigation')">
    <div class="desktop">
      <h2><List :size="17" aria-hidden="true" />{{ t('На этой странице', 'On this page') }}</h2>
      <div v-for="group in groups" :key="group.id" class="nav-group">
        <h3>{{ group.short }}</h3>
        <ul>
          <li v-for="entry in group.entries" :key="entry.id"><button type="button" :data-nav="entry.id" :aria-current="active === entry.id ? 'location' : undefined" @click="emit('jump', entry.id)">
            <span class="thumb"><img v-if="entry.art" :src="base + 'unique-icons/' + entry.art" alt="" loading="lazy"><ScrollText v-else :size="17" aria-hidden="true" /></span>
            <span class="name">{{ entry.name }}</span><Check v-if="collected.includes(entry.id)" class="nav-done" :size="14" :aria-label="t('В коллекции', 'Collected')" />
          </button></li>
        </ul>
      </div>
    </div>
    <div class="compact">
      <label for="secret-select"><List :size="17" aria-hidden="true" /><span>{{ t('Перейти к секрету', 'Jump to a secret') }}</span></label>
      <select id="secret-select" :value="active" @change="change">
        <optgroup v-for="group in groups" :key="group.id" :label="group.short">
          <option v-for="entry in group.entries" :key="entry.id" :value="entry.id">{{ entry.name }}</option>
        </optgroup>
      </select>
    </div>
  </nav>
</template>

<script setup lang="ts">
import type { Secret } from './secrets.ts';

import { Check, List, ScrollText } from 'lucide-vue-next';
import { useTemplateRef } from 'vue';
import { english } from '#i18n/locale.ts';

defineProps<{ groups: { id: string, short: string, entries: Secret[] }[], active: string, collected: string[] }>();
const emit = defineEmits<{ jump: [id: string] }>();
const t = (ru: string, en: string) => english ? en : ru;
const base = import.meta.env.BASE_URL;
const nav = useTemplateRef<HTMLElement>('nav');
function change(event: Event): void {
  if (event.target instanceof HTMLSelectElement)
    emit('jump', event.target.value);
}

function offset(): number {
  const compact = nav.value?.querySelector('.compact');

  return compact instanceof HTMLElement && getComputedStyle(compact).display !== 'none' ? nav.value!.offsetHeight + 10 : 10;
}

defineExpose({ offset });
</script>

<style scoped>
.secret-nav { position: sticky; top: 0; align-self: start; grid-area: navigation; z-index: 2; min-width: 0; background: var(--well); }
.desktop { border: 1px solid var(--stroke); background: var(--panel); border-radius: 14px; padding: 13px 9px; }
.desktop h2 { display: flex; align-items: center; gap: 7px; margin: 0 6px 14px; font-size: 14px; color: var(--accent); }
.nav-group h3 { color: var(--muted); font-size: 11px; font-weight: 600; margin: 10px 6px 4px; }
.nav-group ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.nav-group button { display: flex; align-items: center; gap: 7px; min-height: 40px; width: 100%; padding: 3px 6px; border: 1px solid transparent; border-radius: 8px; background: none; color: inherit; font: inherit; font-size: 12px; text-align: left; cursor: pointer; }
.nav-group button:hover { background: var(--panel-raised); }
.nav-group button[aria-current="location"] { color: var(--gold); background: var(--accent-wash); border-color: var(--accent); }
.nav-group button:focus-visible, select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.thumb { width: 29px; height: 29px; display: grid; place-items: center; flex: none; }
.thumb img { width: 27px; height: 27px; object-fit: contain; }
.name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.nav-done { color: var(--gain); flex: none; }
.compact { display: none; }
@container secrets (max-width: 850px) {
  .secret-nav { padding: 7px 0; border-bottom: 1px solid var(--stroke); }
  .desktop { display: none; }
  .compact { display: flex; align-items: center; gap: 9px; }
  .compact label { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); }
  .compact select { flex: 1; min-width: 0; min-height: 44px; padding: 6px 8px; border: 1px solid var(--stroke); border-radius: 9px; font: inherit; color: var(--gold); background: var(--panel); }
}
</style>
