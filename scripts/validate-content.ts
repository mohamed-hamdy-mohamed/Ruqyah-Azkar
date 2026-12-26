/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = join(root, 'src/data/azkar');
const release = process.argv.includes('--release');

const itemSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+-\d{3}$/),
  type: z.enum(['quran', 'dhikr']),
  text: z.string(),
  count: z.number().int().min(1).max(1000),
  status: z.enum(['imported', 'reviewed']),
  source: z.string().optional(),
  grade: z.string().optional(),
  reference: z.string().optional(),
  origin: z.string().optional(),
  note: z.string().optional(),
  sample: z.boolean().optional(),
});

const categorySchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1),
  items: z.array(itemSchema),
});

type Category = z.infer<typeof categorySchema>;

function arabicLetterPresent(text: string): boolean {
  return /[\u0621-\u064A]/.test(text);
}

function bracketsBalanced(text: string): boolean {
  let depth = 0;
  for (const char of text) {
    if (char === '﴿') depth += 1;
    if (char === '﴾') {
      depth -= 1;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

function textErrors(text: string): string[] {
  const errors: string[] = [];
  if (text !== text.trim() || text.length === 0) errors.push('text must be non-empty and trimmed');
  if (!arabicLetterPresent(text)) errors.push('text must contain Arabic letters');
  if (text.includes('*')) errors.push('text must not contain *');
  if (/[A-Za-z]/.test(text)) errors.push('text must not contain Latin letters');
  if (text.includes('  ')) errors.push('text must not contain double spaces');
  if (!bracketsBalanced(text)) errors.push('﴿ and ﴾ must be balanced');
  return errors;
}

function main() {
  const files = readdirSync(dataDir)
    .filter((name) => name.endsWith('.json'))
    .sort();

  const errors: string[] = [];
  const seenIds = new Map<string, string>();
  const loaded: { file: string; category: Category }[] = [];

  for (const file of files) {
    const path = join(dataDir, file);
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(path, 'utf8'));
    } catch (error) {
      errors.push(`${file}: invalid JSON (${error instanceof Error ? error.message : String(error)})`);
      continue;
    }

    const parsed = categorySchema.safeParse(raw);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const itemIndex = issue.path[0] === 'items' && typeof issue.path[1] === 'number' ? issue.path[1] : undefined;
        const itemId =
          itemIndex !== undefined &&
          raw &&
          typeof raw === 'object' &&
          Array.isArray((raw as { items?: unknown }).items)
            ? String(((raw as { items: { id?: unknown }[] }).items[itemIndex] as { id?: unknown } | undefined)?.id ?? itemIndex)
            : '-';
        errors.push(`${file} ${itemId}: ${issue.path.join('.') || 'category'} ${issue.message}`);
      }
      continue;
    }

    const category = parsed.data;
    if (release && category.items.length === 0) {
      errors.push(`${file} -: empty category is not allowed in --release`);
    }

    for (const item of category.items) {
      const previous = seenIds.get(item.id);
      if (previous) errors.push(`${file} ${item.id}: duplicate id also in ${previous}`);
      else seenIds.set(item.id, file);

      for (const message of textErrors(item.text)) {
        errors.push(`${file} ${item.id}: ${message}`);
      }
    }

    loaded.push({ file, category });
  }

  for (const { file, category } of loaded) {
    const reviewed = category.items.filter((item) => item.status === 'reviewed').length;
    const missingSource = category.items.filter((item) => !item.source || item.source.trim() === '').length;
    console.log(`${category.id}: total=${category.items.length} reviewed=${reviewed} missingSource=${missingSource}`);
  }

  if (release) {
    let unreviewed = 0;
    let missingSource = 0;
    for (const { file, category } of loaded) {
      for (const item of category.items) {
        if (item.status !== 'reviewed') {
          unreviewed += 1;
          errors.push(`${file} ${item.id}: status is not reviewed`);
        }
        if (!item.source || item.source.trim() === '') {
          missingSource += 1;
          errors.push(`${file} ${item.id}: source is missing or empty`);
        }
      }
    }
    console.log(`release: unreviewed=${unreviewed} missingSource=${missingSource}`);
  }

  for (const error of errors) console.error(error);

  if (errors.length > 0) process.exit(1);
}

main();
