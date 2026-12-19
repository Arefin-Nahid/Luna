import { lazy, Suspense, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider, useData } from './context/DataContext'
import Layout from './components/Layout'
import { Spinner } from './components/ui'
import Landing from './pages/Landing'
import { Forgot, Login, Register } from './pages/AuthPages'
import Onboarding from './pages/Onboarding'
const Dashboard = lazy(() => import('./pages/Dashboard'))
const CalendarPage = lazy(() => import('./pages/CalendarPage'))
const History = lazy(() => import('./pages/History'))
const Fertility = lazy(() => import('./pages/Fertility'))
const SymptomsPage = lazy(() => import('./pages/Tracker').then((m) => ({ default: m.SymptomsPage })))
const MoodPage = lazy(() => import('./pages/Tracker').then((m) => ({ default: m.MoodPage })))
const Analytics = lazy(() => import('./pages/Analytics'))
const Learn = lazy(() => import('./pages/Learn'))
const Reminders = lazy(() => import('./pages/Reminders'))
const Profile = lazy(() => import('./pages/Profile'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Partner = lazy(() => import('./pages/Partner'))
const About = lazy(() => import('./pages/About'))

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  return user ? <>{children}</> : <Navigate to="/login" replace />
}

function RequireOnboarded({ children }: { children: ReactNode }) {
  const { ready, profile } = useData()
  if (!ready) return <Spinner label="Opening your space" />
  return profile?.onboarded ? <>{children}</> : <Navigate to="/onboarding" replace />
}

export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <DataProvider>
          <Suspense fallback={<Spinner />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot" element={<Forgot />} />
            <Route path="/onboarding" element={<RequireAuth><Onboarding /></RequireAuth>} />
            <Route path="/app" element={<RequireAuth><RequireOnboarded><Layout /></RequireOnboarded></RequireAuth>}>
              <Route index element={<Dashboard />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="history" element={<History />} />
              <Route path="fertility" element={<Fertility />} />
              <Route path="symptoms" element={<SymptomsPage />} />
              <Route path="mood" element={<MoodPage />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="learn" element={<Learn />} />
              <Route path="reminders" element={<Reminders />} />
              <Route path="profile" element={<Profile />} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="partner" element={<Partner />} />
              <Route path="about" element={<About />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
        </DataProvider>
      </AuthProvider>
    </HashRouter>
  )
}
