<template>
  <div class="box">
    <div class="item">
      <h1>Hello {{ msg }}</h1>
      <button class="btn btn-primary">
        Button
      </button>
      <div class="avatar">
        <div class="w-32 rounded">
          <img src="https://img.daisyui.com/images/stock/photo-1534528741775-53994a69daeb.webp">
        </div>
      </div>
      <div class="avatar">
        <div class="w-20 rounded">
          <img
            src="https://img.daisyui.com/images/stock/photo-1534528741775-53994a69daeb.webp"
            alt="Tailwind-CSS-Avatar-component"
          >
        </div>
      </div>
      <div class="avatar">
        <div class="w-16 rounded">
          <img
            src="https://img.daisyui.com/images/stock/photo-1534528741775-53994a69daeb.webp"
            alt="Tailwind-CSS-Avatar-component"
          >
        </div>
      </div>
      <div class="avatar">
        <div class="w-8 rounded">
          <img
            src="https://img.daisyui.com/images/stock/photo-1534528741775-53994a69daeb.webp"
            alt="Tailwind-CSS-Avatar-component"
          >
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  type Properties = {
    msg: string
  };

  const properties = defineProps<Properties>();
</script>

<style>
  .box {
  display: grid;
}
</style>
