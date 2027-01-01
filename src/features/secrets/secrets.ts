import collection from './data/entries.json';

export type Phrase = { ru: string, en: string };
export type Secret = {
  id: string,
  name: string,
  ruName?: string,
  enHeadline?: string,
  baseArt?: string,
  type: 'route' | 'lead' | 'note',
  seconds?: number,
  checked?: string,
  summary: Phrase,
  steps: Phrase[],
  caution?: Phrase,
  sources: { label: string, url: string }[],
  art?: string,
};

export const secrets = collection as Secret[];
export const videoUrl = 'https://www.youtube.com/watch?v=xmBE9PeknBo';
export const chapterUrl = (seconds: number) => videoUrl + '&t=' + seconds + 's';
export const timestamp = (seconds: number) => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
export const collectible = secrets.filter(entry => entry.type === 'route');

export function readCollection(value: string | null): string[] {
  try {
    const ids: unknown = JSON.parse(value ?? '[]');
    if (!Array.isArray(ids))
      return [];

    return collectible.filter(entry => ids.includes(entry.id)).map(entry => entry.id);
  } catch {
    return [];
  }
}
