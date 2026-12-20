<template>
  <details class="farm-strategies" open>
    <summary><Flame :size="17" /> Топ-10 стратегий фарма <small>патч 1.0</small></summary>
    <p class="farm-note">От самого дешёвого входа к самому сложному. Цифры — оценки игроков из гайдов, не проверены.</p>
    <ol>
      <li v-for="(strategy, index) in strategies" :key="strategy.name">
        <div class="farm-title">
          <span class="farm-rank">{{ index + 1 }}</span>
          <strong>{{ strategy.name }}</strong>
          <span class="farm-level" :data-effort="strategy.effort">{{ strategy.level }}</span>
        </div>
        <dl>
          <dt>Вход</dt><dd>{{ strategy.entry }}</dd>
          <dt>Фарм</dt><dd>{{ strategy.farms }}</dd>
          <dt>Прибыль</dt><dd>{{ strategy.profit }}</dd>
        </dl>
      </li>
    </ol>
  </details>
</template>

<script setup lang="ts">
import strategies from '../data/farm-strategies.json';
import { Flame } from 'lucide-vue-next';
</script>
