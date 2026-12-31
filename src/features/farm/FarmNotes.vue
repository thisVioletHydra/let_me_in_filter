<template>
  <section class="incidental">
    <h2>Побочные механики</h2>
    <p>Не самостоятельный фарм</p>
    <div class="notes">
      <article v-for="note in notes" :key="note.id">
        <b>{{ note.title }}</b>
        <p>{{ note.text }}</p>
        <a :href="note.url" target="_blank" rel="noopener noreferrer">{{ note.source }} <ExternalLink :size="14" aria-hidden="true" /></a>
        <button v-if="note.id === 'circle'" type="button" class="next" @click="emit('open', 'corruption/1')">Скверна: очищенные карты <ChevronRight :size="16" aria-hidden="true" /></button>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ChevronRight, ExternalLink } from 'lucide-vue-next';
import notes from './data/farm-notes.json';

const emit = defineEmits<{ open: [route: string] }>();
</script>

<style scoped>
.incidental { display:grid; gap:10px; margin:28px 0; }
h2 { font-size:19px; margin:0; }
p { color:var(--muted); line-height:1.55; font-size:13px; margin:0; overflow-wrap:anywhere; }
.notes { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr)); gap:12px; }
article { display:grid; align-content:start; gap:10px; padding:16px; border:1px solid var(--line); border-radius:12px; background:var(--panel); }
a,.next { display:flex; align-items:center; gap:5px; width:fit-content; color:var(--accent); text-decoration:none; font-size:13px; }
a svg,.next svg { flex:none; }
.next { border:0; background:none; min-height:44px; padding:0; text-align:left; cursor:pointer; }
</style>
