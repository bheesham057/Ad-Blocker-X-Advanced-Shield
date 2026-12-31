"use strict";
// Runs in the page's own context. Best effort: it covers script calls to window.open only.
(() => {
    const page = window;
    const mode = page.__abShieldMode ?? '';
    delete page.__abShieldMode;
    if (page.__abShieldGuard)
        return;
    page.__abShieldGuard = true;
    const nativeOpen = window.open.bind(window);
    let lastOpen = 0;
    window.open = (url, target, features) => {
        const address = String(url ?? '').trim();
        if (target === '_self' || target === '_top' || target === '_parent')
            return nativeOpen(url, target, features);
        if (navigator.userActivation && !navigator.userActivation.isActive)
            return null;
        if (mode && Date.now() - lastOpen < 1000)
            return null;
        if (mode === 'strict' && address) {
            try {
                if (new URL(address, location.href).origin !== location.origin)
                    return null;
            }
            catch {
                return null;
            }
        }
        lastOpen = Date.now();
        return nativeOpen(url, target, features);
    };
})();
