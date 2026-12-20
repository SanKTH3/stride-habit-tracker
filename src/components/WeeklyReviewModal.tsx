import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { DailyTask, DayLog, Deadline, Habit, StudySession } from '../types'
import { formatWeekRange, getWeek, toDateKey } from '../lib/date'
import { getDayScore } from '../lib/tracker'
import { Icon } from './Icon'

interface WeeklyReviewModalProps {
  habits: Habit[]
  logs: Record<string, DayLog>
  tasks: DailyTask[]
  sessions: StudySession[]
  deadlines: Deadline[]
  onSaveReview: (dateKey: string, text: string, mood?: number) => void
  onClose: () => void
}

const MOODS = ['◔', '◑', '●', '◕', '☀']
const SEVEN_DAYS_MS = 7 * 86_400_000

export function WeeklyReviewModal({
  habits,
  logs,
  tasks,
  sessions,
  deadlines,
  onSaveReview,
  onClose,
}: WeeklyReviewModalProps) {
  const [win, setWin] = useState('')
  const [friction, setFriction] = useState('')
  const [focus, setFocus] = useState('')
  const [mood, setMood] = useState<number>()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const { weekRange, avgScore, studyHours, tasksDone, upcomingDeadlines } = useMemo(() => {
    const now = new Date()
    const weekDates = getWeek(now, 1)
    const weekKeys = new Set(weekDates.map(toDateKey))
    const activeHabits = habits.filter((habit) => !habit.archived)

    const loggedDays = weekDates.filter((date) => Boolean(logs[toDateKey(date)]))
    const score = loggedDays.length
      ? Math.round(
          loggedDays.reduce(
            (sum, date) =>
              sum +
              getDayScore(
                activeHabits.filter((habit) => habit.schedule.includes(date.getDay())),
                logs[toDateKey(date)],
              ),
            0,
          ) / loggedDays.length,
        )
      : 0

    const totalMinutes = sessions
      .filter((session) => weekKeys.has(session.date))
      .reduce((sum, session) => sum + session.durationMinutes, 0)

    const completedTasks = tasks.filter((task) => task.completed && weekKeys.has(task.date)).length

    const nowMs = now.getTime()
    const upcomingLimitMs = nowMs + SEVEN_DAYS_MS
    const dueNextWeek = deadlines.filter((deadline) => {
      if (deadline.completed) return false
      const dueMs = new Date(deadline.dueAt).getTime()
      return !Number.isNaN(dueMs) && dueMs >= nowMs && dueMs <= upcomingLimitMs
    }).length

    return {
      weekRange: formatWeekRange(now),
      avgScore: score,
      studyHours: (totalMinutes / 60).toFixed(1),
      tasksDone: completedTasks,
      upcomingDeadlines: dueNextWeek,
    }
  }, [habits, logs, sessions, tasks, deadlines])

  const hasReflection = Boolean(win.trim() || friction.trim() || focus.trim())

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!hasReflection) return

    const lines = [
      win.trim() ? `Win: ${win.trim()}` : '',
      friction.trim() ? `Friction: ${friction.trim()}` : '',
      focus.trim() ? `Next week's focus: ${focus.trim()}` : '',
    ].filter(Boolean)

    const header = `Weekly Review (${weekRange}) — Habit score: ${avgScore}% · Study: ${studyHours}h · Tasks done: ${tasksDone}`
    const formatted = `${header}\n\n${lines.join('\n')}`

    onSaveReview(toDateKey(new Date()), formatted, mood)
    onClose()
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="modal weekly-review-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="weekly-review-title"
      >
        <header className="modal__header">
          <div>
            <span className="eyebrow">WEEKLY REVIEW · {weekRange}</span>
            <h2 id="weekly-review-title">Wrap up your week</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="weekly-review-stats" aria-label="Weekly summary">
            <div className="weekly-review-stat">
              <Icon name="target" />
              <strong>{avgScore}%</strong>
              <small>Habit score</small>
            </div>
            <div className="weekly-review-stat">
              <Icon name="book" />
              <strong>{studyHours}h</strong>
              <small>Study logged</small>
            </div>
            <div className="weekly-review-stat">
              <Icon name="check" />
              <strong>{tasksDone}</strong>
              <small>Tasks done</small>
            </div>
            <div className="weekly-review-stat">
              <Icon name="deadline" />
              <strong>{upcomingDeadlines}</strong>
              <small>Due next 7d</small>
            </div>
          </div>

          <label className="field">
            <span>Biggest win this week</span>
            <textarea
              autoFocus
              rows={2}
              value={win}
              onChange={(event) => setWin(event.target.value)}
              placeholder="What went well or felt meaningful?"
            />
          </label>

          <label className="field">
            <span>What got in the way?</span>
            <textarea
              rows={2}
              value={friction}
              onChange={(event) => setFriction(event.target.value)}
              placeholder="Any distractions, bottlenecks, or habits that slipped…"
            />
          </label>

          <label className="field">
            <span>One main focus for next week</span>
            <textarea
              rows={2}
              value={focus}
              onChange={(event) => setFocus(event.target.value)}
              placeholder="If you nail just one thing next week, what is it?"
            />
          </label>

          <div className="mood-picker">
            <span>Overall week mood <em>Optional</em></span>
            {MOODS.map((face, index) => {
              const value = index + 1
              return (
                <button
                  key={face}
                  type="button"
                  className={mood === value ? 'active' : ''}
                  onClick={() => setMood((current) => (current === value ? undefined : value))}
                  aria-label={`Mood ${value} of 5`}
                  aria-pressed={mood === value}
                >
                  {face}
                </button>
              )
            })}
          </div>

          <footer className="modal__footer">
            <button type="button" className="button button--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button button--primary" disabled={!hasReflection}>
              <Icon name="sparkle" /> Save weekly review
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}
