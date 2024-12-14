import { parse } from 'valibot';
import { ObjectSchema, type ValidObject } from './schema/BaseRule.schema';

// Функция для валидации объекта
export function validateObject(obj: unknown): obj is ValidObject {
  const result = parse(ObjectSchema, obj);
  if (result.success) {
    console.log('Object is valid:', result.output);

    return true;
  } else {
    console.error('Object is invalid:', result.issues);

    return false;
  }
}
