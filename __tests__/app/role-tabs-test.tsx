import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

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

const DRIVER_ONLY_TABS = ['History', 'More'];
const MANAGER_ONLY_TABS = ['Live Map', 'Drivers', 'Settings'];

function renderApp(initialUrl: string) {
  return renderRouter(
    { appDir: 'src/app', overrides: { '(app)/(tabs)/live-map': () => <Text>Live map screen</Text> } },
    { initialUrl }
  );
}

/** Tab bar buttons are named by their icon glyphs followed by the label. */
function tab(label: string) {
  return screen.queryByRole('button', { name: new RegExp(`(^|\\s)${label}$`) });
}

beforeEach(() => {
  supabaseMock.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
  supabaseMock.mock.query.maybeSingle.mockResolvedValue({ data: null, error: null });
  jest.mocked(apiGet).mockImplementation(async (path: string) => (path === '/driver/route' ? makeRoute() : []));
});

test('a driver lands on the driver tabs', async () => {
  supabaseMock.mock.signIn(makeSession(), makeProfile('driver'));

  await renderApp('/');

  expect(screen).toHavePathname('/');
  expect(tab('Overview')).toBeSelected();
  expect(tab('Jobs')).toBeOnTheScreen();
  for (const label of DRIVER_ONLY_TABS) {
    expect(tab(label)).toBeOnTheScreen();
  }
  for (const label of MANAGER_ONLY_TABS) {
    expect(tab(label)).not.toBeOnTheScreen();
  }
});

test('a manager lands on the manager tabs', async () => {
  supabaseMock.mock.signIn(makeSession(), makeProfile('manager'));

  await renderApp('/');

  expect(screen).toHavePathname('/home');
  expect(tab('Overview')).toBeSelected();
  expect(tab('Jobs')).toBeOnTheScreen();
  for (const label of MANAGER_ONLY_TABS) {
    expect(tab(label)).toBeOnTheScreen();
  }
  for (const label of DRIVER_ONLY_TABS) {
    expect(tab(label)).not.toBeOnTheScreen();
  }
});

test('a manager can open the live map tab', async () => {
  supabaseMock.mock.signIn(makeSession(), makeProfile('manager'));

  await renderApp('/live-map');

  expect(screen).toHavePathname('/live-map');
  expect(tab('Live Map')).toBeSelected();
  expect(screen.getByText('Live map screen')).toBeOnTheScreen();
});

test('no role tabs are shown while the profile is still loading', async () => {
  supabaseMock.mock.signIn(makeSession(), makeProfile('driver'));
  supabaseMock.mock.query.maybeSingle.mockReturnValue(new Promise(() => {}));

  await renderApp('/');

  for (const label of ['Overview', 'Jobs', ...DRIVER_ONLY_TABS, ...MANAGER_ONLY_TABS]) {
    expect(tab(label)).not.toBeOnTheScreen();
  }
});
