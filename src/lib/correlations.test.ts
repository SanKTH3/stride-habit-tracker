import { describe, expect, it } from 'vitest'
import type { DayLog, Habit, StudySession } from '../types'
import { computeHabitCorrelations } from './correlations'

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'sleep',
    name: '8h Sleep',
    emoji: '🌙',
    color: '#2f7767',
    kind: 'positive',
    trackingType: 'check',
    target: 1,
    unit: 'night',
    schedule: [0, 1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01',
    ...overrides,
  }
}

function makeSession(date: string, durationMinutes: number, id = `s-${date}-${durationMinutes}`): StudySession {
  return {
    id,
    durationMinutes,
    completedAt: `${date}T18:00:00.000Z`,
    date,
  }
}

describe('computeHabitCorrelations', () => {
  it('returns an empty array when there is no data or insufficient logged days', () => {
    const habit = makeHabit()
    expect(computeHabitCorrelations([], {}, [])).toEqual([])
    expect(computeHabitCorrelations([habit], {}, [])).toEqual([])

    // Only 1 completed day and 2 missed days -> below minimum of 2 each
    const insufficientLogs: Record<string, DayLog> = {
      '2026-08-10': { date: '2026-08-10', values: { sleep: 1 }, mood: 5 },
      '2026-08-11': { date: '2026-08-11', values: { sleep: 0 }, mood: 2 },
      '2026-08-12': { date: '2026-08-12', values: { sleep: 0 }, mood: 2 },
    }
    expect(
      computeHabitCorrelations([habit], insufficientLogs, [makeSession('2026-08-10', 120)]),
    ).toEqual([])
  })

  it('detects mood correlations from reflection notes and legacy log.mood', () => {
    const sleep = makeHabit()
    const logs: Record<string, DayLog> = {
      '2026-08-10': {
        date: '2026-08-10',
        values: { sleep: 1 },
        notes: [
          { id: 'n1', text: 'Great morning', mood: 5, createdAt: '2026-08-10T09:00:00Z', updatedAt: '2026-08-10T09:00:00Z' },
          { id: 'n2', text: 'Steady afternoon', mood: 4, createdAt: '2026-08-10T15:00:00Z', updatedAt: '2026-08-10T15:00:00Z' },
        ],
      },
      '2026-08-11': {
        date: '2026-08-11',
        values: { sleep: 1 },
        mood: 4.5,
      },
      '2026-08-12': {
        date: '2026-08-12',
        values: { sleep: 0 },
        notes: [
          { id: 'n3', text: 'Tired', mood: 2, createdAt: '2026-08-12T10:00:00Z', updatedAt: '2026-08-12T10:00:00Z' },
        ],
      },
      '2026-08-13': {
        date: '2026-08-13',
        values: { sleep: 0 },
        mood: 3,
      },
    }

    const insights = computeHabitCorrelations([sleep], logs, [])
    expect(insights).toHaveLength(1)
    expect(insights[0]).toMatchObject({
      id: 'sleep-mood',
      habitName: '8h Sleep',
      habitEmoji: '🌙',
      metric: 'mood',
      delta: 2,
    })
    expect(insights[0].headline).toBe('On days you hit 8h Sleep, your mood averages 4.5 vs 2.5')
  })

  it('detects study hours correlations and sums multiple sessions per day', () => {
    const workout = makeHabit({ id: 'workout', name: 'Morning Run', emoji: '🏃' })
    const logs: Record<string, DayLog> = {
      '2026-08-10': { date: '2026-08-10', values: { workout: 1 } },
      '2026-08-11': { date: '2026-08-11', values: { workout: 1 } },
      '2026-08-12': { date: '2026-08-12', values: { workout: 0 } },
      '2026-08-13': { date: '2026-08-13', values: { workout: 0 } },
    }
    const sessions: StudySession[] = [
      makeSession('2026-08-10', 90, 's1'),
      makeSession('2026-08-10', 60, 's2'), // 2.5h total
      makeSession('2026-08-11', 90, 's3'), // 1.5h total -> avg hit = 2.0h
      makeSession('2026-08-12', 60, 's4'), // 1.0h total
      // 2026-08-13 has 0 study minutes -> avg miss = 0.5h
    ]

    const insights = computeHabitCorrelations([workout], logs, sessions)
    expect(insights).toHaveLength(1)
    expect(insights[0]).toMatchObject({
      id: 'workout-study',
      habitName: 'Morning Run',
      habitEmoji: '🏃',
      metric: 'study',
      delta: 1.5,
    })
    expect(insights[0].headline).toBe('On days you hit Morning Run, you study +1.5h compared to other days')
  })

  it('ignores archived habits, respects habit schedules, sorts by |delta|, and caps at top 4', () => {
    const archived = makeHabit({ id: 'old', name: 'Archived', archived: true })
    const h1 = makeHabit({ id: 'h1', name: 'Habit 1', emoji: '1️⃣' })
    const h2 = makeHabit({ id: 'h2', name: 'Habit 2', emoji: '2️⃣' })
    const h3 = makeHabit({ id: 'h3', name: 'Habit 3', emoji: '3️⃣' })
    // Mon-Fri only: 2026-08-15 (Sat) and 2026-08-16 (Sun) should be excluded
    const weekdayOnly = makeHabit({ id: 'wk', name: 'Weekday', schedule: [1, 2, 3, 4, 5] })

    const logs: Record<string, DayLog> = {
      '2026-08-10': { date: '2026-08-10', values: { old: 1, h1: 1, h2: 1, h3: 1, wk: 1 }, mood: 5 },
      '2026-08-11': { date: '2026-08-11', values: { old: 1, h1: 1, h2: 1, h3: 1, wk: 0 }, mood: 4.5 },
      '2026-08-12': { date: '2026-08-12', values: { old: 0, h1: 0, h2: 0, h3: 0, wk: 0 }, mood: 2 },
      '2026-08-13': { date: '2026-08-13', values: { old: 0, h1: 0, h2: 0, h3: 0, wk: 0 }, mood: 1.5 },
      // Weekend days would give `wk` a second completed day if schedule were ignored
      '2026-08-15': { date: '2026-08-15', values: { wk: 1 }, mood: 5 },
      '2026-08-16': { date: '2026-08-16', values: { wk: 1 }, mood: 5 },
    }
    const sessions: StudySession[] = [
      makeSession('2026-08-10', 180),
      makeSession('2026-08-11', 120),
      makeSession('2026-08-12', 30),
    ]

    const insights = computeHabitCorrelations([archived, h1, h2, h3, weekdayOnly], logs, sessions)
    expect(insights).toHaveLength(4)
    expect(insights.every((i) => i.habitName !== 'Archived')).toBe(true)
    expect(insights.every((i) => i.habitName !== 'Weekday')).toBe(true)

    for (let i = 1; i < insights.length; i += 1) {
      expect(Math.abs(insights[i - 1].delta)).toBeGreaterThanOrEqual(Math.abs(insights[i].delta))
    }
  })
})
