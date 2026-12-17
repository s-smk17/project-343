
        const themeStorageKey = '343e-theme';
        const allowedThemes = ['system', 'light', 'dark'];
        const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
        let themeChoice = 'system';

        try {
            const savedTheme = localStorage.getItem(themeStorageKey);
            if (allowedThemes.includes(savedTheme)) themeChoice = savedTheme;
        } catch {
            // The app can still use the device theme when storage is unavailable.
        }

        function applyTheme() {
            document.documentElement.dataset.theme = themeChoice === 'system'
                ? (systemTheme.matches ? 'dark' : 'light')
                : themeChoice;
        }

        applyTheme();
        systemTheme.addEventListener('change', applyTheme);
    