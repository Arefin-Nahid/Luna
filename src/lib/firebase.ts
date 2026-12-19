import { initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check'
import { getAuth } from 'firebase/auth'
import { isNativeApp } from './platform'
import { initializeFirestore } from 'firebase/firestore'

// Web API keys are public identifiers, not secrets. Access is enforced by
// Firestore Security Rules + App Check, never by hiding this config.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const app = initializeApp(firebaseConfig)

// App Check only when a site key is configured. Analytics is intentionally NOT
// initialised: the spec forbids using health data for unnecessary analytics.
const siteKey = import.meta.env.VITE_APPCHECK_SITE_KEY
if (siteKey && !isNativeApp()) {
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(siteKey),
    isTokenAutoRefreshEnabled: true,
  })
}

export const auth = getAuth(app)
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true })
