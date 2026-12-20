import type { AppView } from '../types'
import { Icon, type IconName } from './Icon'

interface MobileNavProps {
  view: AppView
  onChangeView: (view: AppView) => void
  onOpenMore: () => void
}

const PRIMARY_ITEMS: { view: AppView; label: string; icon: IconName }[] = [
  { view: 'today', label: 'Today', icon: 'home' },
  { view: 'study', label: 'Study', icon: 'book' },
  { view: 'habits', label: 'Habits', icon: 'habits' },
  { view: 'deadlines', label: 'Deadlines', icon: 'deadline' },
]

const MORE_VIEWS: AppView[] = ['notes', 'insights', 'settings']

export function MobileNav({ view, onChangeView, onOpenMore }: MobileNavProps) {
  const isMoreActive = MORE_VIEWS.includes(view)

  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {PRIMARY_ITEMS.map((item) => {
        const active = view === item.view
        return (
          <button
            key={item.view}
            type="button"
            className={`mobile-nav__item ${active ? 'mobile-nav__item--active' : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => onChangeView(item.view)}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </button>
        )
      })}
      <button
        type="button"
        className={`mobile-nav__item ${isMoreActive ? 'mobile-nav__item--active' : ''}`}
        aria-current={isMoreActive ? 'page' : undefined}
        onClick={onOpenMore}
      >
        <Icon name="menu" />
        <span>More</span>
      </button>
    </nav>
  )
}
