import { describe, expect, it } from 'vitest'
import { getCalendarGrid, getMonth, getWeek, toDateKey } from './date'

describe('calendar ranges', () => {
  it('always builds weeks from Monday through Sunday', () => {
    expect(getWeek(new Date(2026, 7, 15)).map(toDateKey)).toEqual([
      '2026-08-10', '2026-08-11', '2026-08-12', '2026-08-13',
      '2026-08-14', '2026-08-15', '2026-08-16',
    ])
  })

  it('uses the exact number of days in the selected calendar month', () => {
    expect(getMonth(new Date(2026, 7, 15))).toHaveLength(31)
    expect(getMonth(new Date(2026, 1, 15))).toHaveLength(28)
  })

  it('builds a six-week, Monday-first calendar grid', () => {
    const grid = getCalendarGrid(new Date(2026, 7, 15))
    expect(grid).toHaveLength(42)
    expect(grid[0].getDay()).toBe(1)
    expect(grid.at(-1)?.getDay()).toBe(0)
  })
})
