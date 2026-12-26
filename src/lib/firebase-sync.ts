'use client'

import type { User } from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from './firebase'
import { handleFirestoreError, OperationType } from './firestore-errors'
import {
  useQuranPulseStore,
  type AppTheme,
  type ChildProfile,
  type PrayerKey,
  type TadabburEntry,
} from '@/stores/quranpulse-store'

const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/
const VALID_ZONE_REGEX = /^[A-Z0-9]+$/
const VALID_DATE_KEY_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128)
  return VALID_ID_REGEX.test(cleaned) ? cleaned : `id_${Date.now()}`
}

function sanitizeZone(raw: string): string {
  const upper = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)
  return upper.length >= 3 && VALID_ZONE_REGEX.test(upper) ? upper : 'WPKL01'
}

function sanitizeTheme(raw: string): AppTheme {
  return raw === 'sepia' || raw === 'light' ? raw : 'dark'
}

export function buildProfilePayload(uid: string, displayNameFallback: string) {
  const s = useQuranPulseStore.getState()
  const displayName = (s.userName || displayNameFallback || 'Pengguna').trim().slice(0, 80) || 'Pengguna'
  const qadaOwed = Math.max(0, Math.min(365, Math.round(s.qadaFastingOwed || 0)))
  const qadaDone = Math.max(0, Math.min(qadaOwed, Math.round(s.qadaFastingDone || 0)))

  return {
    ownerId: uid,
    displayName,
    prayerZone: sanitizeZone(s.prayerZone || s.selectedZone || 'WPKL01'),
    appTheme: sanitizeTheme(s.appTheme),
    xp: Math.max(0, Math.min(10000000, Math.round(s.xp || 0))),
    level: Math.max(1, Math.min(10000, Math.round(s.level || 1))),
    streak: Math.max(0, Math.min(36500, Math.round(s.streak || 0))),
    lastReadSurah: Math.max(0, Math.min(114, Math.round(s.lastReadSurah || 0))),
    lastReadVerse: Math.max(0, Math.min(286, Math.round(s.lastReadVerse || 0))),
    khatamTargetDays: Math.max(1, Math.min(730, Math.round(s.khatamTargetDays || 30))),
    khatamPages: s.khatamPages
      .filter((p) => typeof p === 'number' && Number.isFinite(p))
      .slice(0, 604),
    masteredVocabIds: s.masteredVocabIds
      .filter((v) => typeof v === 'string' && v.length > 0)
      .slice(0, 100),
    iqraCompletedPages: s.iqraCompletedPages
      .filter((p) => typeof p === 'string' && p.length > 0)
      .slice(0, 168),
    menstruationPause: Boolean(s.menstruationPause),
    qadaFastingOwed: qadaOwed,
    qadaFastingDone: qadaDone,
    tasbihTotal: Math.max(0, Math.min(100000000, Math.round(s.tasbihTotal || 0))),
  }
}

export async function pullUserCloudState(user: User): Promise<boolean> {
  const uid = user.uid
  const userPath = `users/${uid}`
  const userRef = doc(db, 'users', uid)

  let profileSnap
  try {
    profileSnap = await getDoc(userRef)
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath)
  }

  if (!profileSnap.exists()) {
    return false
  }

  const profile = profileSnap.data()

  // Bounded one-time reads for subcollections aligned with allow list: resource.data.ownerId == request.auth.uid
  const journalPath = `users/${uid}/journal`
  const childrenPath = `users/${uid}/children`
  const prayerLogsPath = `users/${uid}/prayerLogs`

  let journalSnap
  try {
    journalSnap = await getDocs(
      query(collection(db, 'users', uid, 'journal'), where('ownerId', '==', uid), limit(50))
    )
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, journalPath)
  }

  let childrenSnap
  try {
    childrenSnap = await getDocs(
      query(collection(db, 'users', uid, 'children'), where('ownerId', '==', uid), limit(20))
    )
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, childrenPath)
  }

  let prayerLogsSnap
  try {
    prayerLogsSnap = await getDocs(
      query(collection(db, 'users', uid, 'prayerLogs'), where('ownerId', '==', uid), limit(31))
    )
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, prayerLogsPath)
  }

  const cloudJournal: TadabburEntry[] = journalSnap.docs.map((d) => {
    const data = d.data()
    return {
      id: d.id,
      date: typeof data.date === 'string' ? data.date : '',
      verseRef: typeof data.verseRef === 'string' && data.verseRef ? data.verseRef : undefined,
      note: typeof data.note === 'string' ? data.note : '',
    }
  })

  const cloudChildren: ChildProfile[] = childrenSnap.docs.map((d) => {
    const data = d.data()
    return {
      id: d.id,
      name: typeof data.name === 'string' ? data.name : 'Anak',
      age: typeof data.age === 'number' ? data.age : 7,
      iqraBook: typeof data.iqraBook === 'number' ? data.iqraBook : 1,
      completedPages: Array.isArray(data.completedPages)
        ? data.completedPages.filter((p): p is string => typeof p === 'string')
        : [],
    }
  })

  const cloudPrayerLogs: Record<string, Partial<Record<PrayerKey, boolean>>> = {}
  for (const d of prayerLogsSnap.docs) {
    const data = d.data()
    if (VALID_DATE_KEY_REGEX.test(d.id)) {
      cloudPrayerLogs[d.id] = {
        subuh: Boolean(data.subuh),
        zohor: Boolean(data.zohor),
        asar: Boolean(data.asar),
        maghrib: Boolean(data.maghrib),
        isyak: Boolean(data.isyak),
      }
    }
  }

  const current = useQuranPulseStore.getState()
  useQuranPulseStore.setState({
    userName: typeof profile.displayName === 'string' ? profile.displayName : current.userName,
    prayerZone: typeof profile.prayerZone === 'string' ? profile.prayerZone : current.prayerZone,
    selectedZone: typeof profile.prayerZone === 'string' ? profile.prayerZone : current.selectedZone,
    appTheme: sanitizeTheme(typeof profile.appTheme === 'string' ? profile.appTheme : current.appTheme),
    xp: typeof profile.xp === 'number' ? Math.max(profile.xp, current.xp) : current.xp,
    level: typeof profile.level === 'number' ? Math.max(profile.level, current.level) : current.level,
    streak: typeof profile.streak === 'number' ? Math.max(profile.streak, current.streak) : current.streak,
    lastReadSurah: typeof profile.lastReadSurah === 'number' && profile.lastReadSurah > 0 ? profile.lastReadSurah : current.lastReadSurah,
    lastReadVerse: typeof profile.lastReadVerse === 'number' && profile.lastReadVerse > 0 ? profile.lastReadVerse : current.lastReadVerse,
    khatamTargetDays: typeof profile.khatamTargetDays === 'number' ? profile.khatamTargetDays : current.khatamTargetDays,
    khatamPages: Array.isArray(profile.khatamPages)
      ? Array.from(new Set([...current.khatamPages, ...profile.khatamPages.filter((n): n is number => typeof n === 'number')])).slice(0, 604)
      : current.khatamPages,
    masteredVocabIds: Array.isArray(profile.masteredVocabIds)
      ? Array.from(new Set([...current.masteredVocabIds, ...profile.masteredVocabIds.filter((v): v is string => typeof v === 'string')])).slice(0, 100)
      : current.masteredVocabIds,
    iqraCompletedPages: Array.isArray(profile.iqraCompletedPages)
      ? Array.from(new Set([...current.iqraCompletedPages, ...profile.iqraCompletedPages.filter((p): p is string => typeof p === 'string')])).slice(0, 168)
      : current.iqraCompletedPages,
    menstruationPause: typeof profile.menstruationPause === 'boolean' ? profile.menstruationPause : current.menstruationPause,
    qadaFastingOwed: typeof profile.qadaFastingOwed === 'number' ? profile.qadaFastingOwed : current.qadaFastingOwed,
    qadaFastingDone: typeof profile.qadaFastingDone === 'number' ? profile.qadaFastingDone : current.qadaFastingDone,
    tasbihTotal: typeof profile.tasbihTotal === 'number' ? Math.max(profile.tasbihTotal, current.tasbihTotal) : current.tasbihTotal,
    tadabburJournal: cloudJournal.length > 0 ? cloudJournal : current.tadabburJournal,
    childProfiles: cloudChildren.length > 0 ? cloudChildren : current.childProfiles,
    prayerLogs: { ...current.prayerLogs, ...cloudPrayerLogs },
  })

  return true
}

export async function pushUserCloudState(user: User): Promise<void> {
  const uid = user.uid
  const userPath = `users/${uid}`
  const userRef = doc(db, 'users', uid)
  const payload = buildProfilePayload(uid, user.displayName || 'Pengguna')

  let existsAlready = false
  try {
    const snap = await getDoc(userRef)
    existsAlready = snap.exists()
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath)
  }

  try {
    if (!existsAlready) {
      await setDoc(userRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    } else {
      const { ownerId: _ignoredOwner, ...updatableFields } = payload
      void _ignoredOwner
      await updateDoc(userRef, {
        ...updatableFields,
        updatedAt: serverTimestamp(),
      })
    }
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, userPath)
  }

  const state = useQuranPulseStore.getState()

  // Sync latest 15 Tadabbur journal entries
  for (const entry of state.tadabburJournal.slice(0, 15)) {
    const entryId = sanitizeId(entry.id)
    const entryPath = `users/${uid}/journal/${entryId}`
    const entryRef = doc(db, 'users', uid, 'journal', entryId)
    const note = (entry.note || '').trim().slice(0, 2000)
    if (!note) continue

    try {
      const snap = await getDoc(entryRef)
      if (!snap.exists()) {
        await setDoc(entryRef, {
          ownerId: uid,
          date: (entry.date || 'Hari Ini').slice(0, 40),
          verseRef: (entry.verseRef || '').slice(0, 120),
          note,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, entryPath)
    }
  }

  // Sync up to 10 child profiles
  for (const child of state.childProfiles.slice(0, 10)) {
    const childId = sanitizeId(child.id)
    const childPath = `users/${uid}/children/${childId}`
    const childRef = doc(db, 'users', uid, 'children', childId)
    const cleanName = (child.name || 'Anak').trim().slice(0, 60) || 'Anak'
    const cleanAge = Math.max(3, Math.min(18, Math.round(child.age || 7)))
    const cleanBook = Math.max(1, Math.min(6, Math.round(child.iqraBook || 1)))
    const cleanPages = child.completedPages
      .filter((p) => typeof p === 'string' && p.length > 0)
      .slice(0, 168)

    try {
      const snap = await getDoc(childRef)
      if (!snap.exists()) {
        await setDoc(childRef, {
          ownerId: uid,
          name: cleanName,
          age: cleanAge,
          iqraBook: cleanBook,
          completedPages: cleanPages,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      } else {
        await updateDoc(childRef, {
          name: cleanName,
          age: cleanAge,
          iqraBook: cleanBook,
          completedPages: cleanPages,
          updatedAt: serverTimestamp(),
        })
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, childPath)
    }
  }

  // Sync latest 7 days of prayer logs
  const dateKeys = Object.keys(state.prayerLogs)
    .filter((k) => VALID_DATE_KEY_REGEX.test(k))
    .sort()
    .slice(-7)

  for (const dateKey of dateKeys) {
    const log = state.prayerLogs[dateKey] || {}
    const logPath = `users/${uid}/prayerLogs/${dateKey}`
    const logRef = doc(db, 'users', uid, 'prayerLogs', dateKey)
    const fields = {
      subuh: Boolean(log.subuh),
      zohor: Boolean(log.zohor),
      asar: Boolean(log.asar),
      maghrib: Boolean(log.maghrib),
      isyak: Boolean(log.isyak),
    }

    try {
      const snap = await getDoc(logRef)
      if (!snap.exists()) {
        await setDoc(logRef, {
          ownerId: uid,
          dateKey,
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      } else {
        await updateDoc(logRef, {
          ...fields,
          updatedAt: serverTimestamp(),
        })
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, logPath)
    }
  }
}
