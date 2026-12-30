import { defineStore } from 'pinia';
import { ref } from 'vue';
import { pinia } from '../../shared/pinia.ts';

// Text of a pasted item that the craft page should check when it opens.
const definePendingCraft = defineStore('pending-craft', () => ({ text: ref('') }));

export const usePendingCraftStore = () => definePendingCraft(pinia);
