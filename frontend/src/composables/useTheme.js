const THEME_KEY = 'theme'

export function useTheme() {
  function getSystemTheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }

  function normalizeTheme(mode) {
    if (mode === 'light' || mode === 'dark') return mode
    return getSystemTheme()
  }

  function applyTheme(mode) {
    const resolved = normalizeTheme(mode)
    const root = document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(resolved)
    root.classList.toggle('ion-palette-dark', resolved === 'dark')
  }

  function initTheme() {
    const saved = normalizeTheme(localStorage.getItem(THEME_KEY))
    localStorage.setItem(THEME_KEY, saved)
    applyTheme(saved)
    return saved
  }

  function setTheme(mode) {
    const next = normalizeTheme(mode)
    localStorage.setItem(THEME_KEY, next)
    applyTheme(next)
  }

  function getTheme() {
    return normalizeTheme(localStorage.getItem(THEME_KEY))
  }

  return { initTheme, setTheme, getTheme }
}
