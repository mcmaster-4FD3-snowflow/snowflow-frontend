import { render, screen } from '@testing-library/react-native';

import { RouteProgress } from '@/features/routes/components/RouteProgress';

type HostElement = ReturnType<typeof screen.getByText>;

// The progress track is a non-`accessible` View, so `getByRole('progressbar')` cannot find it.
function findProgressTrack(node: HostElement | null): HostElement | undefined {
  if (!node) return undefined;
  if (node.props.accessibilityRole === 'progressbar') return node;
  for (const child of node.children) {
    if (typeof child === 'string') continue;
    const match = findProgressTrack(child);
    if (match) return match;
  }
  return undefined;
}

test('reports completed stops in text and as a progress value', async () => {
  await render(<RouteProgress completed={2} total={5} />);

  expect(screen.getByText('2 of 5 Completed')).toBeOnTheScreen();
  expect(findProgressTrack(screen.root)).toHaveAccessibilityValue({ min: 0, max: 5, now: 2 });
});

test('handles routes without stops', async () => {
  await render(<RouteProgress completed={0} total={0} />);

  expect(screen.getByText('0 of 0 Completed')).toBeOnTheScreen();
  expect(findProgressTrack(screen.root)).toHaveAccessibilityValue({ min: 0, max: 0, now: 0 });
});
