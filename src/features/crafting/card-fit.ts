// The size of the words never changes. When they do not fit (six two-line modifiers, implicits,
// four augments) the lines close up, and only then does the card grow by what is missing.
import type { Ref } from 'vue';

import { onBeforeUnmount, ref, watch } from 'vue';

export function useCardFit(card: Ref<HTMLElement | null>, words: Ref<HTMLElement | null>): void {
  const fit = () => {
    const box = card.value;
    const text = words.value;
    if (!box || !text)
      return;

    delete box.dataset.tight;
    box.style.height = '';
    const style = getComputedStyle(box);
    const around = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
    const over = () => text.getBoundingClientRect().height > box.clientHeight - around;
    if (over() === false)
      return;

    box.dataset.tight = '';
    if (over())
      box.style.height = `${Math.ceil(text.getBoundingClientRect().height + around + box.offsetHeight - box.clientHeight)}px`;
  };
  const changes = new MutationObserver(fit);
  const sizes = new ResizeObserver(fit);
  const stop = watch([card, words], ([box, text]) => {
    changes.disconnect();
    sizes.disconnect();
    if (!box || !text)
      return;

    changes.observe(text, { subtree: true, childList: true, characterData: true });
    sizes.observe(text);
    sizes.observe(box);
    fit();
  }, { flush: 'post' });

  onBeforeUnmount(() => {
    stop();
    changes.disconnect();
    sizes.disconnect();
  });
}

// A large window shows every group at once and keeps the history in sight.
export function useRoomy(): Ref<boolean> {
  const large = window.matchMedia('(min-width: 1500px) and (min-height: 820px)');
  const roomy = ref(large.matches);
  const resize = () => (roomy.value = large.matches);
  large.addEventListener('change', resize);
  onBeforeUnmount(() => large.removeEventListener('change', resize));

  return roomy;
}
