import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { keyValueStorage } from '@/lib/keyValueStorage';

import { colorPalettes } from './index';

export type DisplayMode = 'system' | 'light' | 'dark';

type DisplayModeContextValue = {
    mode: DisplayMode;
    setMode: (mode: DisplayMode) => void;
    isLoaded: boolean;
};

const STORAGE_KEY = 'snowflow.displayMode';
const DisplayModeContext = createContext<DisplayModeContextValue | null>(null);

function isDisplayMode(value: string | null): value is DisplayMode {
    return value === 'system' || value === 'light' || value === 'dark';
}

export function DisplayModeProvider({ children }: PropsWithChildren) {
    const systemColorScheme = useColorScheme() ?? 'light';
    const [mode, setModeState] = useState<DisplayMode>('system');
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        let active = true;
        const restore = async () => {
            try {
                const storedMode = await keyValueStorage?.getItem(STORAGE_KEY);
                const normalizedMode = storedMode ?? null;
                if (active && isDisplayMode(normalizedMode)) {
                    setModeState(normalizedMode);
                }
            } catch (error) {
                console.warn('Could not restore display mode:', error);
            } finally {
                if (active) setIsLoaded(true);
            }
        };
        void restore();
        return () => {
            active = false;
        };
    }, []);

    const effectiveColorScheme = mode === 'system' ? systemColorScheme : mode;

    useEffect(() => {
        if (!isLoaded) return;
        if (Platform.OS !== 'web') {
            Appearance.setColorScheme(mode === 'system' ? 'auto' : mode);
            return;
        }
        if (typeof document === 'undefined') return;

        const root = document.documentElement;
        root.style.colorScheme = effectiveColorScheme;
        const palette = colorPalettes[effectiveColorScheme];
        for (const [token, value] of Object.entries(palette)) {
            const cssToken = token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
            root.style.setProperty(`--snowflow-${cssToken}`, value);
        }
    }, [effectiveColorScheme, isLoaded, mode]);

    const setMode = useCallback((nextMode: DisplayMode) => {
        setModeState(nextMode);
        try {
            keyValueStorage?.setItem(STORAGE_KEY, nextMode);
        } catch (error) {
            console.warn('Could not save display mode:', error);
        }
    }, []);

    const value = useMemo(() => ({ mode, setMode, isLoaded }), [mode, setMode, isLoaded]);
    return <DisplayModeContext value={value}>{children}</DisplayModeContext>;
}

export function useDisplayMode(): DisplayModeContextValue {
    const value = use(DisplayModeContext);
    if (!value) {
        throw new Error('useDisplayMode must be used inside <DisplayModeProvider>');
    }
    return value;
}