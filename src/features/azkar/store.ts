import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { appStorage } from '@/lib/storage';
import type { Category } from './types';

function todayLocal(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function countKey(categoryId: string, dhikrId: string): string {
  return `${categoryId}:${dhikrId}`;
}

function doneCount(counts: Record<string, number>, category: Category): number {
  return category.items.filter((item) => (counts[countKey(category.id, item.id)] ?? 0) >= item.count).length;
}

type AzkarState = {
  day: string;
  counts: Record<string, number>;
  increment: (categoryId: string, dhikrId: string, target: number) => number;
  ensureToday: () => void;
  resetToday: () => void;
};

export const useAzkarStore = create<AzkarState>()(
  persist(
    (set, get) => ({
      day: todayLocal(),
      counts: {},
      ensureToday: () => {
        const today = todayLocal();
        if (get().day !== today) set({ day: today, counts: {} });
      },
      increment: (categoryId, dhikrId, target) => {
        get().ensureToday();
        const key = countKey(categoryId, dhikrId);
        const current = get().counts[key] ?? 0;
        const next = Math.min(current + 1, target);
        if (next !== current) set({ counts: { ...get().counts, [key]: next } });
        return next;
      },
      resetToday: () => {
        get().ensureToday();
        set({ counts: {} });
      },
    }),
    {
      name: 'azkar-progress',
      storage: createJSONStorage(() => appStorage),
      partialize: (state) => ({ day: state.day, counts: state.counts }),
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as Partial<Pick<AzkarState, 'day' | 'counts'>>;
        const today = todayLocal();
        if (stored.day !== today) return { ...current, day: today, counts: {} };
        return { ...current, day: stored.day, counts: stored.counts ?? {} };
      },
      onRehydrateStorage: () => (state) => {
        state?.ensureToday();
      },
    },
  ),
);

export function getCount(categoryId: string, dhikrId: string): number {
  return useAzkarStore.getState().counts[countKey(categoryId, dhikrId)] ?? 0;
}

export function getDoneCount(category: Category): number {
  return doneCount(useAzkarStore.getState().counts, category);
}

export function selectDoneCount(category: Category) {
  return (state: AzkarState) => doneCount(state.counts, category);
}
