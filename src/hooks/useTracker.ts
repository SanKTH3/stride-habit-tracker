import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  collection,
  deleteField,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore'
import { createSampleData, DEFAULT_PREFERENCES, STARTER_HABITS } from '../data/sample'
import { db } from '../lib/firebase'
import { reorderHabitSubset, sortHabitsByOrder } from '../lib/habitOrder'
import type { DayLog, Deadline, Habit, Preferences, ReflectionNote, TrackerData, UserProfile } from '../types'

const LOCAL_KEY = 'stride-tracker-v1'

function normalizeLog(log: DayLog): DayLog {
  if (log.notes?.length || !log.note?.trim()) return { ...log, notes: log.notes ?? [] }
  const timestamp = `${log.date}T12:00:00.000Z`
  return {
    ...log,
    notes: [{ id: `legacy-${log.date}`, text: log.note, mood: log.mood, createdAt: timestamp, updatedAt: timestamp }],
  }
}

function normalizeLogs(logs: Record<string, DayLog> = {}) {
  return Object.fromEntries(Object.entries(logs).map(([date, log]) => [date, normalizeLog(log)]))
}

function loadLocalData(): TrackerData {
  try {
    const stored = localStorage.getItem(LOCAL_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as TrackerData
      return { ...parsed, habits: sortHabitsByOrder(parsed.habits ?? []), logs: normalizeLogs(parsed.logs), deadlines: parsed.deadlines ?? [], preferences: { ...DEFAULT_PREFERENCES, ...parsed.preferences } }
    }
  } catch {
    // Fall back to sample data if storage is unavailable or malformed.
  }
  return createSampleData()
}

function saveLocalData(data: TrackerData) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data))
  } catch {
    // The app remains usable in-memory when browser storage is unavailable.
  }
}

export function useTracker(user: UserProfile | null) {
  const [data, setData] = useState<TrackerData>(() => createSampleData())
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    if (user.isDemo || !db) {
      setData(loadLocalData())
      setLoading(false)
      return
    }

    let active = true
    const cloudDb = db
    const userRoot = doc(cloudDb, 'users', user.uid)

    async function initializeCloudData() {
      try {
        const preferencesRef = doc(userRoot, 'settings', 'preferences')
        const preferenceSnapshot = await getDoc(preferencesRef)
        if (!preferenceSnapshot.exists()) {
          const batch = writeBatch(cloudDb)
          STARTER_HABITS.forEach((habit) => batch.set(doc(userRoot, 'habits', habit.id), habit))
          batch.set(preferencesRef, {
            ...DEFAULT_PREFERENCES,
            displayName: user?.displayName || DEFAULT_PREFERENCES.displayName,
            createdAt: serverTimestamp(),
          })
          await batch.commit()
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not initialize cloud data.')
      }
    }

    initializeCloudData()

    let habitsReady = false
    let logsReady = false
    let deadlinesReady = false
    let settingsReady = false
    const markReady = () => {
      if (active && habitsReady && logsReady && deadlinesReady && settingsReady) setLoading(false)
    }

    const unsubscribeHabits = onSnapshot(collection(userRoot, 'habits'), (snapshot) => {
      habitsReady = true
      setData((current) => ({
        ...current,
        habits: sortHabitsByOrder(snapshot.docs.map((item) => item.data() as Habit)),
      }))
      markReady()
    }, () => setError('Could not sync habits. Check your Firestore rules.'))

    const unsubscribeLogs = onSnapshot(collection(userRoot, 'days'), (snapshot) => {
      logsReady = true
      const logs = normalizeLogs(Object.fromEntries(snapshot.docs.map((item) => [item.id, item.data() as DayLog])))
      setData((current) => ({ ...current, logs }))
      markReady()
    }, () => setError('Could not sync daily progress.'))

    const unsubscribeDeadlines = onSnapshot(collection(userRoot, 'deadlines'), (snapshot) => {
      deadlinesReady = true
      const deadlines = snapshot.docs.map((item) => item.data() as Deadline).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
      setData((current) => ({ ...current, deadlines }))
      markReady()
    }, () => setError('Could not sync deadlines.'))

    const unsubscribeSettings = onSnapshot(doc(userRoot, 'settings', 'preferences'), (snapshot) => {
      settingsReady = true
      if (snapshot.exists()) {
        setData((current) => ({ ...current, preferences: { ...DEFAULT_PREFERENCES, ...snapshot.data() as Preferences } }))
      }
      markReady()
    }, () => setError('Could not sync preferences.'))

    return () => {
      active = false
      unsubscribeHabits()
      unsubscribeLogs()
      unsubscribeDeadlines()
      unsubscribeSettings()
    }
  }, [user])

  useEffect(() => {
    if (user?.isDemo && !loading) saveLocalData(data)
  }, [data, loading, user])

  const runCloudWrite = useCallback(async (write: () => Promise<void>) => {
    if (!db || !user || user.isDemo) return
    setSyncing(true)
    setError(null)
    try {
      await write()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your change could not be synced.')
    } finally {
      setSyncing(false)
    }
  }, [user])

  const saveHabit = useCallback((habit: Habit) => {
    const orderedHabits = sortHabitsByOrder(data.habits)
    const existing = orderedHabits.find((item) => item.id === habit.id)
    const habitToSave: Habit = {
      ...habit,
      ...(existing?.order !== undefined ? { order: existing.order } : habit.order !== undefined ? { order: habit.order } : existing ? {} : { order: orderedHabits.length }),
    }
    setData((current) => ({
      ...current,
      habits: current.habits.some((item) => item.id === habit.id)
        ? current.habits.map((item) => item.id === habit.id ? habitToSave : item)
        : [...current.habits, habitToSave],
    }))
    return runCloudWrite(() => setDoc(doc(db!, 'users', user!.uid, 'habits', habit.id), habitToSave))
  }, [data.habits, runCloudWrite, user])

  const reorderHabits = useCallback((activeId: string, targetId: string, visibleIds: string[]) => {
    const reordered = reorderHabitSubset(data.habits, visibleIds, activeId, targetId)
    const previousOrders = new Map(data.habits.map((habit) => [habit.id, habit.order]))
    const changed = reordered.filter((habit) => previousOrders.get(habit.id) !== habit.order)
    if (!changed.length) return Promise.resolve()

    setData((current) => ({ ...current, habits: reordered }))
    return runCloudWrite(async () => {
      const batch = writeBatch(db!)
      changed.forEach((habit) => batch.set(
        doc(db!, 'users', user!.uid, 'habits', habit.id),
        { order: habit.order },
        { merge: true },
      ))
      await batch.commit()
    })
  }, [data.habits, runCloudWrite, user])

  const deleteHabit = useCallback((habitId: string) => {
    setData((current) => ({ ...current, habits: current.habits.filter((item) => item.id !== habitId) }))
    return runCloudWrite(() => deleteDoc(doc(db!, 'users', user!.uid, 'habits', habitId)))
  }, [runCloudWrite, user])

  const updateValue = useCallback((date: string, habitId: string, value: number) => {
    const cleanValue = Number.isFinite(value) ? Math.max(0, value) : 0
    setData((current) => {
      const existing = current.logs[date] ?? { date, values: {} }
      return {
        ...current,
        logs: {
          ...current.logs,
          [date]: { ...existing, values: { ...existing.values, [habitId]: cleanValue } },
        },
      }
    })
    return runCloudWrite(() => setDoc(
      doc(db!, 'users', user!.uid, 'days', date),
      { date, values: { [habitId]: cleanValue }, updatedAt: serverTimestamp() },
      { merge: true },
    ))
  }, [runCloudWrite, user])

  const saveNote = useCallback((date: string, note: ReflectionNote) => {
    const existing = normalizeLog(data.logs[date] ?? { date, values: {} })
    const { note: _legacyNote, mood: _legacyMood, ...cleanExisting } = existing
    const notes = existing.notes?.some((item) => item.id === note.id)
      ? existing.notes.map((item) => item.id === note.id ? note : item)
      : [...(existing.notes ?? []), note]
    setData((current) => ({ ...current, logs: { ...current.logs, [date]: { ...cleanExisting, notes } } }))
    return runCloudWrite(() => setDoc(
      doc(db!, 'users', user!.uid, 'days', date),
      { date, notes: notes.map((item) => ({ id: item.id, text: item.text, createdAt: item.createdAt, updatedAt: item.updatedAt, ...(item.mood ? { mood: item.mood } : {}) })), note: deleteField(), mood: deleteField(), updatedAt: serverTimestamp() },
      { merge: true },
    ))
  }, [data.logs, runCloudWrite, user])

  const createNote = useCallback((date: string, text: string, mood?: number) => {
    const timestamp = new Date().toISOString()
    const note: ReflectionNote = { id: `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, text, createdAt: timestamp, updatedAt: timestamp, ...(mood ? { mood } : {}) }
    return saveNote(date, note)
  }, [saveNote])

  const deleteNote = useCallback((date: string, noteId: string) => {
    const existing = normalizeLog(data.logs[date] ?? { date, values: {} })
    const { note: _legacyNote, mood: _legacyMood, ...cleanExisting } = existing
    const notes = (existing.notes ?? []).filter((item) => item.id !== noteId)
    setData((current) => ({ ...current, logs: { ...current.logs, [date]: { ...cleanExisting, notes } } }))
    return runCloudWrite(() => setDoc(
      doc(db!, 'users', user!.uid, 'days', date),
      { date, notes: notes.map((item) => ({ id: item.id, text: item.text, createdAt: item.createdAt, updatedAt: item.updatedAt, ...(item.mood ? { mood: item.mood } : {}) })), note: deleteField(), mood: deleteField(), updatedAt: serverTimestamp() },
      { merge: true },
    ))
  }, [data.logs, runCloudWrite, user])

  const saveDeadline = useCallback((deadline: Deadline) => {
    setData((current) => ({
      ...current,
      deadlines: current.deadlines.some((item) => item.id === deadline.id)
        ? current.deadlines.map((item) => item.id === deadline.id ? deadline : item).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
        : [...current.deadlines, deadline].sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
    }))
    return runCloudWrite(() => setDoc(doc(db!, 'users', user!.uid, 'deadlines', deadline.id), { ...deadline, updatedAt: serverTimestamp() }))
  }, [runCloudWrite, user])

  const deleteDeadline = useCallback((deadlineId: string) => {
    setData((current) => ({ ...current, deadlines: current.deadlines.filter((item) => item.id !== deadlineId) }))
    return runCloudWrite(() => deleteDoc(doc(db!, 'users', user!.uid, 'deadlines', deadlineId)))
  }, [runCloudWrite, user])

  const updatePreferences = useCallback((updates: Partial<Preferences>) => {
    setData((current) => ({ ...current, preferences: { ...current.preferences, ...updates } }))
    return runCloudWrite(() => setDoc(
      doc(db!, 'users', user!.uid, 'settings', 'preferences'),
      updates,
      { merge: true },
    ))
  }, [runCloudWrite, user])

  const resetDemo = useCallback(() => {
    const fresh = createSampleData()
    setData(fresh)
    saveLocalData(fresh)
  }, [])

  return useMemo(() => ({
    data,
    loading,
    syncing,
    error,
    saveHabit,
    reorderHabits,
    deleteHabit,
    updateValue,
    createNote,
    saveNote,
    deleteNote,
    saveDeadline,
    deleteDeadline,
    updatePreferences,
    resetDemo,
  }), [data, loading, syncing, error, saveHabit, reorderHabits, deleteHabit, updateValue, createNote, saveNote, deleteNote, saveDeadline, deleteDeadline, updatePreferences, resetDemo])
}
