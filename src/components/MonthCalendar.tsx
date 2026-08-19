import { useEffect, useMemo, useState } from 'react'
import { addMonths, formatMonthYear, getCalendarGrid, isSameDay, startOfMonth, toDateKey } from '../lib/date'
import { Icon } from './Icon'

interface MonthCalendarProps {
  selectedDate: Date
  onSelectDate: (date: Date) => void
  markedDates?: Set<string>
  label?: string
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function MonthCalendar({ selectedDate, onSelectDate, markedDates = new Set(), label = 'Calendar' }: MonthCalendarProps) {
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(selectedDate))

  useEffect(() => {
    setVisibleMonth(startOfMonth(selectedDate))
  }, [selectedDate])

  const days = useMemo(() => getCalendarGrid(visibleMonth), [visibleMonth])

  return (
    <section className="month-calendar card" aria-label={label}>
      <header className="month-calendar__header">
        <button className="icon-button" onClick={() => setVisibleMonth((current) => addMonths(current, -1))} aria-label="Previous month"><Icon name="chevron-left" /></button>
        <div><span className="eyebrow">{label.toUpperCase()}</span><h2>{formatMonthYear(visibleMonth)}</h2></div>
        <button className="icon-button" onClick={() => setVisibleMonth((current) => addMonths(current, 1))} aria-label="Next month"><Icon name="chevron-right" /></button>
      </header>
      <div className="month-calendar__weekdays">{WEEKDAYS.map((day) => <span key={day}>{day}</span>)}</div>
      <div className="month-calendar__grid">
        {days.map((date) => {
          const key = toDateKey(date)
          const outside = date.getMonth() !== visibleMonth.getMonth()
          return (
            <button
              key={key}
              className={`${outside ? 'outside' : ''} ${isSameDay(date, selectedDate) ? 'selected' : ''} ${isSameDay(date, new Date()) ? 'today' : ''} ${markedDates.has(key) ? 'marked' : ''}`}
              onClick={() => onSelectDate(date)}
              aria-label={`${key}${markedDates.has(key) ? ', has a note' : ''}`}
            >
              <span>{date.getDate()}</span>
              {markedDates.has(key) && <i />}
            </button>
          )
        })}
      </div>
    </section>
  )
}
