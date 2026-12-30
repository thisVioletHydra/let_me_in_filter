import { createPinia } from 'pinia';

// Один экземпляр на приложение. Сторы берут его явно, чтобы работать и без приложения: в генераторе фильтра и тестах.
export const pinia = createPinia();
