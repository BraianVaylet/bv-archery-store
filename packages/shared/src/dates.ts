const DAY_MS = 24 * 60 * 60 * 1000;
const RELATIVE_DAYS = 30;

/** El formato sueco es `aaaa-mm-dd`: sirve para contar días y para armar la fecha. */
const ARGENTINE_DAY = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Argentina/Buenos_Aires',
});

export const argentineYear = (date: Date) => Number(ARGENTINE_DAY.format(date).slice(0, 4));

/** «Hoy», «Ayer», «Hace 3 días» y, pasados los 30, `dd/mm/aaaa`. El día es el de Argentina. */
export function formatRelativeDate(date: Date, now: Date): string {
  const day = ARGENTINE_DAY.format(date);
  const today = ARGENTINE_DAY.format(now);
  const days = (Date.parse(today) - Date.parse(day)) / DAY_MS;

  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  if (days <= RELATIVE_DAYS) return `Hace ${days} días`;
  return day.split('-').reverse().join('/');
}
