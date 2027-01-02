import type { Ref } from 'vue';
import type { CraftData, Item } from './sim/index.ts';

import { computed, ref, watch } from 'vue';
import { contractRefusal, boneShelf, morphGroup, shelf, socketNames } from './sim/index.ts';
import { useRoomy } from './card-fit.ts';
import { augmentIcons } from './augment-icons.ts';

type SavedShelf = { tab: string, socket?: string, query: string };

export function useCraftShelf(data: CraftData, item: Ref<Item>, held: Ref<string>, omens: Ref<string[]>, saved: SavedShelf | undefined, spriteFor: (name: string) => string | undefined, clearRefusal?: () => void) {
  const tabs = computed(() => shelf(data, item.value.base.cls, item.value, omens.value));
  const bones = computed(() => boneShelf(item.value.base.cls, item.value, omens.value, data));
  const tab = ref(saved?.tab ?? 'Сферы');
  const socket = ref(saved?.socket ?? morphGroup);
  const query = ref(saved?.query ?? '');
  const roomy = useRoomy();
  // Socketables that poe.ninja has no picture of use the game's own one.
  const augmentArt = new Map([...data.augments, ...data.vials].flatMap((entry) => {
    const art = augmentIcons[entry.name] ?? entry.art;

    return art ? [[entry.name, `${import.meta.env.BASE_URL}base-art/${art}`] as const] : [];
  }));
  const icon = (name: string) => spriteFor(name) ?? augmentArt.get(name);

  // The tutorial opens the tab where the next thing lies.
  function followShelf(name: string | undefined): void {
    const found = tabs.value.find(entry => entry.list.includes(name ?? ''));
    if (found) {
      if (socketNames.includes(found.name))
        socket.value = found.name;

      if (!roomy.value || !socketNames.includes(found.name))
        tab.value = found.name;

      query.value = '';
    }

    // With Shift the hand stays full while the next step asks for the same thing.
    held.value = held.value === name ? name : '';
  }

  const release = () => (held.value = '');
  // Shift can leave an orb in hand; a restored or just-fractured item must drop it immediately.
  watch([item, held, omens], () => {
    if (contractRefusal(data, item.value, held.value, omens.value) || bones.value.off[held.value])
      release();
  }, { immediate: true, flush: 'sync' });

  function select(name: string): void {
    if (contractRefusal(data, item.value, name, omens.value) || bones.value.off[name])
      return;

    if (name.startsWith('Omen'))
      omens.value = omens.value.includes(name) ? omens.value.filter(entry => entry !== name) : [...omens.value, name];
    else
      held.value = name;

    clearRefusal?.();
  }

  return { tabs, bones, tab, socket, query, roomy, icon, select, release, followShelf };
}
