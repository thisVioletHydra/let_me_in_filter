declare module 'virtual:studio-data-dates' {
  const dates: Record<'kulemak' | 'affinities' | 'jewels', string>;
  export default dates;
}

declare module 'virtual:studio-commit' {
  const commit: { hash: string, date: string } | null;
  export default commit;
}
