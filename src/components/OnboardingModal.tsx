import { useEffect, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { STARTER_HABITS, STARTER_SUBJECTS } from '../data/sample'
import { makeId } from '../lib/tracker'
import type { Subject } from '../types'
import { Icon } from './Icon'
import { HabitIcon } from './HabitIcon'

interface OnboardingModalProps {
  initialName: string
  initialAccent: string
  initialPageColor: string
  onComplete: (result: {
    displayName: string
    accent: string
    pageColor: string
    subjects: Subject[]
    selectedHabitIds: string[]
  }) => void
  onSkip: () => void
}

const THEME_PRESETS = [
  { name: 'Soft Slate', accent: '#5fb3a1', pageColor: '#181f21' },
  { name: 'Espresso Dusk', accent: '#d89b62', pageColor: '#1e1a18' },
  { name: 'Deep Forest', accent: '#7ab88f', pageColor: '#161f1b' },
  { name: 'Twilight Indigo', accent: '#8f96d8', pageColor: '#191b24' },
  { name: 'Warm Paper', accent: '#2f7767', pageColor: '#f4f1ea' },
  { name: 'Sage Mist', accent: '#3d6b56', pageColor: '#edf2ee' },
]

const COURSE_COLORS = ['#4d91b8', '#d48b52', '#7773a8', '#2f7767', '#bd665f', '#c09a38', '#657b4b', '#9b6588']

const TOTAL_STEPS = 3

const STEP_META = [
  { eyebrow: 'STEP 1 · PERSONALIZE', title: 'Make Stride feel like yours' },
  { eyebrow: 'STEP 2 · YOUR COURSES', title: 'Set up your semester' },
  { eyebrow: 'STEP 3 · STARTER HABITS', title: 'Pick your daily rhythm' },
] as const

export function OnboardingModal({
  initialName,
  initialAccent,
  initialPageColor,
  onComplete,
  onSkip,
}: OnboardingModalProps) {
  const [step, setStep] = useState(0)
  const [displayName, setDisplayName] = useState(initialName)
  const [accent, setAccent] = useState(initialAccent)
  const [pageColor, setPageColor] = useState(initialPageColor)

  const [subjects, setSubjects] = useState<Subject[]>(() =>
    STARTER_SUBJECTS.map((subject) => ({ ...subject })),
  )
  const [courseName, setCourseName] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [courseHours, setCourseHours] = useState('4')

  const [selectedHabitIds, setSelectedHabitIds] = useState<string[]>(() =>
    STARTER_HABITS.map((habit) => habit.id),
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onSkip()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onSkip])

  function addCourse() {
    const trimmedName = courseName.trim()
    if (!trimmedName) return
    const parsedHours = Number(courseHours)
    const weeklyGoalHours = Number.isFinite(parsedHours) && parsedHours > 0 ? Math.min(40, parsedHours) : 4
    const nextSubject: Subject = {
      id: makeId('subj'),
      name: trimmedName,
      ...(courseCode.trim() ? { code: courseCode.trim().toUpperCase() } : {}),
      color: COURSE_COLORS[subjects.length % COURSE_COLORS.length],
      weeklyGoalHours,
      createdAt: new Date().toISOString(),
    }
    setSubjects((current) => [...current, nextSubject])
    setCourseName('')
    setCourseCode('')
    setCourseHours('4')
  }

  function handleCourseKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      addCourse()
    }
  }

  function removeCourse(id: string) {
    setSubjects((current) => current.filter((subject) => subject.id !== id))
  }

  function toggleHabit(id: string) {
    setSelectedHabitIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  function handleFinish() {
    onComplete({
      displayName: displayName.trim() || initialName.trim() || 'Student',
      accent,
      pageColor,
      subjects,
      selectedHabitIds,
    })
  }

  const meta = STEP_META[step]

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="modal onboarding-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-modal-title"
      >
        <header className="modal__header">
          <div>
            <span className="eyebrow">{meta.eyebrow}</span>
            <h2 id="onboarding-modal-title">{meta.title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onSkip} aria-label="Skip onboarding">
            <Icon name="close" />
          </button>
        </header>

        <div className="onboarding__body">
          {step === 0 && (
            <div className="onboarding__step">
              <p className="onboarding__lead">
                Add your name and pick a calm color palette. You can change these anytime in Settings.
              </p>

              <label className="field">
                <span>Your name</span>
                <input
                  autoFocus
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="e.g. Alex"
                />
              </label>

              <fieldset className="field">
                <legend>Theme preset</legend>
                <div className="theme-presets">
                  {THEME_PRESETS.map((preset) => {
                    const active =
                      accent.toLowerCase() === preset.accent.toLowerCase() &&
                      pageColor.toLowerCase() === preset.pageColor.toLowerCase()
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        className={`theme-preset ${active ? 'theme-preset--active' : ''}`}
                        aria-pressed={active}
                        onClick={() => {
                          setAccent(preset.accent)
                          setPageColor(preset.pageColor)
                        }}
                      >
                        <span className="theme-preset__swatch" style={{ background: preset.pageColor }}>
                          <i style={{ background: preset.accent }} />
                        </span>
                        <span>{preset.name}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            </div>
          )}

          {step === 1 && (
            <div className="onboarding__step">
              <p className="onboarding__lead">
                Add your real courses for this term, keep the quick-start list, or clear them to start fresh.
              </p>

              <div className="onboarding__course-form">
                <label className="field field--grow">
                  <span>Course name</span>
                  <input
                    autoFocus
                    value={courseName}
                    onChange={(event) => setCourseName(event.target.value)}
                    onKeyDown={handleCourseKeyDown}
                    placeholder="e.g. Linear Algebra"
                  />
                </label>
                <label className="field onboarding__course-code">
                  <span>Code <em>Optional</em></span>
                  <input
                    value={courseCode}
                    onChange={(event) => setCourseCode(event.target.value)}
                    onKeyDown={handleCourseKeyDown}
                    placeholder="MATH 240"
                  />
                </label>
                <label className="field onboarding__course-hours">
                  <span>Hrs / wk</span>
                  <input
                    type="number"
                    min={0.5}
                    max={40}
                    step={0.5}
                    inputMode="decimal"
                    value={courseHours}
                    onChange={(event) => setCourseHours(event.target.value)}
                    onKeyDown={handleCourseKeyDown}
                  />
                </label>
                <button
                  type="button"
                  className="button button--primary onboarding__add-btn"
                  onClick={addCourse}
                  disabled={!courseName.trim()}
                >
                  <Icon name="plus" /> Add
                </button>
              </div>

              <div className="onboarding__courses-header">
                <span className="onboarding__section-label">
                  {subjects.length > 0 ? `${subjects.length} course${subjects.length === 1 ? '' : 's'} added` : 'No courses added yet'}
                </span>
                {subjects.length > 0 ? (
                  <button
                    type="button"
                    className="onboarding__text-btn"
                    onClick={() => setSubjects([])}
                  >
                    Clear all
                  </button>
                ) : (
                  <button
                    type="button"
                    className="onboarding__text-btn"
                    onClick={() => setSubjects(STARTER_SUBJECTS.map((subject) => ({ ...subject })))}
                  >
                    Use quick-start list
                  </button>
                )}
              </div>

              {subjects.length > 0 ? (
                <ul className="onboarding__pills" aria-label="Added courses">
                  {subjects.map((subject) => (
                    <li
                      key={subject.id}
                      className="onboarding__pill"
                      style={{ '--course-color': subject.color } as CSSProperties}
                    >
                      <span className="onboarding__pill-dot" aria-hidden="true" />
                      <span className="onboarding__pill-label">
                        {subject.code ? <strong>{subject.code}</strong> : null}
                        <span>{subject.name}</span>
                        <small>{subject.weeklyGoalHours}h/wk</small>
                      </span>
                      <button
                        type="button"
                        className="onboarding__pill-remove"
                        onClick={() => removeCourse(subject.id)}
                        aria-label={`Remove ${subject.name}`}
                      >
                        <Icon name="close" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="onboarding__empty-hint">
                  You can continue without courses and add them later from Study Hub.
                </p>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="onboarding__step">
              <p className="onboarding__lead">
                Keep the starter habits that fit your routine. Unselect any you want to skip for now.
              </p>

              <div className="onboarding__habits">
                {STARTER_HABITS.map((habit) => {
                  const selected = selectedHabitIds.includes(habit.id)
                  const targetHint =
                    habit.kind === 'negative'
                      ? `Target: ${habit.target} ${habit.unit}/day`
                      : `${habit.target} ${habit.unit}/day`
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      className={`onboarding__habit-card ${selected ? 'onboarding__habit-card--selected' : ''}`}
                      style={{ '--habit-color': habit.color } as CSSProperties}
                      aria-pressed={selected}
                      onClick={() => toggleHabit(habit.id)}
                    >
                      <span className="onboarding__habit-icon" aria-hidden="true">
                        <HabitIcon value={habit.emoji} />
                      </span>
                      <span className="onboarding__habit-info">
                        <strong>{habit.name}</strong>
                        {habit.description && <small>{habit.description}</small>}
                        <em>{targetHint}</em>
                      </span>
                      <span className="onboarding__habit-check" aria-hidden="true">
                        {selected && <Icon name="check" />}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <footer className="modal__footer onboarding__footer">
          <div className="onboarding__progress" aria-label={`Step ${step + 1} of ${TOTAL_STEPS}`}>
            <div className="onboarding__dots" aria-hidden="true">
              {Array.from({ length: TOTAL_STEPS }, (_, index) => (
                <span
                  key={index}
                  className={`onboarding__dot ${index === step ? 'onboarding__dot--active' : index < step ? 'onboarding__dot--done' : ''}`}
                />
              ))}
            </div>
            <span className="onboarding__step-count">
              {step + 1} of {TOTAL_STEPS}
            </span>
          </div>

          <div className="onboarding__actions">
            {step === 0 ? (
              <button type="button" className="button button--ghost" onClick={onSkip}>
                Skip
              </button>
            ) : (
              <button
                type="button"
                className="button button--ghost"
                onClick={() => setStep((current) => Math.max(0, current - 1))}
              >
                Back
              </button>
            )}

            {step < TOTAL_STEPS - 1 ? (
              <button
                type="button"
                className="button button--primary"
                onClick={() => setStep((current) => Math.min(TOTAL_STEPS - 1, current + 1))}
              >
                Next
              </button>
            ) : (
              <button type="button" className="button button--primary" onClick={handleFinish}>
                Start using Stride
              </button>
            )}
          </div>
        </footer>
      </section>
    </div>
  )
}
