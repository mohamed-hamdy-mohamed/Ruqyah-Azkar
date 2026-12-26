import { getPhase } from '@/features/azkar/phase';
import { useSettingsStore } from '@/features/settings/store';
import { tasbeehPresets } from '@/features/tasbeeh/presets';
import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import { levels } from './levels';
import {
  channelIdForSound,
  ensureChannels,
  ensurePermission,
  getPermissionState,
  isExpoGo,
} from './notifications';
import { pickReminder } from './pool';
import { createSeededRng, seededInt } from './rng';
import { useRemindersStore } from './store';

const MAX_NOTIFICATIONS = 60;
const MIN_LEAD_MS = 60_000;
const DEBOUNCE_MS = 500;
const MAX_DAYS = 21;

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let running: Promise<void> | null = null;
let queued = false;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

async function cancelAll(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

async function scheduleAt(
  when: Date,
  title: string,
  body: string,
  route: string,
  sound: boolean,
  vibration: boolean,
): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: { route },
      sound: sound ? 'default' : false,
      vibrate: vibration ? [0, 250, 250, 250] : undefined,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: when,
      channelId: channelIdForSound(sound),
    },
  });
}

async function runReschedule(): Promise<void> {
  if (Platform.OS === 'web') return;
  const reminders = useRemindersStore.getState();
  const permission = await getPermissionState();

  if (!reminders.enabled || permission !== 'granted' || isExpoGo()) {
    await cancelAll();
    return;
  }

  await ensureChannels();
  await cancelAll();

  const settings = useSettingsStore.getState();
  const level = levels[reminders.frequency];
  const now = Date.now();
  const earliest = now + MIN_LEAD_MS;
  let scheduled = 0;
  let dayOffset = 0;

  while (scheduled < MAX_NOTIFICATIONS && dayOffset < MAX_DAYS) {
    const day = addDays(startOfDay(new Date()), dayOffset);
    const key = dateKey(day);
    const count = seededInt(`${key}:count`, level.min, level.max);
    const windowStartMin = reminders.fromHour * 60;
    const windowEndMin = reminders.toHour * 60;
    const span = Math.max(1, windowEndMin - windowStartMin);
    const interval = span / count;

    for (let slotIndex = 0; slotIndex < count && scheduled < MAX_NOTIFICATIONS; slotIndex += 1) {
      const rng = createSeededRng(`${key}:${slotIndex}:time`);
      const intervalStart = windowStartMin + slotIndex * interval;
      const center = intervalStart + interval / 2;
      const jitter = (rng() * 2 - 1) * interval * 0.25;
      const rawMinutes = Math.min(
        windowEndMin - 1 / 60,
        Math.max(intervalStart, center + jitter),
      );
      const hours = Math.floor(rawMinutes / 60);
      const minutesFloat = rawMinutes - hours * 60;
      const minutes = Math.floor(minutesFloat);
      const seconds = Math.floor((minutesFloat - minutes) * 60);
      const slotDate = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        hours,
        minutes,
        seconds,
        0,
      );

      if (slotDate.getTime() < earliest) continue;
      if (slotDate.getHours() < reminders.fromHour || slotDate.getHours() >= reminders.toHour) {
        continue;
      }

      const phase = getPhase(slotDate, settings);
      const reminder = pickReminder(phase, key, slotIndex);
      if (!reminder) continue;

      await scheduleAt(
        slotDate,
        reminder.title,
        reminder.body,
        reminder.route,
        reminders.sound,
        reminders.vibration,
      );
      scheduled += 1;
    }

    dayOffset += 1;
  }
}

export async function rescheduleReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (running) {
      queued = true;
      await running;
      return;
    }
    running = runReschedule().finally(() => {
      running = null;
    });
    await running;
    if (queued) {
      queued = false;
      await rescheduleReminders();
    }
  } catch {
    // Never crash the app because of reminder scheduling.
  }
}

export function scheduleRemindersDebounced(): void {
  if (Platform.OS === 'web') return;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void rescheduleReminders();
  }, DEBOUNCE_MS);
}

function storesHydrated(): boolean {
  return useRemindersStore.persist.hasHydrated() && useSettingsStore.persist.hasHydrated();
}

export function startReminderScheduler(): () => void {
  if (Platform.OS === 'web') return () => {};
  let cancelled = false;
  const unsubscribers: (() => void)[] = [];

  const tryStart = () => {
    if (cancelled || !storesHydrated()) return;
    scheduleRemindersDebounced();
  };

  if (storesHydrated()) {
    tryStart();
  } else {
    unsubscribers.push(useRemindersStore.persist.onFinishHydration(tryStart));
    unsubscribers.push(useSettingsStore.persist.onFinishHydration(tryStart));
  }

  unsubscribers.push(
    useRemindersStore.subscribe((state, prev) => {
      if (
        state.enabled !== prev.enabled ||
        state.frequency !== prev.frequency ||
        state.fromHour !== prev.fromHour ||
        state.toHour !== prev.toHour ||
        state.sound !== prev.sound ||
        state.vibration !== prev.vibration
      ) {
        scheduleRemindersDebounced();
      }
    }),
  );

  const appState = AppState.addEventListener('change', (status) => {
    if (status === 'active') scheduleRemindersDebounced();
  });

  return () => {
    cancelled = true;
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    unsubscribers.forEach((unsubscribe) => unsubscribe());
    appState.remove();
  };
}

export async function scheduleTestNotification(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (isExpoGo()) return;
    const granted = await ensurePermission();
    if (!granted) return;
    await ensureChannels();
    const reminders = useRemindersStore.getState();
    const preset = tasbeehPresets[0];
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'ذكر',
        body: preset?.text ?? '',
        data: { route: '/(tabs)/tasbeeh' },
        sound: reminders.sound ? 'default' : false,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
        channelId: channelIdForSound(reminders.sound),
      },
    });
  } catch {
    // Never crash the app because of a test notification.
  }
}
