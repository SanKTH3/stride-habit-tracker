import { lazy, Suspense, useEffect, useState } from 'react'
import { useAuth } from './context/AuthContext'
import { useTracker } from './hooks/useTracker'
import type { AppView, Habit } from './types'
import { Sidebar } from './components/Sidebar'
import { MobileNav } from './components/MobileNav'
import { LoginScreen } from './components/LoginScreen'
import { HabitModal } from './components/HabitModal'
import { TodayPage } from './pages/TodayPage'
import { ReminderAlerts } from './components/ReminderAlerts'
import { CommandPalette } from './components/CommandPalette'
import { WeeklyReviewModal } from './components/WeeklyReviewModal'
import { OnboardingModal } from './components/OnboardingModal'
import { Icon } from './components/Icon'
import { STARTER_HABITS } from './data/sample'
import { toDateKey } from './lib/date'
import { isHabitComplete, makeId } from './lib/tracker'

const HabitsPage = lazy(() => import('./pages/HabitsPage').then((m) => ({ default: m.HabitsPage })))
const StudyPage = lazy(() => import('./pages/StudyPage').then((m) => ({ default: m.StudyPage })))
const NotesPage = lazy(() => import('./pages/NotesPage').then((m) => ({ default: m.NotesPage })))
const DeadlinesPage = lazy(() => import('./pages/DeadlinesPage').then((m) => ({ default: m.DeadlinesPage })))
const InsightsPage = lazy(() => import('./pages/InsightsPage').then((m) => ({ default: m.InsightsPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))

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
  const [commandOpen, setCommandOpen] = useState(false)
  const [weeklyReviewOpen, setWeeklyReviewOpen] = useState(false)
  const [onboardingOpen, setOnboardingOpen] = useState(false)

  const preferences = tracker.data.preferences
  const todayKey = toDateKey(new Date())
  const isTodayRest = (preferences.restDays ?? []).includes(todayKey)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const accent = safeHexColor(preferences.accent, '#5fb3a1')
    const pageColor = safeHexColor(preferences.pageColor, '#181f21')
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
      <Sidebar view={view} onChangeView={setView} user={user} open={sidebarOpen} onClose={() => setSidebarOpen(false)} onAddHabit={openNewHabit} onOpenCommand={() => setCommandOpen(true)} onSignOut={() => void signOutUser()} />
      <main className="main-content">
        {view === 'today' && (
          <TodayPage
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            habits={tracker.data.habits}
            logs={tracker.data.logs}
            deadlines={tracker.data.deadlines}
            subjects={tracker.data.subjects}
            topics={tracker.data.topics}
            tasks={tracker.data.tasks}
            sessions={tracker.data.sessions}
            preferences={preferences}
            onUpdateValue={(date, id, value) => void tracker.updateValue(date, id, value)}
            onCreateNote={(date, note, mood) => void tracker.createNote(date, note, mood)}
            onSaveTask={(task) => void tracker.saveTask(task)}
            onToggleTask={(taskId) => void tracker.toggleTask(taskId)}
            onRolloverTasks={(targetDateKey) => void tracker.rolloverTasks(targetDateKey)}
            onDeleteTask={(taskId) => void tracker.deleteTask(taskId)}
            onReviewTopic={(topicId, confidence) => void tracker.reviewTopic(topicId, confidence)}
            onLogStudySession={(session) => void tracker.logStudySession(session)}
            onSaveDeadline={(deadline) => void tracker.saveDeadline(deadline)}
            onUpdateDashboardLayout={(dashboardLayout) => void tracker.updatePreferences({ dashboardLayout })}
            onToggleRestDay={(key) => void tracker.toggleRestDay(key)}
            onOpenWeeklyReview={() => setWeeklyReviewOpen(true)}
            onOpenNotes={() => setView('notes')}
            onOpenDeadlines={() => setView('deadlines')}
            onOpenStudy={() => setView('study')}
            onEditHabit={openEditHabit}
            onAddHabit={openNewHabit}
            onReorderHabits={(activeId, targetId, visibleIds) => void tracker.reorderHabits(activeId, targetId, visibleIds)}
            onOpenMenu={() => setSidebarOpen(true)}
            syncing={tracker.syncing}
            isDemo={Boolean(user.isDemo)}
          />
        )}
        <Suspense fallback={<div className="page-loader"><i /></div>}>
          {view === 'habits' && <HabitsPage selectedDate={selectedDate} onSelectDate={setSelectedDate} habits={tracker.data.habits} logs={tracker.data.logs} restDays={preferences.restDays} onAdd={openNewHabit} onEdit={openEditHabit} onToggleArchive={(id) => void tracker.toggleArchiveHabit(id)} onDelete={(id) => void tracker.deleteHabit(id)} onReorder={(activeId, targetId, visibleIds) => void tracker.reorderHabits(activeId, targetId, visibleIds)} onOpenMenu={() => setSidebarOpen(true)} />}
          {view === 'study' && (
            <StudyPage
              subjects={tracker.data.subjects}
              topics={tracker.data.topics}
              sessions={tracker.data.sessions}
              habits={tracker.data.habits}
              goals={tracker.data.goals}
              onSaveSubject={(subject) => void tracker.saveSubject(subject)}
              onDeleteSubject={(id) => void tracker.deleteSubject(id)}
              onSaveTopic={(topic) => void tracker.saveTopic(topic)}
              onReviewTopic={(id, confidence) => void tracker.reviewTopic(id, confidence)}
              onDeleteTopic={(id) => void tracker.deleteTopic(id)}
              onLogSession={(session) => void tracker.logStudySession(session)}
              onUpdateSession={(session) => void tracker.updateStudySession(session)}
              onDeleteSession={(id) => void tracker.deleteStudySession(id)}
              onSaveGoal={(goal) => void tracker.saveGoal(goal)}
              onDeleteGoal={(id) => void tracker.deleteGoal(id)}
              onOpenMenu={() => setSidebarOpen(true)}
            />
          )}
          {view === 'notes' && <NotesPage logs={tracker.data.logs} selectedDate={selectedDate} onSelectDate={setSelectedDate} onCreateNote={(date, note, mood) => void tracker.createNote(date, note, mood)} onSaveNote={(date, note) => void tracker.saveNote(date, note)} onDeleteNote={(date, noteId) => void tracker.deleteNote(date, noteId)} onOpenMenu={() => setSidebarOpen(true)} />}
          {view === 'deadlines' && <DeadlinesPage deadlines={tracker.data.deadlines} subjects={tracker.data.subjects} onSave={(deadline) => void tracker.saveDeadline(deadline)} onDelete={(id) => void tracker.deleteDeadline(id)} onOpenMenu={() => setSidebarOpen(true)} />}
          {view === 'insights' && <InsightsPage habits={tracker.data.habits} logs={tracker.data.logs} subjects={tracker.data.subjects} sessions={tracker.data.sessions} restDays={preferences.restDays} onOpenMenu={() => setSidebarOpen(true)} />}
          {view === 'settings' && <SettingsPage preferences={preferences} user={user} firebaseConfigured={configured} firebaseError={configurationError} onUpdate={(updates) => void tracker.updatePreferences(updates)} onResetDemo={tracker.resetDemo} onExport={exportData} onImport={(imported) => tracker.importData(imported)} onOpenOnboarding={() => setOnboardingOpen(true)} onSignIn={signIn} onSignOut={signOutUser} onOpenMenu={() => setSidebarOpen(true)} />}
        </Suspense>
      </main>

      <MobileNav view={view} onChangeView={setView} onOpenMore={() => setSidebarOpen(true)} />

      {habitModalOpen && <HabitModal habit={editingHabit} onClose={() => setHabitModalOpen(false)} onSave={(habit) => { void tracker.saveHabit(habit); setHabitModalOpen(false) }} />}

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        habits={tracker.data.habits}
        todayValues={tracker.data.logs[todayKey]?.values ?? {}}
        isRestDay={isTodayRest}
        onNavigate={setView}
        onQuickAddTask={(title) => void tracker.saveTask({
          id: makeId('task'),
          title,
          date: todayKey,
          completed: false,
          isPriority: true,
          createdAt: new Date().toISOString(),
        })}
        onToggleHabit={(habit) => {
          const current = tracker.data.logs[todayKey]?.values[habit.id] ?? 0
          const next = habit.trackingType === 'check'
            ? (isHabitComplete(habit, current) ? 0 : 1)
            : Number((current + 1).toFixed(2))
          void tracker.updateValue(todayKey, habit.id, next)
        }}
        onAddHabit={openNewHabit}
        onOpenWeeklyReview={() => setWeeklyReviewOpen(true)}
        onToggleRestDay={() => void tracker.toggleRestDay(todayKey)}
        onApplyTheme={(accent, pageColor) => void tracker.updatePreferences({ accent, pageColor })}
      />

      {weeklyReviewOpen && (
        <WeeklyReviewModal
          habits={tracker.data.habits}
          logs={tracker.data.logs}
          tasks={tracker.data.tasks}
          sessions={tracker.data.sessions}
          deadlines={tracker.data.deadlines}
          onSaveReview={(dateKey, text, mood) => void tracker.createNote(dateKey, text, mood)}
          onClose={() => setWeeklyReviewOpen(false)}
        />
      )}

      {(onboardingOpen || preferences.onboardingCompleted === false) && (
        <OnboardingModal
          initialName={preferences.displayName}
          initialAccent={preferences.accent}
          initialPageColor={preferences.pageColor}
          onSkip={() => {
            setOnboardingOpen(false)
            void tracker.updatePreferences({ onboardingCompleted: true })
          }}
          onComplete={({ displayName, accent, pageColor, subjects, selectedHabitIds }) => {
            setOnboardingOpen(false)
            void tracker.updatePreferences({ displayName, accent, pageColor, onboardingCompleted: true })
            subjects.forEach((subject) => void tracker.saveSubject(subject))
            const selectedSet = new Set(selectedHabitIds)
            STARTER_HABITS.forEach((habit) => {
              const exists = tracker.data.habits.some((h) => h.id === habit.id)
              if (selectedSet.has(habit.id) && !exists) void tracker.saveHabit(habit)
              if (!selectedSet.has(habit.id) && exists) void tracker.deleteHabit(habit.id)
            })
          }}
        />
      )}

      <ReminderAlerts deadlines={tracker.data.deadlines} onOpen={() => setView('deadlines')} />

      {(tracker.error || authError) && (
        <div className="error-toast" role="alert">
          <Icon name="info" />
          <span>{tracker.error || authError}</span>
          {tracker.error && (
            <button className="icon-button icon-button--small error-toast__close" onClick={tracker.clearError} aria-label="Dismiss error">
              <Icon name="close" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
