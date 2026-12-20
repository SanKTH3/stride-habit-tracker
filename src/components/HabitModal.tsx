import { useEffect, useState, type FormEvent } from 'react'
import type { Habit, HabitKind, TrackingType } from '../types'
import { makeId } from '../lib/tracker'
import { Icon, type IconName } from './Icon'

interface HabitModalProps {
  habit?: Habit | null
  onClose: () => void
  onSave: (habit: Habit) => void
}

const COLORS = ['#5fb3a1', '#2f7767', '#4d91b8', '#7773a8', '#d48b52', '#bd665f', '#c09a38', '#9b6588']

const HABIT_ICONS: { symbol: string; label: string }[] = [
  { symbol: '🎯', label: 'Focus & goals' },
  { symbol: '📚', label: 'Study & reading' },
  { symbol: '⏱️', label: 'Deep work' },
  { symbol: '💪', label: 'Workout' },
  { symbol: '🏃', label: 'Run & walk' },
  { symbol: '💧', label: 'Hydration' },
  { symbol: '😴', label: 'Sleep' },
  { symbol: '🧘', label: 'Mindfulness' },
  { symbol: '✍️', label: 'Writing & notes' },
  { symbol: '🧠', label: 'Learning' },
  { symbol: '🍎', label: 'Nutrition' },
  { symbol: '📵', label: 'Less screen time' },
  { symbol: '☀️', label: 'Morning routine' },
  { symbol: '🌿', label: 'Outdoors' },
  { symbol: '💰', label: 'Finance' },
  { symbol: '✅', label: 'General check-in' },
]

const DAYS = [
  { label: 'Mon', short: 'M', value: 1 },
  { label: 'Tue', short: 'T', value: 2 },
  { label: 'Wed', short: 'W', value: 3 },
  { label: 'Thu', short: 'T', value: 4 },
  { label: 'Fri', short: 'F', value: 5 },
  { label: 'Sat', short: 'S', value: 6 },
  { label: 'Sun', short: 'S', value: 0 },
]

const TRACKING_OPTIONS: { value: TrackingType; icon: IconName; label: string; hint: string }[] = [
  { value: 'check', icon: 'check', label: 'Check off', hint: 'Done or not' },
  { value: 'count', icon: 'target', label: 'Count', hint: 'Times per day' },
  { value: 'duration', icon: 'clock', label: 'Duration', hint: 'Hours or mins' },
]

export function HabitModal({ habit, onClose, onSave }: HabitModalProps) {
  const [name, setName] = useState(habit?.name ?? '')
  const [description, setDescription] = useState(habit?.description ?? '')
  const [emoji, setEmoji] = useState(habit?.emoji ?? '🎯')
  const [color, setColor] = useState(habit?.color ?? COLORS[0])
  const [kind, setKind] = useState<HabitKind>(habit?.kind ?? 'positive')
  const [trackingType, setTrackingType] = useState<TrackingType>(habit?.trackingType ?? 'check')
  const [target, setTarget] = useState(String(habit?.target ?? 1))
  const [unit, setUnit] = useState(habit?.unit ?? 'times')
  const [schedule, setSchedule] = useState(habit?.schedule ?? [0, 1, 2, 3, 4, 5, 6])
  const [iconPickerOpen, setIconPickerOpen] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function changeTracking(next: TrackingType) {
    setTrackingType(next)
    if (next === 'check') { setTarget('1'); setUnit('done') }
    if (next === 'count' && trackingType === 'check') { setTarget('5'); setUnit('times') }
    if (next === 'duration') { setTarget('1'); setUnit('hours') }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const targetValue = Number(target)
    if (!name.trim() || schedule.length === 0 || !Number.isFinite(targetValue)) return
    onSave({
      id: habit?.id ?? makeId(),
      name: name.trim(),
      description: description.trim(),
      emoji,
      color,
      kind,
      trackingType,
      target: kind === 'negative' ? Math.max(0, targetValue) : Math.max(.1, targetValue),
      unit: trackingType === 'check' ? 'done' : unit.trim() || (trackingType === 'duration' ? 'hours' : 'times'),
      schedule: [...schedule].sort((a, b) => a - b),
      createdAt: habit?.createdAt ?? new Date().toISOString(),
      ...(habit?.order === undefined ? {} : { order: habit.order }),
      ...(habit?.archived === undefined ? {} : { archived: habit.archived }),
    })
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal habit-modal" role="dialog" aria-modal="true" aria-labelledby="habit-modal-title">
        <header className="modal__header">
          <div>
            <span className="eyebrow">YOUR RHYTHM</span>
            <h2 id="habit-modal-title">{habit ? 'Edit habit' : 'Create a habit'}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </header>

        <form onSubmit={submit}>
          <div className="habit-identity">
            <div className="habit-identity__icon-col">
              <span className="field-label">Icon</span>
              <button
                type="button"
                className={`emoji-preview ${iconPickerOpen ? 'emoji-preview--open' : ''}`}
                style={{ '--habit-color': color } as React.CSSProperties}
                onClick={() => setIconPickerOpen((open) => !open)}
                aria-expanded={iconPickerOpen}
                aria-label="Choose habit icon"
                title="Change icon"
              >
                <span>{emoji}</span>
              </button>
            </div>
            <label className="field field--grow habit-identity__name">
              <span>Name</span>
              <input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Focus sessions" required />
            </label>
          </div>

          {iconPickerOpen && (
            <div className="icon-picker-grid" role="listbox" aria-label="Habit icons">
              {HABIT_ICONS.map((item) => (
                <button
                  key={item.symbol}
                  type="button"
                  role="option"
                  aria-selected={emoji === item.symbol}
                  className={`icon-picker-btn ${emoji === item.symbol ? 'icon-picker-btn--active' : ''}`}
                  style={{ '--habit-color': color } as React.CSSProperties}
                  onClick={() => { setEmoji(item.symbol); setIconPickerOpen(false) }}
                  title={item.label}
                >
                  {item.symbol}
                </button>
              ))}
            </div>
          )}

          <label className="field">
            <span>Why does this matter? <em>Optional</em></span>
            <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="A gentle reminder for your future self" />
          </label>

          <fieldset className="field">
            <legend>Type</legend>
            <div className="segmented">
              {(['positive', 'negative', 'neutral'] as HabitKind[]).map((item) => (
                <button type="button" key={item} className={kind === item ? 'active' : ''} onClick={() => setKind(item)}>
                  {item === 'positive' ? 'Build' : item === 'negative' ? 'Reduce' : 'Track'}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="field">
            <legend>How will you track it?</legend>
            <div className="tracking-options">
              {TRACKING_OPTIONS.map((opt) => (
                <button type="button" key={opt.value} className={trackingType === opt.value ? 'active' : ''} onClick={() => changeTracking(opt.value)}>
                  <b><Icon name={opt.icon} /></b>
                  <span>{opt.label}<small>{opt.hint}</small></span>
                </button>
              ))}
            </div>
          </fieldset>

          {trackingType !== 'check' && (
            <div className="form-row">
              <label className="field">
                <span>{kind === 'negative' ? 'Stay at or below' : 'Daily target'}</span>
                <input type="number" min={kind === 'negative' ? 0 : .1} step="any" inputMode="decimal" value={target} onChange={(event) => setTarget(event.target.value)} />
              </label>
              <label className="field field--grow">
                <span>Unit</span>
                <input value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="hours, glasses, pages…" />
              </label>
            </div>
          )}

          <fieldset className="field">
            <legend>Repeat on</legend>
            <div className="day-picker">
              {DAYS.map((day) => (
                <button
                  type="button"
                  key={day.value}
                  className={schedule.includes(day.value) ? 'active' : ''}
                  onClick={() => setSchedule((current) => current.includes(day.value) ? current.filter((item) => item !== day.value) : [...current, day.value])}
                  title={day.label}
                >
                  {day.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="field">
            <legend>Color</legend>
            <div className="color-picker">
              {COLORS.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={color.toLowerCase() === item.toLowerCase() ? 'active' : ''}
                  style={{ background: item }}
                  onClick={() => setColor(item)}
                  aria-label={`Use color ${item}`}
                />
              ))}
              <label className="color-wheel">
                <input type="color" value={color} onChange={(event) => setColor(event.currentTarget.value)} aria-label="Choose any habit color" />
                <span>Custom</span>
              </label>
            </div>
          </fieldset>

          <footer className="modal__footer">
            <button type="button" className="button button--ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="button button--primary" disabled={!name.trim() || schedule.length === 0}>
              {habit ? 'Save changes' : 'Create habit'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}
