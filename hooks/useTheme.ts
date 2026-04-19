import { useState, useEffect, useCallback } from 'react';

type Theme = 'light' | 'dark';

export const useTheme = (): [Theme, () => void] => {
    // Force theme to 'dark' always
    const [theme] = useState<Theme>('dark');

    useEffect(() => {
        const root = window.document.documentElement;
        root.classList.add('dark');
        root.classList.remove('light');
    }, []);

    const toggleTheme = useCallback(() => {
        // No-op
    }, []);

    return [theme, toggleTheme];
};