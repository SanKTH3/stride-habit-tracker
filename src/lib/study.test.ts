import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DASHBOARD_LAYOUT,
  getNextReviewDate,
  getRolloverTasks,
  getTasksForDate,
  getWeeklySubjectHours,
  isTopicDue,
  normalizeDashboardLayout,
} from './study'
import type { DailyTask, StudySession, StudyTopic, Subject } from '../types'

describe('spaced repetition scheduling', () => {
  it('computes next review intervals based on confidence and reviewCount', () => {
    const base = new Date('2026-06-15T12:00:00')
    expect(getNextReviewDate(base, 'needs-work', 0)).toBe('2026-06-16')
    expect(getNextReviewDate(base, 'getting-there', 1)).toBe('2026-06-18')
    expect(getNextReviewDate(base, 'solid', 1)).toBe('2026-06-22')
    expect(getNextReviewDate(base, 'solid', 3)).toBe('2026-06-29')
  })

  it('detects topics due on or before today', () => {
    const today = new Date('2026-06-15T12:00:00')
    const dueTopic: StudyTopic = {
      id: 't1',
      subjectId: 'cs',
      title: 'Graphs',
      confidence: 'needs-work',
      reviewCount: 0,
      nextReviewDate: '2026-06-15',
      createdAt: '2026-06-01T00:00:00Z',
    }
    const futureTopic: StudyTopic = { ...dueTopic, id: 't2', nextReviewDate: '2026-06-18' }
    expect(isTopicDue(dueTopic, today)).toBe(true)
    expect(isTopicDue(futureTopic, today)).toBe(false)
  })
})

describe('study hours & daily tasks', () => {
  it('aggregates weekly study hours per subject for the Monday–Sunday week', () => {
    const subjects: Subject[] = [
      { id: 'cs', name: 'CS', color: '#4d91b8', weeklyGoalHours: 5, createdAt: '2026-01-01T00:00:00Z' },
      { id: 'chem', name: 'Chem', color: '#d48b52', weeklyGoalHours: 3, createdAt: '2026-01-01T00:00:00Z' },
    ]
    const sessions: StudySession[] = [
      { id: 's1', subjectId: 'cs', durationMinutes: 90, completedAt: '2026-06-15T10:00:00Z', date: '2026-06-15' },
      { id: 's2', subjectId: 'cs', durationMinutes: 30, completedAt: '2026-06-17T10:00:00Z', date: '2026-06-17' },
      { id: 's3', subjectId: 'chem', durationMinutes: 60, completedAt: '2026-06-16T10:00:00Z', date: '2026-06-16' },
      { id: 's4', subjectId: 'cs', durationMinutes: 120, completedAt: '2026-06-01T10:00:00Z', date: '2026-06-01' }, // outside week
    ]
    const totals = getWeeklySubjectHours(sessions, subjects, new Date('2026-06-17T12:00:00'))
    expect(totals).toEqual({ cs: 2, chem: 1 })
  })

  it('sorts daily tasks with incomplete priorities first and detects rollover tasks', () => {
    const tasks: DailyTask[] = [
      { id: '1', title: 'Done priority', date: '2026-06-15', completed: true, isPriority: true, createdAt: '2026-06-15T08:00:00Z' },
      { id: '2', title: 'Regular task', date: '2026-06-15', completed: false, isPriority: false, createdAt: '2026-06-15T08:00:00Z' },
      { id: '3', title: 'Top priority', date: '2026-06-15', completed: false, isPriority: true, startTime: '09:00', createdAt: '2026-06-15T08:00:00Z' },
      { id: '4', title: 'Yesterday unfinished', date: '2026-06-14', completed: false, isPriority: false, createdAt: '2026-06-14T08:00:00Z' },
    ]
    expect(getTasksForDate(tasks, '2026-06-15').map((t) => t.id)).toEqual(['3', '2', '1'])
    expect(getRolloverTasks(tasks, '2026-06-15').map((t) => t.id)).toEqual(['4'])
  })

  it('normalizes partial or custom dashboard layouts without losing widgets', () => {
    const normalized = normalizeDashboardLayout([{ id: 'habits', visible: true }, { id: 'focusBar', visible: false }])
    expect(normalized[0]).toEqual({ id: 'habits', visible: true })
    expect(normalized[1]).toEqual({ id: 'focusBar', visible: false })
    expect(normalized).toHaveLength(DEFAULT_DASHBOARD_LAYOUT.length)
  })
})
