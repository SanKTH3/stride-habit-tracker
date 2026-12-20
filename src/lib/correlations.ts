import type { DayLog, Habit, StudySession } from '../types'
import { fromDateKey } from './date'
import { isHabitComplete } from './tracker'

export interface CorrelationInsight {
  id: string
  habitName: string
  habitEmoji: string
  metric: 'mood' | 'study'
  headline: string
  detail: string
  delta: number
}

interface DayMetrics {
  date: string
  dayOfWeek: number
  log: DayLog
  mood?: number
  studyMinutes: number
}

function getDayAverageMood(log: DayLog): number | undefined {
  const noteMoods = (log.notes ?? [])
    .map((note) => note.mood)
    .filter((mood): mood is number => typeof mood === 'number')
  if (noteMoods.length > 0) {
    return noteMoods.reduce((sum, mood) => sum + mood, 0) / noteMoods.length
  }
  return typeof log.mood === 'number' ? log.mood : undefined
}

export function computeHabitCorrelations(
  habits: Habit[],
  logs: Record<string, DayLog>,
  sessions: StudySession[],
): CorrelationInsight[] {
  const activeHabits = habits.filter((habit) => !habit.archived)
  if (activeHabits.length === 0) return []

  const studyMinutesByDay = new Map<string, number>()
  for (const session of sessions) {
    studyMinutesByDay.set(
      session.date,
      (studyMinutesByDay.get(session.date) ?? 0) + session.durationMinutes,
    )
  }

  const dayMetrics: DayMetrics[] = Object.entries(logs).map(([dateKey, log]) => {
    const date = log.date || dateKey
    return {
      date,
      dayOfWeek: fromDateKey(date).getDay(),
      log,
      mood: getDayAverageMood(log),
      studyMinutes: studyMinutesByDay.get(date) ?? 0,
    }
  })

  if (dayMetrics.length < 4) return []

  const insights: CorrelationInsight[] = []

  for (const habit of activeHabits) {
    const completed: DayMetrics[] = []
    const missed: DayMetrics[] = []

    for (const day of dayMetrics) {
      if (!habit.schedule.includes(day.dayOfWeek)) continue
      const value = day.log.values[habit.id]
      if (value !== undefined && isHabitComplete(habit, value)) {
        completed.push(day)
      } else {
        missed.push(day)
      }
    }

    const completedMoods = completed
      .map((day) => day.mood)
      .filter((mood): mood is number => mood !== undefined)
    const missedMoods = missed
      .map((day) => day.mood)
      .filter((mood): mood is number => mood !== undefined)

    if (completedMoods.length >= 2 && missedMoods.length >= 2) {
      const avgHit = completedMoods.reduce((sum, mood) => sum + mood, 0) / completedMoods.length
      const avgMiss = missedMoods.reduce((sum, mood) => sum + mood, 0) / missedMoods.length
      const diff = avgHit - avgMiss

      if (Math.abs(diff) >= 0.3) {
        insights.push({
          id: `${habit.id}-mood`,
          habitName: habit.name,
          habitEmoji: habit.emoji,
          metric: 'mood',
          headline: `On days you hit ${habit.name}, your mood averages ${avgHit.toFixed(1)} vs ${avgMiss.toFixed(1)}`,
          detail: `Based on ${completedMoods.length} completed and ${missedMoods.length} missed days (${diff > 0 ? '+' : ''}${diff.toFixed(1)} mood shift).`,
          delta: Number(diff.toFixed(2)),
        })
      }
    }

    if (completed.length >= 2 && missed.length >= 2) {
      const hasStudyData =
        completed.some((day) => day.studyMinutes > 0) ||
        missed.some((day) => day.studyMinutes > 0)

      if (hasStudyData) {
        const avgHitHours =
          completed.reduce((sum, day) => sum + day.studyMinutes, 0) / completed.length / 60
        const avgMissHours =
          missed.reduce((sum, day) => sum + day.studyMinutes, 0) / missed.length / 60
        const diffHours = avgHitHours - avgMissHours

        if (Math.abs(diffHours) >= 0.25) {
          insights.push({
            id: `${habit.id}-study`,
            habitName: habit.name,
            habitEmoji: habit.emoji,
            metric: 'study',
            headline: `On days you hit ${habit.name}, you study ${diffHours > 0 ? '+' : ''}${diffHours.toFixed(1)}h compared to other days`,
            detail: `${avgHitHours.toFixed(1)}h avg when completed vs ${avgMissHours.toFixed(1)}h otherwise (${completed.length} hit, ${missed.length} missed).`,
            delta: Number(diffHours.toFixed(2)),
          })
        }
      }
    }
  }

  return insights.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 4)
}
