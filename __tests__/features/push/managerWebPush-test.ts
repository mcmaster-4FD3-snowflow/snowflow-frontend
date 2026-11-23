import { Platform } from 'react-native';

import {
  flattenPushSubscription,
  registerManagerWebPush,
  unregisterManagerWebPush,
  vapidKeyToBytes,
} from '@/features/push/managerWebPush';
import { ApiError, apiDelete, apiPost } from '@/lib/api';
import { makeProfile } from '@test-utils/factories';

const mockStorage = { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() };
let mockStorageAvailable = true;

jest.mock('@/lib/api', () => require('@test-utils/apiMock').createApiMock());
jest.mock('@/lib/keyValueStorage', () => ({
  get keyValueStorage() {
    return mockStorageAvailable ? mockStorage : undefined;
  },
}));

const mockedPost = jest.mocked(apiPost);
const mockedDelete = jest.mocked(apiDelete);
const INSTALLATION_ID_KEY = 'snowflow.manager-installation-id';
const CLIENT_ID = '11111111-2222-4333-8444-555555555555';
const VAPID_KEY = 'AQID';

const getSubscription = jest.fn();
const subscribe = jest.fn();
const register = jest.fn();

const registration = {
  pushManager: { getSubscription, subscribe },
};

function makeSubscriptionJson(overrides: PushSubscriptionJSON = {}): PushSubscriptionJSON {
  return {
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
    keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
    ...overrides,
  };
}

function makeSubscription(overrides: PushSubscriptionJSON = {}) {
  return { toJSON: () => makeSubscriptionJson(overrides) };
}

function setOS(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
}

let warnSpy: jest.SpyInstance;
let originalVapid: string | undefined;
const originalOS = Platform.OS;

beforeEach(() => {
  mockStorageAvailable = true;
  originalVapid = process.env.EXPO_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY;
  process.env.EXPO_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY = VAPID_KEY;
  setOS('web');
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockStorage.getItem.mockReturnValue(CLIENT_ID);
  mockedPost.mockResolvedValue(undefined);
  mockedDelete.mockResolvedValue(undefined);
  getSubscription.mockResolvedValue(makeSubscription());
  subscribe.mockResolvedValue(makeSubscription());
  register.mockResolvedValue(registration);
  Object.defineProperty(globalThis, 'Notification', {
    configurable: true,
    writable: true,
    value: { requestPermission: jest.fn().mockResolvedValue('granted') },
  });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { register, ready: Promise.resolve(registration) },
  });
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
  }
  jest.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue(CLIENT_ID);
});

afterEach(() => {
  process.env.EXPO_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY = originalVapid;
  setOS(originalOS);
});

describe('vapidKeyToBytes', () => {
  test('decodes standard base64', () => {
    expect(Array.from(vapidKeyToBytes('AQID'))).toEqual([1, 2, 3]);
  });

  test('decodes URL-safe base64 with missing padding', () => {
    expect(Array.from(vapidKeyToBytes('-_8'))).toEqual(Array.from(vapidKeyToBytes('+/8=')));
  });
});

describe('flattenPushSubscription', () => {
  test('flattens endpoint and keys for the backend schema', () => {
    expect(flattenPushSubscription(makeSubscription())).toEqual({
      endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
      p256dh: 'p256dh-key',
      auth: 'auth-key',
    });
  });

  test('rejects an incomplete subscription', () => {
    expect(flattenPushSubscription({ endpoint: 'https://push.example/1' })).toBeNull();
  });
});

describe('registerManagerWebPush', () => {
  test('skips when not running on web', async () => {
    setOS('ios');

    await registerManagerWebPush(makeProfile('manager'));

    expect(register).not.toHaveBeenCalled();
    expect(mockedPost).not.toHaveBeenCalled();
  });

  test('skips when the profile is not a manager', async () => {
    await registerManagerWebPush(makeProfile('driver'));

    expect(register).not.toHaveBeenCalled();
    expect(mockedPost).not.toHaveBeenCalled();
  });

  test('warns and skips when the VAPID public key is missing', async () => {
    delete process.env.EXPO_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY;

    await registerManagerWebPush(makeProfile('manager'));

    expect(warnSpy).toHaveBeenCalledWith('Missing EXPO_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY; skipping manager web push.');
    expect(mockedPost).not.toHaveBeenCalled();
  });

  test('skips when notification permission is not granted', async () => {
    (Notification.requestPermission as jest.Mock).mockResolvedValue('denied');

    await registerManagerWebPush(makeProfile('manager'));

    expect(mockedPost).not.toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
  });

  test('posts a flat subscription and reuses the stored installation id', async () => {
    await registerManagerWebPush(makeProfile('manager'));

    expect(register).toHaveBeenCalledWith('/sw.js');
    expect(crypto.randomUUID).not.toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
    expect(mockedPost).toHaveBeenCalledWith('/manager/devices', {
      installation_id: CLIENT_ID,
      subscription: {
        endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
        p256dh: 'p256dh-key',
        auth: 'auth-key',
      },
    });
  });

  test('subscribes when there is no existing subscription', async () => {
    getSubscription.mockResolvedValue(null);

    await registerManagerWebPush(makeProfile('manager'));

    expect(subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: vapidKeyToBytes(VAPID_KEY),
    });
  });

  test('sends the same installation id on every register', async () => {
    await registerManagerWebPush(makeProfile('manager'));
    await registerManagerWebPush(makeProfile('manager'));

    expect(mockedPost.mock.calls[0][1]).toEqual(mockedPost.mock.calls[1][1]);
    expect(crypto.randomUUID).not.toHaveBeenCalled();
  });

  test('creates and persists an installation id when none is stored', async () => {
    mockStorage.getItem.mockReturnValue(null);

    await registerManagerWebPush(makeProfile('manager'));

    expect(crypto.randomUUID).toHaveBeenCalledTimes(1);
    expect(mockStorage.setItem).toHaveBeenCalledWith(INSTALLATION_ID_KEY, CLIENT_ID);
    expect(mockedPost).toHaveBeenCalledWith(
      '/manager/devices',
      expect.objectContaining({ installation_id: CLIENT_ID })
    );
  });

  test('warns and continues when registration throws', async () => {
    mockedPost.mockRejectedValue(new Error('offline'));

    await expect(registerManagerWebPush(makeProfile('manager'))).resolves.toBeUndefined();
    expect(warnSpy).toHaveBeenCalledWith('Manager web push registration failed:', expect.any(Error));
  });

  test('skips when storage is unavailable', async () => {
    mockStorageAvailable = false;

    await registerManagerWebPush(makeProfile('manager'));

    expect(mockedPost).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith('Could not persist manager installation id; skipping web push.');
  });

  test('skips when the service worker API is missing', async () => {
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });

    await registerManagerWebPush(makeProfile('manager'));

    expect(mockedPost).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith('Manager web push skipped: this browser cannot subscribe.');
  });
});

describe('unregisterManagerWebPush', () => {
  test('deletes the stored client installation id and keeps it for the next login', async () => {
    await unregisterManagerWebPush();

    expect(mockedDelete).toHaveBeenCalledWith(`/manager/devices/${CLIENT_ID}`);
    expect(mockStorage.removeItem).not.toHaveBeenCalled();
  });

  test('no-ops when not running on web', async () => {
    setOS('android');

    await unregisterManagerWebPush();

    expect(mockedDelete).not.toHaveBeenCalled();
  });

  test('no-ops when no installation id is stored', async () => {
    mockStorage.getItem.mockReturnValue(null);

    await unregisterManagerWebPush();

    expect(mockedDelete).not.toHaveBeenCalled();
  });

  test('ignores a 404 from the device route', async () => {
    mockedDelete.mockRejectedValue(new ApiError(404, 'Not Found'));

    await expect(unregisterManagerWebPush()).resolves.toBeUndefined();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  test('warns on other failures and does not throw', async () => {
    mockedDelete.mockRejectedValue(new ApiError(500, 'Server error'));

    await expect(unregisterManagerWebPush()).resolves.toBeUndefined();
    expect(warnSpy).toHaveBeenCalledWith('Manager web push unregister failed:', expect.any(ApiError));
  });
});
