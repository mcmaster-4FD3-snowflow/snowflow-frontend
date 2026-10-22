function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** `01/14/2026`, in the device's local time zone. */
export function formatDate(date: Date): string {
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}`;
}

/** `01/14/2026 01:22 AM`, in the device's local time zone. */
export function formatDateTime(date: Date): string {
  const hours = date.getHours();
  const period = hours < 12 ? 'AM' : 'PM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${formatDate(date)} ${pad(hour12)}:${pad(date.getMinutes())} ${period}`;
}
