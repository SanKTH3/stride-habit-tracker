import { useEffect, useState, type FormEvent } from 'react'
import type { Deadline, DeadlineCategory, DeadlineSubtask, ReminderChannel, Subject } from '../types'
import { toLocalDateTimeValue } from '../lib/deadlines'
import { makeId } from '../lib/tracker'
import { Icon } from './Icon'

interface DeadlineModalProps {
  deadline?: Deadline | null
  subjects?: Subject[]
  onClose: () => void
  onSave: (deadline: Deadline) => void
}

type ReminderUnit = 'minutes' | 'hours' | 'days' | 'weeks'
const UNIT_MINUTES: Record<ReminderUnit, number> = { minutes: 1, hours: 60, days: 1_440, weeks: 10_080 }
const CATEGORIES: { value: DeadlineCategory; label: string }[] = [
  { value: 'exam', label: 'Exam' },
  { value: 'assignment', label: 'Assignment' },
  { value: 'lab', label: 'Lab' },
  { value: 'project', label: 'Project' },
  { value: 'reading', label: 'Reading' },
  { value: 'other', label: 'Other' },
]

function reminderParts(minutes?: number): [string, ReminderUnit] {
  const value = minutes ?? 60
  if (value % 10_080 === 0) return [String(value / 10_080), 'weeks']
  if (value % 1_440 === 0) return [String(value / 1_440), 'days']
  if (value % 60 === 0) return [String(value / 60), 'hours']
  return [String(value), 'minutes']
}

export function DeadlineModal({ deadline, subjects = [], onClose, onSave }: DeadlineModalProps) {
  const [title, setTitle] = useState(deadline?.title ?? '')
  const [description, setDescription] = useState(deadline?.description ?? '')
  const [dueAt, setDueAt] = useState(toLocalDateTimeValue(deadline?.dueAt))
  const [reminderAmount, initialUnit] = reminderParts(deadline?.reminderMinutes)
  const [lead, setLead] = useState(reminderAmount)
  const [unit, setUnit] = useState<ReminderUnit>(initialUnit)
  const [channels, setChannels] = useState<ReminderChannel[]>(deadline?.channels ?? ['inApp'])
  const [category, setCategory] = useState<DeadlineCategory>(deadline?.category ?? 'assignment')
  const [subjectId, setSubjectId] = useState(deadline?.subjectId ?? '')
  const [weight, setWeight] = useState(deadline?.weight ? String(deadline.weight) : '')
  const [subtasks, setSubtasks] = useState<DeadlineSubtask[]>(deadline?.subtasks ?? [])
  const [newSubtask, setNewSubtask] = useState('')
  const [notificationMessage, setNotificationMessage] = useState('')

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function toggleChannel(channel: ReminderChannel) {
    setChannels((current) => current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel])
  }

  async function toggleBrowserNotifications() {
    if (channels.includes('browser')) { toggleChannel('browser'); return }
    if (!('Notification' in window)) { setNotificationMessage('Browser notifications are not supported here.'); return }
    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
    if (permission === 'granted') { toggleChannel('browser'); setNotificationMessage('Browser notifications enabled.') }
    else setNotificationMessage('Notification permission was not granted.')
  }

  function addSubtask() {
    if (!newSubtask.trim()) return
    setSubtasks((current) => [...current, { id: makeId('step'), title: newSubtask.trim(), completed: false }])
    setNewSubtask('')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const leadValue = Number(lead)
    const parsedDueAt = new Date(dueAt)
    if (!title.trim() || !Number.isFinite(leadValue) || leadValue < 0 || Number.isNaN(parsedDueAt.getTime())) return
    const parsedWeight = Number(weight)
    onSave({
      id: deadline?.id ?? `deadline-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      title: title.trim(),
      description: description.trim(),
      dueAt: parsedDueAt.toISOString(),
      reminderMinutes: leadValue * UNIT_MINUTES[unit],
      channels: channels.length ? channels : ['inApp'],
      completed: deadline?.completed ?? false,
      createdAt: deadline?.createdAt ?? new Date().toISOString(),
      category,
      ...(subjectId ? { subjectId } : {}),
      ...(Number.isFinite(parsedWeight) && parsedWeight > 0 && parsedWeight <= 100 ? { weight: parsedWeight } : {}),
      ...(subtasks.length ? { subtasks } : {}),
    })
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal deadline-modal" role="dialog" aria-modal="true" aria-labelledby="deadline-modal-title">
        <header className="modal__header"><div><span className="eyebrow">PLAN AHEAD</span><h2 id="deadline-modal-title">{deadline ? 'Edit deadline' : 'New deadline'}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button></header>
        <form onSubmit={submit}>
          <label className="field"><span>Title</span><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Algorithms Midterm Exam" required /></label>

          <div className="form-row">
            <label className="field">
              <span>Type</span>
              <select value={category} onChange={(e) => setCategory(e.target.value as DeadlineCategory)}>
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
            <label className="field field--grow">
              <span>Course <em>Optional</em></span>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                <option value="">No course</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.code ? `${s.code} · ${s.name}` : s.name}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Weight %</span>
              <input type="number" min="1" max="100" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="25" />
            </label>
          </div>

          <label className="field"><span>Instructions or description <em>Optional</em></span><textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Add syllabus coverage, requirements, or next steps…" rows={3} /></label>

          <fieldset className="field">
            <legend>Prep steps <em>Optional</em></legend>
            <div className="subtask-editor">
              <div className="subtask-editor__input">
                <input
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  placeholder="e.g. Review Ch. 1–3, Practice past paper…"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSubtask() } }}
                />
                <button type="button" className="button button--soft button--small" onClick={addSubtask}>Add step</button>
              </div>
              {subtasks.length > 0 && (
                <div className="subtask-editor__list">
                  {subtasks.map((st) => (
                    <div key={st.id} className="subtask-editor__item">
                      <span>{st.title}</span>
                      <button type="button" className="icon-button icon-button--small" onClick={() => setSubtasks((cur) => cur.filter((x) => x.id !== st.id))} aria-label={`Remove ${st.title}`}>
                        <Icon name="close" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </fieldset>

          <label className="field"><span>Deadline date and time</span><input type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} required /></label>
          <fieldset className="field"><legend>Remind me</legend><div className="reminder-input"><input type="number" min="0" step="any" value={lead} onChange={(event) => setLead(event.target.value)} aria-label="Reminder amount" /><select value={unit} onChange={(event) => setUnit(event.target.value as ReminderUnit)} aria-label="Reminder unit"><option value="minutes">minutes before</option><option value="hours">hours before</option><option value="days">days before</option><option value="weeks">weeks before</option></select></div></fieldset>
          <fieldset className="field"><legend>Notification channels</legend><div className="channel-options">
            <button type="button" className={channels.includes('inApp') ? 'active' : ''} onClick={() => toggleChannel('inApp')}><Icon name="bell" /><span><strong>On the page</strong><small>Show an alert inside Stride.</small></span><i /></button>
            <button type="button" className={channels.includes('browser') ? 'active' : ''} onClick={() => void toggleBrowserNotifications()}><Icon name="cloud" /><span><strong>Browser notification</strong><small>Works while Stride is open.</small></span><i /></button>
            <button type="button" className="channel-option--disabled" disabled><Icon name="mail" /><span><strong>Email</strong><small>Needs a server email provider.</small></span><i /></button>
          </div>{notificationMessage && <small className="field-message">{notificationMessage}</small>}</fieldset>
          <footer className="modal__footer"><button type="button" className="button button--ghost" onClick={onClose}>Cancel</button><button className="button button--primary">{deadline ? 'Save changes' : 'Add deadline'}</button></footer>
        </form>
      </section>
    </div>
  )
}
