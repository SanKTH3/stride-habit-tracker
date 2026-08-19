export type HabitKind = 'positive' | 'negative' | 'neutral'
export type TrackingType = 'check' | 'count' | 'duration'
export type AppView = 'today' | 'habits' | 'notes' | 'deadlines' | 'insights' | 'settings'
export type ReminderChannel = 'inApp' | 'browser'

export interface Habit {
  id: string
  name: string
  description?: string
  emoji: string
  color: string
  kind: HabitKind
  trackingType: TrackingType
  target: number
  unit: string
  schedule: number[]
  createdAt: string
  order?: number
  archived?: boolean
}

export interface DayLog {
  date: string
  values: Record<string, number>
  notes?: ReflectionNote[]
  /** Legacy single-note fields retained for automatic migration. */
  note?: string
  mood?: number
}

export interface ReflectionNote {
  id: string
  text: string
  mood?: number
  createdAt: string
  updatedAt: string
}

export interface Deadline {
  id: string
  title: string
  description: string
  dueAt: string
  reminderMinutes: number
  channels: ReminderChannel[]
  completed: boolean
  createdAt: string
}

export interface Preferences {
  displayName: string
  greeting: string
  accent: string
  pageColor: string
  compactMode: boolean
}

export interface TrackerData {
  habits: Habit[]
  logs: Record<string, DayLog>
  deadlines: Deadline[]
  preferences: Preferences
}

export interface UserProfile {
  uid: string
  displayName: string
  email?: string | null
  photoURL?: string | null
  isDemo?: boolean
}
