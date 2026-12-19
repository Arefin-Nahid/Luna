/** True inside the installed Windows (Electron) or Android (Capacitor) app. */
export const isNativeApp = (): boolean => {
  const w = window as unknown as { luna?: { isDesktop?: boolean }; Capacitor?: { isNativePlatform?: () => boolean } }
  return !!w.luna?.isDesktop || !!w.Capacitor?.isNativePlatform?.() || location.protocol === 'file:'
}

/** Where installers are published (GitHub Releases of this repo). */
export const RELEASES_URL = 'https://github.com/arefin-nahid/Luna/releases/latest'
