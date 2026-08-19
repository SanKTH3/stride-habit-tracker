import { useEffect, useState } from 'react'
import { useAuth } from './context/AuthContext'
import { useTracker } from './hooks/useTracker'
import type { AppView, Habit } from './types'
import { Sidebar } from './components/Sidebar'
import { LoginScreen } from './components/LoginScreen'
import { HabitModal } from './components/HabitModal'
import { TodayPage } from './pages/TodayPage'
import { HabitsPage } from './pages/HabitsPage'
import { InsightsPage } from './pages/InsightsPage'
import { SettingsPage } from './pages/SettingsPage'
import { NotesPage } from './pages/NotesPage'
import { DeadlinesPage } from './pages/DeadlinesPage'
import { ReminderAlerts } from './components/ReminderAlerts'
import { Icon } from './components/Icon'

function isDarkColor(hex: string) {
  const value = hex.replace('#', '')
  if (!/^[0-9a-f]{6}$/i.test(value)) return false
  const [red, green, blue] = [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16) / 255)
  const [r, g, b] = [red, green, blue].map((channel) => channel <= .03928 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4)
  return .2126 * r + .7152 * g + .0722 * b < .28
}

function safeHexColor(value: string, fallback: string) {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback
}

export default function App() {
  const { user, loading: authLoading, configured, configurationError, authError, signIn, continueAsGuest, signOutUser } = useAuth()
  const tracker = useTracker(user)
  const [view, setView] = useState<AppView>('today')
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [habitModalOpen, setHabitModalOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)

  const preferences = tracker.data.preferences

  useEffect(() => {
    const root = document.documentElement
    const accent = safeHexColor(preferences.accent, '#2f7767')
    const pageColor = safeHexColor(preferences.pageColor, '#f4f1ea')
    const dark = isDarkColor(pageColor)
    root.style.setProperty('--accent', accent)
    root.style.setProperty('--bg', pageColor)
    root.style.setProperty('--surface', `color-mix(in srgb, ${pageColor} ${dark ? 84 : 10}%, #ffffff)`)
    root.style.setProperty('--surface-2', `color-mix(in srgb, ${pageColor} ${dark ? 76 : 20}%, #ffffff)`)
    root.style.setProperty('--surface-3', `color-mix(in srgb, ${pageColor} ${dark ? 66 : 34}%, #ffffff)`)
    root.style.setProperty('--text', dark ? '#f4f7f5' : '#26322e')
    root.style.setProperty('--muted', dark ? 'rgba(244, 247, 245, .68)' : '#68766f')
    root.style.setProperty('--subtle', dark ? 'rgba(244, 247, 245, .48)' : '#8c9791')
    root.style.setProperty('--border', `color-mix(in srgb, ${pageColor} ${dark ? 58 : 40}%, #ffffff)`)
    root.style.setProperty('--shadow', dark ? '0 12px 40px rgba(0, 0, 0, .2)' : '0 12px 40px rgba(45, 55, 51, .06)')
    root.style.colorScheme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', pageColor)
    document.title = '.stride'
    const favicon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]')
    const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="${accent}"/><text x="32" y="43" fill="white" font-family="Manrope,Arial,sans-serif" font-size="34" font-weight="800" text-anchor="middle">S</text></svg>`
    if (favicon) favicon.href = `data:image/svg+xml,${encodeURIComponent(faviconSvg)}`
  }, [preferences.accent, preferences.pageColor])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [view])

  function openNewHabit() {
    setEditingHabit(null)
    setHabitModalOpen(true)
  }

  function openEditHabit(habit: Habit) {
    setEditingHabit(habit)
    setHabitModalOpen(true)
  }

  function exportData() {
    const blob = new Blob([JSON.stringify({
      exportedAt: new Date().toISOString(),
      version: 1,
      ...tracker.data,
    }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `stride-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (authLoading) return <div className="app-loader"><span className="brand__mark">S</span><i /></div>
  if (!user) return <LoginScreen configured={configured} configurationError={configurationError} authError={authError} onSignIn={signIn} onDemo={continueAsGuest} />
  if (tracker.loading) return <div className="app-loader"><span className="brand__mark">S</span><i /><p>Preparing your space…</p></div>

  return (
    <div className="app-shell">
      <Sidebar view={view} onChangeView={setView} user={user} open={sidebarOpen} onClose={() => setSidebarOpen(false)} onAddHabit={openNewHabit} onSignOut={() => void signOutUser()} />
      <main className="main-content">
        {view === 'today' && <TodayPage selectedDate={selectedDate} onSelectDate={setSelectedDate} habits={tracker.data.habits} logs={tracker.data.logs} deadlines={tracker.data.deadlines} preferences={preferences} onUpdateValue={(date, id, value) => void tracker.updateValue(date, id, value)} onCreateNote={(date, note, mood) => void tracker.createNote(date, note, mood)} onOpenNotes={() => setView('notes')} onOpenDeadlines={() => setView('deadlines')} onSaveDeadline={(deadline) => void tracker.saveDeadline(deadline)} onEditHabit={openEditHabit} onAddHabit={openNewHabit} onReorderHabits={(activeId, targetId, visibleIds) => void tracker.reorderHabits(activeId, targetId, visibleIds)} onOpenMenu={() => setSidebarOpen(true)} syncing={tracker.syncing} isDemo={Boolean(user.isDemo)} />}
        {view === 'habits' && <HabitsPage selectedDate={selectedDate} onSelectDate={setSelectedDate} habits={tracker.data.habits} logs={tracker.data.logs} onAdd={openNewHabit} onEdit={openEditHabit} onDelete={(id) => void tracker.deleteHabit(id)} onReorder={(activeId, targetId, visibleIds) => void tracker.reorderHabits(activeId, targetId, visibleIds)} onOpenMenu={() => setSidebarOpen(true)} />}
        {view === 'notes' && <NotesPage logs={tracker.data.logs} selectedDate={selectedDate} onSelectDate={setSelectedDate} onCreateNote={(date, note, mood) => void tracker.createNote(date, note, mood)} onSaveNote={(date, note) => void tracker.saveNote(date, note)} onDeleteNote={(date, noteId) => void tracker.deleteNote(date, noteId)} onOpenMenu={() => setSidebarOpen(true)} />}
        {view === 'deadlines' && <DeadlinesPage deadlines={tracker.data.deadlines} onSave={(deadline) => void tracker.saveDeadline(deadline)} onDelete={(id) => void tracker.deleteDeadline(id)} onOpenMenu={() => setSidebarOpen(true)} />}
        {view === 'insights' && <InsightsPage habits={tracker.data.habits} logs={tracker.data.logs} onOpenMenu={() => setSidebarOpen(true)} />}
        {view === 'settings' && <SettingsPage preferences={preferences} user={user} firebaseConfigured={configured} firebaseError={configurationError} onUpdate={(updates) => void tracker.updatePreferences(updates)} onResetDemo={tracker.resetDemo} onExport={exportData} onSignIn={signIn} onSignOut={signOutUser} onOpenMenu={() => setSidebarOpen(true)} />}
      </main>

      {habitModalOpen && <HabitModal habit={editingHabit} onClose={() => setHabitModalOpen(false)} onSave={(habit) => { void tracker.saveHabit(habit); setHabitModalOpen(false) }} />}

      <ReminderAlerts deadlines={tracker.data.deadlines} onOpen={() => setView('deadlines')} />

      {(tracker.error || authError) && <div className="error-toast"><Icon name="info" /><span>{tracker.error || authError}</span></div>}
    </div>
  )
}
