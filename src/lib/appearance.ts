export type ThemePreference = 'system' | 'light' | 'dark'

const THEME_KEY = 'interview-path:theme'

function isTheme(value: string | null): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark'
}

export function currentTheme(): ThemePreference {
  const fromUrl = new URLSearchParams(window.location.search).get('theme')
  if (isTheme(fromUrl)) return fromUrl
  const stored = localStorage.getItem(THEME_KEY)
  return isTheme(stored) ? stored : 'system'
}

function syncThemeColor() {
  const color = getComputedStyle(document.body).backgroundColor
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
}

export function applyAppearance() {
  const theme = currentTheme()
  if (theme === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = theme
  requestAnimationFrame(syncThemeColor)
}

export function setTheme(theme: ThemePreference) {
  localStorage.setItem(THEME_KEY, theme)
  applyAppearance()
}

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => requestAnimationFrame(syncThemeColor))
