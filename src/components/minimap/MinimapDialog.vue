<template>
  <dialog ref="minimapDialog" class="card minimap-dialog" aria-labelledby="minimap-title">
    <div class="card-top">
      <h2 id="minimap-title">
        Предпросмотр миникарты
      </h2>
      <button class="text-button" type="button" @click="minimapDialog?.close()">
        Закрыть
      </button>
    </div>
    <MinimapPreview :icon="mapIcon" />
    <div v-if="mapIcon" class="minimap-sizes">
      <div v-for="size in minimapSizes" :key="size.id" :class="{ current: mapSize.id === size.id }">
        <MinimapMarker :shape="mapIcon.shape" :color="mapIcon.color" :size="size.pixels" />
        <span>{{ size.id }} · {{ size.label }}</span>
      </div>
    </div>
    <p v-else>
      Для этого дропа значок не отображается.
    </p>
  </dialog>
</template>

<script setup lang="ts">
import type { useDropScene } from '../../composables/use-drop-scene.ts';

import { minimapSizes } from '../../studio/preview/studio-look.ts';

import MinimapMarker from './MinimapMarker.vue';
import MinimapPreview from './MinimapPreview.vue';

const props = defineProps<{
  scene: ReturnType<typeof useDropScene>,
}>();

const { minimapDialog, mapSize, mapIcon } = props.scene;
</script>
