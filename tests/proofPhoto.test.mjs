import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

import { createProofPhotoFormData, getProofPhotoMetadata } from '../src/features/routes/proofPhoto.ts';

const photo = (overrides = {}) => ({
    uri: 'file:///cleanup.jpg',
    width: 100,
    height: 100,
    mimeType: 'image/jpeg',
    fileSize: 1024,
    ...overrides,
});

test('builds native upload metadata with the correct image type and stop-specific filename', () => {
    assert.deepEqual(getProofPhotoMetadata(photo(), 'stop-1'), {
        uri: 'file:///cleanup.jpg',
        name: 'proof-stop-1.jpg',
        type: 'image/jpeg',
    });
    for (const [type, extension] of [
        ['image/png', 'png'],
        ['image/webp', 'webp'],
        ['image/heic', 'heic'],
        ['image/heif', 'heif'],
    ]) {
        assert.equal(getProofPhotoMetadata(photo({ mimeType: type }), 'stop-1').name, `proof-stop-1.${extension}`);
    }
});

test('infers missing MIME types from transformed URI or original filename', () => {
    assert.equal(
        getProofPhotoMetadata(
            photo({ mimeType: undefined, uri: 'file:///converted.png', fileName: 'original.heic' }),
            'stop-1'
        ).type,
        'image/png'
    );
    assert.equal(
        getProofPhotoMetadata(photo({ mimeType: undefined, uri: 'blob:opaque', fileName: 'photo.JPEG' }), 'stop-1').type,
        'image/jpeg'
    );
});

test('rejects empty, oversized, and unsupported photos before upload', () => {
    assert.throws(() => getProofPhotoMetadata(photo({ fileSize: 0 }), 'stop-1'), /empty/);
    assert.throws(() => getProofPhotoMetadata(photo({ fileSize: 10 * 1024 * 1024 + 1 }), 'stop-1'), /10 MB/);
    assert.throws(() => getProofPhotoMetadata(photo({ mimeType: 'image/gif' }), 'stop-1'), /JPEG/);
    assert.throws(() => getProofPhotoMetadata(photo({ mimeType: undefined, uri: 'blob:opaque' }), 'stop-1'), /JPEG/);
    assert.doesNotThrow(() => getProofPhotoMetadata(photo({ fileSize: 10 * 1024 * 1024 }), 'stop-1'));
});

test('uploads browser file bytes under the photo field, not a native URI descriptor', async () => {
    const file = new File(['photo-bytes'], 'cleanup.png', { type: 'image/png' });
    const body = await createProofPhotoFormData(photo({ file, mimeType: 'image/jpeg' }), 'stop-1', 'web');
    const uploaded = body.get('photo');
    assert.equal(uploaded.name, 'proof-stop-1.png');
    assert.equal(uploaded.type, 'image/png');
    assert.equal(await uploaded.text(), 'photo-bytes');
    assert.deepEqual([...body.keys()], ['photo']);
});

test('reads actual browser bytes when the picker does not provide a File', async () => {
    const body = await createProofPhotoFormData(
        photo({ uri: 'data:image/jpeg;base64,cGhvdG8tYnl0ZXM=' }),
        'stop-1',
        'web'
    );
    assert.equal(await body.get('photo').text(), 'photo-bytes');
    assert.equal(body.get('photo').type, 'image/jpeg');
});

test('validates the browser File size rather than trusting picker metadata', () => {
    const file = new File([], 'empty.jpg', { type: 'image/jpeg' });
    assert.throws(() => getProofPhotoMetadata(photo({ file, fileSize: 1024 }), 'stop-1'), /empty/);
});

test('validates fallback browser bytes before creating an upload', async () => {
    await assert.rejects(createProofPhotoFormData(photo({ uri: 'data:image/jpeg;base64,' }), 'stop-1', 'web'), /empty/);
});

test('screen prevents duplicate uploads, keeps failed photos for retry, and navigates after success', async () => {
    const source = readFileSync(new URL('../src/features/routes/JobProofScreen.tsx', import.meta.url), 'utf8');
    const compiled = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    const hooks = [];
    let hookIndex = 0;
    let pending;
    const requests = [];
    const navigations = [];
    const selected = photo({ file: new File(['proof-bytes'], 'proof.jpg', { type: 'image/jpeg' }) });
    const element = (type, props) => ({ type, props });
    class ApiError extends Error { }
    const modules = {
        react: {
            useState(initial) {
                const index = hookIndex++;
                if (!(index in hooks)) hooks[index] = initial;
                return [
                    hooks[index],
                    (value) => {
                        hooks[index] = value;
                    },
                ];
            },
            useRef(initial) {
                const index = hookIndex++;
                if (!(index in hooks)) hooks[index] = { current: initial };
                return hooks[index];
            },
            useCallback: (callback) => callback,
        },
        'react/jsx-runtime': { jsx: element, jsxs: element, Fragment: 'Fragment' },
        'react-native': {
            Pressable: 'Pressable',
            Text: 'Text',
            View: 'View',
            Platform: { OS: 'web' },
            StyleSheet: { create: (styles) => styles },
        },
        '@expo/vector-icons': { MaterialCommunityIcons: 'Icon' },
        'expo-image': { Image: 'Image' },
        'expo-image-picker': { launchImageLibraryAsync: async () => ({ canceled: false, assets: [selected] }) },
        'expo-router': {
            useLocalSearchParams: () => ({ stopId: 'stop-1' }),
            useFocusEffect: () => { },
            router: { dismissTo: (path) => navigations.push(path) },
        },
        '@/components/ui/Banner': { Banner: 'Banner' },
        '@/components/ui/PrimaryButton': { PrimaryButton: 'PrimaryButton' },
        '@/lib/api': {
            ApiError,
            apiPatchFormData: (path, body) => {
                requests.push({ path, body });
                return new Promise((resolve, reject) => {
                    pending = { resolve, reject };
                });
            },
        },
        '@/theme': { colors: {}, radii: {}, spacing: {} },
        './components/JobScreenLayout': { JobScreenLayout: 'JobScreenLayout' },
        './proofPhoto': { createProofPhotoFormData, getProofPhotoMetadata },
    };
    const exports = {};
    vm.runInNewContext(compiled, {
        exports,
        FormData,
        Blob,
        Error,
        TypeError,
        console: { warn() { } },
        require: (name) => {
            assert.ok(name in modules, `Unexpected dependency: ${name}`);
            return modules[name];
        },
    });
    function find(predicate) {
        hookIndex = 0;
        const root = exports.default().props.children();
        function visit(node) {
            if (!node || typeof node !== 'object') return undefined;
            if (Array.isArray(node)) return node.map(visit).find(Boolean);
            if (predicate(node)) return node;
            return visit(node.props?.children);
        }
        return visit(root);
    }
    const submit = () => find((node) => node.type === 'PrimaryButton').props;
    const settle = () => new Promise((resolve) => setImmediate(resolve));
    find(
        (node) => node.type === 'Pressable' && node.props.children?.props?.children === 'Choose from library'
    ).props.onPress();
    await settle();
    const upload = submit().onPress;
    upload();
    upload();
    await settle();
    assert.equal(requests.length, 1);
    assert.equal(requests[0].path, '/driver/stops/stop-1/done');
    assert.equal(await requests[0].body.get('photo').text(), 'proof-bytes');
    assert.equal(submit().loading, true);
    const cancel = find((node) => node.type === 'Pressable' && node.props.children?.props?.children === 'Cancel').props;
    assert.equal(cancel.disabled, true);
    cancel.onPress();
    assert.deepEqual(navigations, []);
    pending.reject(new ApiError('Storage unavailable'));
    await settle();
    assert.equal(find((node) => node.type === 'Banner').props.message, 'Storage unavailable');
    assert.ok(find((node) => node.type === 'Image'));
    assert.equal(submit().loading, false);
    submit().onPress();
    await settle();
    assert.equal(requests.length, 2);
    pending.resolve({ status: 'CLEARED', photo_url: 'https://example.com/proof.jpg' });
    await settle();
    assert.deepEqual(navigations, ['/jobs']);
});
