export type ThemePref = 'system' | 'light' | 'dark'
const KEY = 'luna-theme'

/** Applies the theme to <html>. 'system' follows the device and updates live. */
export function applyTheme(pref: ThemePref) {
  const dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  try { localStorage.setItem(KEY, pref) } catch { /* storage unavailable */ }
}

export function watchSystemTheme(getPref: () => ThemePref) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const on = () => getPref() === 'system' && applyTheme('system')
  mq.addEventListener('change', on)
  return () => mq.removeEventListener('change', on)
}
