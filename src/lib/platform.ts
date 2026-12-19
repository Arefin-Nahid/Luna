/** True inside the installed Windows (Electron) or Android (Capacitor) app. */
export const isNativeApp = (): boolean => {
  const w = window as unknown as { luna?: { isDesktop?: boolean }; Capacitor?: { isNativePlatform?: () => boolean } }
  return !!w.luna?.isDesktop || !!w.Capacitor?.isNativePlatform?.() || location.protocol === 'file:'
}

const RELEASES = 'https://github.com/arefin-nahid/Luna/releases/latest'
/** Always the newest published release (file names are fixed by the release workflow). */
export const APK_URL = `${RELEASES}/download/Luna.apk`
export const WINDOWS_URL = `${RELEASES}/download/Luna-Setup.exe`
