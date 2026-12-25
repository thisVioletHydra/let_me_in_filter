import { items } from '../../data/uniques.json';

// Uniques that guide texts name: they become chips too and open on the uniques page.
const mentioned = ['Freedom of Faith', 'Headhunter', 'Heart of the Well', 'Mageblood', 'Unforeseen Consequences'];

export const uniqueChips = new Map(items.filter((item) => mentioned.includes(item.name)).map((item) => {
  const payload = item.icon.split('/image/')[1]?.split('/')[0] ?? '';
  const file = (JSON.parse(atob(payload.replaceAll('-', '+').replaceAll('_', '/'))) as [number, number, { f: string }])[2].f;

  return [item.name, {
    icon: `${import.meta.env.BASE_URL}unique-icons/${file.replaceAll('/', '_')}.webp`,
    hash: new URLSearchParams({ group: 'unikalnye', item: `${item.name} ${item.base}` }).toString(),
  }];
}));
