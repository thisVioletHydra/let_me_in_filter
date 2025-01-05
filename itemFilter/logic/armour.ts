import type { ArmourType } from '../../@types/itemfilter';
import type { ValidObject } from '../schema/BaseRule.schema';

const DEX = 'Evasion';
const INT = 'Energy Shield';
const STR = 'Armour';

type BaseType = 'Armour' | 'Evasion' | 'Energy Shield' | 'Armour and Evasion' | 'Armour and Energy Shield' | 'Evasion and Energy Shield' | 'Armour and Evasion and Energy Shield';

const list: Record<
  ArmourType,
  Record <BaseType, string>
> = {
  'Helmets': {
    [STR]: 'Expert Elite Greathelm',
    [DEX]: 'Expert Hunter Hood',
    [INT]: 'Expert Feathered Tiara',
    [`${STR} and ${DEX}`]: 'Expert Shielded Helm',
    [`${STR} and ${INT}`]: 'Expert Heavy Crown',
    [`${DEX} and ${INT}`]: 'Expert Tribal Mask',
    [`${STR} and ${DEX} and ${INT}`]: 'Grand Visage',
  },
  'Body Armours': {
    [STR]: 'Expert Iron Cuirass',
    [DEX]: 'Expert Studded Vest',
    [INT]: 'Expert Hexer\'s Robe',
    [`${STR} and ${DEX}`]: 'Expert Scale Mail',
    [`${STR} and ${INT}`]: 'Expert Pelt Mantle',
    [`${DEX} and ${INT}`]: 'Expert Waxed Jacket',
    [`${STR} and ${DEX} and ${INT}`]: 'Grand Regalia',
  },
  'Boots': {
    [STR]: 'Expert Stone Greaves',
    [DEX]: 'Expert Lizardscale Boots',
    [INT]: 'Expert Feathered Sandals',
    [`${STR} and ${DEX}`]: 'Expert Stacked Sabatons',
    [`${STR} and ${INT}`]: 'Expert Pelt Leggings',
    [`${DEX} and ${INT}`]: 'Expert Hunting Shoes',
    [`${STR} and ${DEX} and ${INT}`]: 'Grand Cuisses',
  },
  'Gloves': {
    [STR]: 'Expert Moulded Mitts',
    [DEX]: 'Expert Spined Bracers',
    [INT]: 'Expert Intricate Gloves',
    [`${STR} and ${DEX}`]: 'Expert Doubled Gauntlets',
    [`${STR} and ${INT}`]: 'Expert Goldcast Cuffs',
    [`${DEX} and ${INT}`]: 'Expert Spiral Wraps',
    [`${STR} and ${DEX} and ${INT}`]: 'Grand Manchettes',
  },
};

export async function armour(): Promise<ValidObject[]> {
  return new Promise((resolve) => {
    return resolve(Object.entries(list)
      .map(([classKey, types]) => ({
        state: 'Show',
        class: classKey as ArmourType,
        type: Object.values(types) as BaseType[],
        lvl: '>= 82',
        fontSize: 'C',
        rarity: ['Normal', 'Magic', 'Rare'],
        border: 'rgba(140, 77, 235, 1)',
        background: 'rgba(45, 35, 49, 1)',
        playerSound: 16,
        playerEffect: 'Blue',
        minimap: ['Diamond', 'Blue', 'Normal'],
      } satisfies ValidObject)),
    );
  });
}
