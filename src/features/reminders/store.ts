import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { appStorage } from '@/lib/storage';
import { isReminderFrequency, type ReminderFrequency } from './levels';

const MIN_WINDOW_HOURS = 4;

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function clampFromHour(value: number, toHour: number): number {
  const maxFrom = Math.max(0, toHour - MIN_WINDOW_HOURS);
  return clampInt(value, 0, maxFrom);
}

function clampToHour(value: number, fromHour: number): number {
  const minTo = Math.min(23, fromHour + MIN_WINDOW_HOURS);
  return clampInt(value, minTo, 23);
}

type RemindersState = {
  enabled: boolean;
  frequency: ReminderFrequency;
  fromHour: number;
  toHour: number;
  sound: boolean;
  vibration: boolean;
  setEnabled: (value: boolean) => void;
  setFrequency: (value: ReminderFrequency) => void;
  setFromHour: (hour: number) => void;
  setToHour: (hour: number) => void;
  setSound: (value: boolean) => void;
  setVibration: (value: boolean) => void;
};

type PersistedReminders = Partial<
  Pick<RemindersState, 'enabled' | 'frequency' | 'fromHour' | 'toHour' | 'sound' | 'vibration'>
>;

function sanitizeWindow(fromHour: unknown, toHour: unknown): { fromHour: number; toHour: number } {
  const rawFrom = typeof fromHour === 'number' ? fromHour : 7;
  const rawTo = typeof toHour === 'number' ? toHour : 22;
  let from = clampInt(rawFrom, 0, 23);
  let to = clampInt(rawTo, 0, 23);
  if (to - from < MIN_WINDOW_HOURS) {
    from = 7;
    to = 22;
  }
  return { fromHour: from, toHour: to };
}

export const useRemindersStore = create<RemindersState>()(
  persist(
    (set, get) => ({
      enabled: false,
      frequency: 'medium',
      fromHour: 7,
      toHour: 22,
      sound: true,
      vibration: true,
      setEnabled: (value) => set({ enabled: Boolean(value) }),
      setFrequency: (value) => {
        if (isReminderFrequency(value)) set({ frequency: value });
      },
      setFromHour: (hour) => {
        const { toHour } = get();
        const next = clampFromHour(hour, toHour);
        if (next < toHour && toHour - next >= MIN_WINDOW_HOURS) set({ fromHour: next });
      },
      setToHour: (hour) => {
        const { fromHour } = get();
        const next = clampToHour(hour, fromHour);
        if (fromHour < next && next - fromHour >= MIN_WINDOW_HOURS) set({ toHour: next });
      },
      setSound: (value) => set({ sound: Boolean(value) }),
      setVibration: (value) => set({ vibration: Boolean(value) }),
    }),
    {
      name: 'reminders',
      storage: createJSONStorage(() => appStorage),
      partialize: (state) => ({
        enabled: state.enabled,
        frequency: state.frequency,
        fromHour: state.fromHour,
        toHour: state.toHour,
        sound: state.sound,
        vibration: state.vibration,
      }),
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as PersistedReminders;
        const window = sanitizeWindow(stored.fromHour, stored.toHour);
        return {
          ...current,
          enabled: stored.enabled ?? current.enabled,
          frequency: isReminderFrequency(stored.frequency) ? stored.frequency : current.frequency,
          fromHour: window.fromHour,
          toHour: window.toHour,
          sound: stored.sound ?? current.sound,
          vibration: stored.vibration ?? current.vibration,
        };
      },
    },
  ),
);
