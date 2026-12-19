import {
  collection, collectionGroup, deleteDoc, doc, getDocs, getDocsFromServer, onSnapshot, query, setDoc, where, writeBatch,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { Cycle, DailyLog, Preferences, Profile, Reminder, Sharing } from '../types'
import { DEFAULT_PREFS } from '../types'

/** Firestore rejects undefined and our rules reject nulls for optional fields: drop both. */
function clean<T extends object>(o: T): T {
  return Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ) as T
}

const col = (uid: string, name: string) => collection(db, 'users', uid, name)
const ref = (uid: string, name: string, id: string) => doc(db, 'users', uid, name, id)

const SUBCOLLECTIONS = ['profile', 'cycles', 'dailyLogs', 'symptoms', 'moods', 'settings', 'reminders', 'reports', 'sharing']

/** `onPending` reports whether this collection has local changes not yet confirmed by the server. */
export function subscribe<T>(
  uid: string, name: string, map: (id: string, d: Record<string, unknown>) => T,
  onData: (rows: T[]) => void, onError: (e: Error) => void, onPending?: (pending: boolean) => void,
): Unsubscribe {
  return onSnapshot(col(uid, name), { includeMetadataChanges: true }, (s) => {
    onPending?.(s.metadata.hasPendingWrites)
    onData(s.docs.map((d) => map(d.id, d.data())))
  }, onError)
}

export const mapCycle = (id: string, d: Record<string, unknown>): Cycle => ({ id, ...(d as Omit<Cycle, 'id'>) })
export const mapLog = (id: string, d: Record<string, unknown>): DailyLog => ({
  symptoms: [], moods: [], ...(d as Partial<DailyLog>), date: id,
})
export const mapReminder = (id: string, d: Record<string, unknown>): Reminder => ({ id, ...(d as Omit<Reminder, 'id'>) })

export const saveProfile = (uid: string, p: Profile) => setDoc(ref(uid, 'profile', 'general'), clean(p))
export const savePrefs = (uid: string, p: Preferences) => setDoc(ref(uid, 'settings', 'preferences'), p)
export const prefsWithDefaults = (d?: Partial<Preferences>): Preferences => ({ ...DEFAULT_PREFS, ...(d ?? {}) })

export const saveCycle = (uid: string, c: Cycle) => {
  const { id, ...rest } = c
  return setDoc(ref(uid, 'cycles', id), clean(rest))
}
export const newId = (uid: string, name: string) => doc(col(uid, name)).id
export const removeCycle = (uid: string, id: string) => deleteDoc(ref(uid, 'cycles', id))

export const saveLog = (uid: string, l: DailyLog) => {
  const { date, ...rest } = l
  return setDoc(ref(uid, 'dailyLogs', date), clean(rest))
}
export const removeLog = (uid: string, date: string) => deleteDoc(ref(uid, 'dailyLogs', date))

export const saveReminder = (uid: string, r: Reminder) => {
  const { id, ...rest } = r
  return setDoc(ref(uid, 'reminders', id), clean(rest))
}
export const removeReminder = (uid: string, id: string) => deleteDoc(ref(uid, 'reminders', id))

export const saveSharing = (uid: string, s: Sharing) => setDoc(ref(uid, 'sharing', s.partnerUid), clean(s))
export const removeSharing = (uid: string, partnerUid: string) => deleteDoc(ref(uid, 'sharing', partnerUid))

/** Sharing docs other people made for ME (collection-group, rules-enforced). */
export function subscribeSharedWithMe(
  uid: string, onData: (rows: Sharing[]) => void, onError: (e: Error) => void,
): Unsubscribe {
  const q = query(collectionGroup(db, 'sharing'), where('partnerUid', '==', uid), where('enabled', '==', true))
  return onSnapshot(q, (s) => onData(s.docs.map((d) => d.data() as Sharing)), onError)
}

export async function exportAll(uid: string) {
  const out: Record<string, unknown> = { exportedAt: new Date().toISOString(), app: 'Luna' }
  for (const name of SUBCOLLECTIONS) {
    const s = await getDocs(col(uid, name))
    out[name] = Object.fromEntries(s.docs.map((d) => [d.id, d.data()]))
  }
  return out
}

/** Writes validated import rows in batches. Callers must pass the output of planImport. */
export async function writeImport(uid: string, cycles: Cycle[], logs: DailyLog[]) {
  const ops: ((b: ReturnType<typeof writeBatch>) => void)[] = [
    ...cycles.map((c) => (b: ReturnType<typeof writeBatch>) => { const { id, ...rest } = c; b.set(ref(uid, 'cycles', id), clean(rest)) }),
    ...logs.map((l) => (b: ReturnType<typeof writeBatch>) => { const { date, ...rest } = l; b.set(ref(uid, 'dailyLogs', date), clean(rest)) }),
  ]
  for (let i = 0; i < ops.length; i += 400) {
    const b = writeBatch(db)
    ops.slice(i, i + 400).forEach((f) => f(b))
    await b.commit()
  }
}

/** Counts remaining documents server-side-first so deletion can be verified, not assumed. */
export async function countUserDocs(uid: string): Promise<number> {
  let n = 0
  for (const name of SUBCOLLECTIONS) n += (await getDocsFromServer(col(uid, name))).size
  return n
}

/** Deletes every document in every subcollection. Call BEFORE deleting the auth user. */
export async function deleteAllUserData(uid: string) {
  for (const name of SUBCOLLECTIONS) {
    const s = await getDocs(col(uid, name))
    for (let i = 0; i < s.docs.length; i += 400) {
      const b = writeBatch(db)
      s.docs.slice(i, i + 400).forEach((d) => b.delete(d.ref))
      await b.commit()
    }
  }
  if ((await countUserDocs(uid)) > 0) throw new Error('delete-incomplete')
}
