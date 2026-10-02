// expo-sqlite installs a `localStorage` global backed by SQLite.
import 'expo-sqlite/localStorage/install';

export const keyValueStorage: Storage | undefined = localStorage;
