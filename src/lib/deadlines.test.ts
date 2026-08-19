import { describe, expect, it } from 'vitest'
import type { Deadline } from '../types'
import { formatTimeRemaining, isReminderDue, reminderLabel } from './deadlines'

const deadline: Deadline = {
  id: 'deadline', title: 'Submit report', description: '', dueAt: '2026-08-15T12:00:00.000Z',
  reminderMinutes: 60, channels: ['inApp'], completed: false, createdAt: '2026-08-01T12:00:00.000Z',
}

describe('deadline reminders', () => {
  it('activates only inside the chosen reminder window', () => {
    expect(isReminderDue(deadline, new Date('2026-08-15T10:59:00.000Z'))).toBe(false)
    expect(isReminderDue(deadline, new Date('2026-08-15T11:00:00.000Z'))).toBe(true)
  })

  it('does not remind for completed deadlines', () => {
    expect(isReminderDue({ ...deadline, completed: true }, new Date('2026-08-15T11:30:00.000Z'))).toBe(false)
  })

  it('formats upcoming and overdue time clearly', () => {
    expect(formatTimeRemaining(deadline.dueAt, new Date('2026-08-15T10:00:00.000Z'))).toBe('2h')
    expect(formatTimeRemaining(deadline.dueAt, new Date('2026-08-15T13:00:00.000Z'))).toBe('Overdue by 1h')
  })

  it('describes custom reminder intervals', () => {
    expect(reminderLabel(90)).toBe('90m before')
    expect(reminderLabel(2_880)).toBe('2d before')
  })
})
