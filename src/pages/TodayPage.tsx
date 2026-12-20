import { useMemo, useState, type FormEvent } from 'react'
import type {
  DailyTask,
  DashboardWidgetConfig,
  DashboardWidgetId,
  DayLog,
  Deadline,
  Habit,
  Preferences,
  StudySession,
  StudyTopic,
  Subject,
  TopicConfidence,
} from '../types'
import { addDays, formatLongDate, formatShortDay, getWeek, isSameDay, relativeDate, toDateKey } from '../lib/date'
import { formatTimeRemaining, isDeadlineOverdue } from '../lib/deadlines'
import { getDayScore, getStreak, isHabitComplete, makeId } from '../lib/tracker'
import { getRolloverTasks, getTasksForDate, getWeeklySubjectHours, isTopicDue, normalizeDashboardLayout } from '../lib/study'
import { HabitCard } from '../components/HabitCard'
import { Icon } from '../components/Icon'
import { ProgressRing } from '../components/ProgressRing'
import { FocusTimerBar } from '../components/FocusTimerBar'
import { DashboardCustomizer } from '../components/DashboardCustomizer'
import { useHabitReorder, type ReorderHabits } from '../hooks/useHabitReorder'

interface TodayPageProps {
  selectedDate: Date
  onSelectDate: (date: Date) => void
  habits: Habit[]
  logs: Record<string, DayLog>
  deadlines: Deadline[]
  subjects: Subject[]
  topics: StudyTopic[]
  tasks: DailyTask[]
  sessions: StudySession[]
  preferences: Preferences
  onUpdateValue: (date: string, habitId: string, value: number) => void
  onCreateNote: (date: string, note: string, mood?: number) => void
  onSaveTask: (task: DailyTask) => void
  onToggleTask: (taskId: string) => void
  onRolloverTasks: (targetDateKey: string) => void
  onDeleteTask: (taskId: string) => void
  onReviewTopic: (topicId: string, confidence: TopicConfidence) => void
  onLogStudySession: (session: StudySession) => void
  onSaveDeadline: (deadline: Deadline) => void
  onUpdateDashboardLayout: (layout: DashboardWidgetConfig[]) => void
  onToggleRestDay: (dateKey: string) => void
  onOpenWeeklyReview: () => void
  onOpenNotes: () => void
  onOpenDeadlines: () => void
  onOpenStudy: () => void
  onEditHabit: (habit: Habit) => void
  onAddHabit: () => void
  onReorderHabits: ReorderHabits
  onOpenMenu: () => void
  syncing: boolean
  isDemo: boolean
}

const BENTO_IDS = new Set<DashboardWidgetId>(['priorities', 'timeBlocks', 'examRadar'])

export function TodayPage({
  selectedDate,
  onSelectDate,
  habits,
  logs,
  deadlines,
  subjects,
  topics,
  tasks,
  sessions,
  preferences,
  onUpdateValue,
  onCreateNote,
  onSaveTask,
  onToggleTask,
  onRolloverTasks,
  onDeleteTask,
  onReviewTopic,
  onLogStudySession,
  onSaveDeadline,
  onUpdateDashboardLayout,
  onToggleRestDay,
  onOpenWeeklyReview,
  onOpenNotes,
  onOpenDeadlines,
  onOpenStudy,
  onEditHabit,
  onAddHabit,
  onReorderHabits,
  onOpenMenu,
  syncing,
  isDemo,
}: TodayPageProps) {
  const dateKey = toDateKey(selectedDate)
  const today = new Date()
  const isToday = isSameDay(selectedDate, today)
  const log = logs[dateKey]
  const week = useMemo(() => getWeek(selectedDate, 1), [selectedDate])
  const scheduledHabits = habits.filter((habit) => !habit.archived && habit.schedule.includes(selectedDate.getDay()))
  const { bindingsFor } = useHabitReorder(scheduledHabits, onReorderHabits)

  const [reflectionOpen, setReflectionOpen] = useState(false)
  const [note, setNote] = useState('')
  const [mood, setMood] = useState<number>()
  const [customizerOpen, setCustomizerOpen] = useState(false)

  // Quick-add task state
  const [taskTitle, setTaskTitle] = useState('')
  const [taskPriority, setTaskPriority] = useState(true)
  const [taskSubjectId, setTaskSubjectId] = useState('')
  const [taskStart, setTaskStart] = useState('')
  const [taskEnd, setTaskEnd] = useState('')
  const [showTaskExtras, setShowTaskExtras] = useState(false)

  const layout = useMemo(() => normalizeDashboardLayout(preferences.dashboardLayout), [preferences.dashboardLayout])
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects])
  const weeklyHours = useMemo(() => getWeeklySubjectHours(sessions, subjects, selectedDate), [sessions, subjects, selectedDate])
  const totalWeeklyHours = useMemo(() => Number(Object.values(weeklyHours).reduce((sum, h) => sum + h, 0).toFixed(1)), [weeklyHours])

  const dayTasks = useMemo(() => getTasksForDate(tasks, dateKey), [tasks, dateKey])
  const rollover = useMemo(() => (isToday ? getRolloverTasks(tasks, dateKey) : []), [isToday, tasks, dateKey])
  const timedTasks = useMemo(
    () => dayTasks.filter((t) => Boolean(t.startTime)).sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? '')),
    [dayTasks],
  )
  const priorityCount = dayTasks.filter((t) => t.isPriority && !t.completed).length

  const upcomingDeadlines = useMemo(
    () => deadlines.filter((d) => !d.completed).sort((a, b) => a.dueAt.localeCompare(b.dueAt)).slice(0, 3),
    [deadlines],
  )
  const nextExam = useMemo(
    () => upcomingDeadlines.find((d) => d.category === 'exam') ?? upcomingDeadlines[0],
    [upcomingDeadlines],
  )
  const dueTopics = useMemo(
    () => topics.filter((t) => isTopicDue(t, selectedDate)).slice(0, 3),
    [topics, selectedDate],
  )

  const restDays = preferences.restDays ?? []
  const isRestDay = restDays.includes(dateKey)
  const completedHabits = scheduledHabits.filter((habit) => isHabitComplete(habit, log?.values[habit.id] ?? 0)).length
  const dayScore = scheduledHabits.length ? getDayScore(scheduledHabits, log ?? { date: dateKey, values: {} }) : 0
  const allDone = scheduledHabits.length > 0 && completedHabits === scheduledHabits.length

  const behindSubject = useMemo(() => {
    if (!subjects.length) return null
    return [...subjects].sort((a, b) => {
      const gapA = (weeklyHours[a.id] ?? 0) - a.weeklyGoalHours
      const gapB = (weeklyHours[b.id] ?? 0) - b.weeklyGoalHours
      return gapA - gapB
    })[0]
  }, [subjects, weeklyHours])

  function selectDay(date: Date) {
    onSelectDate(date)
    setNote('')
    setMood(undefined)
    setReflectionOpen(false)
  }

  function handleAddTask(event: FormEvent) {
    event.preventDefault()
    if (!taskTitle.trim()) return
    onSaveTask({
      id: makeId('task'),
      title: taskTitle.trim(),
      date: dateKey,
      completed: false,
      isPriority: taskPriority,
      ...(taskSubjectId ? { subjectId: taskSubjectId } : {}),
      ...(taskStart ? { startTime: taskStart } : {}),
      ...(taskEnd ? { endTime: taskEnd } : {}),
      createdAt: new Date().toISOString(),
    })
    setTaskTitle('')
    setTaskStart('')
    setTaskEnd('')
  }

  function renderWidget(id: DashboardWidgetId) {
    switch (id) {
      case 'focusBar':
        return (
          <FocusTimerBar
            key="focusBar"
            subjects={subjects}
            weeklyHours={weeklyHours}
            habits={habits}
            selectedDate={selectedDate}
            onCompleteSession={onLogStudySession}
            onOpenStudy={onOpenStudy}
          />
        )

      case 'priorities':
        return (
          <article key="priorities" className="command-card card">
            <header className="command-card__header">
              <div>
                <span className="eyebrow">TOP 3 PRIORITIES &amp; TASKS</span>
                <h2>Today’s plan</h2>
              </div>
              <span className="command-pill">{dayTasks.filter((t) => t.completed).length}/{dayTasks.length}</span>
            </header>

            {rollover.length > 0 && (
              <div className="rollover-banner">
                <span>{rollover.length} unfinished {rollover.length === 1 ? 'task' : 'tasks'} from earlier</span>
                <button type="button" className="button button--soft button--small" onClick={() => onRolloverTasks(dateKey)}>
                  Move to today
                </button>
              </div>
            )}

            <form className="task-quick-add" onSubmit={handleAddTask}>
              <div className="task-quick-add__main">
                <button
                  type="button"
                  className={`icon-button icon-button--small star-btn ${taskPriority ? 'star-btn--active' : ''}`}
                  onClick={() => setTaskPriority((p) => !p)}
                  title={taskPriority ? 'Top 3 Priority (click to unstar)' : 'Mark as Top 3 Priority'}
                  aria-label="Toggle priority"
                >
                  <Icon name="star" />
                </button>
                <input
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Add a priority or task…"
                  aria-label="New daily task"
                />
                <button
                  type="button"
                  className={`icon-button icon-button--small ${showTaskExtras ? 'active-chip-btn' : ''}`}
                  onClick={() => setShowTaskExtras((s) => !s)}
                  title="Add course or time block"
                  aria-label="Add course or time block"
                >
                  <Icon name="clock" />
                </button>
                <button type="submit" className="button button--primary button--small" disabled={!taskTitle.trim()}>
                  Add
                </button>
              </div>
              {showTaskExtras && (
                <div className="task-quick-add__extras">
                  <select value={taskSubjectId} onChange={(e) => setTaskSubjectId(e.target.value)} aria-label="Course">
                    <option value="">No course</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>{s.code || s.name}</option>
                    ))}
                  </select>
                  <label className="time-field">
                    <span>From</span>
                    <input type="time" value={taskStart} onChange={(e) => setTaskStart(e.target.value)} aria-label="Start time" />
                  </label>
                  <label className="time-field">
                    <span>To</span>
                    <input type="time" value={taskEnd} onChange={(e) => setTaskEnd(e.target.value)} aria-label="End time" />
                  </label>
                </div>
              )}
            </form>

            {dayTasks.length ? (
              <div className="task-list">
                {dayTasks.map((task) => {
                  const subject = task.subjectId ? subjectMap.get(task.subjectId) : undefined
                  return (
                    <div key={task.id} className={`task-row ${task.completed ? 'task-row--done' : ''} ${task.isPriority ? 'task-row--priority' : ''}`}>
                      <button
                        type="button"
                        className={`task-check ${task.completed ? 'active' : ''}`}
                        onClick={() => onToggleTask(task.id)}
                        aria-label={task.completed ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
                      >
                        <Icon name="check" />
                      </button>
                      <div className="task-row__body">
                        <strong>{task.title}</strong>
                        <div className="task-row__meta">
                          {task.isPriority && <span className="priority-tag"><Icon name="star" /> Priority</span>}
                          {subject && (
                            <span className="subject-pill" style={{ '--course-color': subject.color } as React.CSSProperties}>
                              {subject.code || subject.name}
                            </span>
                          )}
                          {task.startTime && (
                            <span className="time-pill">
                              <Icon name="clock" /> {task.startTime}{task.endTime ? `–${task.endTime}` : ''}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="icon-button icon-button--small icon-button--danger"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="command-empty">Add up to 3 top priorities for this day. Starred tasks stay at the top.</p>
            )}
          </article>
        )

      case 'timeBlocks':
        return (
          <article key="timeBlocks" className="command-card card">
            <header className="command-card__header">
              <div>
                <span className="eyebrow">TODAY’S TIME BLOCKS</span>
                <h2>Schedule</h2>
              </div>
              <span className="command-pill">{timedTasks.length} {timedTasks.length === 1 ? 'block' : 'blocks'}</span>
            </header>
            {timedTasks.length ? (
              <div className="timeblock-list">
                {timedTasks.map((task) => {
                  const subject = task.subjectId ? subjectMap.get(task.subjectId) : undefined
                  return (
                    <button
                      key={task.id}
                      type="button"
                      className={`timeblock-item ${task.completed ? 'timeblock-item--done' : ''}`}
                      style={{ '--course-color': subject?.color ?? 'var(--accent)' } as React.CSSProperties}
                      onClick={() => onToggleTask(task.id)}
                    >
                      <span className="timeblock-item__time">
                        {task.startTime}{task.endTime ? ` – ${task.endTime}` : ''}
                      </span>
                      <strong>{task.title}</strong>
                      {subject && <small>{subject.code || subject.name}</small>}
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="command-empty">Click the clock icon when adding a task to place it on your hourly timeline.</p>
            )}
          </article>
        )

      case 'examRadar':
        return (
          <article key="examRadar" className="command-card card">
            <header className="command-card__header">
              <div>
                <span className="eyebrow">EXAMS &amp; REVIEW RADAR</span>
                <h2>Up next</h2>
              </div>
              <button type="button" className="button button--ghost button--small" onClick={onOpenDeadlines}>
                Deadlines <Icon name="chevron-right" />
              </button>
            </header>

            <div className="radar-section">
              {upcomingDeadlines.length ? (
                upcomingDeadlines.map((deadline) => {
                  const subject = deadline.subjectId ? subjectMap.get(deadline.subjectId) : undefined
                  const doneSteps = (deadline.subtasks ?? []).filter((s) => s.completed).length
                  const totalSteps = (deadline.subtasks ?? []).length
                  return (
                    <div key={deadline.id} className={`radar-item ${isDeadlineOverdue(deadline) ? 'radar-item--overdue' : ''}`}>
                      <div className="radar-item__main">
                        <div className="radar-item__badges">
                          {deadline.category && <span className={`category-pill category-pill--${deadline.category}`}>{deadline.category}</span>}
                          {subject && (
                            <span className="subject-pill" style={{ '--course-color': subject.color } as React.CSSProperties}>
                              {subject.code || subject.name}
                            </span>
                          )}
                          {deadline.weight && <span className="weight-pill">{deadline.weight}%</span>}
                        </div>
                        <strong>{deadline.title}</strong>
                        {totalSteps > 0 && <small>{doneSteps} of {totalSteps} prep steps done</small>}
                      </div>
                      <div className="radar-item__right">
                        <b>{formatTimeRemaining(deadline.dueAt)}</b>
                        <button
                          type="button"
                          className="icon-button icon-button--small"
                          onClick={() => onSaveDeadline({ ...deadline, completed: true })}
                          aria-label={`Complete ${deadline.title}`}
                          title="Mark complete"
                        >
                          <Icon name="check" />
                        </button>
                      </div>
                    </div>
                  )
                })
              ) : (
                <p className="command-empty">No upcoming exams or deadlines.</p>
              )}
            </div>

            {dueTopics.length > 0 && (
              <div className="radar-review">
                <div className="radar-review__title">
                  <span>DUE FOR SPACED REVIEW</span>
                  <button type="button" className="link-btn" onClick={onOpenStudy}>All topics →</button>
                </div>
                {dueTopics.map((topic) => {
                  const subject = subjectMap.get(topic.subjectId)
                  return (
                    <div key={topic.id} className="radar-topic">
                      <div>
                        <strong>{topic.title}</strong>
                        <small>{subject ? (subject.code || subject.name) : 'Course'} · {topic.confidence.replace('-', ' ')}</small>
                      </div>
                      <div className="radar-topic__actions">
                        <button type="button" onClick={() => onReviewTopic(topic.id, 'needs-work')} title="Review again tomorrow">1d</button>
                        <button type="button" onClick={() => onReviewTopic(topic.id, 'getting-there')} title="Review in 3 days">3d</button>
                        <button type="button" className="solid" onClick={() => onReviewTopic(topic.id, 'solid')} title="Solid — review in 7–14d">Solid</button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </article>
        )

      case 'habits':
        return (
          <section key="habits" className="command-habits">
            <div className="section-heading">
              <div><span className="eyebrow">CHECK IN</span><h2>Today’s habits</h2></div>
              <button className="button button--ghost" onClick={onAddHabit}><Icon name="plus" /> Add habit</button>
            </div>
            {scheduledHabits.length ? (
              <div className={`habit-grid ${preferences.compactMode ? 'habit-grid--compact' : ''}`}>
                {scheduledHabits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    value={log?.values[habit.id] ?? 0}
                    streak={getStreak(habit, logs, selectedDate, restDays)}
                    onChange={(value) => onUpdateValue(dateKey, habit.id, value)}
                    onEdit={() => onEditHabit(habit)}
                    reorder={bindingsFor(habit.id)}
                  />
                ))}
              </div>
            ) : (
              <section className="empty-state card">
                <div>✦</div>
                <h3>Nothing scheduled for this day</h3>
                <p>Add a habit or enjoy a lighter day.</p>
                <button className="button button--primary" onClick={onAddHabit}><Icon name="plus" /> Create a habit</button>
              </section>
            )}
          </section>
        )

      case 'studyBalance':
        return (
          <section key="studyBalance" className="study-balance card">
            <header className="study-balance__header">
              <div>
                <span className="eyebrow">WEEKLY STUDY BALANCE</span>
                <h2>{totalWeeklyHours}h logged this week</h2>
              </div>
              <button type="button" className="button button--ghost button--small" onClick={onOpenStudy}>
                Manage courses <Icon name="chevron-right" />
              </button>
            </header>
            {subjects.length ? (
              <>
                <div className="study-balance__bar" aria-label="Weekly study hours breakdown">
                  {subjects.map((subject) => {
                    const hrs = weeklyHours[subject.id] ?? 0
                    const pct = totalWeeklyHours > 0 ? (hrs / totalWeeklyHours) * 100 : 100 / subjects.length
                    return (
                      <span
                        key={subject.id}
                        style={{ width: `${Math.max(pct, hrs > 0 ? 6 : 0)}%`, background: subject.color }}
                        title={`${subject.code || subject.name}: ${hrs}h / ${subject.weeklyGoalHours}h`}
                      />
                    )
                  })}
                </div>
                <div className="study-balance__grid">
                  {subjects.map((subject) => {
                    const hrs = weeklyHours[subject.id] ?? 0
                    const pct = Math.min(100, Math.round((hrs / Math.max(subject.weeklyGoalHours, 0.5)) * 100))
                    return (
                      <div key={subject.id} className="study-balance__item">
                        <div className="study-balance__label">
                          <span><i style={{ background: subject.color }} /> {subject.code || subject.name}</span>
                          <b>{hrs}h / {subject.weeklyGoalHours}h</b>
                        </div>
                        <div className="bar-progress"><span style={{ width: `${pct}%`, background: subject.color }} /></div>
                      </div>
                    )
                  })}
                </div>
                {behindSubject && (weeklyHours[behindSubject.id] ?? 0) < behindSubject.weeklyGoalHours && (
                  <p className="study-balance__tip">
                    Tip: <strong>{behindSubject.code || behindSubject.name}</strong> is {Number((behindSubject.weeklyGoalHours - (weeklyHours[behindSubject.id] ?? 0)).toFixed(1))}h below your weekly goal.
                  </p>
                )}
              </>
            ) : (
              <p className="command-empty">Add your semester courses in .study to track weekly study balance.</p>
            )}
          </section>
        )

      case 'dailyNote':
        return (
          <section key="dailyNote" className={`reflection card ${reflectionOpen ? 'reflection--open' : ''}`}>
            <button className="reflection__toggle" onClick={() => setReflectionOpen((open) => !open)}>
              <span>
                <Icon name="sparkle" />
                <span>
                  <strong>Add a daily note</strong>
                  <small>{log?.notes?.length ? `${log.notes.length} ${log.notes.length === 1 ? 'note' : 'notes'} saved for this day.` : 'Capture a thought without replacing earlier notes.'}</small>
                </span>
              </span>
              <Icon name={reflectionOpen ? 'chevron-left' : 'chevron-right'} className={reflectionOpen ? 'rotate-down' : ''} />
            </button>
            {reflectionOpen && (
              <div className="reflection__body">
                <div className="mood-picker">
                  <span>How did this moment feel?</span>
                  {['◔', '◑', '●', '◕', '☀'].map((face, index) => (
                    <button key={face} className={mood === index + 1 ? 'active' : ''} onClick={() => setMood(index + 1)} aria-label={`Mood ${index + 1} of 5`}>{face}</button>
                  ))}
                </div>
                <textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="What would you like to remember from this moment?" rows={3} />
                <div className="reflection__actions">
                  {Boolean(log?.notes?.length) && <button className="button button--ghost button--small" onClick={onOpenNotes}>View this day’s notes</button>}
                  <button className="button button--primary button--small" disabled={!note.trim()} onClick={() => { onCreateNote(dateKey, note.trim(), mood); setNote(''); setMood(undefined) }}>Add note</button>
                </div>
              </div>
            )}
          </section>
        )
    }
  }

  // Group adjacent bento widgets (priorities, timeBlocks, examRadar) into a responsive 3-column bento row
  const renderedBlocks = useMemo(() => {
    const visible = layout.filter((w) => w.visible)
    const nodes: React.ReactNode[] = []
    let index = 0
    while (index < visible.length) {
      if (BENTO_IDS.has(visible[index].id)) {
        const group: DashboardWidgetId[] = []
        while (index < visible.length && BENTO_IDS.has(visible[index].id)) {
          group.push(visible[index].id)
          index += 1
        }
        nodes.push(
          <section key={`bento-${group.join('-')}`} className={`command-bento command-bento--cols-${Math.min(group.length, 3)}`}>
            {group.map((id) => renderWidget(id))}
          </section>,
        )
      } else {
        nodes.push(renderWidget(visible[index].id))
        index += 1
      }
    }
    return nodes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, subjects, weeklyHours, totalWeeklyHours, habits, selectedDate, dayTasks, rollover, timedTasks, upcomingDeadlines, dueTopics, log, preferences.compactMode, reflectionOpen, note, mood, taskTitle, taskPriority, taskSubjectId, taskStart, taskEnd, showTaskExtras])

  const subtitleParts = [
    isToday ? formatLongDate(selectedDate) : relativeDate(selectedDate),
    `${priorityCount} ${priorityCount === 1 ? 'priority' : 'priorities'} left`,
    `${scheduledHabits.length} ${scheduledHabits.length === 1 ? 'habit' : 'habits'}`,
  ]
  if (nextExam) {
    subtitleParts.push(`${nextExam.title} (${formatTimeRemaining(nextExam.dueAt)})`)
  }

  return (
    <div className="page today-page">
      <header className="page-header page-header--command">
        <div className="page-header__title">
          <button className="icon-button mobile-menu" onClick={onOpenMenu} aria-label="Open navigation"><Icon name="menu" /></button>
          <div>
            <span className="eyebrow">ACADEMIC COMMAND CENTER</span>
            <h1>{isToday ? `${preferences.greeting || 'Hello'}, ${preferences.displayName}` : formatLongDate(selectedDate)}</h1>
            <p>{subtitleParts.join(' · ')}</p>
          </div>
        </div>
        <div className="command-header-right">
          {scheduledHabits.length > 0 && (
            <div className={`momentum-chip card ${allDone ? 'momentum-chip--complete' : ''}`}>
              <ProgressRing value={dayScore} size={46} stroke={5} />
              <div>
                <strong>{completedHabits}/{scheduledHabits.length} habits</strong>
                <small>{allDone ? 'All done!' : 'Daily momentum'}</small>
              </div>
            </div>
          )}
          <button
            type="button"
            className={`button button--small ${isRestDay ? 'button--primary' : 'button--ghost'}`}
            onClick={() => onToggleRestDay(dateKey)}
            title="Mark this day as a planned rest day so your streaks stay protected"
          >
            <Icon name="moon" /> {isRestDay ? 'Rest day on' : 'Rest day'}
          </button>
          <button type="button" className="button button--ghost button--small" onClick={onOpenWeeklyReview}>
            <Icon name="sparkle" /> Weekly review
          </button>
          <button type="button" className="button button--ghost button--small" onClick={() => setCustomizerOpen(true)}>
            <Icon name="sliders" /> Customize
          </button>
          {syncing && <div className="sync-status"><span className="sync-dot sync-dot--active" /><Icon name="cloud" /> Saving…</div>}
        </div>
      </header>

      <section className="week-strip card">
        <button className="icon-button" onClick={() => selectDay(addDays(selectedDate, -7))} aria-label="Previous week"><Icon name="chevron-left" /></button>
        <div className="week-strip__days">
          {week.map((date) => {
            const key = toDateKey(date)
            const hasActivity = Boolean(logs[key] && Object.keys(logs[key].values).length)
            return <button key={key} className={`${isSameDay(date, selectedDate) ? 'active' : ''} ${isSameDay(date, today) ? 'today' : ''}`} onClick={() => selectDay(date)}><span>{formatShortDay(date).slice(0, 2)}</span><strong>{date.getDate()}</strong>{hasActivity && <i />}</button>
          })}
        </div>
        <button className="icon-button" onClick={() => selectDay(addDays(selectedDate, 7))} aria-label="Next week"><Icon name="chevron-right" /></button>
        {!isToday && <button className="button button--soft button--small week-strip__today" onClick={() => selectDay(new Date())}>Today</button>}
      </section>

      <div className="command-stack">
        {renderedBlocks}
      </div>

      {isDemo && <div className="demo-banner"><Icon name="info" /><span><strong>Offline mode</strong> — your changes are saved in this browser. Sign in from Settings for private cloud sync.</span></div>}

      {customizerOpen && (
        <DashboardCustomizer
          layout={layout}
          onChange={onUpdateDashboardLayout}
          onClose={() => setCustomizerOpen(false)}
        />
      )}
    </div>
  )
}
