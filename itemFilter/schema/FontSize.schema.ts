import { z } from 'zod';

// Схема валидации для размера шрифта
const FontSizeSchema = z.number().min(20).max(40);

const FontSizeTier = z.enum(['S', 'A', 'B', 'C', 'D', 'E']);
// Тип для размера шрифта
  type FontSize = z.infer<typeof FontSizeTier>;

export { FontSizeSchema, FontSizeTier };
export type { FontSize };
