import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans'
import './index.css'
import App from './App.tsx'
import { MotionConfig } from 'framer-motion'
import ErrorBoundary from './components/ErrorBoundary'
import { setupPwa } from './lib/pwa'
import { applyTheme, watchSystemTheme, type ThemePref } from './lib/theme'

setupPwa()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <MotionConfig reducedMotion="user"><App /></MotionConfig>
    </ErrorBoundary>
  </StrictMode>,
)

const storedTheme = (): ThemePref => { try { const t = localStorage.getItem('luna-theme'); return t === 'light' || t === 'dark' ? t : 'system' } catch { return 'system' } }
applyTheme(storedTheme())
watchSystemTheme(storedTheme)
