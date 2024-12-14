import { ObjectSchema, type ValidObject } from './schema/BaseRule.schema';

// Функция для валидации объекта
export function validateObject(obj: unknown): obj is ValidObject {
  const result = ObjectSchema.safeParse(obj);
  if (result.success) {
    console.log('Object is valid:', result.data);

    return true;
  } else {
    console.error('Object is invalid:', result.error.message);

    return false;
  }
}
