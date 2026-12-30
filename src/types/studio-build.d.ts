declare module 'virtual:studio-data-dates' {
  const dates: Record<'kulemak' | 'affinities' | 'jewels', string>;
  export default dates;
}

declare module 'virtual:studio-commit' {
  const commit: { hash: string, date: string } | null;
  export default commit;
}

declare module 'virtual:icon-sheets' {
  const icons: Record<string, [string, number]>;
  export default icons;
}

declare module 'virtual:base-thumbnails' {
  const styles: Record<string, string>;
  export default styles;
}
