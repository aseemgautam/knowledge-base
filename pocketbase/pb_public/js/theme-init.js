// A classic script in <head>: it runs before the first paint, so a saved theme never flashes in late.
(() => {
    let saved = null
    try {
        saved = localStorage.getItem("kb-theme")
    } catch {
        // Storage can be blocked. The system setting still applies.
    }
    const systemDark = matchMedia("(prefers-color-scheme: dark)").matches
    document.documentElement.dataset.theme = saved || (systemDark ? "dark" : "light")
})()
