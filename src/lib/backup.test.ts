import { describe, expect, it } from 'vitest'
import { parseBackupJson } from './backup'
import { createSampleData } from '../data/sample'

describe('parseBackupJson', () => {
  it('round-trips a full Stride export payload', () => {
    const sample = createSampleData(new Date('2026-06-15T12:00:00Z'))
    const payload = JSON.stringify({
      exportedAt: '2026-06-15T12:00:00.000Z',
      version: 1,
      ...sample,
    })

    const result = parseBackupJson(payload)
    expect(result.summary.habits).toBe(sample.habits.length)
    expect(result.summary.days).toBe(Object.keys(sample.logs).length)
    expect(result.summary.deadlines).toBe(sample.deadlines.length)
    expect(result.summary.subjects).toBe(sample.subjects.length)
    expect(result.summary.tasks).toBe(sample.tasks.length)
    expect(result.data.topics).toHaveLength(sample.topics.length)
    expect(result.data.sessions).toHaveLength(sample.sessions.length)
    expect(result.data.preferences.accent).toBe(sample.preferences.accent)
  })

  it('migrates legacy single-note day logs and sanitizes invalid fields', () => {
    const payload = JSON.stringify({
      habits: [
        { id: 'h1', name: 'Read', kind: 'positive', trackingType: 'check', target: 1, unit: 'done', schedule: [1, 3, 5], color: 'not-a-hex' },
        { id: '', name: 'Broken habit' },
      ],
      logs: {
        '2026-06-14': { date: '2026-06-14', values: { h1: 1, bad: -5 }, note: 'Legacy note', mood: 5 },
        'bad-date': { date: 'bad-date', values: { h1: 1 } },
      },
      deadlines: [],
    })

    const result = parseBackupJson(payload)
    expect(result.data.habits).toHaveLength(1)
    expect(result.data.habits[0].color).toBe('#2f7767')
    expect(Object.keys(result.data.logs)).toEqual(['2026-06-14'])
    expect(result.data.logs['2026-06-14'].values).toEqual({ h1: 1 })
    expect(result.data.logs['2026-06-14'].notes).toHaveLength(1)
    expect(result.data.logs['2026-06-14'].notes?.[0].text).toBe('Legacy note')
  })

  it('rejects invalid JSON or unrelated objects', () => {
    expect(() => parseBackupJson('{not json')).toThrow(/not valid JSON/i)
    expect(() => parseBackupJson('{"foo":"bar"}')).toThrow(/does not look like a Stride backup/i)
  })
})
