import { AuthApiError, AuthError } from '@supabase/supabase-js';

import { describeAuthError } from '@/features/auth/errors';

const GENERIC = 'Something went wrong. Please try again.';
const NETWORK = "Can't reach SnowFlow. Check your connection and try again.";
const RAW = 'raw server message: stack trace & internals';

test.each([
  ['invalid_credentials', 'Incorrect email or password.'],
  ['email_not_confirmed', 'Confirm your email address before signing in.'],
  ['user_banned', 'This account has been disabled. Contact your manager.'],
  ['user_not_found', 'Incorrect email or password.'],
  ['over_request_rate_limit', 'Too many attempts. Wait a moment and try again.'],
  ['over_email_send_rate_limit', 'Too many requests. Wait a few minutes and try again.'],
  ['weak_password', 'Choose a stronger password.'],
  ['same_password', "Choose a password you haven't used before."],
  ['session_expired', 'Your session expired. Sign in again.'],
  ['validation_failed', 'Check the details you entered and try again.'],
])('maps AuthError code %s to friendly copy', (code, expected) => {
  expect(describeAuthError(new AuthError(RAW, 400, code))).toBe(expected);
  expect(describeAuthError(new AuthApiError(RAW, 422, code))).toBe(expected);
});

test('prefers the code mapping even when the status looks like a network failure', () => {
  expect(describeAuthError(new AuthError(RAW, 0, 'invalid_credentials'))).toBe('Incorrect email or password.');
});

test.each(['Failed to fetch', 'Network request failed', 'NetworkError when attempting to fetch resource.'])(
  'treats TypeError(%j) as a network failure',
  (message) => {
    expect(describeAuthError(new TypeError(message))).toBe(NETWORK);
  }
);

test('treats unrelated TypeErrors as generic failures', () => {
  expect(describeAuthError(new TypeError("Cannot read properties of undefined (reading 'id')"))).toBe(GENERIC);
});

test.each([
  ['status undefined', undefined],
  ['status 0', 0],
])('treats an AuthError with an unknown code and %s as a network failure', (_label, status) => {
  expect(describeAuthError(new AuthError(RAW, status, 'something_new'))).toBe(NETWORK);
  expect(describeAuthError(new AuthError(RAW, status))).toBe(NETWORK);
});

test.each([400, 500])('treats an AuthError with an unknown code and status %i as generic', (status) => {
  expect(describeAuthError(new AuthError(RAW, status, 'something_new'))).toBe(GENERIC);
  expect(describeAuthError(new AuthError(RAW, status))).toBe(GENERIC);
});

test.each([
  ['a string', RAW],
  ['null', null],
  ['undefined', undefined],
  ['a plain Error', new Error(RAW)],
  ['an error-shaped object', { message: RAW, code: 'invalid_credentials', status: 400 }],
])('treats %s as generic', (_label, value) => {
  expect(describeAuthError(value)).toBe(GENERIC);
});

test('never surfaces the raw error message', () => {
  const inputs: unknown[] = [
    new AuthError(RAW, 400, 'invalid_credentials'),
    new AuthError(RAW, 0),
    new AuthError(RAW, 418, 'teapot'),
    new TypeError(`fetch ${RAW}`),
    new Error(RAW),
    RAW,
  ];

  for (const input of inputs) {
    expect(describeAuthError(input)).not.toContain('raw server message');
  }
});
