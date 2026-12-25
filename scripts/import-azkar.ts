/// <reference types="node" />
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { categoryMappings, normalizeCategoryName } from './content-config';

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

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = join(root, 'scripts/source/adhkar.json');
const outDir = join(root, 'src/data/azkar');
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

function loadExisting(appId: string): OutputCategory | undefined {
  const path = join(outDir, `${appId}.json`);
  if (!existsSync(path)) return undefined;
  return JSON.parse(readFileSync(path, 'utf8')) as OutputCategory;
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

function main() {
  const source = JSON.parse(readFileSync(sourcePath, 'utf8')) as SourceCategory[];
  mkdirSync(reportDir, { recursive: true });

  const counts: { appId: string; count: number }[] = [];
  const defaulted: DefaultedCount[] = [];
  const timeVariants: TimeVariant[] = [];
  let preserved = 0;

  for (const mapping of categoryMappings) {
    const sourceCategory = findSourceCategory(source, mapping.sourceCategory);
    const existing = loadExisting(mapping.appId);
    const reviewed = findReviewedByOrigin(existing);
    const items: OutputItem[] = [];

    sourceCategory.array.forEach((sourceItem, index) => {
      const n = index + 1;
      const id = `${mapping.appId}-${String(n).padStart(3, '0')}`;
      const origin = `adhkar-json:${sourceCategory.id}:${sourceItem.id}`;
      const kept = reviewed.get(origin);
      if (kept) {
        items.push(kept);
        preserved += 1;
        if ((mapping.appId === 'morning' || mapping.appId === 'evening') && isTimeVariant(kept.text)) {
          timeVariants.push({ categoryId: mapping.appId, itemId: kept.id, preview: kept.text.slice(0, 60) });
        }
        return;
      }

      const text = normalizeText(sourceItem.text);
      let count = 1;
      if (isPositiveInteger(sourceItem.count)) {
        count = sourceItem.count;
      } else {
        defaulted.push({ categoryId: mapping.appId, itemId: id, origin, rawCount: sourceItem.count });
      }

      const item: OutputItem = {
        id,
        type: text.includes('﴿') ? 'quran' : 'dhikr',
        text,
        count,
        status: 'imported',
        origin,
      };
      items.push(item);

      if ((mapping.appId === 'morning' || mapping.appId === 'evening') && isTimeVariant(text)) {
        timeVariants.push({ categoryId: mapping.appId, itemId: id, preview: text.slice(0, 60) });
      }
    });

    const output: OutputCategory = { id: mapping.appId, title: mapping.title, items };
    writeFileSync(join(outDir, `${mapping.appId}.json`), `${JSON.stringify(output, null, 2)}\n`);
    counts.push({ appId: mapping.appId, count: items.length });
  }

  const lines = [
    '# Import report',
    '',
    '## Counts per category',
    '',
    ...counts.map((entry) => `- ${entry.appId}: ${entry.count}`),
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
  ];
  writeFileSync(reportPath, lines.join('\n'));

  const uniqueTimeVariantIds = new Set(
    timeVariants.map((entry) => entry.itemId.replace(/^(morning|evening)-/, '')),
  );
  console.log(
    `Imported ${counts.map((entry) => `${entry.appId}=${entry.count}`).join(', ')}; defaulted=${defaulted.length}; time-variant=${uniqueTimeVariantIds.size}; preserved=${preserved}`,
  );
}

main();
