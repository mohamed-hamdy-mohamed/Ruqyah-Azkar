import { getCategory } from '@/data/azkar';
import { phaseCategoryId, type Phase } from '@/features/azkar/phase';
import { tasbeehPresets } from '@/features/tasbeeh/presets';
import { createSeededRng } from './rng';

export const salawat = {
  id: 'salawat',
  text: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
} as const;

export type ReminderCandidate = {
  key: string;
  title: string;
  body: string;
  route: string;
};

const TASBEEH_ROUTE = '/(tabs)/tasbeeh';
const SHORT_SHARE = 0.4;

function isShortAdhkar(text: string): boolean {
  return text.length <= 120 && !text.includes('*');
}

export function buildPool(phase: Phase): ReminderCandidate[] {
  const short: ReminderCandidate[] = [
    ...tasbeehPresets.map((preset) => ({
      key: `tasbeeh:${preset.id}`,
      title: 'ذكر',
      body: preset.text,
      route: TASBEEH_ROUTE,
    })),
    {
      key: salawat.id,
      title: 'ذكر',
      body: salawat.text,
      route: TASBEEH_ROUTE,
    },
  ];

  const categoryId = phaseCategoryId[phase];
  const category = getCategory(categoryId);
  const phaseItems: ReminderCandidate[] = (category?.items ?? [])
    .filter((item) => isShortAdhkar(item.text))
    .map((item) => ({
      key: `${categoryId}:${item.id}`,
      title: category?.title ?? '',
      body: item.text,
      route: `/category/${categoryId}`,
    }));

  return [...short, ...phaseItems];
}

export function pickReminder(phase: Phase, dateKey: string, slotIndex: number): ReminderCandidate {
  const pool = buildPool(phase);
  const short = pool.filter((item) => item.route === TASBEEH_ROUTE);
  const phaseItems = pool.filter((item) => item.route !== TASBEEH_ROUTE);
  const rng = createSeededRng(`${dateKey}:${slotIndex}`);
  const useShort = phaseItems.length === 0 || rng() < SHORT_SHARE;
  const group = useShort && short.length > 0 ? short : phaseItems.length > 0 ? phaseItems : short;
  const index = Math.min(group.length - 1, Math.floor(rng() * group.length));
  return group[index] ?? short[0] ?? pool[0];
}
