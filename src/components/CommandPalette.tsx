import { useEffect, useMemo, useRef, useState } from 'react'
import type { AppView, Habit } from '../types'
import { isHabitComplete } from '../lib/tracker'
import { Icon, type IconName } from './Icon'
import { HabitIcon } from './HabitIcon'

export interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  habits: Habit[]
  todayValues: Record<string, number>
  isRestDay: boolean
  onNavigate: (view: AppView) => void
  onQuickAddTask: (title: string) => void
  onToggleHabit: (habit: Habit) => void
  onAddHabit: () => void
  onOpenWeeklyReview: () => void
  onToggleRestDay: () => void
  onApplyTheme: (accent: string, pageColor: string) => void
}

type CommandGroup = 'Quick Capture' | 'Navigation' | 'Quick Actions' | "Today's Habits"

interface CommandItem {
  id: string
  group: CommandGroup
  label: string
  hint?: string
  meta?: string
  icon?: IconName
  emoji?: string
  keywords: string
  run: () => void
}

const NAV_COMMANDS: { view: AppView; label: string; hint: string; icon: IconName; keywords: string }[] = [
  { view: 'today', label: 'Go to .overview', hint: 'Daily dashboard & priorities', icon: 'home', keywords: 'overview today home dashboard command center' },
  { view: 'study', label: 'Go to .study', hint: 'Subjects, topics & focus sessions', icon: 'book', keywords: 'study subjects courses topics goals focus' },
  { view: 'habits', label: 'Go to .habits', hint: 'Manage and track routines', icon: 'habits', keywords: 'habits routines streaks' },
  { view: 'deadlines', label: 'Go to .deadlines', hint: 'Exams, assignments & due dates', icon: 'deadline', keywords: 'deadlines exams assignments homework due' },
  { view: 'notes', label: 'Go to .notes', hint: 'Daily reflections & mood journal', icon: 'notes', keywords: 'notes journal reflections mood' },
  { view: 'insights', label: 'Go to .insights', hint: 'Trends, heatmaps & analytics', icon: 'chart', keywords: 'insights analytics stats charts trends' },
  { view: 'settings', label: 'Go to .settings', hint: 'Appearance, backups & account', icon: 'settings', keywords: 'settings preferences theme export import account' },
]

export function CommandPalette({
  open,
  onClose,
  habits,
  todayValues,
  isRestDay,
  onNavigate,
  onQuickAddTask,
  onToggleHabit,
  onAddHabit,
  onOpenWeeklyReview,
  onToggleRestDay,
  onApplyTheme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setSelectedIndex(0)
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [open])

  const activeHabits = useMemo(
    () => habits.filter((habit) => !habit.archived),
    [habits],
  )

  const items = useMemo<CommandItem[]>(() => {
    const trimmed = query.trim()
    const normalized = trimmed.toLowerCase()
    const result: CommandItem[] = []

    if (trimmed.length > 0) {
      result.push({
        id: 'quick-add-task',
        group: 'Quick Capture',
        label: `Add task for today: "${trimmed}"`,
        hint: 'Create a daily task immediately',
        meta: 'Enter',
        icon: 'plus',
        keywords: trimmed,
        run: () => {
          onQuickAddTask(trimmed)
          onClose()
        },
      })
    }

    const baseCommands: CommandItem[] = [
      ...NAV_COMMANDS.map((nav) => ({
        id: `nav-${nav.view}`,
        group: 'Navigation' as const,
        label: nav.label,
        hint: nav.hint,
        icon: nav.icon,
        keywords: nav.keywords,
        run: () => {
          onNavigate(nav.view)
          onClose()
        },
      })),
      {
        id: 'action-weekly-review',
        group: 'Quick Actions',
        label: 'Start Guided Weekly Review',
        hint: 'Reflect on wins, study balance & next week',
        icon: 'sparkle',
        keywords: 'weekly review reflect summary recap guided',
        run: () => {
          onOpenWeeklyReview()
          onClose()
        },
      },
      {
        id: 'action-new-habit',
        group: 'Quick Actions',
        label: 'Create new habit',
        hint: 'Add a check, count, or duration habit',
        icon: 'plus',
        keywords: 'create add new habit routine',
        run: () => {
          onAddHabit()
          onClose()
        },
      },
      {
        id: 'action-rest-day',
        group: 'Quick Actions',
        label: 'Toggle Today as Rest Day',
        hint: isRestDay ? 'Rest day is active — click to turn off' : 'Protect your streaks while taking a break',
        meta: isRestDay ? 'Active' : 'Off',
        icon: 'moon',
        keywords: 'rest day break pause streak toggle',
        run: () => {
          onToggleRestDay()
          onClose()
        },
      },
      {
        id: 'theme-soft-slate',
        group: 'Quick Actions',
        label: 'Switch to Soft Slate (Dark)',
        hint: 'Apply the dark Soft Slate palette',
        meta: 'Dark',
        icon: 'moon',
        keywords: 'theme dark mode soft slate palette appearance',
        run: () => {
          onApplyTheme('#5fb3a1', '#181f21')
          onClose()
        },
      },
      {
        id: 'theme-warm-paper',
        group: 'Quick Actions',
        label: 'Switch to Warm Paper (Light)',
        hint: 'Apply the light Warm Paper palette',
        meta: 'Light',
        icon: 'sun',
        keywords: 'theme light mode warm paper palette appearance',
        run: () => {
          onApplyTheme('#2f7767', '#f4f1ea')
          onClose()
        },
      },
      ...activeHabits.map((habit) => {
        const currentValue = todayValues[habit.id] ?? 0
        const done = isHabitComplete(habit, currentValue)
        const meta = habit.trackingType === 'check'
          ? (done ? 'Done' : 'Check off')
          : `${currentValue}/${habit.target}${habit.unit ? ` ${habit.unit}` : ''}`
        const hint = habit.trackingType === 'check'
          ? (done ? 'Press Enter to uncheck for today' : 'Press Enter to check off for today')
          : 'Press Enter to log +1 for today'
        return {
          id: `habit-${habit.id}`,
          group: "Today's Habits" as const,
          label: habit.name,
          hint,
          meta,
          emoji: habit.emoji,
          keywords: `habit log track ${habit.name} ${habit.description ?? ''} ${habit.unit}`,
          run: () => {
            onToggleHabit(habit)
            onClose()
          },
        }
      }),
    ]

    for (const command of baseCommands) {
      if (!normalized) {
        result.push(command)
        continue
      }
      const haystack = `${command.label} ${command.hint ?? ''} ${command.keywords}`.toLowerCase()
      if (haystack.includes(normalized)) {
        result.push(command)
      }
    }

    return result
  }, [
    activeHabits,
    isRestDay,
    onAddHabit,
    onApplyTheme,
    onClose,
    onNavigate,
    onOpenWeeklyReview,
    onQuickAddTask,
    onToggleHabit,
    onToggleRestDay,
    query,
    todayValues,
  ])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  const clampedIndex = items.length > 0 ? Math.min(selectedIndex, items.length - 1) : 0

  useEffect(() => {
    if (!open) return
    const activeEl = itemRefs.current[clampedIndex]
    activeEl?.scrollIntoView({ block: 'nearest' })
  }, [clampedIndex, open])

  useEffect(() => {
    if (!open) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        if (items.length === 0) return
        setSelectedIndex((prev) => (prev + 1) % items.length)
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        if (items.length === 0) return
        setSelectedIndex((prev) => (prev - 1 + items.length) % items.length)
        return
      }
      if (event.key === 'Enter') {
        const selected = items[clampedIndex]
        if (!selected) return
        event.preventDefault()
        selected.run()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [clampedIndex, items, onClose, open])

  if (!open) return null

  const groupedItems: { group: CommandGroup; entries: { item: CommandItem; index: number }[] }[] = []
  items.forEach((item, index) => {
    const existing = groupedItems.find((entry) => entry.group === item.group)
    if (existing) {
      existing.entries.push({ item, index })
    } else {
      groupedItems.push({ group: item.group, entries: [{ item, index }] })
    }
  })

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="command-palette"
        role="dialog"
        aria-modal="true"
        aria-label="Quick-Capture Command Palette"
      >
        <div className="command-palette__search">
          <Icon name="search" className="command-palette__search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="command-palette__input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Jump to a page, log a habit, or type a task to add…"
            aria-label="Search commands, habits, or add a task"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              className="icon-button icon-button--small"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
              aria-label="Clear search"
            >
              <Icon name="close" />
            </button>
          )}
          <kbd className="command-palette__kbd">Esc</kbd>
        </div>

        <div className="command-palette__list" role="listbox" aria-label="Available commands">
          {groupedItems.length === 0 ? (
            <div className="command-palette__empty">
              <p>No matching commands.</p>
            </div>
          ) : (
            groupedItems.map(({ group, entries }) => (
              <div key={group} className="command-palette__group">
                <span className="command-palette__group-label">{group}</span>
                {entries.map(({ item, index }) => {
                  const active = index === clampedIndex
                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        itemRefs.current[index] = el
                      }}
                      type="button"
                      role="option"
                      aria-selected={active}
                      className={`command-palette__item ${active ? 'command-palette__item--active' : ''}`}
                      onMouseEnter={() => setSelectedIndex(index)}
                      onClick={() => item.run()}
                    >
                      <span className="command-palette__item-icon" aria-hidden="true">
                        {item.emoji ? (
                          <HabitIcon value={item.emoji} />
                        ) : item.icon ? (
                          <Icon name={item.icon} />
                        ) : null}
                      </span>
                      <span className="command-palette__item-text">
                        <strong>{item.label}</strong>
                        {item.hint && <small>{item.hint}</small>}
                      </span>
                      {item.meta && (
                        <span className="command-palette__item-meta">{item.meta}</span>
                      )}
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        <footer className="command-palette__footer">
          <span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
          <span><kbd>↵</kbd> Run</span>
          <span><kbd>Esc</kbd> Close</span>
        </footer>
      </section>
    </div>
  )
}
