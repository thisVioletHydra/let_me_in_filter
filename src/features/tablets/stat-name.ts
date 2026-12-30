// The English stat as the game words it, without the roll placeholders.
export const statName = (text: string): string => text.replaceAll(/\+?#%? ?/gu, '');
