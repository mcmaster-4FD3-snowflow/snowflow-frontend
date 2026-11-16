import { isValidEmail, normalizeEmail } from '@/lib/validation';

test.each([
  ['  Driver@Example.COM  ', 'driver@example.com'],
  ['\tmanager@snowflow.io\n', 'manager@snowflow.io'],
  ['already@lower.case', 'already@lower.case'],
  ['   ', ''],
])('normalizeEmail(%j) -> %j', (input, expected) => {
  expect(normalizeEmail(input)).toBe(expected);
});

test.each(['driver@example.com', '  driver@example.com  ', 'DRIVER@EXAMPLE.COM', 'first.last+tag@sub.example.co.uk'])(
  'accepts %j',
  (value) => {
    expect(isValidEmail(value)).toBe(true);
  }
);

test.each([
  '',
  '   ',
  'driver.example.com',
  'driver@example',
  '@example.com',
  'driver@.com',
  'driver@example.',
  'dri ver@example.com',
  'driver@exa mple.com',
  'driver@@example.com',
  'driver@ex@ample.com',
])('rejects %j', (value) => {
  expect(isValidEmail(value)).toBe(false);
});
