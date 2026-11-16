import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { Platform } from 'react-native';

import JobProofScreen from '@/features/routes/JobProofScreen';
import { useActiveRoute } from '@/features/routes/useActiveRoute';
import { ApiError, apiPatchFormData } from '@/lib/api';
import { makeRoute, makeStop } from '@test-utils/factories';

jest.mock('@/lib/api', () => require('@test-utils/apiMock').createApiMock());
jest.mock('expo-router', () => require('@test-utils/expoRouterMock').createExpoRouterMock());
jest.mock('@/features/routes/useActiveRoute', () => ({ useActiveRoute: jest.fn() }));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const mockedUpload = jest.mocked(apiPatchFormData);
const proofFile = () => new File(['proof-bytes'], 'proof.jpg', { type: 'image/jpeg' });
const asset = (overrides: Partial<ImagePicker.ImagePickerAsset> = {}): ImagePicker.ImagePickerAsset => ({
  uri: 'file:///proof.jpg',
  width: 100,
  height: 100,
  mimeType: 'image/jpeg',
  fileSize: 1024,
  fileName: 'proof.jpg',
  ...overrides,
});
const picked = (selected: ImagePicker.ImagePickerAsset) =>
  ({ canceled: false, assets: [selected] }) as ImagePicker.ImagePickerResult;

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.mocked(useLocalSearchParams).mockReturnValue({ stopId: 'stop-1' });
  jest.mocked(useActiveRoute).mockReturnValue({
    state: { status: 'success', route: makeRoute({ stops: [makeStop({ status: 'IN_PROGRESS' })] }) },
    isRefreshing: false,
    refresh: jest.fn(),
    retry: jest.fn(),
  });
});

async function renderAndChooseFromLibrary(selected = asset()) {
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(picked(selected));
  const user = userEvent.setup();
  await render(<JobProofScreen />);
  await user.press(screen.getByRole('button', { name: 'Choose from library' }));
  expect(await screen.findByLabelText('Selected cleanup proof photo')).toBeOnTheScreen();
  return user;
}

test('requires a photo before the job can be completed', async () => {
  await render(<JobProofScreen />);

  expect(screen.getByRole('button', { name: 'Upload and complete job' })).toBeDisabled();
});

test('prevents duplicate uploads, keeps failed photos for retry, and navigates after success', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  let settle!: { resolve: (value: unknown) => void; reject: (error: unknown) => void };
  mockedUpload.mockImplementation(() => new Promise((resolve, reject) => (settle = { resolve, reject })));
  await renderAndChooseFromLibrary(asset({ file: proofFile() }));

  const upload = screen.getByRole('button', { name: 'Upload and complete job' });
  await fireEvent.press(upload);
  await fireEvent.press(upload);

  expect(mockedUpload).toHaveBeenCalledTimes(1);
  const [path, body] = mockedUpload.mock.calls[0];
  expect(path).toBe('/driver/stops/stop-1/done');
  expect(await ((body as FormData).get('photo') as File).text()).toBe('proof-bytes');
  expect(screen.getByRole('button', { busy: true })).toBeDisabled();
  const cancel = screen.getByRole('button', { name: 'Cancel' });
  expect(cancel).toBeDisabled();
  await fireEvent.press(cancel);
  expect(router.dismissTo).not.toHaveBeenCalled();

  settle.reject(new ApiError(503, 'Storage unavailable'));

  expect(await screen.findByText('Storage unavailable')).toBeOnTheScreen();
  expect(screen.getByLabelText('Selected cleanup proof photo')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Upload and complete job' })).toBeEnabled();

  await fireEvent.press(screen.getByRole('button', { name: 'Upload and complete job' }));
  expect(mockedUpload).toHaveBeenCalledTimes(2);
  settle.resolve({ status: 'CLEARED', photo_url: 'https://example.com/proof.jpg' });

  expect(await screen.findByRole('button', { name: 'Upload and complete job' })).toBeEnabled();
  expect(router.dismissTo).toHaveBeenCalledWith('/jobs');
});

test('shows a connection message when the upload fails without a server response', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  mockedUpload.mockRejectedValue(new TypeError('Network request failed'));
  const user = await renderAndChooseFromLibrary(asset({ file: proofFile() }));

  await user.press(screen.getByRole('button', { name: 'Upload and complete job' }));

  expect(await screen.findByText("Couldn't upload proof. Check your connection and try again.")).toBeOnTheScreen();
  expect(router.dismissTo).not.toHaveBeenCalled();
});

test('rejects unsupported photos at selection time', async () => {
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(picked(asset({ mimeType: 'image/gif' })));
  const user = userEvent.setup();
  await render(<JobProofScreen />);

  await user.press(screen.getByRole('button', { name: 'Choose from library' }));

  expect(await screen.findByText('Choose a JPEG, PNG, WebP, HEIC or HEIF photo.')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Selected cleanup proof photo')).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Upload and complete job' })).toBeDisabled();
});

test('explains how to proceed when camera permission is denied', async () => {
  jest
    .mocked(ImagePicker.requestCameraPermissionsAsync)
    .mockResolvedValue({ granted: false } as ImagePicker.CameraPermissionResponse);
  const user = userEvent.setup();
  await render(<JobProofScreen />);

  await user.press(screen.getByRole('button', { name: 'Take a cleanup photo' }));

  expect(await screen.findByText(/Camera access is required/)).toBeOnTheScreen();
  expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
});

test('uses the camera photo once permission is granted', async () => {
  jest
    .mocked(ImagePicker.requestCameraPermissionsAsync)
    .mockResolvedValue({ granted: true } as ImagePicker.CameraPermissionResponse);
  jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValue(picked(asset()));
  const user = userEvent.setup();
  await render(<JobProofScreen />);

  await user.press(screen.getByRole('button', { name: 'Take a cleanup photo' }));

  expect(await screen.findByLabelText('Selected cleanup proof photo')).toBeOnTheScreen();
  expect(screen.getByText('proof.jpg')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Upload and complete job' })).toBeEnabled();
});

test('keeps the screen unchanged when the driver cancels the picker', async () => {
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockResolvedValue({ canceled: true, assets: null } as ImagePicker.ImagePickerResult);
  const user = userEvent.setup();
  await render(<JobProofScreen />);

  await user.press(screen.getByRole('button', { name: 'Choose from library' }));

  expect(await screen.findByRole('button', { name: 'Choose from library' })).toBeEnabled();
  expect(screen.queryByText(/Couldn't|Choose a JPEG/)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Upload and complete job' })).toBeDisabled();
});

test('cancel returns to the job details screen', async () => {
  const user = userEvent.setup();
  await render(<JobProofScreen />);

  await user.press(screen.getByRole('button', { name: 'Cancel' }));

  expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/jobs/[stopId]', params: { stopId: 'stop-1' } });
});
