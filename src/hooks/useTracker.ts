import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import { createSampleData, createStarterStudyData, DEFAULT_PREFERENCES, STARTER_HABITS } from '../data/sample'
import { db } from '../lib/firebase'
import { reorderHabitSubset, sortHabitsByOrder } from '../lib/habitOrder'
import { getNextReviewDate, normalizeDashboardLayout } from '../lib/study'
import type {
  DailyTask,
  DayLog,
  Deadline,
  Goal,
  Habit,
  Preferences,
  ReflectionNote,
  StudySession,
  StudyTopic,
  Subject,
  TopicConfidence,
  TrackerData,
  UserProfile,
} from '../types'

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
      const parsed = JSON.parse(stored) as Partial<TrackerData>
      const starterStudy = createStarterStudyData()
      return {
        habits: sortHabitsByOrder(parsed.habits ?? []),
        logs: normalizeLogs(parsed.logs),
        deadlines: parsed.deadlines ?? [],
        subjects: parsed.subjects ?? starterStudy.subjects,
        topics: parsed.topics ?? starterStudy.topics,
        tasks: parsed.tasks ?? starterStudy.tasks,
        sessions: parsed.sessions ?? starterStudy.sessions,
        goals: parsed.goals ?? starterStudy.goals,
        preferences: {
          ...DEFAULT_PREFERENCES,
          ...parsed.preferences,
          dashboardLayout: normalizeDashboardLayout(parsed.preferences?.dashboardLayout),
        },
      }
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
  const dataRef = useRef(data)
  dataRef.current = data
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
          const starterStudy = createStarterStudyData()
          const batch = writeBatch(cloudDb)
          STARTER_HABITS.forEach((habit) => batch.set(doc(userRoot, 'habits', habit.id), habit))
          starterStudy.subjects.forEach((subject) => batch.set(doc(userRoot, 'subjects', subject.id), subject))
          starterStudy.topics.forEach((topic) => batch.set(doc(userRoot, 'topics', topic.id), topic))
          starterStudy.tasks.forEach((task) => batch.set(doc(userRoot, 'tasks', task.id), task))
          starterStudy.goals.forEach((goal) => batch.set(doc(userRoot, 'goals', goal.id), goal))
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
    let subjectsReady = false
    let topicsReady = false
    let tasksReady = false
    let sessionsReady = false
    let goalsReady = false
    let settingsReady = false
    const markReady = () => {
      if (
        active
        && habitsReady
        && logsReady
        && deadlinesReady
        && subjectsReady
        && topicsReady
        && tasksReady
        && sessionsReady
        && goalsReady
        && settingsReady
      ) {
        setLoading(false)
      }
    }

    const unsubscribeHabits = onSnapshot(collection(userRoot, 'habits'), (snapshot) => {
      habitsReady = true
      setData((current) => ({
        ...current,
        habits: sortHabitsByOrder(snapshot.docs.map((item) => item.data() as Habit)),
      }))
      markReady()
    }, () => {
      habitsReady = true
      setError('Could not sync habits. Check your Firestore rules.')
      markReady()
    })

    const unsubscribeLogs = onSnapshot(collection(userRoot, 'days'), (snapshot) => {
      logsReady = true
      const logs = normalizeLogs(Object.fromEntries(snapshot.docs.map((item) => [item.id, item.data() as DayLog])))
      setData((current) => ({ ...current, logs }))
      markReady()
    }, () => {
      logsReady = true
      setError('Could not sync daily progress.')
      markReady()
    })

    const unsubscribeDeadlines = onSnapshot(collection(userRoot, 'deadlines'), (snapshot) => {
      deadlinesReady = true
      const deadlines = snapshot.docs.map((item) => item.data() as Deadline).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
      setData((current) => ({ ...current, deadlines }))
      markReady()
    }, () => {
      deadlinesReady = true
      setError('Could not sync deadlines.')
      markReady()
    })

    const unsubscribeSubjects = onSnapshot(collection(userRoot, 'subjects'), (snapshot) => {
      subjectsReady = true
      const subjects = snapshot.docs.map((item) => item.data() as Subject).sort((a, b) => a.name.localeCompare(b.name))
      setData((current) => ({ ...current, subjects }))
      markReady()
    }, () => {
      subjectsReady = true
      setError('Could not sync courses.')
      markReady()
    })

    const unsubscribeTopics = onSnapshot(collection(userRoot, 'topics'), (snapshot) => {
      topicsReady = true
      const topics = snapshot.docs.map((item) => item.data() as StudyTopic).sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate))
      setData((current) => ({ ...current, topics }))
      markReady()
    }, () => {
      topicsReady = true
      setError('Could not sync study topics.')
      markReady()
    })

    const unsubscribeTasks = onSnapshot(collection(userRoot, 'tasks'), (snapshot) => {
      tasksReady = true
      const tasks = snapshot.docs.map((item) => item.data() as DailyTask)
      setData((current) => ({ ...current, tasks }))
      markReady()
    }, () => {
      tasksReady = true
      setError('Could not sync daily tasks.')
      markReady()
    })

    const unsubscribeSessions = onSnapshot(collection(userRoot, 'sessions'), (snapshot) => {
      sessionsReady = true
      const sessions = snapshot.docs
        .map((item) => item.data() as StudySession)
        .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
      setData((current) => ({ ...current, sessions }))
      markReady()
    }, () => {
      sessionsReady = true
      setError('Could not sync study sessions.')
      markReady()
    })

    const unsubscribeGoals = onSnapshot(collection(userRoot, 'goals'), (snapshot) => {
      goalsReady = true
      const goals = snapshot.docs.map((item) => item.data() as Goal).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      setData((current) => ({ ...current, goals }))
      markReady()
    }, () => {
      goalsReady = true
      setError('Could not sync goals.')
      markReady()
    })

    const unsubscribeSettings = onSnapshot(doc(userRoot, 'settings', 'preferences'), (snapshot) => {
      settingsReady = true
      if (snapshot.exists()) {
        const remote = snapshot.data() as Preferences
        setData((current) => ({
          ...current,
          preferences: {
            ...DEFAULT_PREFERENCES,
            ...remote,
            dashboardLayout: normalizeDashboardLayout(remote.dashboardLayout),
          },
        }))
      }
      markReady()
    }, () => {
      settingsReady = true
      setError('Could not sync preferences.')
      markReady()
    })

    return () => {
      active = false
      unsubscribeHabits()
      unsubscribeLogs()
      unsubscribeDeadlines()
      unsubscribeSubjects()
      unsubscribeTopics()
      unsubscribeTasks()
      unsubscribeSessions()
      unsubscribeGoals()
      unsubscribeSettings()
    }
  }, [user])

  useEffect(() => {
    if (user?.isDemo && !loading) saveLocalData(data)
  }, [data, loading, user])

  const clearError = useCallback(() => setError(null), [])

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
    const orderedHabits = sortHabitsByOrder(dataRef.current.habits)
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
  }, [runCloudWrite, user])

  const toggleArchiveHabit = useCallback((habitId: string) => {
    const existing = dataRef.current.habits.find((item) => item.id === habitId)
    if (!existing) return Promise.resolve()
    const nextArchived = !existing.archived
    setData((current) => ({
      ...current,
      habits: current.habits.map((item) => item.id === habitId ? { ...item, archived: nextArchived } : item),
    }))
    return runCloudWrite(() => setDoc(
      doc(db!, 'users', user!.uid, 'habits', habitId),
      { archived: nextArchived },
      { merge: true },
    ))
  }, [runCloudWrite, user])

  const reorderHabits = useCallback((activeId: string, targetId: string, visibleIds: string[]) => {
    const currentHabits = dataRef.current.habits
    const reordered = reorderHabitSubset(currentHabits, visibleIds, activeId, targetId)
    const previousOrders = new Map(currentHabits.map((habit) => [habit.id, habit.order]))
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
  }, [runCloudWrite, user])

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
    const existing = normalizeLog(dataRef.current.logs[date] ?? { date, values: {} })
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
  }, [runCloudWrite, user])

  const createNote = useCallback((date: string, text: string, mood?: number) => {
    const timestamp = new Date().toISOString()
    const note: ReflectionNote = { id: `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, text, createdAt: timestamp, updatedAt: timestamp, ...(mood ? { mood } : {}) }
    return saveNote(date, note)
  }, [saveNote])

  const deleteNote = useCallback((date: string, noteId: string) => {
    const existing = normalizeLog(dataRef.current.logs[date] ?? { date, values: {} })
    const { note: _legacyNote, mood: _legacyMood, ...cleanExisting } = existing
    const notes = (existing.notes ?? []).filter((item) => item.id !== noteId)
    setData((current) => ({ ...current, logs: { ...current.logs, [date]: { ...cleanExisting, notes } } }))
    return runCloudWrite(() => setDoc(
      doc(db!, 'users', user!.uid, 'days', date),
      { date, notes: notes.map((item) => ({ id: item.id, text: item.text, createdAt: item.createdAt, updatedAt: item.updatedAt, ...(item.mood ? { mood: item.mood } : {}) })), note: deleteField(), mood: deleteField(), updatedAt: serverTimestamp() },
      { merge: true },
    ))
  }, [runCloudWrite, user])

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

  const saveSubject = useCallback((subject: Subject) => {
    setData((current) => ({
      ...current,
      subjects: current.subjects.some((item) => item.id === subject.id)
        ? current.subjects.map((item) => item.id === subject.id ? subject : item).sort((a, b) => a.name.localeCompare(b.name))
        : [...current.subjects, subject].sort((a, b) => a.name.localeCompare(b.name)),
    }))
    return runCloudWrite(() => setDoc(doc(db!, 'users', user!.uid, 'subjects', subject.id), subject))
  }, [runCloudWrite, user])

  const deleteSubject = useCallback((subjectId: string) => {
    setData((current) => ({
      ...current,
      subjects: current.subjects.filter((item) => item.id !== subjectId),
      topics: current.topics.filter((item) => item.subjectId !== subjectId),
    }))
    return runCloudWrite(async () => {
      const batch = writeBatch(db!)
      batch.delete(doc(db!, 'users', user!.uid, 'subjects', subjectId))
      dataRef.current.topics
        .filter((topic) => topic.subjectId === subjectId)
        .forEach((topic) => batch.delete(doc(db!, 'users', user!.uid, 'topics', topic.id)))
      await batch.commit()
    })
  }, [runCloudWrite, user])

  const saveTopic = useCallback((topic: StudyTopic) => {
    setData((current) => ({
      ...current,
      topics: current.topics.some((item) => item.id === topic.id)
        ? current.topics.map((item) => item.id === topic.id ? topic : item).sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate))
        : [...current.topics, topic].sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate)),
    }))
    return runCloudWrite(() => setDoc(doc(db!, 'users', user!.uid, 'topics', topic.id), topic))
  }, [runCloudWrite, user])

  const reviewTopic = useCallback((topicId: string, confidence: TopicConfidence) => {
    const existing = dataRef.current.topics.find((item) => item.id === topicId)
    if (!existing) return Promise.resolve()
    const now = new Date()
    const reviewCount = existing.reviewCount + 1
    const updated: StudyTopic = {
      ...existing,
      confidence,
      reviewCount,
      lastReviewedAt: now.toISOString(),
      nextReviewDate: getNextReviewDate(now, confidence, reviewCount),
    }
    return saveTopic(updated)
  }, [saveTopic])

  const deleteTopic = useCallback((topicId: string) => {
    setData((current) => ({ ...current, topics: current.topics.filter((item) => item.id !== topicId) }))
    return runCloudWrite(() => deleteDoc(doc(db!, 'users', user!.uid, 'topics', topicId)))
  }, [runCloudWrite, user])

  const saveTask = useCallback((task: DailyTask) => {
    setData((current) => ({
      ...current,
      tasks: current.tasks.some((item) => item.id === task.id)
        ? current.tasks.map((item) => item.id === task.id ? task : item)
        : [...current.tasks, task],
    }))
    return runCloudWrite(() => setDoc(doc(db!, 'users', user!.uid, 'tasks', task.id), task))
  }, [runCloudWrite, user])

  const toggleTask = useCallback((taskId: string) => {
    const existing = dataRef.current.tasks.find((item) => item.id === taskId)
    if (!existing) return Promise.resolve()
    return saveTask({ ...existing, completed: !existing.completed })
  }, [saveTask])

  const rolloverTasks = useCallback((targetDateKey: string) => {
    const stale = dataRef.current.tasks.filter((task) => !task.completed && task.date < targetDateKey)
    if (!stale.length) return Promise.resolve()
    const staleIds = new Set(stale.map((item) => item.id))
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) => staleIds.has(task.id) ? { ...task, date: targetDateKey } : task),
    }))
    return runCloudWrite(async () => {
      const batch = writeBatch(db!)
      stale.forEach((task) => batch.set(
        doc(db!, 'users', user!.uid, 'tasks', task.id),
        { date: targetDateKey },
        { merge: true },
      ))
      await batch.commit()
    })
  }, [runCloudWrite, user])

  const deleteTask = useCallback((taskId: string) => {
    setData((current) => ({ ...current, tasks: current.tasks.filter((item) => item.id !== taskId) }))
    return runCloudWrite(() => deleteDoc(doc(db!, 'users', user!.uid, 'tasks', taskId)))
  }, [runCloudWrite, user])

  const logStudySession = useCallback((session: StudySession) => {
    setData((current) => ({
      ...current,
      sessions: [session, ...current.sessions.filter((item) => item.id !== session.id)],
    }))

    const linkedHabit = session.habitId
      ? dataRef.current.habits.find((habit) => habit.id === session.habitId)
      : undefined
    let nextHabitValue: number | null = null
    if (linkedHabit) {
      const prev = dataRef.current.logs[session.date]?.values[linkedHabit.id] ?? 0
      const unitLower = linkedHabit.unit.toLowerCase()
      const delta = linkedHabit.trackingType === 'check'
        ? 1
        : linkedHabit.trackingType === 'duration'
          ? (unitLower.includes('min') ? session.durationMinutes : Number((session.durationMinutes / 60).toFixed(2)))
          : 1
      nextHabitValue = linkedHabit.trackingType === 'check' ? 1 : Number((prev + delta).toFixed(2))
      setData((current) => {
        const existingLog = current.logs[session.date] ?? { date: session.date, values: {} }
        return {
          ...current,
          logs: {
            ...current.logs,
            [session.date]: {
              ...existingLog,
              values: { ...existingLog.values, [linkedHabit.id]: nextHabitValue! },
            },
          },
        }
      })
    }

    return runCloudWrite(async () => {
      const batch = writeBatch(db!)
      batch.set(doc(db!, 'users', user!.uid, 'sessions', session.id), session)
      if (linkedHabit && nextHabitValue !== null) {
        batch.set(
          doc(db!, 'users', user!.uid, 'days', session.date),
          { date: session.date, values: { [linkedHabit.id]: nextHabitValue }, updatedAt: serverTimestamp() },
          { merge: true },
        )
      }
      await batch.commit()
    })
  }, [runCloudWrite, user])

  const updateStudySession = useCallback((session: StudySession) => {
    setData((current) => ({
      ...current,
      sessions: current.sessions
        .map((item) => (item.id === session.id ? session : item))
        .sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    }))
    return runCloudWrite(() => setDoc(doc(db!, 'users', user!.uid, 'sessions', session.id), session))
  }, [runCloudWrite, user])

  const deleteStudySession = useCallback((sessionId: string) => {
    setData((current) => ({
      ...current,
      sessions: current.sessions.filter((item) => item.id !== sessionId),
    }))
    return runCloudWrite(() => deleteDoc(doc(db!, 'users', user!.uid, 'sessions', sessionId)))
  }, [runCloudWrite, user])

  const saveGoal = useCallback((goal: Goal) => {
    setData((current) => ({
      ...current,
      goals: current.goals.some((item) => item.id === goal.id)
        ? current.goals.map((item) => item.id === goal.id ? goal : item)
        : [...current.goals, goal],
    }))
    return runCloudWrite(() => setDoc(doc(db!, 'users', user!.uid, 'goals', goal.id), goal))
  }, [runCloudWrite, user])

  const deleteGoal = useCallback((goalId: string) => {
    setData((current) => ({ ...current, goals: current.goals.filter((item) => item.id !== goalId) }))
    return runCloudWrite(() => deleteDoc(doc(db!, 'users', user!.uid, 'goals', goalId)))
  }, [runCloudWrite, user])

  const toggleRestDay = useCallback((dateKey: string) => {
    const currentRest = dataRef.current.preferences.restDays ?? []
    const nextRest = currentRest.includes(dateKey)
      ? currentRest.filter((d) => d !== dateKey)
      : [...currentRest, dateKey].sort()
    setData((current) => ({
      ...current,
      preferences: { ...current.preferences, restDays: nextRest },
    }))
    return runCloudWrite(() => setDoc(
      doc(db!, 'users', user!.uid, 'settings', 'preferences'),
      { restDays: nextRest },
      { merge: true },
    ))
  }, [runCloudWrite, user])

  const updatePreferences = useCallback((updates: Partial<Preferences>) => {
    setData((current) => ({ ...current, preferences: { ...current.preferences, ...updates } }))
    return runCloudWrite(() => setDoc(
      doc(db!, 'users', user!.uid, 'settings', 'preferences'),
      updates,
      { merge: true },
    ))
  }, [runCloudWrite, user])

  const importData = useCallback((imported: TrackerData) => {
    const normalized: TrackerData = {
      habits: sortHabitsByOrder(imported.habits),
      logs: normalizeLogs(imported.logs),
      deadlines: [...imported.deadlines].sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
      subjects: [...(imported.subjects ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
      topics: [...(imported.topics ?? [])].sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate)),
      tasks: [...(imported.tasks ?? [])],
      sessions: [...(imported.sessions ?? [])].sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
      goals: [...(imported.goals ?? [])],
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...imported.preferences,
        dashboardLayout: normalizeDashboardLayout(imported.preferences?.dashboardLayout),
      },
    }
    setData(normalized)
    if (user?.isDemo) {
      saveLocalData(normalized)
      return Promise.resolve()
    }
    return runCloudWrite(async () => {
      const userRoot = doc(db!, 'users', user!.uid)
      const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = []

      normalized.habits.forEach((habit) => {
        ops.push((batch) => batch.set(doc(userRoot, 'habits', habit.id), habit))
      })
      Object.entries(normalized.logs).forEach(([date, log]) => {
        ops.push((batch) => batch.set(
          doc(userRoot, 'days', date),
          {
            date,
            values: log.values,
            notes: (log.notes ?? []).map((item) => ({
              id: item.id,
              text: item.text,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
              ...(item.mood ? { mood: item.mood } : {}),
            })),
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        ))
      })
      normalized.deadlines.forEach((deadline) => {
        ops.push((batch) => batch.set(doc(userRoot, 'deadlines', deadline.id), { ...deadline, updatedAt: serverTimestamp() }))
      })
      normalized.subjects.forEach((subject) => {
        ops.push((batch) => batch.set(doc(userRoot, 'subjects', subject.id), subject))
      })
      normalized.topics.forEach((topic) => {
        ops.push((batch) => batch.set(doc(userRoot, 'topics', topic.id), topic))
      })
      normalized.tasks.forEach((task) => {
        ops.push((batch) => batch.set(doc(userRoot, 'tasks', task.id), task))
      })
      normalized.sessions.forEach((session) => {
        ops.push((batch) => batch.set(doc(userRoot, 'sessions', session.id), session))
      })
      normalized.goals.forEach((goal) => {
        ops.push((batch) => batch.set(doc(userRoot, 'goals', goal.id), goal))
      })
      ops.push((batch) => batch.set(doc(userRoot, 'settings', 'preferences'), normalized.preferences, { merge: true }))

      const CHUNK_SIZE = 400
      for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db!)
        ops.slice(i, i + CHUNK_SIZE).forEach((op) => op(batch))
        await batch.commit()
      }
    })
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
    clearError,
    saveHabit,
    toggleArchiveHabit,
    reorderHabits,
    deleteHabit,
    updateValue,
    createNote,
    saveNote,
    deleteNote,
    saveDeadline,
    deleteDeadline,
    saveSubject,
    deleteSubject,
    saveTopic,
    reviewTopic,
    deleteTopic,
    saveTask,
    toggleTask,
    rolloverTasks,
    deleteTask,
    logStudySession,
    updateStudySession,
    deleteStudySession,
    saveGoal,
    deleteGoal,
    toggleRestDay,
    updatePreferences,
    importData,
    resetDemo,
  }), [
    data,
    loading,
    syncing,
    error,
    clearError,
    saveHabit,
    toggleArchiveHabit,
    reorderHabits,
    deleteHabit,
    updateValue,
    createNote,
    saveNote,
    deleteNote,
    saveDeadline,
    deleteDeadline,
    saveSubject,
    deleteSubject,
    saveTopic,
    reviewTopic,
    deleteTopic,
    saveTask,
    toggleTask,
    rolloverTasks,
    deleteTask,
    logStudySession,
    updateStudySession,
    deleteStudySession,
    saveGoal,
    deleteGoal,
    toggleRestDay,
    updatePreferences,
    importData,
    resetDemo,
  ])
}
