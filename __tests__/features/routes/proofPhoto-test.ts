/**
 * @jest-environment node
 */
// Node environment provides spec-compliant `File`, `Blob`, `FormData`, and `Response` for the web upload path.
import type { ImagePickerAsset } from 'expo-image-picker';

import { createProofPhotoFormData, getProofPhotoMetadata } from '@/features/routes/proofPhoto';

const TEN_MB = 10 * 1024 * 1024;

const photo = (overrides: Partial<ImagePickerAsset> = {}): ImagePickerAsset => ({
  uri: 'file:///cleanup.jpg',
  width: 100,
  height: 100,
  mimeType: 'image/jpeg',
  fileSize: 1024,
  ...overrides,
});

describe('getProofPhotoMetadata', () => {
  test('builds native upload metadata with the correct image type and stop-specific filename', () => {
    expect(getProofPhotoMetadata(photo(), 'stop-1')).toEqual({
      uri: 'file:///cleanup.jpg',
      name: 'proof-stop-1.jpg',
      type: 'image/jpeg',
    });
  });

  test.each([
    ['image/png', 'png'],
    ['image/webp', 'webp'],
    ['image/heic', 'heic'],
    ['image/heif', 'heif'],
  ])('names %s uploads with the .%s extension', (mimeType, extension) => {
    expect(getProofPhotoMetadata(photo({ mimeType }), 'stop-1').name).toBe(`proof-stop-1.${extension}`);
  });

  test('infers missing MIME types from transformed URI or original filename', () => {
    expect(
      getProofPhotoMetadata(
        photo({ mimeType: undefined, uri: 'file:///converted.png', fileName: 'original.heic' }),
        'stop-1'
      ).type
    ).toBe('image/png');
    expect(
      getProofPhotoMetadata(photo({ mimeType: undefined, uri: 'blob:opaque', fileName: 'photo.JPEG' }), 'stop-1').type
    ).toBe('image/jpeg');
  });

  test('rejects empty, oversized, and unsupported photos before upload', () => {
    expect(() => getProofPhotoMetadata(photo({ fileSize: 0 }), 'stop-1')).toThrow(/empty/);
    expect(() => getProofPhotoMetadata(photo({ fileSize: TEN_MB + 1 }), 'stop-1')).toThrow(/10 MB/);
    expect(() => getProofPhotoMetadata(photo({ mimeType: 'image/gif' }), 'stop-1')).toThrow(/JPEG/);
    expect(() => getProofPhotoMetadata(photo({ mimeType: undefined, uri: 'blob:opaque' }), 'stop-1')).toThrow(/JPEG/);
    expect(() => getProofPhotoMetadata(photo({ fileSize: TEN_MB }), 'stop-1')).not.toThrow();
  });

  test('validates the browser File size rather than trusting picker metadata', () => {
    const file = new File([], 'empty.jpg', { type: 'image/jpeg' });

    expect(() => getProofPhotoMetadata(photo({ file, fileSize: 1024 }), 'stop-1')).toThrow(/empty/);
  });
});

describe('createProofPhotoFormData', () => {
  // jest-expo stubs global fetch, so serve the picker URI's bytes explicitly.
  const fetchMock = jest.fn<Promise<Response>, [string]>();
  const originalFetch = global.fetch;
  beforeEach(() => {
    global.fetch = fetchMock as unknown as typeof fetch;
  });
  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('uploads browser file bytes under the photo field, not a native URI descriptor', async () => {
    const file = new File(['photo-bytes'], 'cleanup.png', { type: 'image/png' });

    const body = await createProofPhotoFormData(photo({ file, mimeType: 'image/jpeg' }), 'stop-1', 'web');

    const uploaded = body.get('photo') as File;
    expect(uploaded.name).toBe('proof-stop-1.png');
    expect(uploaded.type).toBe('image/png');
    expect(await uploaded.text()).toBe('photo-bytes');
    expect([...body.keys()]).toEqual(['photo']);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('reads actual browser bytes when the picker does not provide a File', async () => {
    const uri = 'blob:http://localhost/photo';
    fetchMock.mockResolvedValue(new Response(new Blob(['photo-bytes'])));

    const body = await createProofPhotoFormData(photo({ uri }), 'stop-1', 'web');

    expect(fetchMock).toHaveBeenCalledWith(uri);
    const uploaded = body.get('photo') as File;
    expect(await uploaded.text()).toBe('photo-bytes');
    expect(uploaded.type).toBe('image/jpeg');
    expect(uploaded.name).toBe('proof-stop-1.jpg');
  });

  test('validates fallback browser bytes before creating an upload', async () => {
    fetchMock.mockResolvedValue(new Response(new Blob([])));

    await expect(createProofPhotoFormData(photo({ uri: 'blob:empty' }), 'stop-1', 'web')).rejects.toThrow(/empty/);
  });

  test('asks the driver to choose again when the browser photo cannot be read', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 404 }));

    await expect(createProofPhotoFormData(photo({ uri: 'blob:revoked' }), 'stop-1', 'web')).rejects.toThrow(
      "Couldn't read this photo. Choose it again."
    );
  });
});
