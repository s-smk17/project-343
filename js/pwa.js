(() => {
    const status = document.getElementById('offline-status');
    const banner = document.getElementById('offline-banner');
    const button = document.getElementById('pwa-install');
    function syncOnline() { banner.hidden = navigator.onLine; }
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    syncOnline();
    let installPrompt = null;
    window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; button.hidden = false; });
    button.addEventListener('click', async () => {
        if (!installPrompt) return;
        try { await installPrompt.prompt(); await installPrompt.userChoice; }
        catch { status.textContent = 'Не удалось открыть установку. Используйте меню браузера.'; }
        finally { installPrompt = null; button.hidden = true; }
    });
    window.addEventListener('appinstalled', () => { installPrompt = null; button.hidden = true; });
    if (!('serviceWorker' in navigator) || !window.isSecureContext) {
        status.textContent = 'Этот браузер не поддерживает автономный режим.';
        return;
    }
    navigator.serviceWorker.register('./sw.js', { scope: './' }).then(reg => {
        function updateStatus() {
            status.textContent = reg.waiting
                ? 'Доступно обновление. Закройте все окна аудиогида и откройте его снова.'
                : reg.active ? 'Интерфейс сохранён для автономного открытия.' : 'Сохраняем интерфейс…';
        }
        reg.addEventListener('updatefound', () => {
            if (reg.installing) reg.installing.addEventListener('statechange', updateStatus);
        });
        navigator.serviceWorker.addEventListener('controllerchange', updateStatus);
        navigator.serviceWorker.ready.then(updateStatus);
        updateStatus();
    }).catch(() => { status.textContent = 'Не удалось подготовить автономный интерфейс.'; });
})();
