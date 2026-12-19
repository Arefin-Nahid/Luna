import { Download, Smartphone } from 'lucide-react'
import { useInstallPrompt } from '../lib/pwa'
import { APK_URL, WINDOWS_URL } from '../lib/platform'

const ua = navigator.userAgent
const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)
const isAndroid = /Android/i.test(ua)
const isWindows = /Windows/i.test(ua)

/** "Install Luna": one-tap install where the browser supports it, plus direct download links for the app files. */
export default function InstallApp({ className = '' }: { className?: string }) {
  const { canInstall, installed, install } = useInstallPrompt()
  if (installed) return null
  const link = 'inline-flex items-center gap-1 text-primary underline'
  return (
    <div className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 ${className}`}>
      {canInstall && <button onClick={install} className={`${link} font-medium`}><Smartphone size={14} />Install Luna on this device</button>}
      {isIOS && <span className="text-charcoal/70">On iPhone: tap Share, then “Add to Home Screen”.</span>}
      {!isIOS && !isWindows && <a href={APK_URL} className={link}><Download size={13} />Android app (.apk)</a>}
      {!isIOS && !isAndroid && <a href={WINDOWS_URL} className={link}><Download size={13} />Windows installer</a>}
    </div>
  )
}
