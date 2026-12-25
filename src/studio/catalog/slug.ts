// Латиница для букв от «а» до «я» по порядку, отдельно «ё».
const latin = 'a b v g d e zh z i y k l m n o p r s t u f h ts ch sh sch . y . e yu ya'.split(' ');

function letter(char: string): string {
  if (char === 'ё')
    return 'e';

  const found = latin[char.charCodeAt(0) - 'а'.charCodeAt(0)];
  if (found === undefined)
    return char;

  return found === '.' ? '' : found;
}

// «Магические базы» → magicheskie-bazy, чтобы ссылка не превращалась в %D0%9C… при пересылке.
export function slug(text: string): string {
  return [...text.toLowerCase()].map(letter).join('')
    .replace(/['’]/gu, '')
    .replace(/[^a-z0-9_]+/gu, '-')
    .replace(/^-|-$/gu, '');
}

// Находит название по слагу. Старые ссылки с самим названием тоже открываются.
export function unslug(value: string, names: Iterable<string>): string {
  const list = [...names];

  return list.find(name => name === value) ?? list.find(name => slug(name) === value) ?? value;
}
