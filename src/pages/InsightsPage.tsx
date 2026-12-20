import { useMemo, useState } from 'react'
import type { DayLog, Habit, StudySession, Subject } from '../types'
import { addDays, addMonths, formatMonthYear, formatShortDate, formatShortDay, formatWeekRange, getMonth, getWeek, toDateKey } from '../lib/date'
import { getBestStreak, getDayScore, getHabitProgress, getStreak } from '../lib/tracker'
import { getRangeSubjectHours } from '../lib/study'
import { computeHabitCorrelations } from '../lib/correlations'
import { Icon } from '../components/Icon'
import { HabitIcon } from '../components/HabitIcon'
import { LineChart } from '../components/LineChart'
import { ActivityHeatmap } from '../components/ActivityHeatmap'

interface InsightsPageProps {
  habits: Habit[]
  logs: Record<string, DayLog>
  subjects: Subject[]
  sessions: StudySession[]
  restDays?: string[]
  onOpenMenu: () => void
}

type InsightRange = 'week' | 'month'

export function InsightsPage({ habits, logs, subjects, sessions, restDays, onOpenMenu }: InsightsPageProps) {
  const activeHabits = useMemo(() => habits.filter((habit) => !habit.archived), [habits])
  const [selectedHabitId, setSelectedHabitId] = useState(activeHabits[0]?.id ?? '')
  const [range, setRange] = useState<InsightRange>('week')
  const [anchorDate, setAnchorDate] = useState(new Date())
  const selectedHabit = activeHabits.find((habit) => habit.id === selectedHabitId) ?? activeHabits[0]
  const rangeDates = useMemo(() => range === 'week' ? getWeek(anchorDate, 1) : getMonth(anchorDate), [anchorDate, range])
  const rangeLabel = range === 'week' ? formatWeekRange(anchorDate) : formatMonthYear(anchorDate)
  const subjectHours = useMemo(() => getRangeSubjectHours(sessions, subjects, rangeDates), [sessions, subjects, rangeDates])
  const totalStudyHours = useMemo(() => Number(Object.values(subjectHours).reduce((sum, h) => sum + h, 0).toFixed(1)), [subjectHours])
  const correlations = useMemo(() => computeHabitCorrelations(activeHabits, logs, sessions), [activeHabits, logs, sessions])

  const points = useMemo(() => selectedHabit ? rangeDates.map((date, index) => ({
    label: range === 'week' || index === 0 || index === rangeDates.length - 1 || date.getDate() % 5 === 0 ? (range === 'week' ? formatShortDay(date).slice(0, 2) : String(date.getDate())) : '',
    hint: formatShortDate(date),
    value: logs[toDateKey(date)]?.values[selectedHabit.id] ?? 0,
  })) : [], [selectedHabit, rangeDates, range, logs])

  const daysWithLogs = rangeDates.filter((date) => logs[toDateKey(date)])
  const averageScore = daysWithLogs.length ? Math.round(daysWithLogs.reduce((sum, date) => sum + getDayScore(activeHabits.filter((habit) => habit.schedule.includes(date.getDay())), logs[toDateKey(date)]), 0) / daysWithLogs.length) : 0
  const topHabit = [...activeHabits].sort((a, b) => {
    const score = (habit: Habit) => {
      const scheduled = daysWithLogs.filter((date) => habit.schedule.includes(date.getDay()))
      return scheduled.length ? scheduled.reduce((sum, date) => sum + getHabitProgress(habit, logs[toDateKey(date)]?.values[habit.id] ?? 0), 0) / scheduled.length : 0
    }
    return score(b) - score(a)
  })[0]
  const topHabitDates = topHabit ? daysWithLogs.filter((date) => topHabit.schedule.includes(date.getDay())) : []
  const topRate = topHabit && topHabitDates.length ? Math.round(topHabitDates.reduce((sum, date) => sum + getHabitProgress(topHabit, logs[toDateKey(date)]?.values[topHabit.id] ?? 0), 0) / topHabitDates.length * 100) : 0

  function movePeriod(direction: -1 | 1) {
    setAnchorDate((current) => range === 'week' ? addDays(current, direction * 7) : addMonths(current, direction))
  }

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header__title"><button className="icon-button mobile-menu" onClick={onOpenMenu} aria-label="Open navigation"><Icon name="menu" /></button><div><span className="eyebrow">LOOK BACK, LEARN FORWARD</span><h1>Insights</h1><p>Patterns without judgment. Just useful signals.</p></div></div>
        <div className="period-pill"><Icon name="calendar" /> {rangeLabel}</div>
      </header>

      <section className="insight-metrics">
        <article className="insight-metric"><span>Overall rhythm</span><strong>{averageScore}%</strong><small><Icon name="arrow-up" /> Based on {daysWithLogs.length} tracked days</small></article>
        <article className="insight-metric"><span>Strongest habit</span><strong className="insight-metric__habit">{topHabit && <HabitIcon value={topHabit.emoji} />} {topHabit?.name ?? '—'}</strong><small>{topRate}% average completion</small></article>
        <article className="insight-metric"><span>Longest streak</span><strong>{Math.max(0, ...activeHabits.map((habit) => getBestStreak(habit, logs, restDays)))} <i>days</i></strong><small>Your personal best</small></article>
      </section>

      <ActivityHeatmap habits={activeHabits} logs={logs} />

      <section className="chart-card card">
        <div className="chart-card__header">
          <div><span className="eyebrow">{range === 'week' ? 'MONDAY – SUNDAY' : 'CALENDAR MONTH'}</span><h2>Daily progress</h2><small>{rangeLabel}</small></div>
          <div className="chart-card__actions">
            <div className="segmented segmented--small"><button className={range === 'week' ? 'active' : ''} onClick={() => setRange('week')}>1 week</button><button className={range === 'month' ? 'active' : ''} onClick={() => setRange('month')}>Month</button></div>
            <div className="period-arrows"><button className="icon-button" onClick={() => movePeriod(-1)} aria-label={`Previous ${range}`}><Icon name="chevron-left" /></button><button className="icon-button" onClick={() => movePeriod(1)} aria-label={`Next ${range}`}><Icon name="chevron-right" /></button></div>
            <select value={selectedHabit?.id} onChange={(event) => setSelectedHabitId(event.target.value)} aria-label="Habit to chart">{activeHabits.map((habit) => <option key={habit.id} value={habit.id}>{habit.name}</option>)}</select>
          </div>
        </div>
        {selectedHabit ? <><LineChart points={points} color={selectedHabit.color} max={Math.max(selectedHabit.target, ...points.map((point) => point.value))} target={selectedHabit.target} suffix={` ${selectedHabit.unit}`} /><div className="chart-legend"><span><i style={{ background: selectedHabit.color }} /> {selectedHabit.name}</span><span>Goal: {selectedHabit.target} {selectedHabit.unit}</span></div></> : <p>Add a habit to see your progress.</p>}
      </section>

      {subjects.length > 0 && (
        <section className="card study-insights-card">
          <div className="section-heading section-heading--small">
            <div>
              <span className="eyebrow">ACADEMIC FOCUS · {range === 'week' ? 'THIS WEEK' : 'THIS MONTH'}</span>
              <h2>Study hours by course ({totalStudyHours}h)</h2>
            </div>
          </div>
          <div className="study-balance__grid">
            {subjects.map((subject) => {
              const hrs = subjectHours[subject.id] ?? 0
              const target = range === 'week' ? subject.weeklyGoalHours : subject.weeklyGoalHours * 4
              const pct = Math.min(100, Math.round((hrs / Math.max(target, 0.5)) * 100))
              return (
                <div key={subject.id} className="study-balance__item">
                  <div className="study-balance__label">
                    <span><i style={{ background: subject.color }} /> {subject.code ? `${subject.code} · ${subject.name}` : subject.name}</span>
                    <b>{hrs}h / {target}h</b>
                  </div>
                  <div className="bar-progress"><span style={{ width: `${pct}%`, background: subject.color }} /></div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="card correlations-card">
        <div className="section-heading section-heading--small">
          <div>
            <span className="eyebrow">MOOD × HABITS × STUDY</span>
            <h2>Personal patterns</h2>
          </div>
        </div>
        {correlations.length > 0 ? (
          <div className="correlations-list">
            {correlations.map((insight) => (
              <article key={insight.id} className="correlation-item">
                <div className="correlation-item__icon" aria-hidden="true"><HabitIcon value={insight.habitEmoji} /></div>
                <div className="correlation-item__body">
                  <strong>{insight.headline}</strong>
                  <small>{insight.detail}</small>
                </div>
                <span className={`correlation-badge ${insight.delta >= 0 ? 'correlation-badge--positive' : 'correlation-badge--negative'}`}>
                  {insight.metric === 'mood'
                    ? `${insight.delta > 0 ? '+' : ''}${insight.delta.toFixed(1)} mood`
                    : `${insight.delta > 0 ? '+' : ''}${insight.delta.toFixed(1)}h`}
                </span>
              </article>
            ))}
          </div>
        ) : (
          <p className="correlations-empty">Keep logging habits, moods, and study sessions for a few days to unlock personal patterns.</p>
        )}
      </section>

      <section className="insights-columns">
        <article className="card consistency-card"><div className="section-heading section-heading--small"><div><span className="eyebrow">COMPLETION</span><h2>Habit rhythms</h2></div></div><div className="consistency-list">
          {activeHabits.map((habit) => {
            const scheduledDates = daysWithLogs.filter((date) => habit.schedule.includes(date.getDay()))
            const rate = scheduledDates.length ? Math.round(scheduledDates.reduce((sum, date) => sum + getHabitProgress(habit, logs[toDateKey(date)]?.values[habit.id] ?? 0), 0) / scheduledDates.length * 100) : 0
            return <div key={habit.id} className="consistency-row"><div className="habit-icon habit-icon--tiny" style={{ '--habit-color': habit.color } as React.CSSProperties}><HabitIcon value={habit.emoji} /></div><div><strong>{habit.name}</strong><div className="bar-progress"><span style={{ width: `${rate}%`, background: habit.color }} /></div></div><b>{rate}%</b></div>
          })}
        </div></article>

        <article className="card gentle-note"><span className="gentle-note__icon">✦</span><span className="eyebrow">A USEFUL OBSERVATION</span><h2>{topHabit ? `${topHabit.name} is your strongest pattern in this period.` : 'Your patterns will appear here.'}</h2><p>{topHabit ? `Your current streak is ${getStreak(topHabit, logs)} days. Use the chart to compare individual days and adjust the goal if needed.` : 'Begin with one small action and check in honestly.'}</p><div className="gentle-note__footer"><Icon name="chart" /> Review the signal, then choose the next useful action.</div></article>
      </section>
    </div>
  )
}
