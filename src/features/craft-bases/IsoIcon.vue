<template>
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path class="grid" d="M0 8H48M0 40H48M8 0V48M40 0V48" />
    <path class="grid dash" d="M0 24H48M24 0V48" />
    <path v-for="(face, index) in faces" :key="index" class="face" :d="face" />
    <template v-if="kind === 'random'">
      <circle class="face" cx="24" cy="24" r="9" />
      <ellipse class="orbit" cx="24" cy="24" rx="19" ry="7" transform="rotate(35 24 24)" />
      <ellipse class="orbit" cx="24" cy="24" rx="19" ry="7" transform="rotate(-35 24 24)" />
    </template>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';

export type IsoKind = 'base' | 'one' | 'two' | 'random' | 'win' | 'trash';

const { kind } = defineProps<{ kind: IsoKind }>();

// Изометрический брусок: x, y это верхняя вершина, w половина ширины, h высота боковой грани.
function box(x: number, y: number, w: number, h: number): string[] {
  const d = w / 2;

  return [
    `M${x} ${y}l${w} ${d}l${-w} ${d}l${-w} ${-d}z`,
    `M${x - w} ${y + d}l${w} ${d}v${h}l${-w} ${-d}z`,
    `M${x + w} ${y + d}l${-w} ${d}v${h}l${w} ${-d}z`,
  ];
}

const shapes: Record<IsoKind, string[]> = {
  base: [...box(24, 19, 14, 6), ...box(24, 8, 14, 6)],
  one: [...box(24, 11, 13, 13)],
  two: [...box(32, 7, 9, 18), ...box(17, 22, 9, 9)],
  random: [],
  win: [...box(16, 24, 8, 9), ...box(32, 24, 8, 9), ...box(24, 9, 8, 9)],
  trash: ['M24 14l15 7.500-15 7.500-15-7.500z', 'M9 21.500l15 7.500v13l-15-7.500z', 'M39 21.500l-15 7.500v13l15-7.500z', 'M9 21.500l-3-9 15-7 3 8.500z'],
};
const faces = computed(() => shapes[kind]);
</script>

<style scoped>
svg { width:44px; height:44px; flex:none; fill:none; stroke-linejoin:round }
.grid { stroke:#2c3a52; stroke-width:1 }
.dash { stroke-dasharray:2 2 }
.face { fill:#1b293d; stroke:#a9bcda; stroke-width:1.4 }
.orbit { stroke:#7f93b3; stroke-width:1; stroke-dasharray:2 2 }
</style>
