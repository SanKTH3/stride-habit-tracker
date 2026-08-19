import { describe, expect, it } from 'vitest'
import type { Habit } from '../types'
import { reorderHabitSubset, sortHabitsByOrder } from './habitOrder'

function habit(id: string, order?: number): Habit {
  return {
    id,
    name: id,
    emoji: '✓',
    color: '#2f7767',
    kind: 'positive',
    trackingType: 'check',
    target: 1,
    unit: 'done',
    schedule: [1],
    createdAt: '2026-01-01T00:00:00.000Z',
    ...(order === undefined ? {} : { order }),
  }
}

describe('habit ordering', () => {
  it('sorts explicit positions while preserving legacy order as a fallback', () => {
    expect(sortHabitsByOrder([habit('second', 1), habit('first', 0), habit('legacy')]).map((item) => item.id))
      .toEqual(['first', 'second', 'legacy'])
  })

  it('reorders only the visible subset without moving hidden habits out of their slots', () => {
    const reordered = reorderHabitSubset(
      [habit('visible-a', 0), habit('hidden', 1), habit('visible-b', 2)],
      ['visible-a', 'visible-b'],
      'visible-b',
      'visible-a',
    )
    expect(reordered.map((item) => item.id)).toEqual(['visible-b', 'hidden', 'visible-a'])
    expect(reordered.map((item) => item.order)).toEqual([0, 1, 2])
  })
})
