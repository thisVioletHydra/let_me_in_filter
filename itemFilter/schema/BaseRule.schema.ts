import type { InferInput } from 'valibot';
import type { UniqueRarityArray } from './Rarity.schema';
import { array, boolean, object, optional, picklist, string } from 'valibot';
import { validateObject } from '../catch';
import { ClassSchema } from './Class.schema';
import { FontSizeSchema } from './FontSize.schema';
import { MinimapSchema } from './Minimap.schema';
import { PlayerEffectSchema } from './PlayEffect.schema';
import { PlayerSoundSchema } from './PlayerSound.schema';
import { RaritySchema } from './Rarity.schema';
import { StateSchema } from './State.schema';
import { BaseTypeSchema } from './Type.schema';

// Схема валидации для объекта
export const ObjectSchema = object({
  state: StateSchema,
  fontSize: optional(FontSizeSchema),
  minimap: optional(MinimapSchema),
  rarity: optional(RaritySchema),
  playerEffect: optional(PlayerEffectSchema),
  quality: optional(string()),
  stackSize: optional(string()),
  border: optional(string()),
  text: optional(string()),
  background: optional(string()),
  lvl: optional(string()),
  class: optional(ClassSchema),
  identified: optional(boolean()),
  type: optional(BaseTypeSchema),
  playerSound: optional(PlayerSoundSchema),
});

// Тип для объекта
export type ValidObject = InferInput<typeof ObjectSchema>;

// Пример использования
// const exampleObject: ValidObject = {
//   state: 'Show',
//   // fontSize: 'A',
//   // playerEffect: 'Red',
//   rarity: ['Magic', 'Rare', 'Rare'],
//   // minimap: ['Circle', 'Blue'],
// };

// validateObject(exampleObject); // Valid
