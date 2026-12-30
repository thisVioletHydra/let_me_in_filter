// The poe.ninja URL carries the art path in its base64 payload, so the PoE2DB URL can be built from it.
// The poe.ninja payload also gives the item's footprint in inventory cells (w × h).
export function iconPayload(icon: string): { f?: string, w?: number, h?: number } {
  const segment = /\/image\/([^/]+)\//u.exec(icon)?.[1];
  if (segment === undefined)
    return {};

  try {
    const payload: unknown = JSON.parse(atob(segment.replaceAll('-', '+').replaceAll('_', '/')));
    const data = Array.isArray(payload) && typeof payload[2] === 'object' && payload[2] !== null ? payload[2] : {};

    return {
      f: 'f' in data && typeof data.f === 'string' ? data.f : undefined,
      w: 'w' in data && typeof data.w === 'number' ? data.w : undefined,
      h: 'h' in data && typeof data.h === 'number' ? data.h : undefined,
    };
  } catch {
    return {};
  }
}

// The copy of the art shipped with the site (public/unique-icons).
export function localArt(art: string): string {
  return `${import.meta.env.BASE_URL}unique-icons/${art.replaceAll('/', '_')}.webp`;
}

// Sources in order: the copy shipped with the site, PoE2DB's high-resolution art, then the poe.ninja icon.
export function iconSources(icon: string): string[] {
  const { f } = iconPayload(icon);
  if (f === undefined)
    return [icon];

  return [
    localArt(f),
    `https://cdn.poe2db.tw/image/Art/${f}.webp`,
    icon,
  ];
}

export function nextIcon(event: Event, sources: string[]): void {
  if (!(event.target instanceof HTMLImageElement))
    return;

  const step = Number(event.target.dataset.step ?? 0) + 1;
  if (step < sources.length) {
    event.target.dataset.step = String(step);
    event.target.src = sources[step];
  }
}
