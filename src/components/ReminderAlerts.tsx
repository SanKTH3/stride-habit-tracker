import { useEffect, useMemo, useRef, useState } from 'react'
import type { Deadline } from '../types'
import { formatTimeRemaining, isReminderDue } from '../lib/deadlines'
import { Icon } from './Icon'

export function ReminderAlerts({ deadlines, onOpen }: { deadlines: Deadline[]; onOpen: () => void }) {
  const [now, setNow] = useState(new Date())
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set())
  const browserNotified = useRef(new Set<string>())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const ready = useMemo(() => deadlines.filter((deadline) => isReminderDue(deadline, now)), [deadlines, now])

  useEffect(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return
    ready.filter((deadline) => deadline.channels.includes('browser')).forEach((deadline) => {
      const notificationKey = `${deadline.id}-${deadline.dueAt}-${deadline.reminderMinutes}`
      if (browserNotified.current.has(notificationKey)) return
      try {
        new Notification(deadline.title, { body: `${formatTimeRemaining(deadline.dueAt, now)} · ${deadline.description || 'Deadline reminder'}`, tag: deadline.id })
        browserNotified.current.add(notificationKey)
      } catch {
        // Some embedded browsers grant permission but block the constructor.
      }
    })
  }, [ready, now])

  const visible = ready.filter((deadline) => deadline.channels.includes('inApp') && !dismissed.has(deadline.id)).slice(0, 3)
  if (!visible.length) return null

  return <aside className="reminder-alerts" aria-label="Deadline reminders">{visible.map((deadline) => <article key={deadline.id} className="reminder-alert card"><span><Icon name="bell" /></span><button className="reminder-alert__body" onClick={onOpen}><small>DEADLINE REMINDER</small><strong>{deadline.title}</strong><b>{formatTimeRemaining(deadline.dueAt, now)}</b></button><button className="icon-button icon-button--small" onClick={() => setDismissed((current) => new Set(current).add(deadline.id))} aria-label={`Dismiss ${deadline.title} reminder`}><Icon name="close" /></button></article>)}</aside>
}
