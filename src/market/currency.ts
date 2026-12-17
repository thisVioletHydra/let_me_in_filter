export const currencyLabels: Record<string, string> = {
  Currency: 'Обмен и редкости',
  Crafting: 'Крафт и модификаторы',
  Quality: 'Качество',
  Sockets: 'Гнёзда и самоцветы',
  Vaal: 'Ваал и жертвоприношения',
  Shards: 'Осколки валюты',
  Keys: 'Ключи',
};

export function currencyPool(name: string): string {
  if (name.endsWith(' Shard'))
    return 'Shards';

  if (/^Vaal |Corruption|of Sacrifice/u.test(name))
    return 'Vaal';

  if (/Jeweller|Artificer|Orb of Extraction/u.test(name))
    return 'Sockets';

  if (/Bauble|Whetstone|Scrap|Etcher|Prism|Infuser/u.test(name))
    return 'Quality';

  if (name.endsWith(' Key'))
    return 'Keys';

  if (/^(?:Divine Orb|Chaos Orb|Exalted Orb|Mirror of Kalandra|Hinekora's Lock)$/u.test(name))
    return 'Currency';

  return 'Crafting';
}
