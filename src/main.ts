import { createApp } from 'vue';

import App from './App.vue';

import '@fontsource-variable/manrope/index.css';
import './styles/app.css';
import './styles/midnight.css';
import './styles/page.css';

createApp(App).mount('#app');

// The published site works offline and keeps icons in the browser; see pages-data/unique-icons-sw.js.
if (import.meta.env.MODE === 'pages' && 'serviceWorker' in navigator)
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}unique-icons-sw.js`);
