import type {
  DailyTask,
  DashboardWidgetConfig,
  DashboardWidgetId,
  StudySession,
  StudyTopic,
  Subject,
  TopicConfidence,
} from '../types'
import { addDays, getWeek, toDateKey } from './date'

export const DEFAULT_DASHBOARD_LAYOUT: DashboardWidgetConfig[] = [
  { id: 'focusBar', visible: true },
  { id: 'priorities', visible: true },
  { id: 'timeBlocks', visible: true },
  { id: 'examRadar', visible: true },
  { id: 'habits', visible: true },
  { id: 'studyBalance', visible: true },
  { id: 'dailyNote', visible: true },
]

export const DASHBOARD_WIDGET_LABELS: Record<DashboardWidgetId, { title: string; hint: string }> = {
  focusBar: { title: 'Focus & Course Bar', hint: 'Pomodoro / Deep Work timer with course hour chips' },
  priorities: { title: 'Top 3 Priorities & Tasks', hint: 'Daily must-dos with subject tags and rollover' },
  timeBlocks: { title: 'Today’s Time Blocks', hint: 'Hourly schedule built from timed tasks' },
  examRadar: { title: 'Exams & Spaced Review', hint: 'Upcoming deadlines and topics due for review' },
  habits: { title: 'Today’s Habits', hint: 'Scheduled daily habit cards and streaks' },
  studyBalance: { title: 'Weekly Study Balance', hint: 'Study hours logged per course vs weekly goals' },
  dailyNote: { title: 'Daily Note', hint: 'Quick reflection and mood check-in' },
}

export function normalizeDashboardLayout(layout?: DashboardWidgetConfig[]): DashboardWidgetConfig[] {
  if (!layout?.length) return DEFAULT_DASHBOARD_LAYOUT.map((item) => ({ ...item }))
  const validIds = new Set(DEFAULT_DASHBOARD_LAYOUT.map((item) => item.id))
  const seen = new Set<DashboardWidgetId>()
  const cleaned: DashboardWidgetConfig[] = []
  for (const item of layout) {
    if (validIds.has(item.id) && !seen.has(item.id)) {
      seen.add(item.id)
      cleaned.push({ id: item.id, visible: Boolean(item.visible) })
    }
  }
  for (const fallback of DEFAULT_DASHBOARD_LAYOUT) {
    if (!seen.has(fallback.id)) cleaned.push({ ...fallback })
  }
  return cleaned
}

/**
 * Spaced-repetition next review date scheduler.
 * - needs-work: +1 day
 * - getting-there: +3 days
 * - solid: +7 days (or +14 days once reviewed 3+ times)
 */
export function getNextReviewDate(
  fromDate: Date,
  confidence: TopicConfidence,
  reviewCount = 0,
): string {
  const days = confidence === 'needs-work'
    ? 1
    : confidence === 'getting-there'
      ? 3
      : reviewCount >= 3
        ? 14
        : 7
  return toDateKey(addDays(fromDate, days))
}

export function isTopicDue(topic: StudyTopic, today = new Date()): boolean {
  return topic.nextReviewDate <= toDateKey(today)
}

export function getWeeklySubjectHours(
  sessions: StudySession[],
  subjects: Subject[],
  anchorDate = new Date(),
): Record<string, number> {
  const weekKeys = new Set(getWeek(anchorDate, 1).map(toDateKey))
  const totals: Record<string, number> = {}
  subjects.forEach((subject) => {
    totals[subject.id] = 0
  })
  sessions.forEach((session) => {
    if (!session.subjectId || !weekKeys.has(session.date)) return
    totals[session.subjectId] = Number(((totals[session.subjectId] ?? 0) + session.durationMinutes / 60).toFixed(2))
  })
  return totals
}

export function getRangeSubjectHours(
  sessions: StudySession[],
  subjects: Subject[],
  dates: Date[],
): Record<string, number> {
  const keys = new Set(dates.map(toDateKey))
  const totals: Record<string, number> = {}
  subjects.forEach((subject) => {
    totals[subject.id] = 0
  })
  sessions.forEach((session) => {
    if (!session.subjectId || !keys.has(session.date)) return
    totals[session.subjectId] = Number(((totals[session.subjectId] ?? 0) + session.durationMinutes / 60).toFixed(2))
  })
  return totals
}

export function getTasksForDate(tasks: DailyTask[], dateKey: string): DailyTask[] {
  return tasks
    .filter((task) => task.date === dateKey)
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1
      if (a.isPriority !== b.isPriority) return a.isPriority ? -1 : 1
      if (a.startTime && b.startTime) return a.startTime.localeCompare(b.startTime)
      if (a.startTime) return -1
      if (b.startTime) return 1
      return a.createdAt.localeCompare(b.createdAt)
    })
}

export function getRolloverTasks(tasks: DailyTask[], todayKey: string): DailyTask[] {
  return tasks
    .filter((task) => !task.completed && task.date < todayKey)
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function formatMinutesAsHours(minutes: number): string {
  const hours = minutes / 60
  if (hours < 1) return `${Math.round(minutes)}m`
  const rounded = Number(hours.toFixed(1))
  return `${rounded}h`
}
