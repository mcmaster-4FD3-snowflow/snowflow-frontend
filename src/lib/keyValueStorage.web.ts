// The browser has its own localStorage, so expo-sqlite (and its WASM build) is
// deliberately kept out of the web bundle.
export const keyValueStorage: Storage | undefined = typeof localStorage === 'undefined' ? undefined : localStorage;
