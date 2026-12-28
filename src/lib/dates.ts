// Dates are stored as plain "YYYY-MM-DD" text, so they mean the same day on both phones.

const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(year: number, month: number, day: number): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

/** Local midday, so daylight saving changes never shift the day. */
export function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

/** "Today", "Yesterday", "24 Dec", or "24 Dec 2025" for another year. */
export function dayLabel(iso: string, today: string): string {
  if (iso === today) return 'Today';
  const y = fromISO(today);
  y.setDate(y.getDate() - 1);
  if (iso === toISO(y.getFullYear(), y.getMonth(), y.getDate())) return 'Yesterday';
  return fromISO(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(iso.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }),
  });
}

/** The days of a month (month is 0-11), with leading nulls so that weeks start on Monday. */
export function monthGrid(year: number, month: number): (string | null)[] {
  const lead = (new Date(year, month, 1, 12).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0, 12).getDate();
  return [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: days }, (_, i) => toISO(year, month, i + 1)),
  ];
}
