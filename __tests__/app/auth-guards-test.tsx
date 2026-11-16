import { act } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { apiGet } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { makeProfile, makeRoute, makeSession } from '@test-utils/factories';
import type { SupabaseMock } from '@test-utils/supabaseMock';

jest.mock('@/lib/supabase', () => ({ supabase: require('@test-utils/supabaseMock').createSupabaseMock() }));
jest.mock('@/lib/api', () => require('@test-utils/apiMock').createApiMock());
// expo-sqlite's localStorage has no native module under Jest.
jest.mock('@/lib/keyValueStorage', () => ({ keyValueStorage: undefined }));
jest.mock('@/features/routes/components/AssignedRouteMap', () => ({ __esModule: true, default: () => null }));

// The first render loads and transforms the whole route tree, which can exceed 5s on a cold cache.
jest.setTimeout(20_000);

const supabaseMock = supabase as unknown as SupabaseMock;

function renderApp(initialUrl: string) {
  return renderRouter({ appDir: 'src/app', overrides: {} }, { initialUrl });
}

/** Tab bar buttons are named by their icon glyphs followed by the label. */
function tab(label: string) {
  return screen.queryByRole('button', { name: new RegExp(`(^|\\s)${label}$`) });
}

beforeEach(() => {
  // clearMocks keeps implementations, so restore the signed-out defaults on the shared client.
  supabaseMock.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
  supabaseMock.mock.query.maybeSingle.mockResolvedValue({ data: null, error: null });
  jest.mocked(apiGet).mockImplementation(async (path: string) => (path === '/driver/route' ? makeRoute() : []));
});

describe('signed out', () => {
  test.each(['/jobs', '/'])('opening %s ends on the sign-in screen', async (initialUrl) => {
    await renderApp(initialUrl);

    expect(screen).toHavePathname('/sign-in');
    expect(screen.getByText('Sign in to your SnowFlow account')).toBeOnTheScreen();
    expect(tab('Overview')).not.toBeOnTheScreen();
  });

  test('forgot-password is reachable', async () => {
    await renderApp('/forgot-password');

    expect(screen).toHavePathname('/forgot-password');
    expect(screen.getByText('Reset your SnowFlow password')).toBeOnTheScreen();
  });

  test('reset-password is reachable and explains the link is invalid', async () => {
    await renderApp('/reset-password');

    expect(screen).toHavePathname('/reset-password');
    expect(
      screen.getByText('This reset link is invalid or has expired. Request a new one to continue.')
    ).toBeOnTheScreen();
  });

  test('an unknown path renders the not-found screen', async () => {
    await renderApp('/does-not-exist');

    expect(screen).toHavePathname('/does-not-exist');
    expect(screen.getByText('Page not found')).toBeOnTheScreen();
  });
});

describe('signed in', () => {
  beforeEach(() => {
    supabaseMock.mock.signIn(makeSession(), makeProfile('driver'));
  });

  test('sign-in is not accessible and redirects into the app', async () => {
    await renderApp('/sign-in');

    expect(screen).toHavePathname('/');
    expect(tab('Overview')).toBeSelected();
    expect(screen.queryByText('Sign in to your SnowFlow account')).not.toBeOnTheScreen();
  });

  test('forgot-password is not accessible and redirects into the app', async () => {
    await renderApp('/forgot-password');

    expect(screen).toHavePathname('/');
    expect(screen.queryByText('Reset your SnowFlow password')).not.toBeOnTheScreen();
  });

  test('reset-password is reachable and shows the new password form', async () => {
    await renderApp('/reset-password');

    expect(screen).toHavePathname('/reset-password');
    expect(screen.getByText('New password')).toBeOnTheScreen();
  });

  test('signing out moves the user to the sign-in screen', async () => {
    await renderApp('/jobs');
    expect(screen).toHavePathname('/jobs');

    await act(async () => {
      supabaseMock.mock.emitAuthChange(null, 'SIGNED_OUT');
    });

    expect(screen).toHavePathname('/sign-in');
    expect(screen.getByText('Sign in to your SnowFlow account')).toBeOnTheScreen();
    expect(tab('Overview')).not.toBeOnTheScreen();
  });
});
