<template>
  <figure class="compass">
    <figcaption><Compass :size="18" aria-hidden="true" />{{ english ? 'Reading the Delirium bar' : 'Как читать шкалу Делириума' }}</figcaption>
    <div class="track-wrap" aria-hidden="true">
      <div class="track">
        <img class="bar-bg" :src="art('bar-bg')" alt="" draggable="false">
        <img class="bar-fill" :src="art('bar-fill')" alt="" draggable="false">
        <img v-for="marker in markers" :key="marker.icon" class="marker" :style="{ '--position': marker.position }" :src="art(marker.icon)" alt="" draggable="false">
        <img class="player" :src="art('player')" alt="" draggable="false">
      </div>
      <div class="escalation"><span></span><span></span><span></span></div>
    </div>
    <div class="labels"><span>{{ english ? 'Mirror' : 'Зеркало' }}</span><span>{{ english ? 'Player position and encounter markers' : 'Положение игрока и метки встреч' }}</span><span>{{ english ? 'Boss' : 'Босс' }}</span></div>
    <p>{{ english ? 'Illustration using in-game UI assets. The diamond shows your position; the coloured markers indicate special encounters. The three small segments below show observed Escalation stacks, not guaranteed rewards.' : 'Схема на основе игровых иконок. Ромб — твоё положение; цветные метки — особые встречи. Три маленьких сегмента снизу, по наблюдениям игроков, показывают накопленные усиления Escalation, а не гарантированную награду.' }}</p>
  </figure>
</template>
<script setup lang="ts">
import { Compass } from 'lucide-vue-next';
import { english } from '#i18n/locale.ts';
import { asset } from './mechanic-visuals.ts';

const art = (name: string) => asset('farm-guides/how-to/delirium-' + name + '.webp');
const markers = [{ icon: 'purple', position: '22%' }, { icon: 'teal', position: '48%' }, { icon: 'gold', position: '66%' }, { icon: 'red', position: '82%' }, { icon: 'boss', position: '96%' }];
</script>
<style scoped>
.compass { display:grid; gap:9px; margin:0; padding:14px; border:1px solid var(--line); border-radius:12px; background:var(--well); min-width:0; }
figcaption { display:flex; align-items:center; gap:8px; color:var(--text); font-size:15px; font-weight:700; }
figcaption svg { color:var(--accent); flex:none; }
.track-wrap { padding:25px 10px 0; max-width:760px; width:100%; box-sizing:border-box; margin:auto; }
.track { position:relative; height:clamp(17px,3.3cqw,36px); }
.bar-bg { position:absolute; inset:0; width:100%; height:100%; object-fit:fill; }
.bar-fill { position:absolute; top:18%; left:1.5%; width:52%; height:64%; object-fit:fill; }
.marker,.player { position:absolute; width:clamp(23px,4cqw,40px); height:clamp(23px,4cqw,40px); object-fit:contain; }
.marker { left:var(--position); bottom:54%; transform:translateX(-50%); }
.player { left:39%; top:50%; transform:translate(-50%,-50%); width:clamp(19px,3cqw,30px); height:clamp(19px,3cqw,30px); }
.escalation { display:flex; gap:4px; justify-content:center; margin:4px auto 0; }
.escalation span { width:clamp(24px,7cqw,62px); height:4px; background:#382d54; border-radius:2px; }
.escalation span:nth-child(-n+2) { background:#9e7bd2; }
.labels { display:flex; justify-content:space-between; gap:10px; font-size:11px; line-height:1.25; color:var(--muted); max-width:760px; margin:auto; width:100%; text-align:center; }
.labels span:first-child { text-align:left; }
.labels span:last-child { text-align:right; }
p { margin:0; color:var(--muted); line-height:1.5; font-size:12px; }
</style>
