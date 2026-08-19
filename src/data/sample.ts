import type { Deadline, Habit, Preferences, TrackerData } from '../types'
import { addDays, toDateKey } from '../lib/date'

export const DEFAULT_PREFERENCES: Preferences = {
  displayName: 'Alex',
  greeting: 'Welcome back',
  accent: '#2f7767',
  pageColor: '#f4f1ea',
  compactMode: false,
}

export const STARTER_HABITS: Habit[] = [
  {
    id: 'focus-sessions',
    name: 'Focus sessions',
    description: 'Make meaningful progress without distractions.',
    emoji: '◎',
    color: '#2f7767',
    kind: 'positive',
    trackingType: 'count',
    target: 4,
    unit: 'sessions',
    schedule: [0, 1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01T00:00:00.000Z',
    order: 0,
  },
  {
    id: 'focused-study',
    name: 'Learning time',
    description: 'Invest time in a skill that matters to you.',
    emoji: '✦',
    color: '#d48b52',
    kind: 'positive',
    trackingType: 'duration',
    target: 2,
    unit: 'hours',
    schedule: [1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01T00:00:00.000Z',
    order: 1,
  },
  {
    id: 'sleep',
    name: 'Sleep',
    description: 'Protect your energy and recovery.',
    emoji: '◒',
    color: '#7773a8',
    kind: 'neutral',
    trackingType: 'duration',
    target: 8,
    unit: 'hours',
    schedule: [0, 1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01T00:00:00.000Z',
    order: 2,
  },
  {
    id: 'water',
    name: 'Water',
    description: 'Keep a steady hydration rhythm.',
    emoji: '◇',
    color: '#4d91b8',
    kind: 'positive',
    trackingType: 'count',
    target: 8,
    unit: 'glasses',
    schedule: [0, 1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01T00:00:00.000Z',
    order: 3,
  },
  {
    id: 'late-scroll',
    name: 'Late-night scrolling',
    description: 'Keep this at zero for a calmer night.',
    emoji: '↓',
    color: '#bd665f',
    kind: 'negative',
    trackingType: 'count',
    target: 0,
    unit: 'times',
    schedule: [0, 1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01T00:00:00.000Z',
    order: 4,
  },
]

export function createSampleData(today = new Date()): TrackerData {
  const logs: TrackerData['logs'] = {}
  const focusValues = [3, 4, 2, 4, 3, 4, 4, 3, 4, 4, 2, 4, 3, 2]
  const studyValues = [1.5, 2, 0.5, 2.5, 1, 3, 1.5, 2, 2.5, 1, 0, 2, 1.5, 1]
  const sleepValues = [7, 7.5, 8, 6.5, 7, 8.5, 8, 7.5, 6, 7, 8, 7.5, 8, 7]
  const waterValues = [6, 8, 5, 7, 8, 8, 6, 7, 8, 6, 5, 8, 7, 4]
  const scrollValues = [1, 0, 2, 0, 1, 0, 0, 1, 0, 0, 2, 0, 0, 0]

  for (let offset = 13; offset >= 0; offset -= 1) {
    const index = 13 - offset
    const date = toDateKey(addDays(today, -offset))
    logs[date] = {
      date,
      values: {
        'focus-sessions': focusValues[index],
        'focused-study': studyValues[index],
        sleep: sleepValues[index],
        water: waterValues[index],
        'late-scroll': scrollValues[index],
      },
      ...(offset === 0 ? { notes: [{ id: 'sample-note', mood: 4, text: 'A steady day. Small steps still count.', createdAt: today.toISOString(), updatedAt: today.toISOString() }] } : {}),
    }
  }

  const sampleDueAt = new Date(today)
  sampleDueAt.setDate(sampleDueAt.getDate() + 1)
  sampleDueAt.setHours(17, 0, 0, 0)
  const deadlines: Deadline[] = [{
    id: 'sample-deadline',
    title: 'Finish project draft',
    description: 'Review the main sections and prepare the draft for feedback.',
    dueAt: sampleDueAt.toISOString(),
    reminderMinutes: 180,
    channels: ['inApp'],
    completed: false,
    createdAt: today.toISOString(),
  }]

  return { habits: STARTER_HABITS, logs, deadlines, preferences: DEFAULT_PREFERENCES }
}
