import { render, screen, userEvent } from '@testing-library/react-native';
import { useState } from 'react';

import { Checkbox } from '@/components/ui/Checkbox';

test.each([
  [false, true],
  [true, false],
])('when checked=%s, pressing requests checked=%s', async (checked, next) => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  await render(<Checkbox checked={checked} onChange={onChange} label="Remember me" />);

  const checkbox = screen.getByRole('checkbox', { name: 'Remember me' });
  if (checked) {
    expect(checkbox).toBeChecked();
  } else {
    expect(checkbox).not.toBeChecked();
  }

  await user.press(checkbox);

  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith(next);
});

test('toggles when used as a controlled input', async () => {
  const user = userEvent.setup();
  function ControlledCheckbox() {
    const [checked, setChecked] = useState(false);
    return <Checkbox checked={checked} onChange={setChecked} label="Remember me" />;
  }
  await render(<ControlledCheckbox />);

  await user.press(screen.getByRole('checkbox', { name: 'Remember me' }));
  expect(screen.getByRole('checkbox', { name: 'Remember me' })).toBeChecked();

  await user.press(screen.getByRole('checkbox', { name: 'Remember me' }));
  expect(screen.getByRole('checkbox', { name: 'Remember me' })).not.toBeChecked();
});
