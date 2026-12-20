import { useEffect, useRef, useState } from 'react'
import type { Habit, StudySession, Subject } from '../types'
import { toDateKey } from '../lib/date'
import { makeId } from '../lib/tracker'
import { Icon } from './Icon'

interface FocusTimerBarProps {
  subjects: Subject[]
  weeklyHours: Record<string, number>
  habits: Habit[]
  selectedDate: Date
  onCompleteSession: (session: StudySession) => void
  onOpenStudy: () => void
}

type TimerPreset = '25' | '50' | 'custom' | 'stopwatch'

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(587.33, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18)
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.45)
  } catch {
    // AudioContext may be blocked if not triggered cleanly.
  }
}

function formatClock(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function FocusTimerBar({
  subjects,
  weeklyHours,
  habits,
  selectedDate,
  onCompleteSession,
  onOpenStudy,
}: FocusTimerBarProps) {
  const activeHabits = habits.filter((h) => !h.archived)
  const defaultHabit = activeHabits.find((h) => h.id === 'focused-study' || h.id === 'focus-sessions') ?? activeHabits[0]

  const [preset, setPreset] = useState<TimerPreset>('25')
  const [customMinutes, setCustomMinutes] = useState('35')
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [running, setRunning] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id ?? '')
  const [habitId, setHabitId] = useState<string>(defaultHabit?.id ?? '')
  const [intention, setIntention] = useState('')
  const [loggedBanner, setLoggedBanner] = useState<string | null>(null)
  const bannerTimer = useRef<number | null>(null)

  useEffect(() => {
    if (subjectId && !subjects.some((s) => s.id === subjectId)) {
      setSubjectId(subjects[0]?.id ?? '')
    }
  }, [subjects, subjectId])

  useEffect(() => {
    if (!running) return
    const interval = window.setInterval(() => {
      if (preset === 'stopwatch') {
        setElapsedSeconds((prev) => prev + 1)
      } else {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            window.clearInterval(interval)
            setRunning(false)
            const totalMins = preset === '25' ? 25 : preset === '50' ? 50 : Math.max(1, Number(customMinutes) || 25)
            finishSession(totalMins)
            return 0
          }
          return prev - 1
        })
      }
    }, 1000)
    return () => window.clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, preset, customMinutes, subjectId, habitId, intention, selectedDate])

  function finishSession(durationMinutes: number) {
    if (durationMinutes < 1) return
    playChime()
    const session: StudySession = {
      id: makeId('session'),
      ...(subjectId ? { subjectId } : {}),
      ...(habitId ? { habitId } : {}),
      ...(intention.trim() ? { intention: intention.trim() } : {}),
      durationMinutes,
      completedAt: new Date().toISOString(),
      date: toDateKey(selectedDate),
    }
    onCompleteSession(session)
    const subjectName = subjects.find((s) => s.id === subjectId)?.code || subjects.find((s) => s.id === subjectId)?.name
    const habitName = activeHabits.find((h) => h.id === habitId)?.name
    const parts = [`Logged ${durationMinutes}m`]
    if (subjectName) parts.push(`to ${subjectName}`)
    if (habitName) parts.push(`+ ${habitName}`)
    setLoggedBanner(parts.join(' '))
    if (bannerTimer.current) window.clearTimeout(bannerTimer.current)
    bannerTimer.current = window.setTimeout(() => setLoggedBanner(null), 5000)
    setIntention('')
  }

  function selectPreset(next: TimerPreset) {
    setRunning(false)
    setPreset(next)
    setElapsedSeconds(0)
    if (next === '25') setSecondsLeft(25 * 60)
    else if (next === '50') setSecondsLeft(50 * 60)
    else if (next === 'custom') setSecondsLeft(Math.max(1, Number(customMinutes) || 35) * 60)
    else setSecondsLeft(0)
  }

  function handleReset() {
    setRunning(false)
    setElapsedSeconds(0)
    if (preset === '25') setSecondsLeft(25 * 60)
    else if (preset === '50') setSecondsLeft(50 * 60)
    else if (preset === 'custom') setSecondsLeft(Math.max(1, Number(customMinutes) || 35) * 60)
    else setSecondsLeft(0)
  }

  function handleCompleteNow() {
    setRunning(false)
    if (preset === 'stopwatch') {
      const mins = Math.max(1, Math.round(elapsedSeconds / 60))
      finishSession(mins)
      setElapsedSeconds(0)
    } else {
      const targetMins = preset === '25' ? 25 : preset === '50' ? 50 : Math.max(1, Number(customMinutes) || 35)
      const workedSeconds = targetMins * 60 - secondsLeft
      const mins = workedSeconds >= 60 ? Math.round(workedSeconds / 60) : targetMins
      finishSession(mins)
      handleReset()
    }
  }

  const displayClock = preset === 'stopwatch' ? formatClock(elapsedSeconds) : formatClock(secondsLeft)

  return (
    <section className={`focus-bar card ${running ? 'focus-bar--running' : ''}`}>
      <div className="focus-bar__top">
        <div className="focus-bar__courses">
          {subjects.length ? (
            subjects.map((subject) => (
              <button
                key={subject.id}
                type="button"
                className={`course-chip ${subjectId === subject.id ? 'course-chip--active' : ''}`}
                style={{ '--course-color': subject.color } as React.CSSProperties}
                onClick={() => setSubjectId(subjectId === subject.id ? '' : subject.id)}
                title={`${subject.name} — ${(weeklyHours[subject.id] ?? 0).toFixed(1)}h / ${subject.weeklyGoalHours}h this week`}
              >
                <i />
                <span>{subject.code || subject.name}</span>
                <b>{(weeklyHours[subject.id] ?? 0).toFixed(1)}h</b>
              </button>
            ))
          ) : (
            <button type="button" className="course-chip" onClick={onOpenStudy}>
              <Icon name="plus" /> <span>Add a course in .study</span>
            </button>
          )}
        </div>

        <div className="focus-bar__controls">
          <div className="focus-bar__clock" aria-live="polite">{displayClock}</div>
          <button
            type="button"
            className="button button--primary button--small"
            onClick={() => setRunning((r) => !r)}
          >
            <Icon name={running ? 'pause' : 'play'} />
            {running ? 'Pause' : preset === '50' ? 'Deep Work' : preset === 'stopwatch' ? 'Start' : 'Focus'}
          </button>
          {(running || elapsedSeconds > 0 || (preset !== 'stopwatch' && secondsLeft !== (preset === '25' ? 25 : preset === '50' ? 50 : Math.max(1, Number(customMinutes) || 35)) * 60)) && (
            <button
              type="button"
              className="button button--soft button--small"
              onClick={handleCompleteNow}
              title="Finish and log session now"
            >
              <Icon name="check" /> Log
            </button>
          )}
          <button
            type="button"
            className="icon-button icon-button--small"
            onClick={() => setExpanded((e) => !e)}
            aria-label="Toggle focus timer options"
            title="Timer presets & habit link"
          >
            <Icon name="sliders" />
          </button>
        </div>
      </div>

      {loggedBanner && (
        <div className="focus-bar__banner" role="status">
          <Icon name="sparkle" /> <span>{loggedBanner}</span>
        </div>
      )}

      {expanded && (
        <div className="focus-bar__drawer">
          <div className="focus-bar__presets">
            <button type="button" className={preset === '25' ? 'active' : ''} onClick={() => selectPreset('25')}>25m Pomodoro</button>
            <button type="button" className={preset === '50' ? 'active' : ''} onClick={() => selectPreset('50')}>50m Deep Work</button>
            <button type="button" className={preset === 'custom' ? 'active' : ''} onClick={() => selectPreset('custom')}>Custom</button>
            <button type="button" className={preset === 'stopwatch' ? 'active' : ''} onClick={() => selectPreset('stopwatch')}>Stopwatch</button>
            {preset === 'custom' && (
              <label className="focus-bar__custom-mins">
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={customMinutes}
                  onChange={(e) => {
                    setCustomMinutes(e.target.value)
                    const n = Math.max(1, Number(e.target.value) || 1)
                    if (!running) setSecondsLeft(n * 60)
                  }}
                />
                <span>min</span>
              </label>
            )}
            <button type="button" className="button button--ghost button--small" onClick={handleReset}>Reset</button>
          </div>

          <div className="focus-bar__meta">
            <input
              type="text"
              value={intention}
              onChange={(e) => setIntention(e.target.value)}
              placeholder="Session intention (e.g. Finish problem set #4)…"
              aria-label="Session intention"
            />
            <select
              value={habitId}
              onChange={(e) => setHabitId(e.target.value)}
              aria-label="Auto-log to habit"
            >
              <option value="">No linked habit</option>
              {activeHabits.map((h) => (
                <option key={h.id} value={h.id}>Auto-log → {h.emoji} {h.name}</option>
              ))}
            </select>
          </div>
        </div>
      )}
    </section>
  )
}
