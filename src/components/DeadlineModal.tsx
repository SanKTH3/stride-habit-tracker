import { useEffect, useState, type FormEvent } from 'react'
import type { Deadline, ReminderChannel } from '../types'
import { toLocalDateTimeValue } from '../lib/deadlines'
import { Icon } from './Icon'

interface DeadlineModalProps {
  deadline?: Deadline | null
  onClose: () => void
  onSave: (deadline: Deadline) => void
}

type ReminderUnit = 'minutes' | 'hours' | 'days' | 'weeks'
const UNIT_MINUTES: Record<ReminderUnit, number> = { minutes: 1, hours: 60, days: 1_440, weeks: 10_080 }

function reminderParts(minutes?: number): [string, ReminderUnit] {
  const value = minutes ?? 60
  if (value % 10_080 === 0) return [String(value / 10_080), 'weeks']
  if (value % 1_440 === 0) return [String(value / 1_440), 'days']
  if (value % 60 === 0) return [String(value / 60), 'hours']
  return [String(value), 'minutes']
}

export function DeadlineModal({ deadline, onClose, onSave }: DeadlineModalProps) {
  const [title, setTitle] = useState(deadline?.title ?? '')
  const [description, setDescription] = useState(deadline?.description ?? '')
  const [dueAt, setDueAt] = useState(toLocalDateTimeValue(deadline?.dueAt))
  const [reminderAmount, initialUnit] = reminderParts(deadline?.reminderMinutes)
  const [lead, setLead] = useState(reminderAmount)
  const [unit, setUnit] = useState<ReminderUnit>(initialUnit)
  const [channels, setChannels] = useState<ReminderChannel[]>(deadline?.channels ?? ['inApp'])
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

  function submit(event: FormEvent) {
    event.preventDefault()
    const leadValue = Number(lead)
    const parsedDueAt = new Date(dueAt)
    if (!title.trim() || !Number.isFinite(leadValue) || leadValue < 0 || Number.isNaN(parsedDueAt.getTime())) return
    onSave({
      id: deadline?.id ?? `deadline-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      title: title.trim(),
      description: description.trim(),
      dueAt: parsedDueAt.toISOString(),
      reminderMinutes: leadValue * UNIT_MINUTES[unit],
      channels: channels.length ? channels : ['inApp'],
      completed: deadline?.completed ?? false,
      createdAt: deadline?.createdAt ?? new Date().toISOString(),
    })
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal deadline-modal" role="dialog" aria-modal="true" aria-labelledby="deadline-modal-title">
        <header className="modal__header"><div><span className="eyebrow">PLAN AHEAD</span><h2 id="deadline-modal-title">{deadline ? 'Edit deadline' : 'New deadline'}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button></header>
        <form onSubmit={submit}>
          <label className="field"><span>Title</span><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Submit final project" required /></label>
          <label className="field"><span>Instructions or description <em>Optional</em></span><textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Add the requirements, next steps, or anything you need to remember…" rows={5} /></label>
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
