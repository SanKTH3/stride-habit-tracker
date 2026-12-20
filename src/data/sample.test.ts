import { describe, expect, it } from 'vitest'
import { createSampleData } from './sample'
import { toDateKey } from '../lib/date'

describe('sample tracker data', () => {
  it('uses the multi-note day model', () => {
    const today = new Date(2026, 7, 15, 12)
    const data = createSampleData(today)
    expect(data.logs[toDateKey(today)].notes).toHaveLength(1)
    expect(data.logs[toDateKey(today)].notes?.[0].text).toContain('steady day')
  })

  it('includes the academic deadline and study collections in tracker data', () => {
    const data = createSampleData(new Date(2026, 7, 15, 12))
    expect(data.deadlines.length).toBeGreaterThanOrEqual(2)
    expect(data.deadlines[0].channels).toContain('inApp')
    expect(data.subjects.length).toBeGreaterThan(0)
    expect(data.topics.length).toBeGreaterThan(0)
    expect(data.tasks.length).toBeGreaterThan(0)
  })
})
