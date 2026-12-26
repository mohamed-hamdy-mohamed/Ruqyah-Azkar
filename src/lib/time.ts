const ARABIC_INDIC = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

function toArabicIndic(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => ARABIC_INDIC[Number(digit)] ?? digit);
}

export function formatHour12Ar(h: number): string {
  const hour = Number.isFinite(h) ? ((Math.round(h) % 24) + 24) % 24 : 0;
  const period = hour < 12 ? 'ص' : 'م';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${toArabicIndic(hour12)}:٠٠ ${period}`;
}
