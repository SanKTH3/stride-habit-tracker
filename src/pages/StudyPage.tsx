import { useMemo, useState, type FormEvent } from 'react'
import type { Habit, StudySession, StudyTopic, Subject, TopicConfidence } from '../types'
import { formatShortDate, fromDateKey, toDateKey } from '../lib/date'
import { formatMinutesAsHours, getWeeklySubjectHours, isTopicDue } from '../lib/study'
import { makeId } from '../lib/tracker'
import { Icon } from '../components/Icon'

interface StudyPageProps {
  subjects: Subject[]
  topics: StudyTopic[]
  sessions: StudySession[]
  habits: Habit[]
  onSaveSubject: (subject: Subject) => void
  onDeleteSubject: (subjectId: string) => void
  onSaveTopic: (topic: StudyTopic) => void
  onReviewTopic: (topicId: string, confidence: TopicConfidence) => void
  onDeleteTopic: (topicId: string) => void
  onLogSession: (session: StudySession) => void
  onOpenMenu: () => void
}

const COURSE_COLORS = ['#4d91b8', '#d48b52', '#7773a8', '#2f7767', '#bd665f', '#c09a38', '#657b4b', '#9b6588']

export function StudyPage({
  subjects,
  topics,
  sessions,
  habits,
  onSaveSubject,
  onDeleteSubject,
  onSaveTopic,
  onReviewTopic,
  onDeleteTopic,
  onLogSession,
  onOpenMenu,
}: StudyPageProps) {
  const [courseName, setCourseName] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [courseGoal, setCourseGoal] = useState('4')
  const [courseColor, setCourseColor] = useState(COURSE_COLORS[0])
  const [addingCourse, setAddingCourse] = useState(false)

  const [topicFilter, setTopicFilter] = useState<'due' | 'all' | string>('due')
  const [topicTitle, setTopicTitle] = useState('')
  const [topicSubjectId, setTopicSubjectId] = useState(subjects[0]?.id ?? '')

  const [manualOpen, setManualOpen] = useState(false)
  const [manualSubjectId, setManualSubjectId] = useState(subjects[0]?.id ?? '')
  const [manualMinutes, setManualMinutes] = useState('45')
  const [manualIntention, setManualIntention] = useState('')
  const [manualHabitId, setManualHabitId] = useState(habits.find((h) => !h.archived && h.id === 'focused-study')?.id ?? '')

  const today = new Date()
  const weeklyHours = useMemo(() => getWeeklySubjectHours(sessions, subjects, today), [sessions, subjects])
  const totalWeeklyHours = useMemo(() => Number(Object.values(weeklyHours).reduce((sum, h) => sum + h, 0).toFixed(1)), [weeklyHours])
  const dueCount = useMemo(() => topics.filter((t) => isTopicDue(t, today)).length, [topics])
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects])

  const filteredTopics = useMemo(() => {
    if (topicFilter === 'due') return topics.filter((t) => isTopicDue(t, today))
    if (topicFilter === 'all') return topics
    return topics.filter((t) => t.subjectId === topicFilter)
  }, [topics, topicFilter])

  function handleAddCourse(event: FormEvent) {
    event.preventDefault()
    if (!courseName.trim()) return
    const id = makeId('subject')
    onSaveSubject({
      id,
      name: courseName.trim(),
      ...(courseCode.trim() ? { code: courseCode.trim().toUpperCase() } : {}),
      color: courseColor,
      weeklyGoalHours: Math.max(0.5, Number(courseGoal) || 3),
      createdAt: new Date().toISOString(),
    })
    if (!topicSubjectId) setTopicSubjectId(id)
    if (!manualSubjectId) setManualSubjectId(id)
    setCourseName('')
    setCourseCode('')
    setCourseGoal('4')
    setAddingCourse(false)
  }

  function handleAddTopic(event: FormEvent) {
    event.preventDefault()
    const targetSubject = topicSubjectId || subjects[0]?.id
    if (!topicTitle.trim() || !targetSubject) return
    onSaveTopic({
      id: makeId('topic'),
      subjectId: targetSubject,
      title: topicTitle.trim(),
      confidence: 'needs-work',
      reviewCount: 0,
      nextReviewDate: toDateKey(new Date()),
      createdAt: new Date().toISOString(),
    })
    setTopicTitle('')
  }

  function handleLogManual(event: FormEvent) {
    event.preventDefault()
    const mins = Math.max(1, Number(manualMinutes) || 0)
    if (!mins) return
    onLogSession({
      id: makeId('session'),
      ...(manualSubjectId ? { subjectId: manualSubjectId } : {}),
      ...(manualHabitId ? { habitId: manualHabitId } : {}),
      ...(manualIntention.trim() ? { intention: manualIntention.trim() } : {}),
      durationMinutes: mins,
      completedAt: new Date().toISOString(),
      date: toDateKey(new Date()),
    })
    setManualIntention('')
    setManualOpen(false)
  }

  return (
    <div className="page">
      <header className="page-header page-header--action">
        <div className="page-header__title">
          <button className="icon-button mobile-menu" onClick={onOpenMenu} aria-label="Open navigation"><Icon name="menu" /></button>
          <div>
            <span className="eyebrow">ACADEMIC WORKSPACE</span>
            <h1>Study Hub</h1>
            <p>Manage courses, master exam topics with spaced repetition, and track study hours.</p>
          </div>
        </div>
        <button className="button button--primary" onClick={() => setAddingCourse((v) => !v)}>
          <Icon name="plus" /> Add course
        </button>
      </header>

      <section className="habit-summary">
        <article className="metric-card">
          <span className="metric-card__icon"><Icon name="book" /></span>
          <div><strong>{subjects.length}</strong><span>active courses</span></div>
        </article>
        <article className="metric-card">
          <span className="metric-card__icon metric-card__icon--warm"><Icon name="clock" /></span>
          <div><strong>{totalWeeklyHours}h</strong><span>studied this week</span></div>
        </article>
        <article className="metric-card">
          <span className="metric-card__icon metric-card__icon--purple"><Icon name="sparkle" /></span>
          <div><strong>{dueCount}</strong><span>topics due for review</span></div>
        </article>
      </section>

      {addingCourse && (
        <form className="study-form card" onSubmit={handleAddCourse}>
          <div className="study-form__row">
            <label className="field field--grow">
              <span>Course name</span>
              <input autoFocus value={courseName} onChange={(e) => setCourseName(e.target.value)} placeholder="e.g. Data Structures & Algorithms" required />
            </label>
            <label className="field">
              <span>Short code</span>
              <input value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="CS 201" />
            </label>
            <label className="field">
              <span>Weekly goal (hrs)</span>
              <input type="number" min="0.5" step="0.5" value={courseGoal} onChange={(e) => setCourseGoal(e.target.value)} />
            </label>
          </div>
          <div className="study-form__footer">
            <div className="color-picker">
              {COURSE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={courseColor === c ? 'active' : ''}
                  style={{ background: c }}
                  onClick={() => setCourseColor(c)}
                  aria-label={`Course color ${c}`}
                />
              ))}
            </div>
            <div className="study-form__actions">
              <button type="button" className="button button--ghost button--small" onClick={() => setAddingCourse(false)}>Cancel</button>
              <button type="submit" className="button button--primary button--small">Save course</button>
            </div>
          </div>
        </form>
      )}

      <div className="section-heading">
        <div><span className="eyebrow">SEMESTER COURSES</span><h2>My courses</h2></div>
      </div>

      {subjects.length ? (
        <section className="course-grid">
          {subjects.map((subject) => {
            const hrs = weeklyHours[subject.id] ?? 0
            const pct = Math.min(100, Math.round((hrs / Math.max(subject.weeklyGoalHours, 0.5)) * 100))
            const subjectTopics = topics.filter((t) => t.subjectId === subject.id)
            const solidTopics = subjectTopics.filter((t) => t.confidence === 'solid').length
            return (
              <article key={subject.id} className="course-card card" style={{ '--course-color': subject.color } as React.CSSProperties}>
                <div className="course-card__top">
                  <span className="subject-pill">{subject.code || 'COURSE'}</span>
                  <button
                    type="button"
                    className="icon-button icon-button--small icon-button--danger"
                    onClick={() => window.confirm(`Delete “${subject.name}” and its topics?`) && onDeleteSubject(subject.id)}
                    aria-label={`Delete ${subject.name}`}
                  >
                    <Icon name="trash" />
                  </button>
                </div>
                <h3>{subject.name}</h3>
                <div className="course-card__stats">
                  <span><strong>{hrs}h</strong> / {subject.weeklyGoalHours}h this week</span>
                  <span>{solidTopics}/{subjectTopics.length} topics solid</span>
                </div>
                <div className="bar-progress"><span style={{ width: `${pct}%`, background: subject.color }} /></div>
              </article>
            )
          })}
        </section>
      ) : (
        <section className="empty-state card">
          <div>◫</div>
          <h3>No courses yet</h3>
          <p>Add your semester classes to link deadlines, tasks, focus sessions, and exam topics.</p>
          <button className="button button--primary" onClick={() => setAddingCourse(true)}><Icon name="plus" /> Add your first course</button>
        </section>
      )}

      <div className="section-heading">
        <div><span className="eyebrow">SPACED REPETITION</span><h2>Topic mastery</h2></div>
      </div>

      <section className="topics-panel card">
        <div className="toolbar">
          <div className="filter-tabs">
            <button className={topicFilter === 'due' ? 'active' : ''} onClick={() => setTopicFilter('due')}>Due today ({dueCount})</button>
            <button className={topicFilter === 'all' ? 'active' : ''} onClick={() => setTopicFilter('all')}>All ({topics.length})</button>
            {subjects.map((s) => (
              <button key={s.id} className={topicFilter === s.id ? 'active' : ''} onClick={() => setTopicFilter(s.id)}>{s.code || s.name}</button>
            ))}
          </div>
        </div>

        {subjects.length > 0 && (
          <form className="topic-add" onSubmit={handleAddTopic}>
            <select value={topicSubjectId || subjects[0]?.id} onChange={(e) => setTopicSubjectId(e.target.value)} aria-label="Topic course">
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code || s.name}</option>)}
            </select>
            <input
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="Add an exam chapter or concept to master…"
              aria-label="New study topic"
            />
            <button type="submit" className="button button--primary button--small" disabled={!topicTitle.trim()}>Add topic</button>
          </form>
        )}

        {filteredTopics.length ? (
          <div className="topic-list">
            {filteredTopics.map((topic) => {
              const subject = subjectMap.get(topic.subjectId)
              const due = isTopicDue(topic, today)
              return (
                <div key={topic.id} className={`topic-row ${due ? 'topic-row--due' : ''}`}>
                  <div className="topic-row__info">
                    <div className="topic-row__badges">
                      {subject && (
                        <span className="subject-pill" style={{ '--course-color': subject.color } as React.CSSProperties}>
                          {subject.code || subject.name}
                        </span>
                      )}
                      <span className={`confidence-pill confidence-pill--${topic.confidence}`}>
                        {topic.confidence === 'needs-work' ? 'Needs work' : topic.confidence === 'getting-there' ? 'Getting there' : 'Solid'}
                      </span>
                      <span className="topic-row__due">
                        {due ? 'Due for review' : `Next: ${formatShortDate(fromDateKey(topic.nextReviewDate))}`}
                      </span>
                    </div>
                    <strong>{topic.title}</strong>
                  </div>
                  <div className="topic-row__controls">
                    <button type="button" className="confidence-btn" onClick={() => onReviewTopic(topic.id, 'needs-work')} title="Schedule again in 1 day">Needs work (1d)</button>
                    <button type="button" className="confidence-btn" onClick={() => onReviewTopic(topic.id, 'getting-there')} title="Schedule in 3 days">Getting there (3d)</button>
                    <button type="button" className="confidence-btn confidence-btn--solid" onClick={() => onReviewTopic(topic.id, 'solid')} title="Schedule in 7–14 days">Solid</button>
                    <button type="button" className="icon-button icon-button--small icon-button--danger" onClick={() => onDeleteTopic(topic.id)} aria-label={`Delete ${topic.title}`}>
                      <Icon name="trash" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="command-empty">{topicFilter === 'due' ? 'All caught up! No topics due for review today.' : 'Add topics under your courses to track exam readiness.'}</p>
        )}
      </section>

      <div className="section-heading">
        <div><span className="eyebrow">FOCUS LOG</span><h2>Recent study sessions</h2></div>
        <button className="button button--ghost button--small" onClick={() => setManualOpen((v) => !v)}>
          <Icon name="plus" /> Log manual session
        </button>
      </div>

      {manualOpen && (
        <form className="study-form card" onSubmit={handleLogManual}>
          <div className="study-form__row">
            <label className="field">
              <span>Course</span>
              <select value={manualSubjectId} onChange={(e) => setManualSubjectId(e.target.value)}>
                <option value="">General study</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.code || s.name}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Minutes</span>
              <input type="number" min="1" max="600" value={manualMinutes} onChange={(e) => setManualMinutes(e.target.value)} required />
            </label>
            <label className="field field--grow">
              <span>What did you work on?</span>
              <input value={manualIntention} onChange={(e) => setManualIntention(e.target.value)} placeholder="e.g. Ch. 5 practice problems" />
            </label>
            <label className="field">
              <span>Auto-log to habit</span>
              <select value={manualHabitId} onChange={(e) => setManualHabitId(e.target.value)}>
                <option value="">None</option>
                {habits.filter((h) => !h.archived).map((h) => <option key={h.id} value={h.id}>{h.emoji} {h.name}</option>)}
              </select>
            </label>
          </div>
          <div className="study-form__footer">
            <span />
            <div className="study-form__actions">
              <button type="button" className="button button--ghost button--small" onClick={() => setManualOpen(false)}>Cancel</button>
              <button type="submit" className="button button--primary button--small">Log session</button>
            </div>
          </div>
        </form>
      )}

      <section className="session-list card">
        {sessions.length ? (
          sessions.slice(0, 12).map((session) => {
            const subject = session.subjectId ? subjectMap.get(session.subjectId) : undefined
            return (
              <div key={session.id} className="session-row">
                <span className="session-row__dot" style={{ background: subject?.color ?? 'var(--accent)' }} />
                <div className="session-row__body">
                  <strong>{session.intention || (subject ? `${subject.name} study session` : 'Focused study session')}</strong>
                  <small>{subject ? `${subject.code || subject.name} · ` : ''}{formatShortDate(fromDateKey(session.date))}</small>
                </div>
                <span className="session-row__dur">{formatMinutesAsHours(session.durationMinutes)}</span>
              </div>
            )
          })
        ) : (
          <p className="command-empty">Completed Focus Timer sessions will appear here automatically.</p>
        )}
      </section>
    </div>
  )
}
