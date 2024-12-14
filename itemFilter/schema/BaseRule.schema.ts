import { z } from 'zod';
import { validateObject } from '../catch';
import { FontSizeTier } from './FontSize.schema';
import { MinimapIcon } from './Minimap.schema';
import { StateZod } from './State.schema';

export const ObjectSchema = z.object({
  state: StateZod,
  fontSize: FontSizeTier.optional(),
  minimap: MinimapIcon.optional(),
});

// Тип для объекта
export type ValidObject = z.infer<typeof ObjectSchema>;

// Пример использования
const exampleObject: ValidObject = {
  state: 'Show',
  fontSize: 'S',
  // Rarity Normal Magic
  // Class == "Tinctures"
  // AreaLevel >= 68
  // SetFontSize 36
  // SetBorderColor 1 2 2 255
  // SetBackgroundColor 191 88 115 173
  // SetTextColor 255 255 255 255
  minimap: {
    size: 'Normal',
    color: 'Yellow',
    icon: 'Raindrop',
  }, // MinimapIcon 2 Yellow Raindrop
};

validateObject(exampleObject); // Valid
