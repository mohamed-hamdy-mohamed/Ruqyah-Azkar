export type CategoryMapping = {
  appId: string;
  title: string;
  sourceCategory: string;
};

/** Add a category by appending one mapping line. Source names are matched after normalizeCategoryName. */
export const categoryMappings: CategoryMapping[] = [
  { appId: 'morning', title: 'أذكار الصباح', sourceCategory: 'أذكار الصباح والمساء' },
  { appId: 'evening', title: 'أذكار المساء', sourceCategory: 'أذكار الصباح والمساء' },
  { appId: 'sleep', title: 'أذكار النوم', sourceCategory: 'أذكار النوم' },
  { appId: 'after-prayer', title: 'أذكار بعد الصلاة', sourceCategory: 'الأذكار بعد السلام من الصلاة' },
];

export function normalizeCategoryName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/** NFKC + cleanup for auto-imported category titles only. Never apply to item text. */
export function normalizeImportedTitle(name: string): string {
  return name
    .normalize('NFKC')
    .replace(/[\u200C\u200D]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
