import { getRememberedEmail, setRememberedEmail } from '@/features/auth/rememberedEmail';

const mockStorage = { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() };
let mockStorageAvailable = true;

// A getter lets each test choose whether storage exists (e.g. web without `localStorage`).
jest.mock('@/lib/keyValueStorage', () => ({
  get keyValueStorage() {
    return mockStorageAvailable ? mockStorage : undefined;
  },
}));

const KEY = 'snowflow.remembered-email';

beforeEach(() => {
  mockStorageAvailable = true;
});

describe('with storage available', () => {
  test('reads the remembered email', () => {
    mockStorage.getItem.mockReturnValueOnce('driver@example.com');

    expect(getRememberedEmail()).toBe('driver@example.com');
    expect(mockStorage.getItem).toHaveBeenCalledWith(KEY);
  });

  test('returns null when nothing is stored', () => {
    mockStorage.getItem.mockReturnValueOnce(null);

    expect(getRememberedEmail()).toBeNull();
  });

  test('stores a non-empty email', () => {
    setRememberedEmail('driver@example.com');

    expect(mockStorage.setItem).toHaveBeenCalledWith(KEY, 'driver@example.com');
    expect(mockStorage.removeItem).not.toHaveBeenCalled();
  });

  test.each([
    ['null', null],
    ['an empty string', ''],
  ])('removes the stored email when given %s', (_label, value) => {
    setRememberedEmail(value);

    expect(mockStorage.removeItem).toHaveBeenCalledWith(KEY);
    expect(mockStorage.setItem).not.toHaveBeenCalled();
  });

  test('returns null when reading throws', () => {
    mockStorage.getItem.mockImplementationOnce(() => {
      throw new Error('SecurityError');
    });

    expect(getRememberedEmail()).toBeNull();
  });

  test.each([
    ['setItem', 'driver@example.com'],
    ['removeItem', null],
  ] as const)('swallows errors thrown by %s', (method, value) => {
    mockStorage[method].mockImplementationOnce(() => {
      throw new Error('QuotaExceededError');
    });

    expect(() => setRememberedEmail(value)).not.toThrow();
    expect(mockStorage[method]).toHaveBeenCalledTimes(1);
  });
});

describe('without storage', () => {
  beforeEach(() => {
    mockStorageAvailable = false;
  });

  test('get returns null', () => {
    expect(getRememberedEmail()).toBeNull();
    expect(mockStorage.getItem).not.toHaveBeenCalled();
  });

  test.each(['driver@example.com', null])('set(%j) is a no-op', (value) => {
    expect(() => setRememberedEmail(value)).not.toThrow();
    expect(mockStorage.setItem).not.toHaveBeenCalled();
    expect(mockStorage.removeItem).not.toHaveBeenCalled();
  });
});
