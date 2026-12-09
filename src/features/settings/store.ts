import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { appStorage } from '@/lib/storage';

const MIN_SCALE = 0.8;
const MAX_SCALE = 1.6;
const STEP = 0.1;

function clampScale(value: number): number {
  const rounded = Math.round(value * 10) / 10;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, rounded));
}

type SettingsState = {
  fontScale: number;
  increaseFont: () => void;
  decreaseFont: () => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      fontScale: 1,
      increaseFont: () => set({ fontScale: clampScale(get().fontScale + STEP) }),
      decreaseFont: () => set({ fontScale: clampScale(get().fontScale - STEP) }),
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => appStorage),
      partialize: (state) => ({ fontScale: state.fontScale }),
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as Partial<Pick<SettingsState, 'fontScale'>>;
        return { ...current, fontScale: clampScale(stored.fontScale ?? current.fontScale) };
      },
    },
  ),
);
