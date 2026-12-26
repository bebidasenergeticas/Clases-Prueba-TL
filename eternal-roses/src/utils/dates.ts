const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** "2027-02-14" → "14 de febrero de 2027". Sin zonas horarias de por medio. */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return y && m && d ? `${d} de ${MONTHS[m - 1]} de ${y}` : '';
}

export interface Elapsed {
  /** true si la fecha aún no llega: es una cuenta regresiva. */
  future: boolean;
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Tiempo de calendario entre una fecha local y `now`. */
export function elapsedSince(iso: string, now: Date): Elapsed | null {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  const future = date > now;
  const a = future ? now : date;
  const b = future ? date : now;
  // Suma meses completos mientras quepan; el día 31 se ajusta al fin de mes.
  const plus = (n: number): Date => {
    const t = new Date(a);
    t.setDate(1);
    t.setMonth(a.getMonth() + n);
    t.setDate(Math.min(a.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()));
    return t;
  };
  let total = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (plus(total) > b) total--;
  let ms = b.getTime() - plus(total).getTime();
  const take = (unit: number): number => {
    const n = Math.floor(ms / unit);
    ms -= n * unit;
    return n;
  };
  return {
    future,
    years: Math.floor(total / 12),
    months: total % 12,
    days: take(86_400_000),
    hours: take(3_600_000),
    minutes: take(60_000),
    seconds: take(1000),
  };
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** "3 años, 2 meses y 14 días" (omite lo que vale cero). */
export function elapsedText(e: Elapsed): string {
  const parts = [
    e.years && plural(e.years, 'año', 'años'),
    e.months && plural(e.months, 'mes', 'meses'),
    e.days && plural(e.days, 'día', 'días'),
  ].filter((x): x is string => !!x);
  if (!parts.length) return e.future ? 'menos de un día' : 'hoy';
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}` : parts[0]!;
}

export const clockText = (e: Elapsed): string => [e.hours, e.minutes, e.seconds].map((n) => String(n).padStart(2, '0')).join(':');
