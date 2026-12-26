/// <reference types="node" />
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { categoryMappings, normalizeCategoryName, normalizeImportedTitle } from './content-config';

type SourceItem = {
  id: number | string;
  text: string;
  count?: unknown;
};

type SourceCategory = {
  id: number | string;
  category: string;
  array: SourceItem[];
};

type OutputItem = {
  id: string;
  type: 'quran' | 'dhikr';
  text: string;
  count: number;
  status: 'imported' | 'reviewed';
  origin?: string;
  source?: string;
  grade?: string;
  reference?: string;
  note?: string;
  sample?: boolean;
};

type OutputCategory = {
  id: string;
  title: string;
  items: OutputItem[];
};

type DefaultedCount = {
  categoryId: string;
  itemId: string;
  origin: string;
  rawCount: unknown;
};

type TimeVariant = {
  categoryId: string;
  itemId: string;
  preview: string;
};

type ReportItem = {
  categoryId: string;
  itemId: string;
};

const BASMALA = 'بسم الله الرحمن الرحيم';
const NOTE_WORDS = ['مرة', 'مرات', 'ثلاث', 'ثلاثا'];
const PRESENTATION_FORMS = /[\uFB50-\uFDFF\uFE70-\uFEFF]/;
const CORE_IDS = ['morning', 'evening', 'sleep', 'after-prayer'] as const;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = join(root, 'scripts/source/adhkar.json');
const outDir = join(root, 'src/data/azkar');
const indexPath = join(outDir, 'index.ts');
const reportDir = join(root, 'scripts/out');
const reportPath = join(reportDir, 'import-report.md');

function normalizeText(text: string): string {
  return text.replace(/\*/g, '').trim().replace(/\s+/g, ' ');
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isTimeVariant(text: string): boolean {
  return (
    text.includes('وإذا أمسى') ||
    text.includes('وإذا أصبح') ||
    (text.includes('أصبحنا') && text.includes('أمسينا'))
  );
}

function isTashkeel(char: string): boolean {
  const code = char.charCodeAt(0);
  return (code >= 0x064b && code <= 0x065f) || code === 0x0670;
}

function stripTashkeel(text: string): string {
  return text.replace(/[\u064B-\u065F\u0670]/g, '');
}

function matchBasmalaAt(text: string, start: number): number | null {
  if (text[start] !== 'ب') return null;
  let i = start;
  for (const expected of BASMALA) {
    while (i < text.length && isTashkeel(text[i]!)) i += 1;
    if (expected === ' ') {
      if (i >= text.length || !/\s/.test(text[i]!)) return null;
      while (i < text.length && /\s/.test(text[i]!)) i += 1;
      continue;
    }
    if (text[i] !== expected) return null;
    i += 1;
  }
  while (i < text.length && isTashkeel(text[i]!)) i += 1;
  return i;
}

function findSplitStarts(text: string): number[] {
  const starts: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const end = matchBasmalaAt(text, i);
    if (end === null) continue;
    if (text.slice(end, end + 5).includes('﴿')) starts.push(i);
  }
  return starts;
}

function parentheticalContainsNoteWord(inner: string): boolean {
  const stripped = stripTashkeel(inner);
  return NOTE_WORDS.some((word) => stripped.includes(word));
}

function extractTrailingRepetitionNote(part: string): { text: string; note: string } | undefined {
  const match = part.match(/^(.*?)(\s*(\([^()]*\))\s*[.،,]?\s*)$/s);
  if (!match) return undefined;
  const inner = match[3]!.slice(1, -1);
  if (!parentheticalContainsNoteWord(inner)) return undefined;
  const text = normalizeText(match[1] ?? '');
  if (!text) return undefined;
  return { text, note: match[3]! };
}

function containsParentheticalRepetitionNote(text: string): boolean {
  const re = /\(([^()]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const start = match.index;
    const end = start + match[0].length;
    const wrapped = text[start - 1] === '(' || text[end] === ')';
    if (wrapped) continue;
    if (parentheticalContainsNoteWord(match[1] ?? '')) return true;
  }
  return false;
}

function splitCombinedSurahs(text: string): { parts: string[]; note?: string } | undefined {
  const starts = findSplitStarts(text);
  if (starts.length < 2) return undefined;

  const rawParts: string[] = [];
  const prefix = text.slice(0, starts[0]).trim();
  if (prefix) rawParts.push(prefix);
  for (let i = 0; i < starts.length; i += 1) {
    const from = starts[i]!;
    const to = i + 1 < starts.length ? starts[i + 1]! : text.length;
    const part = text.slice(from, to).trim();
    if (part) rawParts.push(part);
  }

  let note: string | undefined;
  const parts = rawParts.map((part) => {
    const extracted = extractTrailingRepetitionNote(part);
    if (!extracted) return normalizeText(part);
    note = extracted.note;
    return extracted.text;
  });

  return { parts, note };
}

function loadExistingFiles(): Map<string, OutputCategory> {
  const map = new Map<string, OutputCategory>();
  if (!existsSync(outDir)) return map;
  for (const name of readdirSync(outDir)) {
    if (!name.endsWith('.json')) continue;
    const parsed = JSON.parse(readFileSync(join(outDir, name), 'utf8')) as OutputCategory;
    map.set(parsed.id ?? name.replace(/\.json$/, ''), parsed);
  }
  return map;
}

function findReviewedByOrigin(existing: OutputCategory | undefined): Map<string, OutputItem> {
  const map = new Map<string, OutputItem>();
  if (!existing) return map;
  for (const item of existing.items) {
    if (item.origin && item.status === 'reviewed') map.set(item.origin, item);
  }
  return map;
}

function findSourceCategory(source: SourceCategory[], sourceCategory: string): SourceCategory {
  const wanted = normalizeCategoryName(sourceCategory);
  const found = source.find((entry) => normalizeCategoryName(entry.category) === wanted);
  if (!found) {
    throw new Error(`Source category not found: "${sourceCategory}" (normalized: "${wanted}")`);
  }
  return found;
}

function importIdentifier(appId: string): string {
  const ident = appId.replace(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase());
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(ident)) {
    throw new Error(`Cannot create import identifier for category id "${appId}"`);
  }
  return ident;
}

function generateIndex(categories: OutputCategory[]): string {
  const imports = categories
    .map((category) => `import ${importIdentifier(category.id)} from './${category.id}.json';`)
    .join('\n');
  const entries = categories
    .map((category) => `  ${importIdentifier(category.id)} as Category,`)
    .join('\n');
  return [
    '// AUTO-GENERATED by scripts/import-azkar.ts, do not edit',
    "import type { Category } from '@/features/azkar/types';",
    imports,
    '',
    `export const coreCategoryIds = [${CORE_IDS.map((id) => `'${id}'`).join(', ')}] as const;`,
    '',
    'export const categories: Category[] = [',
    entries,
    '];',
    '',
    'export function getCategory(id: string): Category | undefined {',
    '  return categories.find((category) => category.id === id);',
    '}',
    '',
  ].join('\n');
}

function importCategoryItems(
  appId: string,
  sourceCategory: SourceCategory,
  reviewed: Map<string, OutputItem>,
  defaulted: DefaultedCount[],
  timeVariants: TimeVariant[],
  presentationForms: ReportItem[],
  unremovedNotes: ReportItem[],
  splitKeys: Set<string>,
  stats: { preserved: number; partsCreated: number },
): OutputItem[] {
  const items: OutputItem[] = [];
  let nextNumber = 1;

  const pushItem = (item: OutputItem, split: boolean) => {
    items.push(item);
    if ((appId === 'morning' || appId === 'evening') && isTimeVariant(item.text)) {
      timeVariants.push({ categoryId: appId, itemId: item.id, preview: item.text.slice(0, 60) });
    }
    if (PRESENTATION_FORMS.test(item.text)) {
      presentationForms.push({ categoryId: appId, itemId: item.id });
    }
    if (!split && containsParentheticalRepetitionNote(item.text)) {
      unremovedNotes.push({ categoryId: appId, itemId: item.id });
    }
  };

  for (const sourceItem of sourceCategory.array) {
    const text = normalizeText(sourceItem.text);
    const split = splitCombinedSurahs(text);
    let count = 1;
    const countDefaulted = !isPositiveInteger(sourceItem.count);
    if (isPositiveInteger(sourceItem.count)) count = sourceItem.count;

    if (split) {
      splitKeys.add(`${sourceCategory.id}:${sourceItem.id}`);
      stats.partsCreated += split.parts.length;
      split.parts.forEach((partText, partIndex) => {
        const partNumber = partIndex + 1;
        const id = `${appId}-${String(nextNumber).padStart(3, '0')}`;
        nextNumber += 1;
        const origin = `adhkar-json:${sourceCategory.id}:${sourceItem.id}:${partNumber}`;
        const kept = reviewed.get(origin);
        if (kept) {
          const preservedItem = { ...kept, id };
          stats.preserved += 1;
          pushItem(preservedItem, true);
          return;
        }
        if (countDefaulted) {
          defaulted.push({ categoryId: appId, itemId: id, origin, rawCount: sourceItem.count });
        }
        const item: OutputItem = {
          id,
          type: 'quran',
          text: partText,
          count,
          status: 'imported',
          origin,
        };
        if (split.note) item.note = split.note;
        pushItem(item, true);
      });
      continue;
    }

    const id = `${appId}-${String(nextNumber).padStart(3, '0')}`;
    nextNumber += 1;
    const origin = `adhkar-json:${sourceCategory.id}:${sourceItem.id}`;
    const kept = reviewed.get(origin);
    if (kept) {
      stats.preserved += 1;
      pushItem({ ...kept, id }, false);
      continue;
    }
    if (countDefaulted) {
      defaulted.push({ categoryId: appId, itemId: id, origin, rawCount: sourceItem.count });
    }
    pushItem(
      {
        id,
        type: text.includes('﴿') ? 'quran' : 'dhikr',
        text,
        count,
        status: 'imported',
        origin,
      },
      false,
    );
  }

  return items;
}

function main() {
  const source = JSON.parse(readFileSync(sourcePath, 'utf8')) as SourceCategory[];
  mkdirSync(outDir, { recursive: true });
  mkdirSync(reportDir, { recursive: true });

  const existing = loadExistingFiles();
  const mappedSourceIds = new Set<string>();
  const outputCategories: OutputCategory[] = [];
  const defaulted: DefaultedCount[] = [];
  const timeVariants: TimeVariant[] = [];
  const presentationForms: ReportItem[] = [];
  const unremovedNotes: ReportItem[] = [];
  const splitKeys = new Set<string>();
  const stats = { preserved: 0, partsCreated: 0 };

  for (const mapping of categoryMappings) {
    const sourceCategory = findSourceCategory(source, mapping.sourceCategory);
    mappedSourceIds.add(String(sourceCategory.id));
    const items = importCategoryItems(
      mapping.appId,
      sourceCategory,
      findReviewedByOrigin(existing.get(mapping.appId)),
      defaulted,
      timeVariants,
      presentationForms,
      unremovedNotes,
      splitKeys,
      stats,
    );
    outputCategories.push({ id: mapping.appId, title: mapping.title, items });
  }

  for (const sourceCategory of source) {
    if (mappedSourceIds.has(String(sourceCategory.id))) continue;
    if (!sourceCategory.array || sourceCategory.array.length < 1) continue;
    const appId = `hisn-${sourceCategory.id}`;
    const items = importCategoryItems(
      appId,
      sourceCategory,
      findReviewedByOrigin(existing.get(appId)),
      defaulted,
      timeVariants,
      presentationForms,
      unremovedNotes,
      splitKeys,
      stats,
    );
    outputCategories.push({
      id: appId,
      title: normalizeImportedTitle(sourceCategory.category),
      items,
    });
  }

  const keepFiles = new Set(outputCategories.map((category) => `${category.id}.json`));
  for (const name of readdirSync(outDir)) {
    if (name.endsWith('.json') && !keepFiles.has(name)) unlinkSync(join(outDir, name));
  }

  for (const category of outputCategories) {
    writeFileSync(join(outDir, `${category.id}.json`), `${JSON.stringify(category, null, 2)}\n`);
  }
  writeFileSync(indexPath, generateIndex(outputCategories));

  const totalItems = outputCategories.reduce((sum, category) => sum + category.items.length, 0);
  const uniqueTimeVariantIds = new Set(
    timeVariants.map((entry) => entry.itemId.replace(/^(morning|evening)-/, '')),
  );

  const lines = [
    '# Import report',
    '',
    '## Totals',
    '',
    `- categories: ${outputCategories.length}`,
    `- items: ${totalItems}`,
    `- split source items: ${splitKeys.size}`,
    `- parts created: ${stats.partsCreated}`,
    '',
    '## Counts per category',
    '',
    ...outputCategories.map((category) => `- ${category.id}: ${category.items.length}`),
    '',
    '## Defaulted counts',
    '',
    ...(defaulted.length === 0
      ? ['- none']
      : defaulted.map(
          (entry) =>
            `- ${entry.categoryId} ${entry.itemId} (${entry.origin}): ${JSON.stringify(entry.rawCount)} → 1`,
        )),
    '',
    '## Time-variant items (morning/evening)',
    '',
    ...(timeVariants.length === 0
      ? ['- none']
      : timeVariants.map((entry) => `- ${entry.itemId}: ${entry.preview}`)),
    '',
    '## Items with Arabic Presentation Forms',
    '',
    ...(presentationForms.length === 0
      ? ['- none']
      : presentationForms.map((entry) => `- ${entry.itemId}`)),
    '',
    '## Unremoved parenthetical repetition notes',
    '',
    ...(unremovedNotes.length === 0
      ? ['- none']
      : unremovedNotes.map((entry) => `- ${entry.itemId}`)),
    '',
  ];
  writeFileSync(reportPath, lines.join('\n'));

  console.log(
    `Imported categories=${outputCategories.length} items=${totalItems} split=${splitKeys.size} parts=${stats.partsCreated} defaulted=${defaulted.length} time-variant=${uniqueTimeVariantIds.size} presentation=${presentationForms.length} unremoved-notes=${unremovedNotes.length} preserved=${stats.preserved}`,
  );
}

main();
