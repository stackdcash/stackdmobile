// Pure formatting + date helpers shared across the app.

// Abbreviate very large dollar amounts (trillion and up) so they don't overflow
// the UI. Millions and billions are intentionally left as full numbers for now.
const LARGE_UNITS: { value: number; suffix: string }[] = [
  { value: 1e33, suffix: 'Dc' }, // decillion
  { value: 1e30, suffix: 'No' }, // nonillion
  { value: 1e27, suffix: 'Oc' }, // octillion
  { value: 1e24, suffix: 'Sp' }, // septillion
  { value: 1e21, suffix: 'Sx' }, // sextillion
  { value: 1e18, suffix: 'Qn' }, // quintillion
  { value: 1e15, suffix: 'Q' }, // quadrillion
  { value: 1e12, suffix: 'T' }, // trillion
];

/** "$3.2T" for amounts ≥ 1 trillion (in absolute value), else null. */
function abbreviateLargeCurrency(amount: number): string | null {
  const abs = Math.abs(amount);
  if (abs < 1e12) return null;
  const unit = LARGE_UNITS.find((u) => abs >= u.value);
  if (!unit) return null;
  const sign = amount < 0 ? '-' : '';
  const scaled = (abs / unit.value).toFixed(2).replace(/\.?0+$/, '');
  return `${sign}$${scaled}${unit.suffix}`;
}

/** $1,234.56 (always 2 decimals); $3.2T and up for huge values. */
export function formatCurrency(amount: number): string {
  return (
    abbreviateLargeCurrency(amount) ??
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)
  );
}

/** $1,234 (whole dollars, used for the big safe-to-spend number). */
export function formatDollars(amount: number): string {
  return (
    abbreviateLargeCurrency(amount) ??
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Math.round(amount))
  );
}

/** "$12" or "$12.50" — drops cents when whole; abbreviates ≥ 1T. */
export function formatCompact(amount: number): string {
  return (
    abbreviateLargeCurrency(amount) ??
    (Number.isInteger(amount) ? formatDollars(amount) : formatCurrency(amount))
  );
}

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function weekdayName(date: Date): string {
  return WEEKDAYS[date.getDay()];
}

/** Midnight (local) at the start of the given day. */
export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Local YYYY-MM-DD key for grouping by calendar day. */
export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Whole calendar days from `a` to `b` (b - a), based on local midnights. */
export function daysBetween(a: Date, b: Date): number {
  const ms = startOfDay(b).getTime() - startOfDay(a).getTime();
  return Math.round(ms / 86_400_000);
}

/** Monday 00:00 of the week containing `date` (weeks are Mon–Sun). */
export function startOfWeek(date: Date): Date {
  const d = startOfDay(date);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = (day + 6) % 7; // days since Monday
  d.setDate(d.getDate() - diff);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** "2 hours ago", "Yesterday", "Mar 3". */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const diffMs = now.getTime() - then.getTime();
  const mins = Math.floor(diffMs / 60_000);

  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`;

  const hours = Math.floor(mins / 60);
  if (hours < 24 && startOfDay(then).getTime() === startOfDay(now).getTime()) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }

  const dayDiff = daysBetween(then, now);
  if (dayDiff === 1) return 'Yesterday';
  if (dayDiff < 7) return `${dayDiff} days ago`;

  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** "Mar 3" / "Mar 3, 2026" when in a different year. */
export function formatShortDate(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** Convert a Date to a YYYY-MM-DD string for <input type="date"> and DB dates. */
export function toDateInputValue(date: Date): string {
  return dayKey(date);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
