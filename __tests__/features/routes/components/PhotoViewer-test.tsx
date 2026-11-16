import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PhotoViewer } from '@/features/routes/components/PhotoViewer';

type HostElement = ReturnType<typeof screen.getByText>;

const url = 'https://cdn.test/proof.jpg';
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

function SafeAreaWrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;
}

function findModal(element: HostElement): HostElement {
  let node: HostElement | null = element;
  while (node && node.type !== 'Modal') node = node.parent;
  if (!node) throw new Error('Element is not inside a Modal');
  return node;
}

test('renders nothing while no photo is selected', async () => {
  await render(<PhotoViewer url={null} onClose={jest.fn()} />, { wrapper: SafeAreaWrapper });

  expect(screen.queryByLabelText('Proof of completion photo')).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Close' })).not.toBeOnTheScreen();
});

test('shows the photo and closes from the close button, backdrop, and hardware back', async () => {
  const user = userEvent.setup();
  const onClose = jest.fn();
  await render(<PhotoViewer url={url} onClose={onClose} />, { wrapper: SafeAreaWrapper });

  expect(screen.getByLabelText('Proof of completion photo')).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Close' }));
  await user.press(screen.getByLabelText('Close image'));
  await fireEvent(findModal(screen.getByLabelText('Close image')), 'requestClose');

  expect(onClose).toHaveBeenCalledTimes(3);
});

test('shows an error when the photo fails and resets for the next photo', async () => {
  await render(<PhotoViewer url={url} onClose={jest.fn()} />, { wrapper: SafeAreaWrapper });

  await fireEvent(screen.getByLabelText('Proof of completion photo'), 'error', {
    nativeEvent: { error: 'Failed to load' },
  });

  expect(screen.getByText("This image couldn't be loaded.")).toBeOnTheScreen();

  await screen.rerender(<PhotoViewer url="https://cdn.test/other.jpg" onClose={jest.fn()} />);

  expect(screen.queryByText("This image couldn't be loaded.")).not.toBeOnTheScreen();
});
