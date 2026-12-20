import { useEffect, useMemo, useState } from 'react'
import type { DayLog, ReflectionNote } from '../types'
import { formatLongDate, fromDateKey, relativeDate, toDateKey } from '../lib/date'
import { Icon } from '../components/Icon'
import { MonthCalendar } from '../components/MonthCalendar'

interface NotesPageProps {
  logs: Record<string, DayLog>
  selectedDate: Date
  onSelectDate: (date: Date) => void
  onCreateNote: (date: string, text: string, mood?: number) => void
  onSaveNote: (date: string, note: ReflectionNote) => void
  onDeleteNote: (date: string, noteId: string) => void
  onOpenMenu: () => void
}

const MOODS = ['◔', '◑', '●', '◕', '☀']

function NoteAccordion({ note, open, onToggle, onSave, onDelete }: { note: ReflectionNote; open: boolean; onToggle: () => void; onSave: (note: ReflectionNote) => void; onDelete: () => void }) {
  const [text, setText] = useState(note.text)
  const [mood, setMood] = useState(note.mood)

  useEffect(() => { setText(note.text); setMood(note.mood) }, [note])

  const time = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date(note.createdAt))

  return (
    <article className={`day-note card ${open ? 'day-note--open' : ''}`}>
      <button className="day-note__summary" onClick={onToggle} aria-expanded={open}>
        <span className="note-list-item__mood">{note.mood ? MOODS[note.mood - 1] : '•'}</span>
        <span><strong>{time}</strong><small>{note.text}</small></span>
        <Icon name="chevron-right" />
      </button>
      {open && <div className="day-note__body">
        <div className="mood-picker mood-picker--notes"><span>Mood for this note</span>{MOODS.map((face, index) => <button key={face} className={mood === index + 1 ? 'active' : ''} onClick={() => setMood(index + 1)} aria-label={`Mood ${index + 1} of 5`}>{face}</button>)}</div>
        <textarea value={text} onChange={(event) => setText(event.target.value)} rows={6} aria-label={`Note from ${time}`} />
        <footer><button className="button button--ghost button--small note-delete" onClick={() => window.confirm('Delete this note?') && onDelete()}><Icon name="trash" /> Delete</button><button className="button button--primary button--small" disabled={!text.trim()} onClick={() => onSave({ ...note, text: text.trim(), mood, updatedAt: new Date().toISOString() })}>Save changes</button></footer>
      </div>}
    </article>
  )
}

export function NotesPage({ logs, selectedDate, onSelectDate, onCreateNote, onSaveNote, onDeleteNote, onOpenMenu }: NotesPageProps) {
  const dateKey = toDateKey(selectedDate)
  const selectedNotes = useMemo(() => [...(logs[dateKey]?.notes ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [dateKey, logs])
  const [draft, setDraft] = useState('')
  const [mood, setMood] = useState<number>()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => { setDraft(''); setMood(undefined); setExpandedId(null) }, [dateKey])

  const markedDates = useMemo(() => new Set(
    Object.values(logs).filter((log) => Boolean(log.notes?.length)).map((log) => log.date),
  ), [logs])

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return []
    const matches: { date: string; note: ReflectionNote }[] = []
    Object.values(logs).forEach((log) => {
      (log.notes ?? []).forEach((note) => {
        if (note.text.toLowerCase().includes(query)) {
          matches.push({ date: log.date, note })
        }
      })
    })
    return matches.sort((a, b) => b.note.createdAt.localeCompare(a.note.createdAt))
  }, [logs, searchQuery])

  function addNote() {
    if (!draft.trim()) return
    onCreateNote(dateKey, draft.trim(), mood)
    setDraft('')
    setMood(undefined)
  }

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header__title"><button className="icon-button mobile-menu" onClick={onOpenMenu} aria-label="Open navigation"><Icon name="menu" /></button><div><span className="eyebrow">YOUR JOURNAL</span><h1>Notes</h1><p>Choose a date, search past thoughts, or add a new note.</p></div></div>
      </header>

      <div className="notes-search card">
        <Icon name="search" />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Search all notes across dates…"
          aria-label="Search all notes"
        />
        {searchQuery && (
          <button className="icon-button icon-button--small" onClick={() => setSearchQuery('')} aria-label="Clear search">
            <Icon name="close" />
          </button>
        )}
      </div>

      {searchQuery.trim() && (
        <section className="notes-search-results card" aria-label="Search results">
          <div className="notes-search-results__header">
            <span className="eyebrow">SEARCH RESULTS</span>
            <span>{searchResults.length} {searchResults.length === 1 ? 'match' : 'matches'}</span>
          </div>
          {searchResults.length ? (
            <div className="notes-search-results__list">
              {searchResults.map(({ date, note }) => (
                <button
                  key={`${date}-${note.id}`}
                  className="notes-search-result"
                  onClick={() => {
                    onSelectDate(fromDateKey(date))
                    setSearchQuery('')
                    setTimeout(() => setExpandedId(note.id), 0)
                  }}
                >
                  <span className="note-list-item__mood">{note.mood ? MOODS[note.mood - 1] : '•'}</span>
                  <div>
                    <strong>{formatLongDate(fromDateKey(date))}</strong>
                    <small>{note.text}</small>
                  </div>
                  <Icon name="chevron-right" />
                </button>
              ))}
            </div>
          ) : (
            <p className="notes-search-results__empty">No notes matched “{searchQuery.trim()}”.</p>
          )}
        </section>
      )}

      <section className="notes-workspace">
        <MonthCalendar selectedDate={selectedDate} onSelectDate={onSelectDate} markedDates={markedDates} label="Notes calendar" />
        <div className="day-notes-panel">
          <article className="note-composer card">
            <header><div><span className="eyebrow">{relativeDate(selectedDate).toUpperCase()}</span><h2>{formatLongDate(selectedDate)}</h2></div><span className="notes-count">{selectedNotes.length} {selectedNotes.length === 1 ? 'note' : 'notes'}</span></header>
            <div className="mood-picker mood-picker--notes"><span>How did this moment feel?</span>{MOODS.map((face, index) => <button key={face} className={mood === index + 1 ? 'active' : ''} onClick={() => setMood(index + 1)} aria-label={`New note mood ${index + 1} of 5`}>{face}</button>)}</div>
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Add a thought, observation, or reminder for this day…" rows={5} />
            <footer><span>{draft.length} characters</span><button className="button button--primary" disabled={!draft.trim()} onClick={addNote}><Icon name="plus" /> Add note</button></footer>
          </article>

          <section className="selected-day-notes" aria-label={`Notes for ${formatLongDate(selectedDate)}`}>
            {selectedNotes.length ? selectedNotes.map((note) => <NoteAccordion key={note.id} note={note} open={expandedId === note.id} onToggle={() => setExpandedId((current) => current === note.id ? null : note.id)} onSave={(updated) => onSaveNote(dateKey, updated)} onDelete={() => onDeleteNote(dateKey, note.id)} />) : <div className="empty-state card"><div>✎</div><h3>No notes for this day</h3><p>Add as many separate notes as you need. They will stay grouped under this date.</p></div>}
          </section>
        </div>
      </section>
    </div>
  )
}
