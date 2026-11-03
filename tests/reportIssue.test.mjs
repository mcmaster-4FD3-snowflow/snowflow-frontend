import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(
    new URL('../src/features/routes/components/ReportIssueButton.tsx', import.meta.url),
    'utf8'
);
const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const jobId = '0c0e885b-59c4-41ea-a6f3-7b725f330db7';

class ApiError extends Error { }

function renderReport(apiPost) {
    const hooks = [];
    let hookIndex = 0;
    const element = (type, props) => ({ type, props });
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
        },
        'react/jsx-runtime': { jsx: element, jsxs: element, Fragment: 'Fragment' },
        'react-native': {
            ...Object.fromEntries(
                ['KeyboardAvoidingView', 'Modal', 'Pressable', 'ScrollView', 'Text', 'TextInput', 'View'].map((name) => [
                    name,
                    name,
                ])
            ),
            Platform: { OS: 'ios' },
            StyleSheet: { create: (styles) => styles },
        },
        '@expo/vector-icons': { MaterialCommunityIcons: 'Icon' },
        '@/components/ui/PrimaryButton': { PrimaryButton: 'PrimaryButton' },
        '@/lib/api': { ApiError, apiPost },
        '@/theme': { colors: {}, radii: {}, sizes: {}, spacing: {} },
    };
    const exports = {};
    vm.runInNewContext(compiled, {
        exports,
        require(name) {
            assert.ok(name in modules, `Unexpected dependency: ${name}`);
            return modules[name];
        },
    });

    function render() {
        hookIndex = 0;
        return exports.ReportIssueButton({ jobId });
    }
    function find(predicate, node = render()) {
        if (!node || typeof node !== 'object') return undefined;
        if (Array.isArray(node)) return node.map((child) => find(predicate, child)).find(Boolean);
        if (predicate(node)) return node;
        return find(predicate, node.props?.children ?? null);
    }
    function button(label) {
        return find((node) => node.type === 'PrimaryButton' && node.props.label === label).props;
    }
    function fill(reason = '  Blocked driveway  ', details = '  Vehicle blocking access  ') {
        find((node) => node.props?.accessibilityLabel === 'Report an issue').props.onPress();
        find((node) => node.type === 'TextInput' && node.props.accessibilityLabel === 'Reason').props.onChangeText(reason);
        find(
            (node) => node.type === 'TextInput' && node.props.accessibilityLabel === 'Additional details'
        ).props.onChangeText(details);
    }
    return { find, button, fill };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

test('posts trimmed fields to the driver endpoint once and confirms success', async () => {
    const requests = [];
    let resolveRequest;
    const form = renderReport((path, body) => {
        requests.push({ path, body: { ...body } });
        return new Promise((resolve) => {
            resolveRequest = resolve;
        });
    });
    form.fill();
    const submit = form.button('Submit report').onPress;
    submit();
    submit();
    assert.deepEqual(requests, [
        {
            path: '/driver/report-issue',
            body: { job_id: jobId, reason: 'Blocked driveway', additional_details: 'Vehicle blocking access' },
        },
    ]);
    assert.equal(form.button('Submit report').loading, true);
    form.find((node) => node.type === 'Modal').props.onRequestClose();
    assert.equal(form.find((node) => node.type === 'Modal').props.visible, true);
    resolveRequest({ status: 'SUCCESS', message: 'Issue successfully reported' });
    await settle();
    assert.ok(form.find((node) => node.props?.children === 'Issue successfully reported'));
    form.button('Done').onPress();
    assert.equal(form.find((node) => node.type === 'Modal').props.visible, false);
    assert.equal(form.find((node) => node.type === 'TextInput').props.value, '');
});

test('keeps failed reports editable and permits retry', async () => {
    for (const failure of [
        () => Promise.resolve({ status: 'FAILED', message: 'Report rejected' }),
        () => Promise.reject(new ApiError('Driver access required')),
        () => Promise.reject(new Error('Network unavailable')),
    ]) {
        let attempts = 0;
        const form = renderReport(() =>
            ++attempts === 1 ? failure() : Promise.resolve({ status: 'SUCCESS', message: 'Reported' })
        );
        form.fill();
        form.button('Submit report').onPress();
        await settle();
        assert.ok(form.find((node) => node.props?.accessibilityRole === 'alert'));
        assert.equal(form.find((node) => node.type === 'TextInput').props.value, '  Blocked driveway  ');
        assert.equal(form.button('Submit report').loading, false);
        form.button('Submit report').onPress();
        await settle();
        assert.ok(form.button('Done'));
    }
});

test('does not send reports with blank required fields', () => {
    const form = renderReport(() => assert.fail('Blank report must not be sent'));
    for (const [reason, details] of [
        ['  ', 'Details'],
        ['Reason', '  '],
    ]) {
        form.fill(reason, details);
        assert.equal(form.button('Submit report').disabled, true);
        form.button('Submit report').onPress();
    }
});
