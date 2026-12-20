import type { DayLog, Habit } from '../types'
import { addDays, toDateKey } from './date'

export function getHabitProgress(habit: Habit, value: number): number {
  if (habit.trackingType === 'check') return value > 0 ? 1 : 0
  if (habit.kind === 'negative') {
    if (value <= habit.target) return 1
    return Math.max(0, 1 - (value - habit.target) / Math.max(habit.target + 3, 3))
  }
  return Math.min(value / Math.max(habit.target, 1), 1)
}

export function isHabitComplete(habit: Habit, value: number): boolean {
  if (habit.trackingType === 'check') return value > 0
  return habit.kind === 'negative' ? value <= habit.target : getHabitProgress(habit, value) >= 1
}

export function getDayScore(habits: Habit[], log?: DayLog): number {
  if (!habits.length || !log) return 0
  const total = habits.reduce(
    (sum, habit) => sum + getHabitProgress(habit, log?.values[habit.id] ?? 0),
    0,
  )
  return Math.round((total / habits.length) * 100)
}

export function getStreak(
  habit: Habit,
  logs: Record<string, DayLog>,
  until = new Date(),
  restDays?: Set<string> | string[],
): number {
  const restSet = restDays ? (restDays instanceof Set ? restDays : new Set(restDays)) : null
  let streak = 0
  let cursor = until
  const firstKey = toDateKey(cursor)
  if (habit.schedule.includes(cursor.getDay())) {
    const firstLog = logs[firstKey]
    const firstValue = firstLog?.values[habit.id]
    if (!firstLog || firstValue === undefined || !isHabitComplete(habit, firstValue)) {
      cursor = addDays(cursor, -1)
    }
  }
  for (let index = 0; index < 3660; index += 1) {
    const key = toDateKey(cursor)
    const scheduled = habit.schedule.includes(cursor.getDay())
    if (!scheduled) {
      cursor = addDays(cursor, -1)
      continue
    }
    const dayLog = logs[key]
    const value = dayLog?.values[habit.id]
    if (!dayLog || value === undefined || !isHabitComplete(habit, value)) {
      if (restSet?.has(key)) {
        cursor = addDays(cursor, -1)
        continue
      }
      break
    }
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

export function getBestStreak(
  habit: Habit,
  logs: Record<string, DayLog>,
  restDays?: Set<string> | string[],
): number {
  const restSet = restDays ? (restDays instanceof Set ? restDays : new Set(restDays)) : null
  const dates = Object.keys(logs).sort()
  if (!dates.length) return 0
  let best = 0
  let current = 0
  let cursor = new Date(`${dates[0]}T12:00:00`)
  const end = new Date(`${dates[dates.length - 1]}T12:00:00`)
  while (cursor <= end) {
    if (habit.schedule.includes(cursor.getDay())) {
      const key = toDateKey(cursor)
      const dayLog = logs[key]
      const value = dayLog?.values[habit.id]
      if (dayLog && value !== undefined && isHabitComplete(habit, value)) {
        current += 1
        best = Math.max(best, current)
      } else if (!restSet?.has(key)) {
        current = 0
      }
    }
    cursor = addDays(cursor, 1)
  }
  return best
}

export function formatHabitValue(habit: Habit, value: number): string {
  if (habit.trackingType === 'check') return value ? 'Done' : 'Not yet'
  const pretty = new Intl.NumberFormat('en', { maximumFractionDigits: 8 }).format(value)
  return `${pretty} ${habit.unit}`.trim()
}

export function makeId(prefix = 'habit'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
