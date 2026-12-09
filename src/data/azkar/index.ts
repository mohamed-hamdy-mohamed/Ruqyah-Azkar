import type { Category } from '@/features/azkar/types';
import afterPrayer from './after-prayer.json';
import evening from './evening.json';
import morning from './morning.json';
import sleep from './sleep.json';

export const categories: Category[] = [
  morning as Category,
  evening as Category,
  sleep as Category,
  afterPrayer as Category,
];

export function getCategory(id: string): Category | undefined {
  return categories.find((category) => category.id === id);
}
