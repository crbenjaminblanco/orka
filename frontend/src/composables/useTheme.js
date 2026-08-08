const THEME_KEY = 'theme'

export function useTheme() {
  function getSystemTheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }

  function applyTheme(mode) {
    const root = document.documentElement
    root.classList.remove('light', 'dark')

    const resolved = mode === 'system' ? getSystemTheme() : mode
    if (mode !== 'system') {
      root.classList.add(mode)
    }

    root.classList.toggle('ion-palette-dark', resolved === 'dark')
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'system'
    applyTheme(saved)

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (localStorage.getItem(THEME_KEY) === 'system') {
        applyTheme('system')
      }
    })

    return saved
  }

  function setTheme(mode) {
    localStorage.setItem(THEME_KEY, mode)
    applyTheme(mode)
  }

  function getTheme() {
    return localStorage.getItem(THEME_KEY) || 'system'
  }

  return { initTheme, setTheme, getTheme }
}
