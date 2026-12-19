import type { ISODate } from './engine/dates'

export type Flow = 'light' | 'medium' | 'heavy'
export type Regularity = 'regular' | 'somewhat' | 'irregular' | 'unsure'
export type Lang = 'en' | 'bn'

export interface Profile {
  preferredName: string
  dob?: string
  ageConfirmed: boolean
  avgCycle: number
  avgPeriod: number
  regularity: Regularity
  wellnessPrefs: string[]
  onboarded: boolean
  createdAt: number
}

export interface Cycle {
  id: string
  startDate: ISODate
  endDate?: ISODate
  flow?: Flow
  spotting?: boolean
}

export interface DailyLog {
  date: ISODate
  flow?: Flow
  spotting?: boolean
  symptoms: string[]
  moods: string[]
  sleep?: number
  energy?: number
  activity?: string
  notes?: string
}

export interface Preferences {
  greeting: string
  welcomeScreen: boolean
  language: Lang
  customSymptoms: string[]
  customMoods: string[]
  /** Hide ovulation and fertile-window estimates from the dashboard. */
  hideFertility?: boolean
}

export type ReminderType = 'period' | 'daily' | 'checkin' | 'note'
export interface Reminder {
  id: string
  type: ReminderType
  enabled: boolean
  time: string // HH:MM
  daysBefore?: number // period
  weekday?: number // checkin, 0=Sun
  text?: string // note
}

export interface Sharing {
  enabled: boolean
  ownerUid: string
  ownerName: string
  partnerUid: string
  shareNextPeriod: boolean
  shareWellness: boolean
  shareNotes: boolean
  shareSupport: boolean
  nextPeriodEstimate?: string
  wellnessReminder?: string
  notes?: string
  supportPrefs?: string
  updatedAt: number
}

export const DEFAULT_PREFS: Preferences = {
  greeting: 'Hello, Beautiful.',
  welcomeScreen: true,
  language: 'en',
  customSymptoms: [],
  customMoods: [],
}
