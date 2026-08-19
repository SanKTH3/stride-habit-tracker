import { useMemo, useState } from 'react'
import type { Deadline } from '../types'
import { formatDeadlineDate, formatTimeRemaining, isDeadlineOverdue, reminderLabel } from '../lib/deadlines'
import { DeadlineModal } from '../components/DeadlineModal'
import { Icon } from '../components/Icon'

interface DeadlinesPageProps {
  deadlines: Deadline[]
  onSave: (deadline: Deadline) => void
  onDelete: (deadlineId: string) => void
  onOpenMenu: () => void
}

export function DeadlinesPage({ deadlines, onSave, onDelete, onOpenMenu }: DeadlinesPageProps) {
  const [filter, setFilter] = useState<'upcoming' | 'completed'>('upcoming')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Deadline | null>(null)
  const now = new Date()
  const visible = useMemo(() => deadlines.filter((deadline) => filter === 'completed' ? deadline.completed : !deadline.completed), [deadlines, filter])
  const overdue = deadlines.filter((deadline) => isDeadlineOverdue(deadline, now)).length
  const dueSoon = deadlines.filter((deadline) => !deadline.completed && new Date(deadline.dueAt).getTime() >= now.getTime() && new Date(deadline.dueAt).getTime() <= now.getTime() + 7 * 86_400_000).length

  function openNew() { setEditing(null); setModalOpen(true) }
  function openEdit(deadline: Deadline) { setEditing(deadline); setModalOpen(true) }

  return (
    <div className="page">
      <header className="page-header page-header--action">
        <div className="page-header__title"><button className="icon-button mobile-menu" onClick={onOpenMenu} aria-label="Open navigation"><Icon name="menu" /></button><div><span className="eyebrow">WHAT’S AHEAD</span><h1>Deadlines</h1><p>Keep important dates, instructions, and reminders in one clear place.</p></div></div>
        <button className="button button--primary" onClick={openNew}><Icon name="plus" /> Add deadline</button>
      </header>

      <section className="deadline-summary">
        <article className="metric-card"><span className="metric-card__icon"><Icon name="deadline" /></span><div><strong>{deadlines.filter((item) => !item.completed).length}</strong><span>active deadlines</span></div></article>
        <article className="metric-card"><span className="metric-card__icon metric-card__icon--warm"><Icon name="bell" /></span><div><strong>{dueSoon}</strong><span>due in 7 days</span></div></article>
        <article className="metric-card"><span className="metric-card__icon metric-card__icon--danger"><Icon name="info" /></span><div><strong>{overdue}</strong><span>overdue</span></div></article>
      </section>

      <div className="toolbar"><div className="filter-tabs"><button className={filter === 'upcoming' ? 'active' : ''} onClick={() => setFilter('upcoming')}>Upcoming</button><button className={filter === 'completed' ? 'active' : ''} onClick={() => setFilter('completed')}>Completed</button></div><span>{visible.length} {visible.length === 1 ? 'deadline' : 'deadlines'}</span></div>

      {visible.length ? <section className="deadline-list">{visible.map((deadline) => {
        const overdueItem = isDeadlineOverdue(deadline, now)
        return <article key={deadline.id} className={`deadline-card card ${overdueItem ? 'deadline-card--overdue' : ''} ${deadline.completed ? 'deadline-card--completed' : ''}`}>
          <button className={`deadline-check ${deadline.completed ? 'active' : ''}`} onClick={() => onSave({ ...deadline, completed: !deadline.completed })} aria-label={deadline.completed ? `Reopen ${deadline.title}` : `Complete ${deadline.title}`}><Icon name="check" /></button>
          <div className="deadline-card__body"><div className="deadline-card__title"><h2>{deadline.title}</h2><span className={overdueItem ? 'deadline-status deadline-status--overdue' : 'deadline-status'}>{formatTimeRemaining(deadline.dueAt, now)}</span></div>{deadline.description && <p>{deadline.description}</p>}<div className="deadline-card__meta"><span><Icon name="calendar" /> {formatDeadlineDate(deadline.dueAt)}</span><span><Icon name="bell" /> {reminderLabel(deadline.reminderMinutes)}</span><span>{deadline.channels.includes('inApp') ? 'In-app' : ''}{deadline.channels.includes('inApp') && deadline.channels.includes('browser') ? ' + ' : ''}{deadline.channels.includes('browser') ? 'Browser' : ''}</span></div></div>
          <div className="deadline-card__actions"><button className="icon-button" onClick={() => openEdit(deadline)} aria-label={`Edit ${deadline.title}`}><Icon name="edit" /></button><button className="icon-button icon-button--danger" onClick={() => window.confirm(`Delete “${deadline.title}”?`) && onDelete(deadline.id)} aria-label={`Delete ${deadline.title}`}><Icon name="trash" /></button></div>
        </article>
      })}</section> : <section className="empty-state card"><div>◷</div><h3>{filter === 'completed' ? 'Nothing completed yet' : 'No upcoming deadlines'}</h3><p>{filter === 'completed' ? 'Completed deadlines will stay available here.' : 'Add an important date and choose when you want to be reminded.'}</p>{filter === 'upcoming' && <button className="button button--primary" onClick={openNew}><Icon name="plus" /> Add a deadline</button>}</section>}

      {modalOpen && <DeadlineModal deadline={editing} onClose={() => setModalOpen(false)} onSave={(deadline) => { onSave(deadline); setModalOpen(false) }} />}
    </div>
  )
}
