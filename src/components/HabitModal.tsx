import { useEffect, useState, type FormEvent } from 'react'
import type { Habit, HabitKind, TrackingType } from '../types'
import { makeId } from '../lib/tracker'
import { Icon } from './Icon'

interface HabitModalProps {
  habit?: Habit | null
  onClose: () => void
  onSave: (habit: Habit) => void
}

const COLORS = ['#2f7767', '#d48b52', '#7773a8', '#4d91b8', '#bd665f', '#c09a38', '#657b4b', '#9b6588']
const EMOJIS = ['✓', '◎', '✦', '◒', '◇', '↑', '↓', '◉', '✎', '♧', '☼', '∞']
const DAYS = [
  { label: 'M', value: 1 }, { label: 'T', value: 2 }, { label: 'W', value: 3 },
  { label: 'T', value: 4 }, { label: 'F', value: 5 }, { label: 'S', value: 6 },
  { label: 'S', value: 0 },
]

export function HabitModal({ habit, onClose, onSave }: HabitModalProps) {
  const [name, setName] = useState(habit?.name ?? '')
  const [description, setDescription] = useState(habit?.description ?? '')
  const [emoji, setEmoji] = useState(habit?.emoji ?? '✓')
  const [color, setColor] = useState(habit?.color ?? COLORS[0])
  const [kind, setKind] = useState<HabitKind>(habit?.kind ?? 'positive')
  const [trackingType, setTrackingType] = useState<TrackingType>(habit?.trackingType ?? 'check')
  const [target, setTarget] = useState(String(habit?.target ?? 1))
  const [unit, setUnit] = useState(habit?.unit ?? 'times')
  const [schedule, setSchedule] = useState(habit?.schedule ?? [0, 1, 2, 3, 4, 5, 6])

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
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="habit-modal-title">
        <header className="modal__header">
          <div><span className="eyebrow">YOUR RHYTHM</span><h2 id="habit-modal-title">{habit ? 'Edit habit' : 'Create a habit'}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </header>
        <form onSubmit={submit}>
          <div className="form-row form-row--identity">
            <label className="emoji-preview" style={{ '--habit-color': color } as React.CSSProperties}>
              <span>{emoji}</span>
              <select value={emoji} onChange={(event) => setEmoji(event.target.value)} aria-label="Habit icon">
                {EMOJIS.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="field field--grow"><span>Name</span><input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Focus sessions" required /></label>
          </div>

          <label className="field"><span>Why does this matter? <em>Optional</em></span><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="A gentle reminder for your future self" /></label>

          <fieldset className="field"><legend>Type</legend><div className="segmented">
            {(['positive', 'negative', 'neutral'] as HabitKind[]).map((item) => <button type="button" key={item} className={kind === item ? 'active' : ''} onClick={() => setKind(item)}>{item === 'positive' ? 'Good' : item === 'negative' ? 'Reduce' : 'Neutral'}</button>)}
          </div></fieldset>

          <fieldset className="field"><legend>How will you track it?</legend><div className="tracking-options">
            {([
              ['check', '✓', 'Check off', 'Done or not'],
              ['count', '#', 'Count', 'Times per day'],
              ['duration', '◷', 'Duration', 'Hours or minutes'],
            ] as [TrackingType, string, string, string][]).map(([value, icon, label, hint]) => (
              <button type="button" key={value} className={trackingType === value ? 'active' : ''} onClick={() => changeTracking(value)}><b>{icon}</b><span>{label}<small>{hint}</small></span></button>
            ))}
          </div></fieldset>

          {trackingType !== 'check' && <div className="form-row">
            <label className="field"><span>{kind === 'negative' ? 'Stay at or below' : 'Daily target'}</span><input type="number" min={kind === 'negative' ? 0 : .1} step="any" inputMode="decimal" value={target} onChange={(event) => setTarget(event.target.value)} /></label>
            <label className="field field--grow"><span>Unit</span><input value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="hours, glasses, pages…" /></label>
          </div>}

          <fieldset className="field"><legend>Repeat on</legend><div className="day-picker">
            {DAYS.map((day) => <button type="button" key={day.value} className={schedule.includes(day.value) ? 'active' : ''} onClick={() => setSchedule((current) => current.includes(day.value) ? current.filter((item) => item !== day.value) : [...current, day.value])}>{day.label}</button>)}
          </div></fieldset>

          <fieldset className="field"><legend>Color</legend><div className="color-picker">
            {COLORS.map((item) => <button type="button" key={item} className={color === item ? 'active' : ''} style={{ background: item }} onClick={() => setColor(item)} aria-label={`Use color ${item}`} />)}
            <label className="color-wheel"><input type="color" value={color} onInput={(event) => setColor(event.currentTarget.value)} aria-label="Choose any habit color" /><span>Any color</span></label>
          </div></fieldset>

          <footer className="modal__footer"><button type="button" className="button button--ghost" onClick={onClose}>Cancel</button><button className="button button--primary">{habit ? 'Save changes' : 'Create habit'}</button></footer>
        </form>
      </section>
    </div>
  )
}
