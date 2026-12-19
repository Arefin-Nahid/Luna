import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collectionGroup, doc, getDoc, getDocs, query, setDoc, deleteDoc, where } from 'firebase/firestore'

let env: RulesTestEnvironment
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'luna-rules-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } })
})
afterAll(() => env.cleanup())
beforeEach(() => env.clearFirestore())

const alice = () => env.authenticatedContext('alice').firestore()
const bob = () => env.authenticatedContext('bob').firestore()
const anon = () => env.unauthenticatedContext().firestore()
const share = (over = {}) => ({ enabled: true, ownerUid: 'alice', ownerName: 'A', partnerUid: 'bob', shareNextPeriod: true, shareWellness: false, shareNotes: false, shareSupport: false, nextPeriodEstimate: '2026-12-30', updatedAt: 1, ...over })

describe('isolation', () => {
  it('owner can read/write own data', async () => {
    await assertSucceeds(setDoc(doc(alice(), 'users/alice/cycles/c1'), { startDate: '2026-12-01' }))
    await assertSucceeds(getDoc(doc(alice(), 'users/alice/cycles/c1')))
    await assertSucceeds(setDoc(doc(alice(), 'users/alice/profile/general'), { preferredName: 'A' }))
    await assertSucceeds(setDoc(doc(alice(), 'users/alice/settings/preferences'), { greeting: 'Hi' }))
    await assertSucceeds(setDoc(doc(alice(), 'users/alice/dailyLogs/2026-12-02'), { symptoms: ['cramps'], moods: [] }))
  })
  it('other users cannot read or write', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users/alice/cycles/c1'), { startDate: '2026-12-01' }))
    await assertFails(getDoc(doc(bob(), 'users/alice/cycles/c1')))
    await assertFails(setDoc(doc(bob(), 'users/alice/cycles/c2'), { startDate: '2026-12-01' }))
    await assertFails(deleteDoc(doc(bob(), 'users/alice/cycles/c1')))
    await assertFails(getDoc(doc(bob(), 'users/alice/dailyLogs/2026-12-02')))
    await assertFails(getDoc(doc(bob(), 'users/alice/profile/general')))
  })
  it('anonymous is denied everywhere', async () => {
    await assertFails(getDoc(doc(anon(), 'users/alice/cycles/c1')))
    await assertFails(setDoc(doc(anon(), 'users/alice/cycles/c1'), { startDate: '2026-12-01' }))
  })
  it('unknown paths are denied', async () => {
    await assertFails(setDoc(doc(alice(), 'public/x'), { a: 1 }))
    await assertFails(setDoc(doc(alice(), 'users/alice/secrets/x'), { a: 1 }))
  })
})

describe('validation', () => {
  it('rejects bad dates, flow and oversize notes', async () => {
    await assertFails(setDoc(doc(alice(), 'users/alice/cycles/c1'), { startDate: 'yesterday' }))
    await assertFails(setDoc(doc(alice(), 'users/alice/cycles/c1'), { startDate: '2026-12-01', flow: 'extreme' }))
    await assertSucceeds(setDoc(doc(alice(), 'users/alice/cycles/c1'), { startDate: '2026-12-01', endDate: '2026-12-05', flow: 'heavy' }))
    await assertFails(setDoc(doc(alice(), 'users/alice/dailyLogs/not-a-date'), { symptoms: [] }))
    await assertFails(setDoc(doc(alice(), 'users/alice/dailyLogs/2026-12-02'), { notes: 'x'.repeat(2001) }))
  })
})

describe('partner sharing', () => {
  it('owner can create a share; extra fields rejected; cannot share with self', async () => {
    await assertSucceeds(setDoc(doc(alice(), 'users/alice/sharing/bob'), share()))
    await assertFails(setDoc(doc(alice(), 'users/alice/sharing/bob'), share({ cycles: [1] })))
    await assertFails(setDoc(doc(alice(), 'users/alice/sharing/alice'), share({ partnerUid: 'alice' })))
    await assertFails(setDoc(doc(alice(), 'users/alice/sharing/bob'), share({ ownerUid: 'mallory' })))
  })
  it('partner cannot write or forge shares', async () => {
    await assertFails(setDoc(doc(bob(), 'users/alice/sharing/bob'), share()))
  })
  it('partner reads ONLY via enabled sharing, never cycles/logs/profile', async () => {
    await assertSucceeds(setDoc(doc(alice(), 'users/alice/sharing/bob'), share()))
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users/alice/cycles/c1'), { startDate: '2026-12-01' }))
    const q = query(collectionGroup(bob(), 'sharing'), where('partnerUid', '==', 'bob'), where('enabled', '==', true))
    await assertSucceeds(getDocs(q))
    await assertFails(getDoc(doc(bob(), 'users/alice/cycles/c1')))
    await assertFails(getDoc(doc(bob(), 'users/alice/dailyLogs/2026-12-02')))
  })
  it('revoking or pausing removes partner access immediately', async () => {
    await assertSucceeds(setDoc(doc(alice(), 'users/alice/sharing/bob'), share({ enabled: false })))
    const q = query(collectionGroup(bob(), 'sharing'), where('partnerUid', '==', 'bob'), where('enabled', '==', true))
    const snap = await assertSucceeds(getDocs(q))
    if (snap.size !== 0) throw new Error('paused share still visible')
    await assertSucceeds(deleteDoc(doc(alice(), 'users/alice/sharing/bob')))
  })
  it('a third party cannot read someone else\'s share', async () => {
    await assertSucceeds(setDoc(doc(alice(), 'users/alice/sharing/bob'), share()))
    const eve = env.authenticatedContext('eve').firestore()
    await assertFails(getDocs(query(collectionGroup(eve, 'sharing'), where('partnerUid', '==', 'bob'), where('enabled', '==', true))))
  })
})
