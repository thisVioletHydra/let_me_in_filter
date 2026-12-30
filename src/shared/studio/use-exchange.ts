import { useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';
import { readExchange } from '#market/exchange';
import { jsonQuery } from '../../app/queries.ts';

// Loaded when something first shows it, then again after the next Pages build.
// Without it the page simply has no exchange line.
export function useExchange() {
  const { data } = useQuery(jsonQuery('exchange.json'));

  return computed(() => readExchange(data.value));
}
