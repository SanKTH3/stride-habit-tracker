import { useMemo, useState } from 'react'
import type { DayLog, Habit } from '../types'
import { addDays, formatLongDate, fromDateKey, isSameDay, relativeDate, toDateKey } from '../lib/date'
import { formatHabitValue, getBestStreak, getStreak, isHabitComplete } from '../lib/tracker'
import { Icon } from '../components/Icon'
import { HabitIcon } from '../components/HabitIcon'
import { HabitReorderControls } from '../components/HabitReorderControls'
import { useHabitReorder, type ReorderHabits } from '../hooks/useHabitReorder'

interface HabitsPageProps {
  habits: Habit[]
  logs: Record<string, DayLog>
  restDays?: string[]
  selectedDate: Date
  onSelectDate: (date: Date) => void
  onAdd: () => void
  onEdit: (habit: Habit) => void
  onToggleArchive: (habitId: string) => void
  onDelete: (habitId: string) => void
  onReorder: ReorderHabits
  onOpenMenu: () => void
}

export function HabitsPage({ habits, logs, restDays, selectedDate, onSelectDate, onAdd, onEdit, onToggleArchive, onDelete, onReorder, onOpenMenu }: HabitsPageProps) {
  const [filter, setFilter] = useState<'all' | Habit['kind'] | 'archived'>('all')
  const activeHabits = useMemo(() => habits.filter((habit) => !habit.archived), [habits])
  const archivedCount = habits.length - activeHabits.length
  const filtered = useMemo(() => {
    if (filter === 'archived') return habits.filter((habit) => Boolean(habit.archived))
    return activeHabits.filter((habit) => filter === 'all' || habit.kind === filter)
  }, [habits, activeHabits, filter])
  const selectedKey = toDateKey(selectedDate)
  const selectedLog = logs[selectedKey]
  const { bindingsFor } = useHabitReorder(filtered, onReorder)

  return (
    <div className="page">
      <header className="page-header page-header--action">
        <div className="page-header__title"><button className="icon-button mobile-menu" onClick={onOpenMenu} aria-label="Open navigation"><Icon name="menu" /></button><div><span className="eyebrow">YOUR SYSTEM</span><h1>Habits</h1><p>Shape the routines that shape your days.</p></div></div>
        <button className="button button--primary" onClick={onAdd}><Icon name="plus" /> Add habit</button>
      </header>

      <section className="habit-summary">
        <article className="metric-card"><span className="metric-card__icon"><Icon name="habits" /></span><div><strong>{activeHabits.length}</strong><span>active habits</span></div></article>
        <article className="metric-card"><span className="metric-card__icon metric-card__icon--warm"><Icon name="flame" /></span><div><strong>{Math.max(0, ...activeHabits.map((habit) => getStreak(habit, logs, new Date(), restDays)))}</strong><span>longest current streak</span></div></article>
        <article className="metric-card"><span className="metric-card__icon metric-card__icon--purple"><Icon name="target" /></span><div><strong>{Math.max(0, ...activeHabits.map((habit) => getBestStreak(habit, logs, restDays)))}</strong><span>personal best</span></div></article>
      </section>

      <section className="history-date-nav card">
        <div><span className="eyebrow">DAY REVIEW</span><strong>{relativeDate(selectedDate)}</strong><small>{formatLongDate(selectedDate)}</small></div>
        <div className="history-date-nav__controls">
          <button className="icon-button" onClick={() => onSelectDate(addDays(selectedDate, -1))} aria-label="Previous day"><Icon name="chevron-left" /></button>
          <label><Icon name="calendar" /><input type="date" value={selectedKey} onChange={(event) => event.target.value && onSelectDate(fromDateKey(event.target.value))} aria-label="Choose a day to review" /></label>
          <button className="icon-button" onClick={() => onSelectDate(addDays(selectedDate, 1))} aria-label="Next day"><Icon name="chevron-right" /></button>
          {!isSameDay(selectedDate, new Date()) && <button className="button button--ghost button--small" onClick={() => onSelectDate(new Date())}>Today</button>}
        </div>
      </section>

      <div className="toolbar">
        <div className="filter-tabs">
          {(['all', 'positive', 'negative', 'neutral'] as const).map((item) => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item === 'all' ? 'All habits' : item === 'positive' ? 'Good' : item === 'negative' ? 'Reduce' : 'Neutral'}</button>)}
          <button className={filter === 'archived' ? 'active' : ''} onClick={() => setFilter('archived')}>Archived{archivedCount > 0 ? ` (${archivedCount})` : ''}</button>
        </div>
        <span>{filtered.length} {filtered.length === 1 ? 'habit' : 'habits'}</span>
      </div>

      <section className="manage-list">
        {filtered.map((habit) => {
          const reorder = bindingsFor(habit.id)
          return <article {...reorder.itemProps} className={`manage-habit card sortable-habit ${habit.schedule.includes(selectedDate.getDay()) && isHabitComplete(habit, selectedLog?.values[habit.id] ?? 0) ? 'manage-habit--complete' : ''} ${reorder.isDragging ? 'sortable-habit--dragging' : ''} ${reorder.isDragOver ? 'sortable-habit--over' : ''}`} key={habit.id} style={{ '--habit-color': habit.color } as React.CSSProperties}>
            <HabitReorderControls vertical habitName={habit.name} handleProps={reorder.handleProps} canMoveUp={reorder.canMoveUp} canMoveDown={reorder.canMoveDown} moveUp={reorder.moveUp} moveDown={reorder.moveDown} />
            <div className="habit-icon"><HabitIcon value={habit.emoji} /></div>
            <div className="manage-habit__name"><div><h3>{habit.name}</h3><span className={`kind-pill kind-pill--${habit.kind}`}>{habit.kind === 'positive' ? 'Build' : habit.kind === 'negative' ? 'Reduce' : 'Track'}</span></div><p>{habit.description || 'No description'}</p></div>
            <div className="manage-habit__target"><span>{habit.schedule.includes(selectedDate.getDay()) ? 'Recorded this day' : 'Not scheduled'}</span><strong>{habit.schedule.includes(selectedDate.getDay()) ? `${formatHabitValue(habit, selectedLog?.values[habit.id] ?? 0)} · goal ${habit.trackingType === 'check' ? 'done' : `${habit.target} ${habit.unit}`}` : '—'}</strong></div>
            <div className="manage-habit__streak"><Icon name="flame" /><span><strong>{getStreak(habit, logs, selectedDate, restDays)}</strong> day streak</span></div>
            <div className="manage-habit__actions">
              <button className="icon-button" onClick={() => onEdit(habit)} aria-label={`Edit ${habit.name}`} title="Edit"><Icon name="edit" /></button>
              <button className="icon-button" onClick={() => onToggleArchive(habit.id)} aria-label={habit.archived ? `Restore ${habit.name}` : `Archive ${habit.name}`} title={habit.archived ? 'Restore habit' : 'Archive habit'}><Icon name={habit.archived ? 'restore' : 'archive'} /></button>
              <button className="icon-button icon-button--danger" onClick={() => { if (window.confirm(`Delete “${habit.name}”? Your historical values will remain in daily logs.`)) onDelete(habit.id) }} aria-label={`Delete ${habit.name}`} title="Delete"><Icon name="trash" /></button>
            </div>
          </article>
        })}
      </section>

      {!filtered.length && <section className="empty-state card"><div>◌</div><h3>{filter === 'archived' ? 'No archived habits' : 'No habits here yet'}</h3><p>{filter === 'archived' ? 'Archive a habit to pause it while keeping all of its past progress.' : 'Create one that feels useful, not burdensome.'}</p>{filter !== 'archived' && <button className="button button--primary" onClick={onAdd}><Icon name="plus" /> Add your first habit</button>}</section>}
    </div>
  )
}
