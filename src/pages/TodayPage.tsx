import { useMemo, useState } from 'react'
import type { DayLog, Deadline, Habit, Preferences } from '../types'
import { addDays, formatLongDate, formatShortDay, getWeek, isSameDay, relativeDate, toDateKey } from '../lib/date'
import { HabitCard } from '../components/HabitCard'
import { Icon } from '../components/Icon'
import { DeadlinePreview } from '../components/DeadlinePreview'
import { useHabitReorder, type ReorderHabits } from '../hooks/useHabitReorder'

interface TodayPageProps {
  selectedDate: Date
  onSelectDate: (date: Date) => void
  habits: Habit[]
  logs: Record<string, DayLog>
  preferences: Preferences
  onUpdateValue: (date: string, habitId: string, value: number) => void
  deadlines: Deadline[]
  onCreateNote: (date: string, note: string, mood?: number) => void
  onOpenNotes: () => void
  onOpenDeadlines: () => void
  onSaveDeadline: (deadline: Deadline) => void
  onEditHabit: (habit: Habit) => void
  onAddHabit: () => void
  onReorderHabits: ReorderHabits
  onOpenMenu: () => void
  syncing: boolean
  isDemo: boolean
}

export function TodayPage({ selectedDate, onSelectDate, habits, logs, deadlines, preferences, onUpdateValue, onCreateNote, onOpenNotes, onOpenDeadlines, onSaveDeadline, onEditHabit, onAddHabit, onReorderHabits, onOpenMenu, syncing, isDemo }: TodayPageProps) {
  const dateKey = toDateKey(selectedDate)
  const log = logs[dateKey]
  const week = useMemo(() => getWeek(selectedDate, 1), [selectedDate])
  const scheduledHabits = habits.filter((habit) => !habit.archived && habit.schedule.includes(selectedDate.getDay()))
  const [reflectionOpen, setReflectionOpen] = useState(false)
  const [note, setNote] = useState('')
  const [mood, setMood] = useState<number>()
  const { bindingsFor } = useHabitReorder(scheduledHabits, onReorderHabits)

  function selectDay(date: Date) {
    onSelectDate(date)
    setNote('')
    setMood(undefined)
    setReflectionOpen(false)
  }

  return (
    <div className="page today-page">
      <header className="page-header">
        <div className="page-header__title">
          <button className="icon-button mobile-menu" onClick={onOpenMenu} aria-label="Open navigation"><Icon name="menu" /></button>
          <div><span className="eyebrow">OVERVIEW</span><h1>{isSameDay(selectedDate, new Date()) ? `${preferences.greeting || 'Hello'}, ${preferences.displayName}` : formatLongDate(selectedDate)}</h1><p>{isSameDay(selectedDate, new Date()) ? formatLongDate(selectedDate) : `${relativeDate(selectedDate)} · Review or update this day.`}</p></div>
        </div>
        <div className="sync-status"><span className={syncing ? 'sync-dot sync-dot--active' : 'sync-dot'} /><Icon name="cloud" /> {isDemo ? 'On this device' : syncing ? 'Saving…' : 'All changes saved'}</div>
      </header>

      <section className="week-strip card">
        <button className="icon-button" onClick={() => selectDay(addDays(selectedDate, -7))} aria-label="Previous week"><Icon name="chevron-left" /></button>
        <div className="week-strip__days">
          {week.map((date) => {
            const key = toDateKey(date)
            const hasActivity = Boolean(logs[key] && Object.keys(logs[key].values).length)
            return <button key={key} className={`${isSameDay(date, selectedDate) ? 'active' : ''} ${isSameDay(date, new Date()) ? 'today' : ''}`} onClick={() => selectDay(date)}><span>{formatShortDay(date).slice(0, 2)}</span><strong>{date.getDate()}</strong>{hasActivity && <i />}</button>
          })}
        </div>
        <button className="icon-button" onClick={() => selectDay(addDays(selectedDate, 7))} aria-label="Next week"><Icon name="chevron-right" /></button>
        {!isSameDay(selectedDate, new Date()) && <button className="button button--soft button--small week-strip__today" onClick={() => selectDay(new Date())}>Today</button>}
      </section>

      <DeadlinePreview deadlines={deadlines} onOpen={onOpenDeadlines} onToggle={onSaveDeadline} />

      <div className="section-heading"><div><span className="eyebrow">CHECK IN</span><h2>Today’s goals</h2></div><button className="button button--ghost" onClick={onAddHabit}><Icon name="plus" /> Add new</button></div>

      {scheduledHabits.length ? <section className={`habit-grid ${preferences.compactMode ? 'habit-grid--compact' : ''}`}>
        {scheduledHabits.map((habit) => <HabitCard key={habit.id} habit={habit} value={log?.values[habit.id] ?? 0} onChange={(value) => onUpdateValue(dateKey, habit.id, value)} onEdit={() => onEditHabit(habit)} reorder={bindingsFor(habit.id)} />)}
      </section> : <section className="empty-state card"><div>✦</div><h3>Nothing scheduled for this day</h3><p>Add a habit or enjoy a lighter day.</p><button className="button button--primary" onClick={onAddHabit}><Icon name="plus" /> Create a habit</button></section>}

      <section className={`reflection card ${reflectionOpen ? 'reflection--open' : ''}`}>
        <button className="reflection__toggle" onClick={() => setReflectionOpen((open) => !open)}><span><Icon name="sparkle" /><span><strong>Add a daily note</strong><small>{log?.notes?.length ? `${log.notes.length} ${log.notes.length === 1 ? 'note' : 'notes'} saved for this day.` : 'Capture a thought without replacing earlier notes.'}</small></span></span><Icon name={reflectionOpen ? 'chevron-left' : 'chevron-right'} className={reflectionOpen ? 'rotate-down' : ''} /></button>
        {reflectionOpen && <div className="reflection__body">
          <div className="mood-picker"><span>How did this moment feel?</span>{['◔', '◑', '●', '◕', '☀'].map((face, index) => <button key={face} className={mood === index + 1 ? 'active' : ''} onClick={() => setMood(index + 1)} aria-label={`Mood ${index + 1} of 5`}>{face}</button>)}</div>
          <textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="What would you like to remember from this moment?" rows={3} />
          <div className="reflection__actions">{Boolean(log?.notes?.length) && <button className="button button--ghost button--small" onClick={onOpenNotes}>View this day’s notes</button>}<button className="button button--primary button--small" disabled={!note.trim()} onClick={() => { onCreateNote(dateKey, note.trim(), mood); setNote(''); setMood(undefined) }}>Add note</button></div>
        </div>}
      </section>

      {isDemo && <div className="demo-banner"><Icon name="info" /><span><strong>Offline mode</strong> — your changes are saved in this browser. Sign in from Settings for private cloud sync.</span></div>}
    </div>
  )
}
