import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useSettingsStore } from '@/features/settings/store';

export type Phase = 'morning' | 'evening' | 'sleep';

type PhaseHours = {
  morningStartHour: number;
  eveningStartHour: number;
  sleepStartHour: number;
};

const FALLBACK_HOURS: PhaseHours = {
  morningStartHour: 6,
  eveningStartHour: 18,
  sleepStartHour: 22,
};

export const phaseCategoryId: Record<Phase, string> = {
  morning: 'morning',
  evening: 'evening',
  sleep: 'sleep',
};

export const phaseCopy: Record<Phase, { subtitle: string; button: string }> = {
  morning: {
    subtitle: 'وقت أذكار الصباح، ابدأ يومك بذكر الله',
    button: 'ابدأ أذكار الصباح',
  },
  evening: {
    subtitle: 'وقت أذكار المساء، اختم يومك بذكر الله',
    button: 'ابدأ أذكار المساء',
  },
  sleep: {
    subtitle: 'حان وقت النوم، لا تنس أذكار النوم',
    button: 'ابدأ أذكار النوم',
  },
};

function resolvedHours(s: PhaseHours): PhaseHours {
  const { morningStartHour, eveningStartHour, sleepStartHour } = s;
  if (morningStartHour < eveningStartHour && eveningStartHour < sleepStartHour) {
    return s;
  }
  return FALLBACK_HOURS;
}

export function getPhase(date: Date, s: PhaseHours): Phase {
  const hours = resolvedHours(s);
  const hour = date.getHours();
  if (hour >= hours.morningStartHour && hour < hours.eveningStartHour) return 'morning';
  if (hour >= hours.eveningStartHour && hour < hours.sleepStartHour) return 'evening';
  return 'sleep';
}

export function useCurrentPhase(): Phase {
  const morningStartHour = useSettingsStore((s) => s.morningStartHour);
  const eveningStartHour = useSettingsStore((s) => s.eveningStartHour);
  const sleepStartHour = useSettingsStore((s) => s.sleepStartHour);
  const hours = { morningStartHour, eveningStartHour, sleepStartHour };
  const [phase, setPhase] = useState<Phase>(() => getPhase(new Date(), hours));

  useEffect(() => {
    const recompute = () => {
      setPhase(getPhase(new Date(), { morningStartHour, eveningStartHour, sleepStartHour }));
    };
    recompute();
    const interval = setInterval(recompute, 60_000);
    const sub = AppState.addEventListener('change', (status) => {
      if (status === 'active') recompute();
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [morningStartHour, eveningStartHour, sleepStartHour]);

  return phase;
}
