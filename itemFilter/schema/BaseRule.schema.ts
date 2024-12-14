import type { InferInput } from 'valibot';
import { array, object, optional } from 'valibot';
import { validateObject } from '../catch';
import { FontSizeSchema } from './FontSize.schema';
import { MinimapSchema } from './Minimap.schema';
import { PlayerEffectSchema } from './PlayEffect.schema';
import { RaritySchema } from './Rarity.schema';
import { StateSchema } from './State.schema';

// Схема валидации для объекта
export const ObjectSchema = object({
  state: StateSchema,
  fontSize: optional(FontSizeSchema),
  minimap: optional(MinimapSchema),
  rarity: optional(RaritySchema),
  playerEffect: optional(PlayerEffectSchema),
});

// Тип для объекта
export type ValidObject = InferInput<typeof ObjectSchema>;

// Пример использования
const exampleObject: ValidObject = {
  state: 'Show',
  fontSize: 'A',
  playerEffect: 'Red',
  rarity: ['Magic', 'Rare'],
  minimap: {
    size: 'Normal',
    color: 'Yellow',
    icon: 'Raindrop',
  },
};

validateObject(exampleObject); // Valid
