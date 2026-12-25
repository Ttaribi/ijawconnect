const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatTime(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "Sat, Jan 17, 7:00 PM" */
export function formatEventDate(iso: string): string {
  const d = new Date(iso);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${formatTime(d)}`;
}

/** "Sat, Jan 17, 7:00 to 10:00 PM" on one day, otherwise both full dates. */
export function formatEventRange(startIso: string, endIso: string | null): string {
  if (!endIso) return formatEventDate(startIso);
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (start.toDateString() === end.toDateString()) {
    return `${formatEventDate(startIso)} to ${formatTime(end)}`;
  }
  return `${formatEventDate(startIso)} to ${formatEventDate(endIso)}`;
}

export function monthShort(iso: string): string {
  return MONTHS[new Date(iso).getMonth()].toUpperCase();
}

export function dayOfMonth(iso: string): string {
  return String(new Date(iso).getDate());
}

/** Short label for chat lists: time today, weekday this week, otherwise date. */
export function formatChatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const days = (now.getTime() - d.getTime()) / 86400000;
  if (d.toDateString() === now.toDateString()) return formatTime(d);
  if (days < 7) return DAYS[d.getDay()];
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "1 member", "3 members" */
export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}
