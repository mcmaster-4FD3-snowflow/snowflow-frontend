import type { Session } from '@supabase/supabase-js';
import { act } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { apiGet } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { makeProfile, makeRoute, makeSession, makeStop } from '@test-utils/factories';
import type { SupabaseMock } from '@test-utils/supabaseMock';

jest.mock('@/lib/supabase', () => ({ supabase: require('@test-utils/supabaseMock').createSupabaseMock() }));
jest.mock('@/lib/api', () => require('@test-utils/apiMock').createApiMock());
// expo-sqlite's localStorage has no native module under Jest.
jest.mock('@/lib/keyValueStorage', () => ({ keyValueStorage: undefined }));
jest.mock('@/features/routes/components/AssignedRouteMap', () => ({ __esModule: true, default: () => null }));

// The first render loads and transforms the whole route tree, which can exceed 5s on a cold cache.
jest.setTimeout(20_000);

const supabaseMock = supabase as unknown as SupabaseMock;

type GetSessionResult = { data: { session: Session | null }; error: null };

const route = makeRoute({
  stops: [
    makeStop({ sequence_order: 1, name: 'Plaza Lot', address: '1 Plaza Rd' }),
    makeStop({ sequence_order: 2, name: 'Hospital Lot', address: '2 Hospital Rd' }),
  ],
});

function renderApp(initialUrl: string) {
  return renderRouter({ appDir: 'src/app', overrides: {} }, { initialUrl });
}

beforeEach(() => {
  supabaseMock.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
  supabaseMock.mock.query.maybeSingle.mockResolvedValue({ data: null, error: null });
  jest.mocked(apiGet).mockImplementation(async (path: string) => (path === '/driver/route' ? route : []));
});

test('a job deep link survives a slow session restore', async () => {
  const session = makeSession();
  supabaseMock.mock.signIn(session, makeProfile('driver'));
  let resolveSession!: (result: GetSessionResult) => void;
  supabaseMock.auth.getSession.mockReturnValue(
    new Promise<GetSessionResult>((resolve) => {
      resolveSession = resolve;
    })
  );

  await renderApp('/jobs/stop-1');

  expect(screen.queryByText('Sign in to your SnowFlow account')).not.toBeOnTheScreen();
  expect(screen.queryByRole('header', { name: 'Plaza Lot' })).not.toBeOnTheScreen();

  await act(async () => {
    resolveSession({ data: { session }, error: null });
  });

  expect(await screen.findByRole('header', { name: 'Plaza Lot' })).toBeOnTheScreen();
  expect(screen).toHavePathname('/jobs/stop-1');
  expect(screen).toHaveSegments(['(app)', '(tabs)', 'jobs', '[stopId]']);
  expect(screen.getByText('1 Plaza Rd')).toBeOnTheScreen();
  expect(screen.queryByText('Hospital Lot')).not.toBeOnTheScreen();
  expect(apiGet).toHaveBeenCalledWith('/driver/route');
});

test('a job deep link opens directly when the session is already restored', async () => {
  supabaseMock.mock.signIn(makeSession(), makeProfile('driver'));

  await renderApp('/jobs/stop-2');

  expect(screen).toHavePathname('/jobs/stop-2');
  expect(await screen.findByRole('header', { name: 'Hospital Lot' })).toBeOnTheScreen();
});

test('a job deep link while signed out ends on the sign-in screen', async () => {
  await renderApp('/jobs/stop-1');

  expect(screen).toHavePathname('/sign-in');
  expect(screen.getByText('Sign in to your SnowFlow account')).toBeOnTheScreen();
  expect(apiGet).not.toHaveBeenCalled();
});
