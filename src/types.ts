export type HabitKind = 'positive' | 'negative' | 'neutral'
export type TrackingType = 'check' | 'count' | 'duration'
export type AppView = 'today' | 'habits' | 'study' | 'notes' | 'deadlines' | 'insights' | 'settings'
export type ReminderChannel = 'inApp' | 'browser'

export type TopicConfidence = 'needs-work' | 'getting-there' | 'solid'
export type DeadlineCategory = 'exam' | 'assignment' | 'lab' | 'project' | 'reading' | 'other'
export type DashboardWidgetId =
  | 'focusBar'
  | 'priorities'
  | 'timeBlocks'
  | 'examRadar'
  | 'habits'
  | 'studyBalance'
  | 'dailyNote'

export interface DashboardWidgetConfig {
  id: DashboardWidgetId
  visible: boolean
}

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

export interface DeadlineSubtask {
  id: string
  title: string
  completed: boolean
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
  category?: DeadlineCategory
  subjectId?: string
  weight?: number
  subtasks?: DeadlineSubtask[]
}

export interface Subject {
  id: string
  name: string
  code?: string
  color: string
  weeklyGoalHours: number
  createdAt: string
}

export interface StudyTopic {
  id: string
  subjectId: string
  title: string
  confidence: TopicConfidence
  reviewCount: number
  lastReviewedAt?: string
  nextReviewDate: string
  createdAt: string
}

export interface DailyTask {
  id: string
  title: string
  date: string
  completed: boolean
  isPriority: boolean
  subjectId?: string
  startTime?: string
  endTime?: string
  createdAt: string
}

export interface StudySession {
  id: string
  subjectId?: string
  habitId?: string
  intention?: string
  durationMinutes: number
  completedAt: string
  date: string
}

export interface GoalMilestone {
  id: string
  title: string
  completed: boolean
}

export interface Goal {
  id: string
  title: string
  targetDate?: string
  subjectId?: string
  milestones: GoalMilestone[]
  createdAt: string
}

export interface Preferences {
  displayName: string
  greeting: string
  accent: string
  pageColor: string
  compactMode: boolean
  dashboardLayout?: DashboardWidgetConfig[]
  restDays?: string[]
  onboardingCompleted?: boolean
}

export interface TrackerData {
  habits: Habit[]
  logs: Record<string, DayLog>
  deadlines: Deadline[]
  subjects: Subject[]
  topics: StudyTopic[]
  tasks: DailyTask[]
  sessions: StudySession[]
  goals: Goal[]
  preferences: Preferences
}

export interface UserProfile {
  uid: string
  displayName: string
  email?: string | null
  photoURL?: string | null
  isDemo?: boolean
}
