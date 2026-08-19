import { describe, expect, it } from 'vitest'
import type { Habit } from '../types'
import { formatHabitValue, getBestStreak, getDayScore, getHabitProgress, getStreak } from './tracker'

const habit: Habit = {
  id: 'focus', name: 'Focus sessions', emoji: '◎', color: '#2f7767', kind: 'positive',
  trackingType: 'count', target: 5, unit: 'sessions', schedule: [0, 1, 2, 3, 4, 5, 6], createdAt: '2026-01-01',
}

describe('tracker calculations', () => {
  it('caps progress at 100%', () => expect(getHabitProgress(habit, 7)).toBe(1))
  it('preserves custom decimal precision', () => expect(formatHabitValue({ ...habit, trackingType: 'duration', unit: 'hours' }, 2.35)).toBe('2.35 hours'))
  it('calculates a blended daily score', () => expect(getDayScore([habit], { date: '2026-08-15', values: { focus: 3 } })).toBe(60))
  it('does not count a completely untracked day', () => expect(getDayScore([{ ...habit, kind: 'negative', target: 0 }])).toBe(0))
  it('does not create reduce-habit streaks from missing logs', () => expect(getBestStreak({ ...habit, kind: 'negative', target: 0 }, {
    '2026-08-13': { date: '2026-08-13', values: { focus: 0 } },
    '2026-08-15': { date: '2026-08-15', values: { focus: 0 } },
  })).toBe(1))
  it('counts completed scheduled days', () => {
    expect(getStreak(habit, {
      '2026-08-13': { date: '2026-08-13', values: { focus: 5 } },
      '2026-08-14': { date: '2026-08-14', values: { focus: 5 } },
      '2026-08-15': { date: '2026-08-15', values: { focus: 5 } },
    }, new Date('2026-08-15T12:00:00'))).toBe(3)
  })
})
