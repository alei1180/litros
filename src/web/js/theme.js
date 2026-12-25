// Применяем тему до отрисовки страницы, когда кнопка ещё не создана.
(() => {
    const systemDark = matchMedia('(prefers-color-scheme: dark)');
    const themeKey = 'litros.theme';
    let savedTheme;
    try {
        savedTheme = localStorage.getItem(themeKey);
    } catch {
        // Хранилище браузера может быть отключено.
    }

    function applyTheme() {
        const theme = savedTheme || (systemDark.matches ? 'dark' : 'light');
        document.documentElement.dataset.theme = theme;
        document.querySelector('meta[name="color-scheme"]').content = theme;
    }

    applyTheme();

    document.addEventListener('DOMContentLoaded', () => {
        const themeToggle = document.getElementById('themeToggle');

        function updateTheme() {
            applyTheme();
            const dark = document.documentElement.dataset.theme === 'dark';
            themeToggle.setAttribute('aria-pressed', dark);
            themeToggle.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
        }

        themeToggle.addEventListener('click', () => {
            savedTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
            updateTheme();
            try {
                localStorage.setItem(themeKey, savedTheme);
            } catch {
                // Без хранилища выбор действует до перезагрузки страницы.
            }
        });
        systemDark.addEventListener('change', updateTheme);
        window.addEventListener('storage', event => {
            if (event.key === themeKey || event.key === null) {
                savedTheme = event.newValue;
                updateTheme();
            }
        });
        updateTheme();
    });
})();
