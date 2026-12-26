export const levels = {
  rare: { label: 'نادر', min: 3, max: 5 },
  low: { label: 'منخفض', min: 6, max: 10 },
  medium: { label: 'متوسط', min: 11, max: 17 },
  high: { label: 'عالي', min: 20, max: 30 },
} as const;

export type ReminderFrequency = keyof typeof levels;

export const frequencyIds = Object.keys(levels) as ReminderFrequency[];

export function isReminderFrequency(value: unknown): value is ReminderFrequency {
  return typeof value === 'string' && value in levels;
}
