import { onBeforeUnmount, onMounted } from 'vue';
import { hidePeek, peek, peekId } from './item-peek.ts';

// A finger opens the card with a long press; a tap or click still does what the element does.
const longPress = 450;
// A finger that moves this far is scrolling, not pressing.
const slack = 10;

function target(node: EventTarget | null): HTMLElement | undefined {
  return node instanceof Element ? node.closest<HTMLElement>('[data-peek]') ?? undefined : undefined;
}

// One set of listeners for the whole page. `place` moves the card after its anchor.
export function usePeekEvents(place: () => void): void {
  let timer: number | undefined;
  let held: HTMLElement | undefined;
  let start = { x: 0, y: 0 };

  function show(anchor: HTMLElement): void {
    const name = anchor.dataset.peek;
    if (name === undefined || name === '' || peek.value?.anchor === anchor)
      return;

    leave();
    anchor.setAttribute('aria-describedby', peekId);
    peek.value = { name, unique: anchor.dataset.peekUnique !== undefined, anchor };
  }

  function leave(): void {
    peek.value?.anchor.removeAttribute('aria-describedby');
    hidePeek();
  }

  function release(): void {
    window.clearTimeout(timer);
  }

  const listeners: { [K in keyof DocumentEventMap]?: (event: DocumentEventMap[K]) => void } = {
    pointerover: (event) => {
      if (event.pointerType === 'touch')
        return;

      const anchor = target(event.target);
      if (anchor)
        show(anchor);
      else if (peek.value && peek.value.anchor.matches(':focus-visible') === false)
        leave();
    },
    pointerdown: (event) => {
      held = undefined;
      release();
      const anchor = target(event.target);
      if (anchor !== peek.value?.anchor)
        leave();

      if (anchor === undefined || event.pointerType !== 'touch')
        return;

      start = { x: event.clientX, y: event.clientY };
      timer = window.setTimeout(() => {
        held = anchor;
        show(anchor);
      }, longPress);
    },
    pointermove: (event) => {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > slack)
        release();
    },
    pointerup: release,
    pointercancel: release,
    // Captured, so the click that ends a long press only leaves the card open.
    click: (event) => {
      if (held && target(event.target) === held) {
        event.preventDefault();
        event.stopPropagation();
      } else {
        const anchor = target(event.target);
        leave();
        // A disabled currency tap explains why, instead of selecting or spending anything.
        if (anchor?.dataset.peekBlocked)
          show(anchor);
      }

      held = undefined;
    },
    contextmenu: (event) => {
      if (held)
        event.preventDefault();
    },
    // Only keyboard focus: a click or tap focuses a button too.
    focusin: (event) => {
      const anchor = target(event.target);
      if (anchor && event.target instanceof Element && event.target.matches(':focus-visible'))
        show(anchor);
    },
    focusout: (event) => {
      if (target(event.target) === peek.value?.anchor)
        leave();
    },
    keydown: (event) => {
      if (event.key === 'Escape')
        leave();
    },
  };

  // Tabbing to an item scrolls it into view: the card follows the focused one and leaves with any other.
  function onScroll(): void {
    release();
    if (peek.value?.anchor.matches(':focus-visible'))
      place();
    else
      leave();
  }

  onMounted(() => {
    for (const [type, listener] of Object.entries(listeners))
      document.addEventListener(type, listener as EventListener, true);

    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', leave);
  });
  onBeforeUnmount(() => {
    for (const [type, listener] of Object.entries(listeners))
      document.removeEventListener(type, listener as EventListener, true);

    window.removeEventListener('scroll', onScroll, { capture: true });
    window.removeEventListener('resize', leave);
    release();
  });
}
