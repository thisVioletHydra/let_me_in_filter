import { parse, safeParse } from 'valibot';
import { ObjectSchema, type ValidObject } from './schema/BaseRule.schema';

// Функция для валидации объекта
export function validateObject(obj: unknown): obj is ValidObject {
  const result = parse(ObjectSchema, obj);
  console.log(`[LOG] result`, `<${typeof result}>`, result);

  if (result.success) {
    console.log('[output] Object is valid:', result.output);

    return true;
  } else {
    console.error('[issues] Object is invalid:', result.issues);

    return false;
  }
}
