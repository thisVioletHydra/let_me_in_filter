import type { Ref } from 'vue';

import { ref } from 'vue';

export function useGameAlert(): {
  playing: Ref<boolean>,
  play: (sound: { id: number, volume: number }) => Promise<void>,
  stop: () => void,
} {
  const playing = ref(false);
  let currentAudio: HTMLAudioElement | undefined;

  async function play({ id, volume }: { id: number, volume: number }): Promise<void> {
    stop();
    const file = String(id).padStart(2, '0');
    const audio = new Audio(`${import.meta.env.BASE_URL}game-alerts/${file}.wav`);
    audio.volume = Math.min(volume, 300) / 300;
    audio.addEventListener('ended', () => {
      if (currentAudio === audio)
        stop();
    }, { once: true });
    currentAudio = audio;
    playing.value = true;
    try {
      await audio.play();
    } catch (failure) {
      if (currentAudio !== audio)
        return;

      stop();

      throw failure;
    }
  }

  function stop(): void {
    currentAudio?.pause();
    currentAudio = undefined;
    playing.value = false;
  }

  return { playing, play, stop };
}
