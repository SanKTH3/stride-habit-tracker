import { useEffect, useMemo, useState } from 'react'
import type { Deadline, DeadlineCategory, Subject } from '../types'
import { formatDeadlineDate, formatTimeRemaining, isDeadlineOverdue, reminderLabel } from '../lib/deadlines'
import { DeadlineModal } from '../components/DeadlineModal'
import { Icon } from '../components/Icon'

interface DeadlinesPageProps {
  deadlines: Deadline[]
  subjects: Subject[]
  onSave: (deadline: Deadline) => void
  onDelete: (deadlineId: string) => void
  onOpenMenu: () => void
}

export function DeadlinesPage({ deadlines, subjects, onSave, onDelete, onOpenMenu }: DeadlinesPageProps) {
  const [filter, setFilter] = useState<'upcoming' | 'completed'>('upcoming')
  const [categoryFilter, setCategoryFilter] = useState<'all' | DeadlineCategory>('all')
  const [subjectFilter, setSubjectFilter] = useState<string>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Deadline | null>(null)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects])

  const visible = useMemo(() => deadlines.filter((deadline) => {
    if (filter === 'completed' ? !deadline.completed : deadline.completed) return false
    if (categoryFilter !== 'all' && deadline.category !== categoryFilter) return false
    if (subjectFilter !== 'all' && deadline.subjectId !== subjectFilter) return false
    return true
  }), [deadlines, filter, categoryFilter, subjectFilter])

  const overdue = deadlines.filter((deadline) => isDeadlineOverdue(deadline, now)).length
  const dueSoon = deadlines.filter((deadline) => !deadline.completed && new Date(deadline.dueAt).getTime() >= now.getTime() && new Date(deadline.dueAt).getTime() <= now.getTime() + 7 * 86_400_000).length

  function openNew() { setEditing(null); setModalOpen(true) }
  function openEdit(deadline: Deadline) { setEditing(deadline); setModalOpen(true) }

  function toggleSubtask(deadline: Deadline, subtaskId: string) {
    const updated = (deadline.subtasks ?? []).map((st) => (st.id === subtaskId ? { ...st, completed: !st.completed } : st))
    onSave({ ...deadline, subtasks: updated })
  }

  return (
    <div className="page">
      <header className="page-header page-header--action">
        <div className="page-header__title"><button className="icon-button mobile-menu" onClick={onOpenMenu} aria-label="Open navigation"><Icon name="menu" /></button><div><span className="eyebrow">WHAT’S AHEAD</span><h1>Deadlines</h1><p>Track exams, assignments, prep checklists, and reminders in one clear place.</p></div></div>
        <button className="button button--primary" onClick={openNew}><Icon name="plus" /> Add deadline</button>
      </header>

      <section className="deadline-summary">
        <article className="metric-card"><span className="metric-card__icon"><Icon name="deadline" /></span><div><strong>{deadlines.filter((item) => !item.completed).length}</strong><span>active deadlines</span></div></article>
        <article className="metric-card"><span className="metric-card__icon metric-card__icon--warm"><Icon name="bell" /></span><div><strong>{dueSoon}</strong><span>due in 7 days</span></div></article>
        <article className="metric-card"><span className="metric-card__icon metric-card__icon--danger"><Icon name="info" /></span><div><strong>{overdue}</strong><span>overdue</span></div></article>
      </section>

      <div className="toolbar toolbar--wrap">
        <div className="filter-tabs">
          <button className={filter === 'upcoming' ? 'active' : ''} onClick={() => setFilter('upcoming')}>Upcoming</button>
          <button className={filter === 'completed' ? 'active' : ''} onClick={() => setFilter('completed')}>Completed</button>
        </div>
        <div className="deadline-filters">
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'all' | DeadlineCategory)} aria-label="Filter by type">
            <option value="all">All types</option>
            <option value="exam">Exam</option>
            <option value="assignment">Assignment</option>
            <option value="lab">Lab</option>
            <option value="project">Project</option>
            <option value="reading">Reading</option>
            <option value="other">Other</option>
          </select>
          {subjects.length > 0 && (
            <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} aria-label="Filter by course">
              <option value="all">All courses</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code || s.name}</option>)}
            </select>
          )}
          <span>{visible.length} {visible.length === 1 ? 'deadline' : 'deadlines'}</span>
        </div>
      </div>

      {visible.length ? <section className="deadline-list">{visible.map((deadline) => {
        const overdueItem = isDeadlineOverdue(deadline, now)
        const subject = deadline.subjectId ? subjectMap.get(deadline.subjectId) : undefined
        const subtasks = deadline.subtasks ?? []
        return <article key={deadline.id} className={`deadline-card card ${overdueItem ? 'deadline-card--overdue' : ''} ${deadline.completed ? 'deadline-card--completed' : ''}`}>
          <button className={`deadline-check ${deadline.completed ? 'active' : ''}`} onClick={() => onSave({ ...deadline, completed: !deadline.completed })} aria-label={deadline.completed ? `Reopen ${deadline.title}` : `Complete ${deadline.title}`}><Icon name="check" /></button>
          <div className="deadline-card__body">
            {(deadline.category || subject || deadline.weight) && (
              <div className="radar-item__badges">
                {deadline.category && <span className={`category-pill category-pill--${deadline.category}`}>{deadline.category}</span>}
                {subject && <span className="subject-pill" style={{ '--course-color': subject.color } as React.CSSProperties}>{subject.code || subject.name}</span>}
                {deadline.weight && <span className="weight-pill">{deadline.weight}% of grade</span>}
              </div>
            )}
            <div className="deadline-card__title"><h2>{deadline.title}</h2><span className={overdueItem ? 'deadline-status deadline-status--overdue' : 'deadline-status'}>{formatTimeRemaining(deadline.dueAt, now)}</span></div>
            {deadline.description && <p>{deadline.description}</p>}
            {subtasks.length > 0 && (
              <div className="deadline-subtasks">
                {subtasks.map((st) => (
                  <label key={st.id} className={`deadline-subtask ${st.completed ? 'deadline-subtask--done' : ''}`}>
                    <input type="checkbox" checked={st.completed} onChange={() => toggleSubtask(deadline, st.id)} />
                    <span>{st.title}</span>
                  </label>
                ))}
              </div>
            )}
            <div className="deadline-card__meta"><span><Icon name="calendar" /> {formatDeadlineDate(deadline.dueAt)}</span><span><Icon name="bell" /> {reminderLabel(deadline.reminderMinutes)}</span><span>{deadline.channels.includes('inApp') ? 'In-app' : ''}{deadline.channels.includes('inApp') && deadline.channels.includes('browser') ? ' + ' : ''}{deadline.channels.includes('browser') ? 'Browser' : ''}</span></div>
          </div>
          <div className="deadline-card__actions"><button className="icon-button" onClick={() => openEdit(deadline)} aria-label={`Edit ${deadline.title}`}><Icon name="edit" /></button><button className="icon-button icon-button--danger" onClick={() => window.confirm(`Delete “${deadline.title}”?`) && onDelete(deadline.id)} aria-label={`Delete ${deadline.title}`}><Icon name="trash" /></button></div>
        </article>
      })}</section> : <section className="empty-state card"><div>◷</div><h3>{filter === 'completed' ? 'Nothing completed yet' : 'No upcoming deadlines'}</h3><p>{filter === 'completed' ? 'Completed deadlines will stay available here.' : 'Add an exam or assignment and break it down into prep steps.'}</p>{filter === 'upcoming' && <button className="button button--primary" onClick={openNew}><Icon name="plus" /> Add a deadline</button>}</section>}

      {modalOpen && <DeadlineModal deadline={editing} subjects={subjects} onClose={() => setModalOpen(false)} onSave={(deadline) => { onSave(deadline); setModalOpen(false) }} />}
    </div>
  )
}
