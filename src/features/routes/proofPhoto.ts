import type { ImagePickerAsset } from 'expo-image-picker';

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const PHOTO_EXTENSIONS: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/heic': '.heic',
    'image/heif': '.heif',
};

export function getProofPhotoMetadata(photo: ImagePickerAsset, stopId: string) {
    const extension =
        photo.uri
            .split(/[?#]/)[0]
            .match(/\.([a-z0-9]+)$/i)?.[1]
            ?.toLowerCase() ?? photo.fileName?.split('.').pop()?.toLowerCase();
    const inferredType = Object.entries(PHOTO_EXTENSIONS).find(([, suffix]) => suffix === `.${extension}`)?.[0];
    const type = (
        photo.file?.type ||
        photo.mimeType ||
        (extension === 'jpeg' ? 'image/jpeg' : inferredType)
    )?.toLowerCase();
    if (!type || !PHOTO_EXTENSIONS[type]) {
        throw new Error('Choose a JPEG, PNG, WebP, HEIC or HEIF photo.');
    }
    const size = photo.file?.size ?? photo.fileSize;
    if (size === 0) throw new Error('This photo is empty. Choose another photo.');
    if (size !== undefined && size > MAX_PHOTO_BYTES) {
        throw new Error('Photo is larger than 10 MB. Choose a smaller photo.');
    }
    return { uri: photo.uri, name: `proof-${stopId}${PHOTO_EXTENSIONS[type]}`, type };
}

export async function createProofPhotoFormData(photo: ImagePickerAsset, stopId: string, platform: string) {
    const metadata = getProofPhotoMetadata(photo, stopId);
    const body = new FormData();
    if (platform === 'web') {
        let file: Blob;
        if (photo.file) {
            file = photo.file;
        } else {
            const response = await fetch(photo.uri);
            if (!response.ok) throw new Error("Couldn't read this photo. Choose it again.");
            file = await response.blob();
        }
        getProofPhotoMetadata({ ...photo, fileSize: file.size }, stopId);
        body.append('photo', new Blob([file], { type: metadata.type }), metadata.name);
    } else {
        body.append('photo', metadata as unknown as Blob);
    }
    return body;
}
