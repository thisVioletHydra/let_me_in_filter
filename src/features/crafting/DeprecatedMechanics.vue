<template>
  <button class="deprecated-open" type="button" aria-haspopup="dialog" @click="archive?.showModal()"><Archive :size="17" aria-hidden="true" />{{ label('Отменённые механики', 'Deprecated mechanics') }} <small>{{ registry.mechanics.length }}</small></button>
  <dialog ref="archive" class="deprecated-archive" :aria-label="label('Отменённые механики', 'Deprecated mechanics')" @click.self="archive?.close()">
    <div class="archive-content">
      <header>
        <div><h2>{{ label('Отменённые механики', 'Deprecated mechanics') }}</h2><p>{{ label('Стоп-лист · не предлагать эти маршруты на патче', 'Blocklist · do not recommend these routes on patch') }} {{ registry.currentPatch }}</p></div>
        <button type="button" :aria-label="label('Закрыть', 'Close')" @click="archive?.close()"><X :size="20" /></button>
      </header>
      <a class="json-link" :href="base + 'deprecated-mechanics.json'" target="_blank" rel="noopener noreferrer"><FileJson :size="16" />{{ label('JSON для ИИ', 'AI-readable JSON') }} <ExternalLink :size="13" /></a>
      <article v-for="mechanic in registry.mechanics" :key="mechanic.id" :data-mechanic="mechanic.id">
        <div class="mechanic-status"><span><Ban :size="14" />{{ label('Отменено', 'Blocked') }}</span><time>{{ label('С патча', 'Since patch') }} {{ mechanic.sincePatch }}</time></div>
        <h3><ItemText :text="english ? mechanic.title : mechanic.titleRu" /></h3>
        <p><strong>{{ label('Не рекомендовать:', 'Do not recommend:') }}</strong> <ItemText :text="english ? mechanic.forbidden : mechanic.forbiddenRu" /></p>
        <p class="alternative"><CheckCircle2 :size="16" /><span><strong>{{ label('Вместо этого:', 'Instead:') }}</strong> <ItemText :text="english ? mechanic.replacement : mechanic.replacementRu" /></span></p>
        <p class="scope"><strong>{{ label('Что не блокируется:', 'Not blocked:') }}</strong> <ItemText :text="english ? mechanic.notBlocked : mechanic.notBlockedRu" /></p>
        <p v-if="mechanic.certaintyNote" class="scope">{{ label(mechanic.certaintyNoteRu, mechanic.certaintyNote) }}</p>
        <footer>
          <span>{{ label('Проверено', 'Checked') }} {{ mechanic.checkedAt }}</span>
          <a v-for="source in mechanic.sources" :key="source.url" :href="source.url" :title="source.detail" target="_blank" rel="noopener noreferrer">{{ source.kind === 'official_patch' ? label('Патч GGG', 'GGG patch') : 'PoE2DB' }} <ExternalLink :size="12"/></a>
        </footer>
      </article>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { Archive, Ban, CheckCircle2, ExternalLink, FileJson, X } from 'lucide-vue-next';
import { useTemplateRef } from 'vue';
import { english } from '#i18n/locale.ts';
import { label } from './audit-labels.ts';

import registry from '#shared/data/deprecated-mechanics.json';
import ItemText from '#shared/components/ItemText.vue';

const archive = useTemplateRef<HTMLDialogElement>('archive');
const base = import.meta.env.BASE_URL;
</script>

<style scoped>
.deprecated-open { display:inline-flex; align-items:center; gap:6px; min-height:44px; padding:6px 10px; border:1px solid var(--line); border-radius:9px; background:var(--panel-raised); color:var(--text); font:inherit; font-size:13px; text-align:left; cursor:pointer; }
.deprecated-open small { color:var(--muted); }
.deprecated-archive { width:min(720px,calc(100vw - 24px)); max-width:none; max-height:85dvh; border:1px solid var(--stroke); border-radius:14px; padding:0; background:var(--panel); color:var(--text); overflow:auto; }
.deprecated-archive::backdrop { background:#020711bc; }
.archive-content { padding:16px; min-width:0; }
header { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; }
h2 { font-size:20px; margin:0 0 2px; }
header p,.scope { color:var(--muted); }
header p { font-size:12px; margin:0; }
header button { flex:none; display:grid; place-items:center; width:44px; height:44px; border:1px solid var(--line); border-radius:9px; background:var(--panel-raised); color:var(--text); cursor:pointer; }
.json-link { margin:8px 0 12px; display:inline-flex; gap:6px; align-items:center; min-height:44px; color:var(--accent); font-size:13px; }
article { border:1px solid var(--line); border-radius:10px; padding:12px; margin:8px 0; background:var(--card); overflow-wrap:anywhere; }
.mechanic-status { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:5px; font-size:11px; font-weight:700; color:var(--muted); }
.mechanic-status span { display:flex; gap:4px; align-items:center; color:var(--danger); }
h3 { margin:5px 0; font-size:16px; }
article p { margin:8px 0; font-size:13px; line-height:1.55; }
.alternative { display:flex; align-items:flex-start; gap:6px; padding:8px; border-radius:8px; background:var(--well); }
.alternative svg { flex:none; margin-top:2px; color:var(--success); }
.scope { font-size:12px; }
footer { display:flex; flex-wrap:wrap; align-items:center; gap:6px 12px; border-top:1px solid var(--line); padding-top:4px; color:var(--muted); font-size:11px; }
footer a { display:inline-flex; gap:4px; align-items:center; min-height:32px; color:var(--accent); }
@media (max-width:600px) { .archive-content { padding:11px; } footer a { min-height:44px; } }
</style>
