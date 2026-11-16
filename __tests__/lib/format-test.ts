import { formatDate, formatDateTime } from '@/lib/format';

// Dates are built from local-time components so the output is independent of the machine's time zone.
test.each([
  [new Date(2026, 0, 14), '01/14/2026'],
  [new Date(2026, 11, 31, 23, 59), '12/31/2026'],
  [new Date(2027, 8, 5, 12), '09/05/2027'],
])('formatDate(%s) -> %s', (date, expected) => {
  expect(formatDate(date)).toBe(expected);
});

test.each([
  [new Date(2026, 0, 14, 0, 0), '01/14/2026 12:00 AM'],
  [new Date(2026, 0, 14, 1, 22), '01/14/2026 01:22 AM'],
  [new Date(2026, 0, 14, 11, 59), '01/14/2026 11:59 AM'],
  [new Date(2026, 0, 14, 12, 0), '01/14/2026 12:00 PM'],
  [new Date(2026, 0, 14, 13, 5), '01/14/2026 01:05 PM'],
  [new Date(2026, 6, 4, 23, 9), '07/04/2026 11:09 PM'],
])('formatDateTime(%s) -> %s', (date, expected) => {
  expect(formatDateTime(date)).toBe(expected);
});
