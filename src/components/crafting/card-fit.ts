// The card never scrolls: when the words no longer fit (six two-line modifiers, implicits, four augments),
// they shrink just enough. The height of the card stays, so nothing on the screen moves.
import { onBeforeUnmount, ref, watch } from 'vue';
import type { Ref } from 'vue';

const least = .72;

export function useCardFit(card: Ref<HTMLElement | null>, words: Ref<HTMLElement | null>): void {
  const fit = () => {
    const box = card.value;
    const text = words.value;
    if (!box || !text)
      return;
    const style = getComputedStyle(box);
    const room = box.clientHeight - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom);
    let zoom = 1;
    text.style.zoom = '1';
    while (zoom > least && text.getBoundingClientRect().height > room) {
      zoom -= .02;
      text.style.zoom = zoom.toFixed(2);
    }
  };
  const changes = new MutationObserver(fit);
  const sizes = new ResizeObserver(fit);
  const stop = watch([card, words], ([box, text]) => {
    changes.disconnect();
    sizes.disconnect();
    if (!box || !text)
      return;
    changes.observe(text, { subtree: true, childList: true, characterData: true });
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
