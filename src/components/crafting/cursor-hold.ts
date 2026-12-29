// The currency on the cursor behaves as in the game: one throw and the hand is free,
// with Shift held it stays for the next throw until Shift is let go.
import { onBeforeUnmount, onMounted } from 'vue';
import type { Ref } from 'vue';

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

// Pictures are not for dragging away; currency buttons are, and they are not pictures.
export function keepPictures(event: DragEvent): void {
  if (event.target instanceof HTMLImageElement)
    event.preventDefault();
}
