import type { AppView, UserProfile } from '../types'
import { Icon, type IconName } from './Icon'

interface SidebarProps {
  view: AppView
  onChangeView: (view: AppView) => void
  user: UserProfile
  open: boolean
  onClose: () => void
  onAddHabit: () => void
  onOpenCommand: () => void
  onSignOut: () => void
}

const NAV_ITEMS: { view: AppView; label: string; icon: IconName }[] = [
  { view: 'today', label: '.overview', icon: 'home' },
  { view: 'habits', label: '.habits', icon: 'habits' },
  { view: 'study', label: '.study', icon: 'book' },
  { view: 'notes', label: '.notes', icon: 'notes' },
  { view: 'deadlines', label: '.deadlines', icon: 'deadline' },
  { view: 'insights', label: '.insights', icon: 'chart' },
  { view: 'settings', label: '.settings', icon: 'settings' },
]

export function Sidebar({ view, onChangeView, user, open, onClose, onAddHabit, onOpenCommand, onSignOut }: SidebarProps) {
  return (
    <>
      {open && <button className="sidebar-backdrop" onClick={onClose} aria-label="Close navigation" />}
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
        <div className="brand">
          <span className="brand__mark">S</span>
          <span className="brand__name">.stride</span>
        </div>

        <button className="button button--primary sidebar__add" onClick={onAddHabit}>
          <Icon name="plus" /> Add habit
        </button>

        <button className="sidebar__command" onClick={() => { onClose(); onOpenCommand() }}>
          <Icon name="search" />
          <span>Quick actions…</span>
          <kbd>Ctrl K</kbd>
        </button>

        <nav className="nav" aria-label="Primary navigation">
          <span className="nav__label">.workspace</span>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.view}
              className={`nav__item ${view === item.view ? 'nav__item--active' : ''}`}
              onClick={() => { onChangeView(item.view); onClose() }}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="profile">
          <div className="avatar">
            {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : user.displayName.charAt(0).toUpperCase()}
          </div>
          <div className="profile__text">
            <strong>{user.displayName}</strong>
            <span>{user.isDemo ? 'Saved on this device' : user.email}</span>
          </div>
          <button className="icon-button" onClick={onSignOut} aria-label="Sign out" title="Sign out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>
    </>
  )
}
