<template>
  <component :is="href ? 'a' : 'div'" class="stat" :class="{ hero }" :href="href" :target="href ? '_blank' : undefined" rel="noopener">
    <span class="title">{{ title }}</span>
    <span class="figure"><slot /></span>
    <span class="hint"><slot name="hint" /></span>
    <span class="chip" :class="tone"><slot name="icon" /></span>
  </component>
</template>

<script setup lang="ts">
defineProps<{ title: string, hero?: boolean, href?: string, tone?: 'violet' | 'gold' | 'green' | 'blue' | 'red' }>();
</script>

<style scoped>
.stat { position: relative; display: grid; align-content: space-between; gap: 6px; min-width: 0; min-height: 118px; padding: 18px 20px; border: 1px solid var(--stroke); border-radius: 20px; background: var(--card); box-shadow: var(--shadow); color: var(--text); text-decoration: none; }
.title { padding-right: 52px; font-size: 13px; font-weight: 600; color: var(--muted); }
.figure { display: flex; align-items: center; gap: 8px; font-size: 30px; font-weight: 750; line-height: 1.1; letter-spacing: -.5px; white-space: nowrap; }
.figure :deep(.catalog-price) { font-size: 30px; }
.hint { overflow: hidden; font-size: 12px; color: var(--muted); white-space: nowrap; text-overflow: ellipsis; }
.chip { position: absolute; top: 14px; right: 14px; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 14px; }
.chip :deep(img) { width: 32px; height: 36px; object-fit: contain; }
.violet { background: #9d8fff26; color: var(--accent); }
.gold { background: #ffc25c26; color: var(--gold); }
.green { background: #4fd99f26; color: var(--gain); }
.blue { background: #5aa9ff26; color: #6db3ff; }
.red { background: #ff7b7b26; color: var(--loss); }
.hero { border: 0; background: var(--hero); color: white; }
.hero :is(.title, .hint) { color: #e4e0ff; }
.hero .chip { background: #ffffff2e; color: white; }
</style>
