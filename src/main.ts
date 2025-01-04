import { type Component, createApp } from 'vue';
import App from './App.vue';
import './app.css';

createApp(App as Component)
  .mount('#app');
