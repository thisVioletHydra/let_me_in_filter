// The currency on the cursor behaves as in the game: one throw and the hand is free,
// with Shift held it stays for the next throw until Shift is let go.
import type { Ref } from 'vue';

import { onBeforeUnmount, onMounted, shallowRef } from 'vue';

export function useCursorHold(held: Ref<string>): (keep: boolean) => void {
  let kept = false;
  function thrown(keep: boolean): void {
    kept = keep;
    if (keep === false)
      held.value = '';
  }

  function letGo(event: KeyboardEvent): void {
    if (event.key === 'Shift' && kept)
      thrown(false);
  }

  onMounted(() => window.addEventListener('keyup', letGo));
  onBeforeUnmount(() => window.removeEventListener('keyup', letGo));

  return thrown;
}

// Where the mouse is, for the picture that rides it; touch has no cursor to ride.
export function usePointer() {
  const pointer = shallowRef<{ x: number, y: number }>();
  function track(event: PointerEvent): void {
    pointer.value = event.pointerType === 'mouse' ? { x: event.clientX, y: event.clientY } : undefined;
  }

  return { pointer, track };
}

// Pictures are not for dragging away; currency buttons are, and they are not pictures.
export function keepPictures(event: DragEvent): void {
  if (event.target instanceof HTMLImageElement)
    event.preventDefault();
}
