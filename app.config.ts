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
  ];
  if (androidMapsKey) {
    plugins.push(['react-native-maps', { androidGoogleMapsApiKey: androidMapsKey }]);
  }

  return {
    ...config,
    name: config.name,
    slug: config.slug,
    plugins,
  };
};
