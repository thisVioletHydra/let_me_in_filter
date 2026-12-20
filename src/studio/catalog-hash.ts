export function readHashView(): { group?: string, category?: string } {
  const params = new URLSearchParams(window.location.hash.slice(1));

  return { group: params.get('group') ?? undefined, category: params.get('category') ?? undefined };
}

export function viewHash(nextGroup: string, nextCategory: string): string {
  const params = new URLSearchParams();

  if (nextGroup !== 'Все предметы')
    params.set('group', nextGroup);

  if (nextCategory)
    params.set('category', nextCategory);

  const text = params.toString();

  return text ? `#${text}` : window.location.pathname + window.location.search;
}
