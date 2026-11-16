import { render, screen, userEvent } from '@testing-library/react-native';
import { Text } from 'react-native';

import { TextField } from '@/components/ui/TextField';

test('forwards input props and change events to the text input', async () => {
  const user = userEvent.setup();
  const onChangeText = jest.fn();
  await render(
    <TextField
      icon="mail"
      aria-label="Email"
      placeholder="you@example.com"
      defaultValue="a"
      keyboardType="email-address"
      onChangeText={onChangeText}
    />
  );

  const input = screen.getByPlaceholderText('you@example.com');
  expect(input).toBe(screen.getByLabelText('Email'));
  expect(input).toHaveDisplayValue('a');
  expect(input).toHaveProp('keyboardType', 'email-address');

  await user.type(input, 'b');

  expect(onChangeText).toHaveBeenLastCalledWith('ab');
});

test('still calls the caller onFocus and onBlur handlers', async () => {
  const user = userEvent.setup();
  const onFocus = jest.fn();
  const onBlur = jest.fn();
  await render(<TextField icon="mail" aria-label="Email" onFocus={onFocus} onBlur={onBlur} />);

  await user.type(screen.getByLabelText('Email'), 'x');

  expect(onFocus).toHaveBeenCalledTimes(1);
  expect(onBlur).toHaveBeenCalledTimes(1);
});

test('renders trailing content when provided', async () => {
  await render(<TextField icon="mail" aria-label="Email" trailing={<Text>Clear</Text>} />);

  expect(screen.getByText('Clear')).toBeOnTheScreen();
});
