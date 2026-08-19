import type { Deadline } from '../types'
import { formatDeadlineDate, formatTimeRemaining, isDeadlineOverdue } from '../lib/deadlines'
import { Icon } from './Icon'

export function DeadlinePreview({ deadlines, onOpen, onToggle }: { deadlines: Deadline[]; onOpen: () => void; onToggle: (deadline: Deadline) => void }) {
  const upcoming = deadlines.filter((item) => !item.completed).sort((a, b) => a.dueAt.localeCompare(b.dueAt)).slice(0, 3)
  return (
    <section className="deadline-preview card">
      <header><div><span className="eyebrow">UP NEXT</span><h2>Deadlines</h2></div><button className="button button--ghost button--small" onClick={onOpen}>View all <Icon name="chevron-right" /></button></header>
      {upcoming.length ? <div className="deadline-preview__list">{upcoming.map((deadline) => <div key={deadline.id} className={`deadline-preview__item ${isDeadlineOverdue(deadline) ? 'overdue' : ''}`}>
        <button className="deadline-preview__open" onClick={onOpen}><span className="deadline-preview__icon"><Icon name="deadline" /></span><span><strong>{deadline.title}</strong><small>{formatDeadlineDate(deadline.dueAt)}</small></span><b>{formatTimeRemaining(deadline.dueAt)}</b></button><button className="deadline-preview__check" aria-label={`Complete ${deadline.title}`} onClick={() => onToggle({ ...deadline, completed: true })}><Icon name="check" /></button>
      </div>)}</div> : <button className="deadline-preview__empty" onClick={onOpen}><Icon name="plus" /><span><strong>No upcoming deadlines</strong><small>Add one so important dates stay visible here.</small></span></button>}
    </section>
  )
}
