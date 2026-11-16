import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Appearance, Platform } from 'react-native';

import { keyValueStorage } from '@/lib/keyValueStorage';
import { colorPalettes } from '@/theme';
import { DisplayModeProvider, useDisplayMode } from '@/theme/DisplayModeProvider';

jest.mock('@/lib/keyValueStorage', () => ({ keyValueStorage: { getItem: jest.fn(), setItem: jest.fn() } }));

const STORAGE_KEY = 'snowflow.displayMode';
const storage = keyValueStorage as unknown as {
  getItem: jest.MockedFunction<Storage['getItem']>;
  setItem: jest.MockedFunction<Storage['setItem']>;
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function seedStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  storage.getItem.mockImplementation((key: string) => values.get(key) ?? null);
  storage.setItem.mockImplementation((key: string, value: string) => {
    values.set(key, value);
  });
}

function renderDisplayMode() {
  return renderHook(() => useDisplayMode(), { wrapper: DisplayModeProvider });
}

let setColorSchemeSpy: jest.SpyInstance;
let warnSpy: jest.SpyInstance;

beforeEach(() => {
  seedStorage();
  setColorSchemeSpy = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
});

test('useDisplayMode throws outside <DisplayModeProvider>', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});

  await expect(renderHook(() => useDisplayMode())).rejects.toThrow(
    'useDisplayMode must be used inside <DisplayModeProvider>'
  );
});

test('follows the system until the stored preference has been read', async () => {
  const stored = deferred<string | null>();
  // The native storage resolves synchronously, but the provider also supports async storage.
  storage.getItem.mockReturnValue(stored.promise as unknown as string);

  const { result } = await renderDisplayMode();

  expect(result.current.mode).toBe('system');
  expect(result.current.isLoaded).toBe(false);
  expect(setColorSchemeSpy).not.toHaveBeenCalled();
  expect(storage.getItem).toHaveBeenCalledWith(STORAGE_KEY);

  await act(async () => {
    stored.resolve('dark');
  });

  expect(result.current.mode).toBe('dark');
  expect(result.current.isLoaded).toBe(true);
  expect(setColorSchemeSpy).toHaveBeenLastCalledWith('dark');
});

test('falls back to the system mode when the stored value is unknown', async () => {
  seedStorage({ [STORAGE_KEY]: 'sepia' });

  const { result } = await renderDisplayMode();

  await waitFor(() => expect(result.current.isLoaded).toBe(true));
  expect(result.current.mode).toBe('system');
  expect(setColorSchemeSpy).toHaveBeenLastCalledWith('auto');
});

test('still finishes loading when the stored preference cannot be read', async () => {
  storage.getItem.mockImplementation(() => {
    throw new Error('disk error');
  });

  const { result } = await renderDisplayMode();

  await waitFor(() => expect(result.current.isLoaded).toBe(true));
  expect(result.current.mode).toBe('system');
  expect(warnSpy).toHaveBeenCalledWith('Could not restore display mode:', expect.any(Error));
});

test('setMode applies, persists and restores the chosen mode', async () => {
  const first = await renderDisplayMode();
  await waitFor(() => expect(first.result.current.isLoaded).toBe(true));

  await act(async () => {
    first.result.current.setMode('light');
  });

  expect(first.result.current.mode).toBe('light');
  expect(storage.setItem).toHaveBeenCalledWith(STORAGE_KEY, 'light');
  expect(setColorSchemeSpy).toHaveBeenLastCalledWith('light');

  await act(async () => {
    first.result.current.setMode('system');
  });

  expect(setColorSchemeSpy).toHaveBeenLastCalledWith('auto');

  await act(async () => {
    first.result.current.setMode('dark');
  });
  await first.unmount();

  const second = await renderDisplayMode();
  await waitFor(() => expect(second.result.current.isLoaded).toBe(true));
  expect(second.result.current.mode).toBe('dark');
});

test('setMode still switches modes when saving fails', async () => {
  storage.setItem.mockImplementation(() => {
    throw new Error('quota exceeded');
  });
  const { result } = await renderDisplayMode();
  await waitFor(() => expect(result.current.isLoaded).toBe(true));

  await act(async () => {
    result.current.setMode('dark');
  });

  expect(result.current.mode).toBe('dark');
  expect(warnSpy).toHaveBeenCalledWith('Could not save display mode:', expect.any(Error));
});

test('applies the palette as CSS variables on web', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  const style = { colorScheme: '', setProperty: jest.fn() };
  Object.defineProperty(globalThis, 'document', { value: { documentElement: { style } }, configurable: true });
  seedStorage({ [STORAGE_KEY]: 'dark' });

  try {
    const { result } = await renderDisplayMode();
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    expect(style.colorScheme).toBe('dark');
    expect(style.setProperty).toHaveBeenCalledWith('--snowflow-background', colorPalettes.dark.background);
    expect(style.setProperty).toHaveBeenCalledWith('--snowflow-text-secondary', colorPalettes.dark.textSecondary);
    expect(setColorSchemeSpy).not.toHaveBeenCalled();

    await act(async () => {
      result.current.setMode('light');
    });

    expect(style.colorScheme).toBe('light');
    expect(style.setProperty).toHaveBeenCalledWith('--snowflow-background', colorPalettes.light.background);
  } finally {
    delete (globalThis as { document?: unknown }).document;
  }
});
