import { AuthError } from '@supabase/supabase-js';

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';
const NETWORK_MESSAGE = "Can't reach SnowFlow. Check your connection and try again.";

const BY_CODE: Record<string, string> = {
  invalid_credentials: 'Incorrect email or password.',
  email_not_confirmed: 'Confirm your email address before signing in.',
  user_banned: 'This account has been disabled. Contact your manager.',
  user_not_found: 'Incorrect email or password.',
  over_request_rate_limit: 'Too many attempts. Wait a moment and try again.',
  over_email_send_rate_limit: 'Too many requests. Wait a few minutes and try again.',
  weak_password: 'Choose a stronger password.',
  same_password: "Choose a password you haven't used before.",
  session_expired: 'Your session expired. Sign in again.',
  validation_failed: 'Check the details you entered and try again.',
};

function looksLikeNetworkFailure(error: unknown): boolean {
  return error instanceof TypeError && /network|fetch/i.test(error.message);
}

/** Maps Supabase failures to user-facing copy. Raw messages are never surfaced. */
export function describeAuthError(error: unknown): string {
  if (looksLikeNetworkFailure(error)) {
    return NETWORK_MESSAGE;
  }

  if (error instanceof AuthError) {
    if (error.code && BY_CODE[error.code]) {
      return BY_CODE[error.code];
    }
    if (error.status === undefined || error.status === 0) {
      return NETWORK_MESSAGE;
    }
  }

  return GENERIC_MESSAGE;
}
