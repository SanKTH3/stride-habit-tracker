import { DEFAULT_PREFERENCES } from '../data/sample'
import { sortHabitsByOrder } from './habitOrder'
import { normalizeDashboardLayout } from './study'
import type {
  DailyTask,
  DashboardWidgetConfig,
  DayLog,
  Deadline,
  DeadlineCategory,
  DeadlineSubtask,
  Goal,
  GoalMilestone,
  Habit,
  Preferences,
  ReflectionNote,
  ReminderChannel,
  StudySession,
  StudyTopic,
  Subject,
  TopicConfidence,
  TrackerData,
} from '../types'

const VALID_KINDS = new Set(['positive', 'negative', 'neutral'])
const VALID_TRACKING = new Set(['check', 'count', 'duration'])
const VALID_CHANNELS = new Set<ReminderChannel>(['inApp', 'browser'])
const VALID_CATEGORIES = new Set<DeadlineCategory>(['exam', 'assignment', 'lab', 'project', 'reading', 'other'])
const VALID_CONFIDENCE = new Set<TopicConfidence>(['needs-work', 'getting-there', 'solid'])

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function sanitizeHabit(raw: unknown, index: number): Habit | null {
  if (!isObject(raw)) return null
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : ''
  if (!id || !name) return null

  const kind = typeof raw.kind === 'string' && VALID_KINDS.has(raw.kind) ? raw.kind as Habit['kind'] : 'positive'
  const trackingType = typeof raw.trackingType === 'string' && VALID_TRACKING.has(raw.trackingType)
    ? raw.trackingType as Habit['trackingType']
    : 'check'
  const targetNum = Number(raw.target)
  const target = Number.isFinite(targetNum) && targetNum >= 0 ? targetNum : 1
  const schedule = Array.isArray(raw.schedule)
    ? [...new Set(raw.schedule.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b)
    : [0, 1, 2, 3, 4, 5, 6]

  return {
    id,
    name,
    description: typeof raw.description === 'string' ? raw.description : '',
    emoji: typeof raw.emoji === 'string' && raw.emoji.trim() ? raw.emoji : '✓',
    color: typeof raw.color === 'string' && /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color : '#2f7767',
    kind,
    trackingType,
    target,
    unit: typeof raw.unit === 'string' && raw.unit.trim() ? raw.unit.trim() : (trackingType === 'check' ? 'done' : 'times'),
    schedule: schedule.length ? schedule : [0, 1, 2, 3, 4, 5, 6],
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : index,
    ...(raw.archived ? { archived: true } : {}),
  }
}

function sanitizeNote(raw: unknown, fallbackDate: string, index: number): ReflectionNote | null {
  if (!isObject(raw)) return null
  const text = typeof raw.text === 'string' ? raw.text.trim() : ''
  if (!text) return null
  const fallbackTs = `${fallbackDate}T12:00:00.000Z`
  const moodNum = Number(raw.mood)
  const mood = Number.isInteger(moodNum) && moodNum >= 1 && moodNum <= 5 ? moodNum : undefined
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `imported-${fallbackDate}-${index}`,
    text,
    ...(mood ? { mood } : {}),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : fallbackTs,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : fallbackTs,
  }
}

function sanitizeLogs(raw: unknown): Record<string, DayLog> {
  if (!isObject(raw)) return {}
  const result: Record<string, DayLog> = {}
  for (const [dateKey, entry] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !isObject(entry)) continue
    const values: Record<string, number> = {}
    if (isObject(entry.values)) {
      for (const [habitId, val] of Object.entries(entry.values)) {
        const num = Number(val)
        if (Number.isFinite(num) && num >= 0) values[habitId] = num
      }
    }
    const notes: ReflectionNote[] = []
    if (Array.isArray(entry.notes)) {
      entry.notes.forEach((n, idx) => {
        const clean = sanitizeNote(n, dateKey, idx)
        if (clean) notes.push(clean)
      })
    } else if (typeof entry.note === 'string' && entry.note.trim()) {
      const clean = sanitizeNote({ id: `legacy-${dateKey}`, text: entry.note, mood: entry.mood }, dateKey, 0)
      if (clean) notes.push(clean)
    }
    result[dateKey] = { date: dateKey, values, notes }
  }
  return result
}

function sanitizeSubtasks(raw: unknown): DeadlineSubtask[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const list: DeadlineSubtask[] = []
  raw.forEach((item, idx) => {
    if (!isObject(item)) return
    const title = typeof item.title === 'string' ? item.title.trim() : ''
    if (!title) return
    list.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `subtask-${idx}`,
      title,
      completed: Boolean(item.completed),
    })
  })
  return list.length ? list : undefined
}

function sanitizeDeadline(raw: unknown): Deadline | null {
  if (!isObject(raw)) return null
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : ''
  const dueAt = typeof raw.dueAt === 'string' && !Number.isNaN(Date.parse(raw.dueAt)) ? raw.dueAt : ''
  if (!id || !title || !dueAt) return null

  const reminderNum = Number(raw.reminderMinutes)
  const channels = Array.isArray(raw.channels)
    ? raw.channels.filter((c): c is ReminderChannel => typeof c === 'string' && VALID_CHANNELS.has(c as ReminderChannel))
    : ['inApp' as ReminderChannel]
  const category = typeof raw.category === 'string' && VALID_CATEGORIES.has(raw.category as DeadlineCategory)
    ? raw.category as DeadlineCategory
    : undefined
  const weightNum = Number(raw.weight)
  const weight = Number.isFinite(weightNum) && weightNum > 0 && weightNum <= 100 ? weightNum : undefined
  const subtasks = sanitizeSubtasks(raw.subtasks)

  return {
    id,
    title,
    description: typeof raw.description === 'string' ? raw.description : '',
    dueAt,
    reminderMinutes: Number.isFinite(reminderNum) && reminderNum >= 0 ? reminderNum : 60,
    channels: channels.length ? channels : ['inApp'],
    completed: Boolean(raw.completed),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    ...(category ? { category } : {}),
    ...(typeof raw.subjectId === 'string' && raw.subjectId.trim() ? { subjectId: raw.subjectId.trim() } : {}),
    ...(weight !== undefined ? { weight } : {}),
    ...(subtasks ? { subtasks } : {}),
  }
}

function sanitizeSubject(raw: unknown): Subject | null {
  if (!isObject(raw)) return null
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : ''
  if (!id || !name) return null
  const goalNum = Number(raw.weeklyGoalHours)
  return {
    id,
    name,
    ...(typeof raw.code === 'string' && raw.code.trim() ? { code: raw.code.trim() } : {}),
    color: typeof raw.color === 'string' && /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color : '#4d91b8',
    weeklyGoalHours: Number.isFinite(goalNum) && goalNum > 0 ? goalNum : 3,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  }
}

function sanitizeTopic(raw: unknown): StudyTopic | null {
  if (!isObject(raw)) return null
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
  const subjectId = typeof raw.subjectId === 'string' && raw.subjectId.trim() ? raw.subjectId.trim() : ''
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : ''
  const nextReviewDate = typeof raw.nextReviewDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.nextReviewDate)
    ? raw.nextReviewDate
    : new Date().toISOString().slice(0, 10)
  if (!id || !subjectId || !title) return null
  const confidence = typeof raw.confidence === 'string' && VALID_CONFIDENCE.has(raw.confidence as TopicConfidence)
    ? raw.confidence as TopicConfidence
    : 'needs-work'
  const reviewCount = Number.isInteger(Number(raw.reviewCount)) && Number(raw.reviewCount) >= 0 ? Number(raw.reviewCount) : 0
  return {
    id,
    subjectId,
    title,
    confidence,
    reviewCount,
    ...(typeof raw.lastReviewedAt === 'string' ? { lastReviewedAt: raw.lastReviewedAt } : {}),
    nextReviewDate,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  }
}

function sanitizeTask(raw: unknown): DailyTask | null {
  if (!isObject(raw)) return null
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : ''
  const date = typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : ''
  if (!id || !title || !date) return null
  const startTime = typeof raw.startTime === 'string' && /^\d{2}:\d{2}$/.test(raw.startTime) ? raw.startTime : undefined
  const endTime = typeof raw.endTime === 'string' && /^\d{2}:\d{2}$/.test(raw.endTime) ? raw.endTime : undefined
  return {
    id,
    title,
    date,
    completed: Boolean(raw.completed),
    isPriority: Boolean(raw.isPriority),
    ...(typeof raw.subjectId === 'string' && raw.subjectId.trim() ? { subjectId: raw.subjectId.trim() } : {}),
    ...(startTime ? { startTime } : {}),
    ...(endTime ? { endTime } : {}),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  }
}

function sanitizeSession(raw: unknown): StudySession | null {
  if (!isObject(raw)) return null
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
  const date = typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : ''
  const durationMinutes = Number(raw.durationMinutes)
  if (!id || !date || !Number.isFinite(durationMinutes) || durationMinutes <= 0) return null
  return {
    id,
    ...(typeof raw.subjectId === 'string' && raw.subjectId.trim() ? { subjectId: raw.subjectId.trim() } : {}),
    ...(typeof raw.habitId === 'string' && raw.habitId.trim() ? { habitId: raw.habitId.trim() } : {}),
    ...(typeof raw.intention === 'string' && raw.intention.trim() ? { intention: raw.intention.trim() } : {}),
    durationMinutes,
    completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : new Date().toISOString(),
    date,
  }
}

function sanitizeGoal(raw: unknown): Goal | null {
  if (!isObject(raw)) return null
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : ''
  if (!id || !title) return null
  const milestones: GoalMilestone[] = Array.isArray(raw.milestones)
    ? raw.milestones
      .map((item, idx): GoalMilestone | null => {
        if (!isObject(item)) return null
        const mTitle = typeof item.title === 'string' ? item.title.trim() : ''
        if (!mTitle) return null
        return {
          id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `ms-${idx}`,
          title: mTitle,
          completed: Boolean(item.completed),
        }
      })
      .filter((m): m is GoalMilestone => m !== null)
    : []
  return {
    id,
    title,
    ...(typeof raw.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.targetDate) ? { targetDate: raw.targetDate } : {}),
    ...(typeof raw.subjectId === 'string' && raw.subjectId.trim() ? { subjectId: raw.subjectId.trim() } : {}),
    milestones,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  }
}

function sanitizePreferences(raw: unknown): Preferences {
  if (!isObject(raw)) return { ...DEFAULT_PREFERENCES }
  const restDays = Array.isArray(raw.restDays)
    ? [...new Set(raw.restDays.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort()
    : undefined
  return {
    displayName: typeof raw.displayName === 'string' ? raw.displayName : DEFAULT_PREFERENCES.displayName,
    greeting: typeof raw.greeting === 'string' ? raw.greeting : DEFAULT_PREFERENCES.greeting,
    accent: typeof raw.accent === 'string' && /^#[0-9a-f]{6}$/i.test(raw.accent) ? raw.accent : DEFAULT_PREFERENCES.accent,
    pageColor: typeof raw.pageColor === 'string' && /^#[0-9a-f]{6}$/i.test(raw.pageColor) ? raw.pageColor : DEFAULT_PREFERENCES.pageColor,
    compactMode: typeof raw.compactMode === 'boolean' ? raw.compactMode : DEFAULT_PREFERENCES.compactMode,
    dashboardLayout: Array.isArray(raw.dashboardLayout)
      ? normalizeDashboardLayout(raw.dashboardLayout as DashboardWidgetConfig[])
      : DEFAULT_PREFERENCES.dashboardLayout,
    ...(restDays ? { restDays } : {}),
    ...(typeof raw.onboardingCompleted === 'boolean' ? { onboardingCompleted: raw.onboardingCompleted } : {}),
  }
}

export interface BackupParseResult {
  data: TrackerData
  summary: {
    habits: number
    days: number
    deadlines: number
    subjects: number
    tasks: number
  }
}

export function parseBackupJson(jsonText: string): BackupParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    throw new Error('This file is not valid JSON.')
  }

  if (!isObject(parsed)) {
    throw new Error('Backup file must contain a JSON object.')
  }

  if (!Array.isArray(parsed.habits) && !isObject(parsed.logs) && !Array.isArray(parsed.deadlines)) {
    throw new Error('This file does not look like a Stride backup.')
  }

  const habits = sortHabitsByOrder(
    Array.isArray(parsed.habits)
      ? parsed.habits.map((item, idx) => sanitizeHabit(item, idx)).filter((item): item is Habit => item !== null)
      : [],
  )
  const logs = sanitizeLogs(parsed.logs)
  const deadlines = (Array.isArray(parsed.deadlines)
    ? parsed.deadlines.map((item) => sanitizeDeadline(item)).filter((item): item is Deadline => item !== null)
    : []
  ).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  const subjects = Array.isArray(parsed.subjects)
    ? parsed.subjects.map((item) => sanitizeSubject(item)).filter((item): item is Subject => item !== null)
    : []
  const topics = Array.isArray(parsed.topics)
    ? parsed.topics.map((item) => sanitizeTopic(item)).filter((item): item is StudyTopic => item !== null)
    : []
  const tasks = Array.isArray(parsed.tasks)
    ? parsed.tasks.map((item) => sanitizeTask(item)).filter((item): item is DailyTask => item !== null)
    : []
  const sessions = Array.isArray(parsed.sessions)
    ? parsed.sessions.map((item) => sanitizeSession(item)).filter((item): item is StudySession => item !== null)
    : []
  const goals = Array.isArray(parsed.goals)
    ? parsed.goals.map((item) => sanitizeGoal(item)).filter((item): item is Goal => item !== null)
    : []
  const preferences = sanitizePreferences(parsed.preferences)

  return {
    data: { habits, logs, deadlines, subjects, topics, tasks, sessions, goals, preferences },
    summary: {
      habits: habits.length,
      days: Object.keys(logs).length,
      deadlines: deadlines.length,
      subjects: subjects.length,
      tasks: tasks.length,
    },
  }
}
