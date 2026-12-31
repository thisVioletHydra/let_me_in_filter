import type { Directive } from 'vue';

// The backing of the open tab travels from the tab left behind: the new tab's own ::before starts there.
const open = new WeakMap<HTMLElement, HTMLElement | null>();
const pressed = (list: HTMLElement) => list.querySelector<HTMLElement>(':scope > [aria-pressed="true"]');

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const slideTab: Directive<HTMLElement> = {
  mounted: (list) => { open.set(list, pressed(list)); },
  updated: (list) => {
    const from = open.get(list);
    const to = pressed(list);
    open.set(list, to);
    if (from === to || calm())
      return;

    if (!from?.isConnected || !to)
      return;

    const start = `translate(${from.offsetLeft - to.offsetLeft}px, ${from.offsetTop - to.offsetTop}px) scale(${from.offsetWidth / to.offsetWidth}, ${from.offsetHeight / to.offsetHeight})`;
    to.animate([{ transform: start }, { transform: 'none' }], { pseudoElement: '::before', duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  },
};
