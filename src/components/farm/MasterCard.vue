<template>
  <aside v-if="master.talents.length" class="master-card" :aria-label="'Мастер Атласа: ' + name">
    <div class="who" tabindex="0">
      <span class="face"><img :src="base + name?.toLowerCase() + '.webp'" alt="" draggable="false"></span>
      <b lang="en">{{ name }}</b>
      <span class="tip">
        <span v-if="master.ours">Наш подбор по описанию таланта, не чей-то совет.</span>
        <span v-if="master.note">{{ master.note }}</span>
        <a v-if="master.source" :href="master.source.url" target="_blank" rel="noopener">{{ master.source.title }} ↗</a>
      </span>
    </div>
    <ul>
      <li v-for="talent in grid" :key="talent.name" :class="{ picked: master.talents.includes(talent.name) }" tabindex="0">
        <img :src="base + talent.icon + '.webp'" alt="" draggable="false">
        <span lang="en">{{ talent.name }}</span>
        <span class="tip" role="tooltip"><b>{{ talent.ru }}</b><span v-for="line in talent.stats" :key="line">{{ line }}</span></span>
      </li>
    </ul>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import data from '../../data/atlas-masters.json';

const props = defineProps<{ master: { talents: string[], note?: string, ours?: boolean, source?: { title: string, url: string } } }>();
const talents: Record<string, { master: string, tier: number, icon: string, ru: string, stats: string[] }> = data;
const base = import.meta.env.BASE_URL + 'farm-guides/masters/';
const name = computed(() => talents[props.master.talents[0] ?? '']?.master);
// The whole tree of the master, three talents per rank as in the game.
const grid = computed(() => Object.entries(talents)
  .filter(([, talent]) => talent.master === name.value)
  .map(([key, talent]) => ({ name: key, ...talent }))
  .sort((a, b) => Number(a.icon.split('Keystone')[1]) - Number(b.icon.split('Keystone')[1])));
</script>

<style scoped>
.master-card { display: grid; justify-items: center; gap: 10px; align-content: start; padding: 10px; border: 1px solid var(--line-hover); border-radius: 12px; background: #101a2e; }
.who { position: relative; display: flex; align-items: center; gap: 10px; font-size: 16px; }
.face { display: block; width: 56px; height: 56px; overflow: hidden; border-radius: 50%; background: #202c44; }
.face img { width: 100%; height: 100%; object-fit: cover; object-position: top; scale: 1.9; transform-origin: 50% 8%; }
ul { display: grid; grid-template-columns: repeat(3, 86px); gap: 8px 4px; margin: 0; padding: 0; list-style: none; }
li { position: relative; display: grid; justify-items: center; align-content: start; gap: 3px; font-size: 10.5px; line-height: 1.2; text-align: center; color: var(--muted); }
li img { width: 46px; height: 46px; border: 2px solid transparent; border-radius: 6px; filter: brightness(.45); }
li.picked { color: #ffd190; font-weight: 600; }
li.picked img { border-color: #ff9d2e; box-shadow: 0 0 10px #ff8a00aa; filter: sepia(1) saturate(5) hue-rotate(-12deg) brightness(1.15); }
.tip { display: none; position: absolute; top: calc(100% + 4px); left: 50%; translate: -50% 0; z-index: 3; width: 240px; padding: 10px 12px; border: 1px solid var(--line-hover); border-radius: 10px; background: var(--panel-raised); font-size: 12.5px; font-weight: 400; color: var(--text); text-align: left; box-shadow: 0 10px 28px #0008; }
li:nth-child(3n+1) .tip { left: 0; translate: none; }
li:nth-child(3n) .tip { left: auto; right: 0; translate: none; }
.tip:empty { visibility: hidden; }
:is(li, .who):is(:hover, :focus-within) .tip { display: grid; gap: 6px; }
</style>
