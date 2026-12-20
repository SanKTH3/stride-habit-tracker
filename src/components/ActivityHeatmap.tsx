import { useMemo } from 'react'
import type { DayLog, Habit } from '../types'
import { addDays, formatShortDate, toDateKey } from '../lib/date'
import { getDayScore } from '../lib/tracker'

interface ActivityHeatmapProps {
  habits: Habit[]
  logs: Record<string, DayLog>
  weeks?: number
  today?: Date
}

function getLevel(score: number, hasLog: boolean): 0 | 1 | 2 | 3 | 4 {
  if (!hasLog || score <= 0) return 0
  if (score < 35) return 1
  if (score < 65) return 2
  if (score < 90) return 3
  return 4
}

export function ActivityHeatmap({ habits, logs, weeks = 12, today = new Date() }: ActivityHeatmapProps) {
  const columns = useMemo(() => {
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    // Align end to Sunday of the current week so columns are clean Mon-Sun weeks
    const dayOfWeek = (end.getDay() + 6) % 7 // Mon=0 .. Sun=6
    const weekStart = addDays(end, -dayOfWeek)
    const gridStart = addDays(weekStart, -(weeks - 1) * 7)

    return Array.from({ length: weeks }, (_, weekIndex) => {
      const days = Array.from({ length: 7 }, (_, dayIndex) => {
        const date = addDays(gridStart, weekIndex * 7 + dayIndex)
        const key = toDateKey(date)
        const isFuture = date > end
        const scheduled = habits.filter((h) => !h.archived && h.schedule.includes(date.getDay()))
        const log = logs[key]
        const score = !isFuture && log && scheduled.length ? getDayScore(scheduled, log) : 0
        const level = isFuture ? 0 : getLevel(score, Boolean(log))
        return { date, key, isFuture, score, level }
      })
      return { weekIndex, days }
    })
  }, [habits, logs, weeks, today])

  const activeDays = useMemo(
    () => columns.flatMap((col) => col.days).filter((d) => !d.isFuture && d.score > 0).length,
    [columns],
  )

  return (
    <section className="heatmap-card card">
      <div className="heatmap-card__header">
        <div>
          <span className="eyebrow">CONSISTENCY</span>
          <h2>Last {weeks} weeks</h2>
          <small>{activeDays} active {activeDays === 1 ? 'day' : 'days'} logged</small>
        </div>
        <div className="heatmap-legend" aria-hidden="true">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <i key={lvl} className={`heatmap-cell heatmap-cell--l${lvl}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="heatmap-grid-wrap">
        <div className="heatmap-weekdays" aria-hidden="true">
          <span>Mon</span>
          <span />
          <span>Wed</span>
          <span />
          <span>Fri</span>
          <span />
          <span>Sun</span>
        </div>
        <div className="heatmap-grid" role="grid" aria-label={`Habit consistency over the last ${weeks} weeks`}>
          {columns.map((col) => (
            <div key={col.weekIndex} className="heatmap-col" role="row">
              {col.days.map((day) => (
                <div
                  key={day.key}
                  role="gridcell"
                  className={`heatmap-cell heatmap-cell--l${day.level} ${day.isFuture ? 'heatmap-cell--future' : ''}`}
                  title={day.isFuture ? formatShortDate(day.date) : `${formatShortDate(day.date)}: ${day.score}%`}
                  aria-label={day.isFuture ? formatShortDate(day.date) : `${formatShortDate(day.date)}, ${day.score}% completed`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
