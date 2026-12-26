import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { appStorage } from '@/lib/storage';
import { tasbeehPresets } from './presets';

export type TasbeehTarget = 33 | 100 | 0;
export type TasbeehPresetId = (typeof tasbeehPresets)[number]['id'];

const PRESET_IDS = new Set<string>(tasbeehPresets.map((preset) => preset.id));
const DEFAULT_ID = tasbeehPresets[0].id;

function todayLocal(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function isTarget(value: unknown): value is TasbeehTarget {
  return value === 33 || value === 100 || value === 0;
}

function isPresetId(value: unknown): value is TasbeehPresetId {
  return typeof value === 'string' && PRESET_IDS.has(value);
}

function sanitizeCounts(counts: unknown): Record<string, number> {
  if (!counts || typeof counts !== 'object') return {};
  const next: Record<string, number> = {};
  for (const [id, value] of Object.entries(counts as Record<string, unknown>)) {
    if (!PRESET_IDS.has(id) || typeof value !== 'number' || !Number.isFinite(value)) continue;
    next[id] = Math.max(0, Math.floor(value));
  }
  return next;
}

type TasbeehState = {
  selectedId: TasbeehPresetId;
  counts: Record<string, number>;
  target: TasbeehTarget;
  day: string;
  todayTotal: number;
  select: (id: string) => void;
  setTarget: (t: TasbeehTarget) => void;
  press: () => void;
  resetCurrent: () => void;
  ensureToday: () => void;
};

type PersistedTasbeeh = Partial<Pick<TasbeehState, 'selectedId' | 'counts' | 'target' | 'day' | 'todayTotal'>>;

export const useTasbeehStore = create<TasbeehState>()(
  persist(
    (set, get) => ({
      selectedId: DEFAULT_ID,
      counts: {},
      target: 33,
      day: todayLocal(),
      todayTotal: 0,
      select: (id) => {
        if (isPresetId(id)) set({ selectedId: id });
      },
      setTarget: (t) => {
        if (isTarget(t)) set({ target: t });
      },
      press: () => {
        get().ensureToday();
        const { selectedId, counts, target, todayTotal } = get();
        const current = counts[selectedId] ?? 0;
        const next = target > 0 && current >= target ? 1 : current + 1;
        set({
          counts: { ...counts, [selectedId]: next },
          todayTotal: todayTotal + 1,
        });
      },
      resetCurrent: () => {
        const { selectedId, counts } = get();
        set({ counts: { ...counts, [selectedId]: 0 } });
      },
      ensureToday: () => {
        const today = todayLocal();
        if (get().day !== today) set({ day: today, todayTotal: 0 });
      },
    }),
    {
      name: 'tasbeeh',
      storage: createJSONStorage(() => appStorage),
      partialize: (state) => ({
        selectedId: state.selectedId,
        counts: state.counts,
        target: state.target,
        day: state.day,
        todayTotal: state.todayTotal,
      }),
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as PersistedTasbeeh;
        const today = todayLocal();
        const sameDay = stored.day === today;
        return {
          ...current,
          selectedId: isPresetId(stored.selectedId) ? stored.selectedId : current.selectedId,
          counts: sanitizeCounts(stored.counts),
          target: isTarget(stored.target) ? stored.target : current.target,
          day: today,
          todayTotal: sameDay && typeof stored.todayTotal === 'number' ? Math.max(0, Math.floor(stored.todayTotal)) : 0,
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.ensureToday();
      },
    },
  ),
);

export function selectTasbeehCount(id: string) {
  return (state: TasbeehState) => state.counts[id] ?? 0;
}
