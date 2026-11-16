import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import { ReportIssueButton } from '@/features/routes/components/ReportIssueButton';
import { ApiError, apiPost } from '@/lib/api';

jest.mock('@/lib/api', () => require('@test-utils/apiMock').createApiMock());

const jobId = '0c0e885b-59c4-41ea-a6f3-7b725f330db7';
const mockedPost = jest.mocked(apiPost);

async function openAndFill(reason = '  Blocked driveway  ', details = '  Vehicle blocking access  ') {
  const user = userEvent.setup();
  await render(<ReportIssueButton jobId={jobId} />);
  await user.press(screen.getByRole('button', { name: 'Report an issue' }));
  await user.paste(screen.getByLabelText('Reason'), reason);
  await user.paste(screen.getByLabelText('Additional details'), details);
  return user;
}

test('posts trimmed fields to the driver endpoint once and confirms success', async () => {
  let resolveRequest!: (value: unknown) => void;
  mockedPost.mockReturnValue(new Promise((resolve) => (resolveRequest = resolve)));
  const user = await openAndFill();
  const submit = screen.getByRole('button', { name: 'Submit report' });

  await fireEvent.press(submit);
  await fireEvent.press(submit);

  expect(mockedPost).toHaveBeenCalledTimes(1);
  expect(mockedPost).toHaveBeenCalledWith('/driver/report-issue', {
    job_id: jobId,
    reason: 'Blocked driveway',
    additional_details: 'Vehicle blocking access',
  });
  expect(screen.getByRole('button', { busy: true })).toBeDisabled();

  // Android back / hardware dismiss must not close the modal while the request is in flight.
  await fireEvent(screen.getByLabelText('Reason'), 'requestClose');
  expect(screen.getByLabelText('Reason')).toBeOnTheScreen();

  resolveRequest({ status: 'SUCCESS', message: 'Issue successfully reported' });
  expect(await screen.findByText('Issue successfully reported')).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Done' }));
  expect(screen.queryByText('Issue successfully reported')).not.toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Report an issue' }));
  expect(screen.getByLabelText('Reason')).toHaveDisplayValue('');
  expect(screen.getByLabelText('Additional details')).toHaveDisplayValue('');
});

test.each([
  ['a FAILED response', () => Promise.resolve({ status: 'FAILED', message: 'Report rejected' }), 'Report rejected'],
  ['an API error', () => Promise.reject(new ApiError(403, 'Driver access required')), 'Driver access required'],
  [
    'a network error',
    () => Promise.reject(new TypeError('Network request failed')),
    "Couldn't submit the report. Check your connection and try again.",
  ],
])('keeps the form editable after %s and permits retry', async (_label, failure, message) => {
  mockedPost.mockImplementationOnce(failure).mockResolvedValueOnce({ status: 'SUCCESS', message: 'Reported' });
  const user = await openAndFill();

  await user.press(screen.getByRole('button', { name: 'Submit report' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(screen.getByLabelText('Reason')).toHaveDisplayValue('  Blocked driveway  ');
  expect(screen.getByRole('button', { name: 'Submit report' })).toBeEnabled();

  await user.press(screen.getByRole('button', { name: 'Submit report' }));

  expect(await screen.findByRole('button', { name: 'Done' })).toBeOnTheScreen();
  expect(mockedPost).toHaveBeenCalledTimes(2);
});

test.each([
  ['reason', '  ', 'Details'],
  ['details', 'Reason', '  '],
])('does not send reports with a blank %s', async (_field, reason, details) => {
  await openAndFill(reason, details);
  const submit = screen.getByRole('button', { name: 'Submit report' });

  expect(submit).toBeDisabled();
  await fireEvent.press(submit);
  expect(mockedPost).not.toHaveBeenCalled();
});
