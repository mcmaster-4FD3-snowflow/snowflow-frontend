import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  if (!config.name || !config.slug) {
    throw new Error('Set the Expo app name and slug in app.json before building.');
  }
  const androidMapsKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY;
  const plugins: ExpoConfig['plugins'] = [
    ...(config.plugins ?? []),
    'expo-asset',
    'expo-font',
    'expo-image',
    'expo-status-bar',
    'expo-web-browser',
    // FCM notifications from the backend carry no channel id, so they use this one.
    ['expo-notifications', { defaultChannel: 'default' }],
  ];
  if (androidMapsKey) {
    plugins.push(['react-native-maps', { androidGoogleMapsApiKey: androidMapsKey }]);
  }

  // Firebase config for FCM push on Android. On EAS, upload it as a file environment variable.
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON;

  // Both are baked into the native app, so fail an EAS Android build at the start rather than
  // shipping one where push can't register or the map screen crashes.
  if (process.env.EAS_BUILD_PLATFORM === 'android') {
    const missing = [
      !googleServicesFile && 'GOOGLE_SERVICES_JSON',
      !androidMapsKey && 'GOOGLE_MAPS_ANDROID_API_KEY',
    ].filter(Boolean);
    if (missing.length > 0) {
      throw new Error(`Set ${missing.join(' and ')} in this profile's EAS environment.`);
    }
  }

  return {
    ...config,
    name: config.name,
    slug: config.slug,
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : null),
    },
    plugins,
  };
};
