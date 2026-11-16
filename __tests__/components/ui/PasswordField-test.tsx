import { render, screen, userEvent } from '@testing-library/react-native';

import { PasswordField } from '@/components/ui/PasswordField';

test('hides the password until the visibility toggle is pressed', async () => {
  const user = userEvent.setup();
  await render(<PasswordField aria-label="Password" value="hunter2" onChangeText={jest.fn()} />);

  const input = screen.getByLabelText('Password');
  expect(input).toHaveProp('secureTextEntry', true);

  await user.press(screen.getByRole('button', { name: 'Show password' }));

  expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', false);
  expect(screen.queryByRole('button', { name: 'Show password' })).not.toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Hide password' }));

  expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', true);
  expect(screen.getByRole('button', { name: 'Show password' })).toBeOnTheScreen();
});

test('forwards text input changes', async () => {
  const user = userEvent.setup();
  const onChangeText = jest.fn();
  await render(<PasswordField aria-label="Password" onChangeText={onChangeText} />);

  await user.type(screen.getByLabelText('Password'), 'abc');

  expect(onChangeText).toHaveBeenLastCalledWith('abc');
});
