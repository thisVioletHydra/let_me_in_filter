<template>
  <ul class="nodes" aria-label="Узлы дерева Атласа">
    <li v-for="node in nodes" :key="node.name">
      <button :aria-label="'Скопировать ' + node.name" @click="copy(node.name)">
        <img v-if="data[node.name]" :src="base + data[node.name]?.icon + '.webp'" alt="" draggable="false">
        <span lang="en">{{ node.name }}<b v-if="node.pick">{{ node.pick }}</b></span>
        <small v-if="copied === node.name" role="status">скопировано</small>
      </button>
      <span v-if="data[node.name]" class="tip" role="tooltip"><b>{{ data[node.name]?.ru }}</b><span v-for="line in data[node.name]?.stats" :key="line">{{ line }}</span></span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import nodesData from '../../data/atlas-nodes.json';

const props = defineProps<{ nodes: { name: string, pick?: string }[], client: 'EN' | 'RU' }>();
const data: Record<string, { icon: string, ru: string, stats: string[] }> = nodesData;
const base = import.meta.env.BASE_URL + 'farm-guides/nodes/';
const copied = ref('');

// A click copies the name in the language of the client, ready for the search of the Atlas tree.
async function copy(name: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(props.client === 'RU' ? data[name]?.ru ?? name : name);
    copied.value = name;
  }
  catch {
    copied.value = '';
  }
}
</script>

<style scoped>
.nodes { display: flex; flex-wrap: wrap; gap: 10px; margin: 0; padding: 0; list-style: none; }
li { position: relative; }
button { display: grid; justify-items: center; gap: 4px; width: 128px; height: 100%; padding: 10px 6px; border: 1px solid var(--line-hover); border-radius: 12px; background: var(--panel); color: var(--text); font: inherit; font-size: 12.5px; cursor: pointer; align-content: start; }
img { width: 48px; height: 48px; object-fit: contain; }
button b { display: block; color: #ffd190; }
small { color: var(--muted); }
.tip { display: none; position: absolute; top: calc(100% + 6px); left: 0; z-index: 3; width: min(280px, 70vw); padding: 10px 12px; border: 1px solid var(--line-hover); border-radius: 10px; background: var(--panel-raised); font-size: 12.5px; line-height: 1.4; box-shadow: 0 10px 28px #0008; pointer-events: none; }
li:is(:hover, :focus-within) .tip { display: grid; gap: 6px; }
li:nth-child(n+2):last-child .tip { left: auto; right: 0; }
</style>
