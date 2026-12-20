import { Icon, type IconName } from './Icon'

export interface HabitIconOption {
  value: string
  icon: IconName
  label: string
}

export const HABIT_ICON_OPTIONS: HabitIconOption[] = [
  { value: 'icon:target', icon: 'target', label: 'Focus & goals' },
  { value: 'icon:book', icon: 'book', label: 'Study & reading' },
  { value: 'icon:clock', icon: 'clock', label: 'Deep work' },
  { value: 'icon:dumbbell', icon: 'dumbbell', label: 'Workout' },
  { value: 'icon:run', icon: 'run', label: 'Run & walk' },
  { value: 'icon:droplet', icon: 'droplet', label: 'Hydration' },
  { value: 'icon:moon', icon: 'moon', label: 'Sleep & rest' },
  { value: 'icon:lotus', icon: 'lotus', label: 'Mindfulness' },
  { value: 'icon:pen', icon: 'pen', label: 'Writing & journal' },
  { value: 'icon:brain', icon: 'brain', label: 'Learning' },
  { value: 'icon:apple', icon: 'apple', label: 'Nutrition' },
  { value: 'icon:phone-off', icon: 'phone-off', label: 'Less screen time' },
  { value: 'icon:sun', icon: 'sun', label: 'Morning routine' },
  { value: 'icon:leaf', icon: 'leaf', label: 'Outdoors' },
  { value: 'icon:wallet', icon: 'wallet', label: 'Finance' },
  { value: 'icon:check', icon: 'check', label: 'General check-in' },
]

const ICON_SET = new Set<IconName>(HABIT_ICON_OPTIONS.map((item) => item.icon))

const LEGACY_MAP: Record<string, IconName> = {
  '🎯': 'target',
  '◎': 'target',
  '📚': 'book',
  '✦': 'book',
  '⏱️': 'clock',
  '💪': 'dumbbell',
  '🏃': 'run',
  '💧': 'droplet',
  '◇': 'droplet',
  '😴': 'moon',
  '◒': 'moon',
  '🧘': 'lotus',
  '✍️': 'pen',
  '✎': 'pen',
  '🧠': 'brain',
  '🍎': 'apple',
  '📵': 'phone-off',
  '↓': 'phone-off',
  '☀️': 'sun',
  '☼': 'sun',
  '🌿': 'leaf',
  '♧': 'leaf',
  '💰': 'wallet',
  '✅': 'check',
  '✓': 'check',
}

export function resolveHabitIconName(value?: string): IconName | null {
  if (!value) return 'target'
  if (value.startsWith('icon:')) {
    const candidate = value.slice(5) as IconName
    if (ICON_SET.has(candidate)) return candidate
  }
  return LEGACY_MAP[value] ?? null
}

export function HabitIcon({ value, className }: { value?: string; className?: string }) {
  const iconName = resolveHabitIconName(value)
  if (iconName) return <Icon name={iconName} className={className} />
  return <span className={className}>{value || '•'}</span>
}
