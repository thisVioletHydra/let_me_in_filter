<template>
  <!-- A tree where no source names a choice would be a wall of grey icons, so it is left out. -->
  <section v-if="nodes.some(node => picks[node.name] !== undefined)" class="switches">
    <h3>{{ title }}</h3>
    <ul>
      <li v-for="node in nodes" :key="node.name" :class="{ picked: picks[node.name] !== undefined }" tabindex="0">
        <img :src="base + node.icon + '.webp'" alt="" draggable="false">
        <span lang="en">{{ node.name }}<b v-if="picks[node.name] !== undefined">{{ node.variants[picks[node.name] ?? 0]?.en }}</b></span>
        <span class="tip" role="tooltip">
          <strong>{{ node.ru }}</strong>
          <span v-for="(variant, index) in node.variants" :key="index" :class="{ on: picks[node.name] === index }"><i lang="en">{{ variant.en }}</i>{{ variant.ru }}</span>
          <em v-if="picks[node.name] === undefined">Выбор для этой стратегии источники не называют.</em>
        </span>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import data from '../../data/atlas-switches.json';

const props = defineProps<{ title: string, tree: string, picks: Record<string, number>, pickedOnly?: boolean }>();
const base = import.meta.env.BASE_URL + 'farm-guides/nodes/';
const nodes = computed(() => data.filter(node => node.tree === props.tree && (!props.pickedOnly || props.picks[node.name] !== undefined)));
</script>

<style scoped>
.switches { padding: 10px; border: 1px solid var(--line-hover); border-radius: 12px; background: var(--card); }
h3 { margin: 0 0 10px; font-size: 14px; text-align: center; }
ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(82px, 1fr)); gap: 10px 4px; margin: 0; padding: 0; list-style: none; }
li { position: relative; display: grid; justify-items: center; align-content: start; gap: 3px; font-size: 10.5px; line-height: 1.2; text-align: center; color: var(--muted); }
img { width: 44px; height: 44px; object-fit: contain; border: 2px solid transparent; border-radius: 8px; filter: grayscale(1) brightness(.5); }
li.picked { color: var(--text); }
li.picked img { border-color: #ff9d2e; box-shadow: 0 0 10px #ff8a00aa; filter: none; }
li b { display: block; color: #ffd190; }
.tip { display: none; position: absolute; top: calc(100% + 4px); left: 0; z-index: 5; width: 250px; padding: 10px 12px; border: 1px solid var(--line-hover); border-radius: 10px; background: var(--panel-raised); font-size: 12.5px; color: var(--text); text-align: left; box-shadow: 0 10px 28px #0008; }
li:is(:hover, :focus-within) .tip { display: grid; gap: 8px; }
li:nth-child(n+3) .tip { left: auto; right: 0; }
.tip span { display: grid; color: var(--muted); }
.tip span.on { color: #ffd190; }
.tip i { font-style: normal; font-weight: 600; }
</style>
