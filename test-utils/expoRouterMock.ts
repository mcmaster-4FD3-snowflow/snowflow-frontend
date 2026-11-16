import { useEffect } from 'react';

/**
 * Replaces navigation-bound Expo Router APIs for components rendered outside a navigator.
 * Usage: `jest.mock('expo-router', () => require('@test-utils/expoRouterMock').createExpoRouterMock());`
 * Then control params with `jest.mocked(useLocalSearchParams).mockReturnValue({...})`.
 */
export function createExpoRouterMock() {
  return {
    ...jest.requireActual('expo-router'),
    // Runs the focus callback like a mount effect, including its cleanup on unmount.
    useFocusEffect: (effect: () => void | (() => void)) => {
      useEffect(effect, [effect]);
    },
    useLocalSearchParams: jest.fn(() => ({})),
    router: {
      push: jest.fn(),
      replace: jest.fn(),
      navigate: jest.fn(),
      back: jest.fn(),
      dismissTo: jest.fn(),
      canGoBack: jest.fn(() => false),
    },
  };
}
