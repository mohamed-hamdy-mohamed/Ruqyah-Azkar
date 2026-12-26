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

function clampHour(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(23, Math.max(0, Math.round(value)));
}

export type QiblaHeadingSource = 'location' | 'sensors';

function parseHeadingSource(value: unknown): QiblaHeadingSource {
  return value === 'sensors' ? 'sensors' : 'location';
}

type SettingsState = {
  fontScale: number;
  timeAware: boolean;
  morningStartHour: number;
  eveningStartHour: number;
  sleepStartHour: number;
  qiblaHeadingSource: QiblaHeadingSource;
  increaseFont: () => void;
  decreaseFont: () => void;
  setTimeAware: (value: boolean) => void;
  setMorningStartHour: (hour: number) => void;
  setEveningStartHour: (hour: number) => void;
  setSleepStartHour: (hour: number) => void;
  setQiblaHeadingSource: (source: QiblaHeadingSource) => void;
};

type PersistedSettings = Partial<
  Pick<
    SettingsState,
    | 'fontScale'
    | 'timeAware'
    | 'morningStartHour'
    | 'eveningStartHour'
    | 'sleepStartHour'
    | 'qiblaHeadingSource'
  >
>;

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      fontScale: 1,
      timeAware: true,
      morningStartHour: 6,
      eveningStartHour: 18,
      sleepStartHour: 22,
      qiblaHeadingSource: 'location',
      increaseFont: () => set({ fontScale: clampScale(get().fontScale + STEP) }),
      decreaseFont: () => set({ fontScale: clampScale(get().fontScale - STEP) }),
      setTimeAware: (value) => set({ timeAware: Boolean(value) }),
      setMorningStartHour: (hour) => set({ morningStartHour: clampHour(hour) }),
      setEveningStartHour: (hour) => set({ eveningStartHour: clampHour(hour) }),
      setSleepStartHour: (hour) => set({ sleepStartHour: clampHour(hour) }),
      setQiblaHeadingSource: (source) => set({ qiblaHeadingSource: parseHeadingSource(source) }),
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => appStorage),
      partialize: (state) => ({
        fontScale: state.fontScale,
        timeAware: state.timeAware,
        morningStartHour: state.morningStartHour,
        eveningStartHour: state.eveningStartHour,
        sleepStartHour: state.sleepStartHour,
        qiblaHeadingSource: state.qiblaHeadingSource,
      }),
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as PersistedSettings;
        return {
          ...current,
          fontScale: clampScale(stored.fontScale ?? current.fontScale),
          timeAware: stored.timeAware ?? current.timeAware,
          morningStartHour: clampHour(stored.morningStartHour ?? current.morningStartHour),
          eveningStartHour: clampHour(stored.eveningStartHour ?? current.eveningStartHour),
          sleepStartHour: clampHour(stored.sleepStartHour ?? current.sleepStartHour),
          qiblaHeadingSource: parseHeadingSource(stored.qiblaHeadingSource ?? current.qiblaHeadingSource),
        };
      },
    },
  ),
);
