import { useEffect, useState } from 'react'
import type { Habit } from '../types'
import { formatHabitValue, getHabitProgress, isHabitComplete } from '../lib/tracker'
import { Icon } from './Icon'
import { HabitIcon } from './HabitIcon'
import { HabitReorderControls } from './HabitReorderControls'
import type { HabitReorderBindings } from '../hooks/useHabitReorder'

interface HabitCardProps {
  habit: Habit
  value: number
  streak?: number
  onChange: (value: number) => void
  onEdit: () => void
  reorder?: HabitReorderBindings
}

function FreeNumberInput({ value, label, onCommit }: { value: number; label: string; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value))

  useEffect(() => setDraft(String(value)), [value])

  function commit() {
    const next = Number(draft)
    if (Number.isFinite(next) && next >= 0) {
      onCommit(next)
      setDraft(String(next))
    } else {
      setDraft(String(value))
    }
  }

  return <input type="number" min="0" step="any" inputMode="decimal" value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={commit} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} aria-label={label} />
}

function FreeNumberStepper({ value, label, unit, target, showQuickTarget, onCommit }: { value: number; label: string; unit: string; target: number; showQuickTarget?: boolean; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value))

  useEffect(() => setDraft(String(value)), [value])

  function commit() {
    const next = Number(draft)
    if (Number.isFinite(next) && next >= 0) {
      onCommit(next)
      setDraft(String(next))
    } else {
      setDraft(String(value))
    }
  }

  function adjust(delta: number) {
    const parsed = Number(draft)
    const base = Number.isFinite(parsed) && parsed >= 0 ? parsed : value
    const next = Math.max(0, Number((base + delta).toFixed(10)))
    setDraft(String(next))
    onCommit(next)
  }

  const parsedDraft = Number(draft)
  const canDecrease = Number.isFinite(parsedDraft) ? parsedDraft > 0 : value > 0

  return (
    <div className="duration-control">
      <div className="duration-control__header">
        <span>Amount for this day</span>
        {showQuickTarget && value < target && (
          <button type="button" className="quick-target-btn" onClick={() => onCommit(target)} title={`Set to goal (${target} ${unit})`}>
            <Icon name="zap" /> Hit goal
          </button>
        )}
      </div>
      <div className="counter-control">
        <button type="button" disabled={!canDecrease} onMouseDown={(event) => event.preventDefault()} onClick={() => adjust(-1)} aria-label={`Decrease ${label} by 1`}><Icon name="minus" /></button>
        <div className="counter-control__value">
          <input type="number" min="0" step="any" inputMode="decimal" value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={commit} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} aria-label={label} />
          <span>{unit} · Goal {target}</span>
        </div>
        <button type="button" className="counter-control__plus" onMouseDown={(event) => event.preventDefault()} onClick={() => adjust(1)} aria-label={`Increase ${label} by 1`}><Icon name="plus" /></button>
      </div>
    </div>
  )
}

export function HabitCard({ habit, value, streak = 0, onChange, onEdit, reorder }: HabitCardProps) {
  const progress = getHabitProgress(habit, value)
  const complete = isHabitComplete(habit, value)

  return (
    <article {...reorder?.itemProps} className={`habit-card sortable-habit ${complete ? 'habit-card--complete' : ''} ${reorder?.isDragging ? 'sortable-habit--dragging' : ''} ${reorder?.isDragOver ? 'sortable-habit--over' : ''}`} style={{ '--habit-color': habit.color } as React.CSSProperties}>
      <div className="habit-card__top">
        <div className="habit-icon"><HabitIcon value={habit.emoji} /></div>
        <div className="habit-card__tools">
          {streak > 0 && <span className="streak-badge" title={`${streak}-day streak`}><Icon name="flame" /> {streak}d</span>}
          {reorder && <HabitReorderControls habitName={habit.name} handleProps={reorder.handleProps} canMoveUp={reorder.canMoveUp} canMoveDown={reorder.canMoveDown} moveUp={reorder.moveUp} moveDown={reorder.moveDown} />}
          <button className="icon-button icon-button--small" onClick={onEdit} aria-label={`Edit ${habit.name}`}><Icon name="more" /></button>
        </div>
      </div>
      <div className="habit-card__title">
        <h3>{habit.name}</h3>
        <span className={`kind-pill kind-pill--${habit.kind}`}>{habit.kind === 'positive' ? 'Build' : habit.kind === 'negative' ? 'Reduce' : 'Track'}</span>
      </div>
      <p>{habit.description}</p>

      {habit.trackingType === 'check' ? (
        <button className={`check-control ${complete ? 'check-control--done' : ''}`} onClick={() => onChange(complete ? 0 : 1)}>
          <span><Icon name="check" /></span>{complete ? 'Completed' : 'Mark as done'}
        </button>
      ) : (
        <FreeNumberStepper value={value} onCommit={onChange} label={`${habit.name} amount`} unit={habit.unit} target={habit.target} showQuickTarget={habit.kind !== 'negative'} />
      )}

      {habit.trackingType === 'count' && Number.isInteger(habit.target) && habit.target > 1 && habit.target <= 10 ? (
        <div className="dot-progress" aria-label={formatHabitValue(habit, value)}>
          {Array.from({ length: habit.target }, (_, index) => <button key={index} onClick={() => onChange(index + 1 === value ? index : index + 1)} className={index < value ? 'active' : ''} aria-label={`Set ${habit.name} to ${index + 1}`} />)}
        </div>
      ) : (
        <div className="bar-progress"><span style={{ width: `${progress * 100}%` }} /></div>
      )}

    </article>
  )
}

export function CompactHabitRow({ habit, value, onChange }: Pick<HabitCardProps, 'habit' | 'value' | 'onChange'>) {
  return (
    <div className="compact-habit" style={{ '--habit-color': habit.color } as React.CSSProperties}>
      <div className="habit-icon habit-icon--small"><HabitIcon value={habit.emoji} /></div>
      <div className="compact-habit__body"><strong>{habit.name}</strong><span>{formatHabitValue(habit, value)} · target {habit.target} {habit.unit}</span></div>
      {habit.trackingType !== 'check' ? <FreeNumberInput value={value} onCommit={onChange} label={`${habit.name} amount`} /> : <button className={`round-action ${isHabitComplete(habit, value) ? 'active' : ''}`} onClick={() => onChange(isHabitComplete(habit, value) ? 0 : 1)}><Icon name="check" /></button>}
    </div>
  )
}
