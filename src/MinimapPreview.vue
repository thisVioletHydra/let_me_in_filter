<template>
  <div class="minimap-preview">
    <svg class="minimap-layout" viewBox="0 0 240 152" aria-hidden="true">
      <path class="minimap-room" d="M17 124 42 101 34 86 54 66 54 44 35 31 51 10 70 7 92 24 128 24 146 13 157 21 160 38 172 41 174 54 194 61 201 75 220 71 230 82 213 98 215 120 232 134 224 146 187 144 164 124 132 124 111 144 91 144 71 126 56 130 71 145 46 150Z" />
      <path class="minimap-passage" d="M51 10 39 30m174 115 11-11M54 66l22 9 19-12h24m45 61-8-24 17-12" />
      <path class="minimap-checkpoint" d="m49 116 5 7-5 7-5-7Z" />
      <path class="minimap-player" d="m130 61 6 11-6-3-6 3Z" />
    </svg>
    <MinimapMarker v-if="icon" class="minimap-loot" :shape="icon.shape" :color="icon.color" :size="icon.pixels" />
  </div>
</template>

<script setup lang="ts">
  import MinimapMarker from './MinimapMarker.vue';

  defineProps<{ icon?: { shape: string, color: string, pixels: number } }>();
</script>
