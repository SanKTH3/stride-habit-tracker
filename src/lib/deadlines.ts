import type { Deadline } from '../types'

export function formatDeadlineDate(dueAt: string): string {
  return new Intl.DateTimeFormat('en', {
    weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(dueAt))
}

export function formatTimeRemaining(dueAt: string, now = new Date()): string {
  const minutes = Math.ceil((new Date(dueAt).getTime() - now.getTime()) / 60_000)
  const absolute = Math.abs(minutes)
  const prefix = minutes < 0 ? 'Overdue by ' : ''
  if (absolute < 1) return minutes < 0 ? 'Just overdue' : 'Due now'
  if (absolute < 60) return `${prefix}${absolute}m`
  const hours = Math.ceil(absolute / 60)
  if (hours < 24) return `${prefix}${hours}h`
  const days = Math.ceil(hours / 24)
  return `${prefix}${days}d`
}

export function isDeadlineOverdue(deadline: Deadline, now = new Date()): boolean {
  return !deadline.completed && new Date(deadline.dueAt).getTime() < now.getTime()
}

export function isReminderDue(deadline: Deadline, now = new Date()): boolean {
  if (deadline.completed) return false
  const due = new Date(deadline.dueAt).getTime()
  return now.getTime() >= due - deadline.reminderMinutes * 60_000
}

export function reminderLabel(minutes: number): string {
  if (minutes % 10_080 === 0) return `${minutes / 10_080}w before`
  if (minutes % 1_440 === 0) return `${minutes / 1_440}d before`
  if (minutes % 60 === 0) return `${minutes / 60}h before`
  return `${minutes}m before`
}

export function toLocalDateTimeValue(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 24 * 60 * 60_000)
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}
