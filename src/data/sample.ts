import type { DailyTask, Deadline, Goal, Habit, Preferences, StudySession, StudyTopic, Subject, TrackerData } from '../types'
import { addDays, toDateKey } from '../lib/date'
import { DEFAULT_DASHBOARD_LAYOUT } from '../lib/study'

export const DEFAULT_PREFERENCES: Preferences = {
  displayName: 'Alex',
  greeting: 'Welcome back',
  accent: '#5fb3a1',
  pageColor: '#181f21',
  compactMode: false,
  dashboardLayout: DEFAULT_DASHBOARD_LAYOUT,
}

export const STARTER_HABITS: Habit[] = [
  {
    id: 'focus-sessions',
    name: 'Focus sessions',
    description: 'Make meaningful progress without distractions.',
    emoji: 'icon:target',
    color: '#2f7767',
    kind: 'positive',
    trackingType: 'count',
    target: 4,
    unit: 'sessions',
    schedule: [0, 1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01T00:00:00.000Z',
    order: 0,
  },
  {
    id: 'focused-study',
    name: 'Learning time',
    description: 'Invest time in a skill or course that matters to you.',
    emoji: 'icon:book',
    color: '#d48b52',
    kind: 'positive',
    trackingType: 'duration',
    target: 2,
    unit: 'hours',
    schedule: [1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01T00:00:00.000Z',
    order: 1,
  },
  {
    id: 'sleep',
    name: 'Sleep',
    description: 'Protect your energy and recovery.',
    emoji: 'icon:moon',
    color: '#7773a8',
    kind: 'neutral',
    trackingType: 'duration',
    target: 8,
    unit: 'hours',
    schedule: [0, 1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01T00:00:00.000Z',
    order: 2,
  },
  {
    id: 'water',
    name: 'Water',
    description: 'Keep a steady hydration rhythm.',
    emoji: 'icon:droplet',
    color: '#4d91b8',
    kind: 'positive',
    trackingType: 'count',
    target: 8,
    unit: 'glasses',
    schedule: [0, 1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01T00:00:00.000Z',
    order: 3,
  },
  {
    id: 'late-scroll',
    name: 'Late-night scrolling',
    description: 'Keep this at zero for a calmer night.',
    emoji: 'icon:phone-off',
    color: '#bd665f',
    kind: 'negative',
    trackingType: 'count',
    target: 0,
    unit: 'times',
    schedule: [0, 1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01T00:00:00.000Z',
    order: 4,
  },
]

export const STARTER_SUBJECTS: Subject[] = [
  {
    id: 'cs-201',
    name: 'Data Structures & Algorithms',
    code: 'CS 201',
    color: '#4d91b8',
    weeklyGoalHours: 6,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'chem-102',
    name: 'Organic Chemistry',
    code: 'CHEM 102',
    color: '#d48b52',
    weeklyGoalHours: 4,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'econ-110',
    name: 'Macroeconomics',
    code: 'ECON 110',
    color: '#7773a8',
    weeklyGoalHours: 3,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
]

export function createStarterStudyData(today = new Date()): {
  subjects: Subject[]
  topics: StudyTopic[]
  tasks: DailyTask[]
  sessions: StudySession[]
  goals: Goal[]
} {
  const todayKey = toDateKey(today)
  const yesterdayKey = toDateKey(addDays(today, -1))
  const twoDaysAgoKey = toDateKey(addDays(today, -2))
  const inThreeDaysKey = toDateKey(addDays(today, 3))

  const topics: StudyTopic[] = [
    {
      id: 'topic-graphs',
      subjectId: 'cs-201',
      title: 'Dijkstra & Bellman-Ford Shortest Paths',
      confidence: 'getting-there',
      reviewCount: 2,
      lastReviewedAt: addDays(today, -3).toISOString(),
      nextReviewDate: todayKey,
      createdAt: '2026-01-05T00:00:00.000Z',
    },
    {
      id: 'topic-dp',
      subjectId: 'cs-201',
      title: 'Dynamic Programming Memoization',
      confidence: 'solid',
      reviewCount: 3,
      lastReviewedAt: addDays(today, -2).toISOString(),
      nextReviewDate: inThreeDaysKey,
      createdAt: '2026-01-05T00:00:00.000Z',
    },
    {
      id: 'topic-mechanisms',
      subjectId: 'chem-102',
      title: 'SN1 vs SN2 Reaction Mechanisms',
      confidence: 'needs-work',
      reviewCount: 1,
      lastReviewedAt: addDays(today, -2).toISOString(),
      nextReviewDate: yesterdayKey,
      createdAt: '2026-01-06T00:00:00.000Z',
    },
  ]

  const tasks: DailyTask[] = [
    {
      id: 'task-1',
      title: 'Solve 3 Graph Shortest-Path practice problems',
      date: todayKey,
      completed: false,
      isPriority: true,
      subjectId: 'cs-201',
      startTime: '09:30',
      endTime: '11:00',
      createdAt: today.toISOString(),
    },
    {
      id: 'task-2',
      title: 'Review SN1 / SN2 flashcards before lab',
      date: todayKey,
      completed: false,
      isPriority: true,
      subjectId: 'chem-102',
      startTime: '14:00',
      endTime: '15:00',
      createdAt: today.toISOString(),
    },
    {
      id: 'task-3',
      title: 'Outline Macroeconomics essay thesis',
      date: todayKey,
      completed: true,
      isPriority: true,
      subjectId: 'econ-110',
      startTime: '16:00',
      endTime: '16:45',
      createdAt: today.toISOString(),
    },
  ]

  const sessions: StudySession[] = [
    {
      id: 'session-1',
      subjectId: 'cs-201',
      habitId: 'focused-study',
      intention: 'Graph traversal walkthrough',
      durationMinutes: 90,
      completedAt: addDays(today, -1).toISOString(),
      date: yesterdayKey,
    },
    {
      id: 'session-2',
      subjectId: 'chem-102',
      habitId: 'focused-study',
      intention: 'Chapter 6 mechanisms summary',
      durationMinutes: 60,
      completedAt: addDays(today, -2).toISOString(),
      date: twoDaysAgoKey,
    },
    {
      id: 'session-3',
      subjectId: 'econ-110',
      habitId: 'focused-study',
      intention: 'Monetary policy reading notes',
      durationMinutes: 45,
      completedAt: today.toISOString(),
      date: todayKey,
    },
  ]

  const goals: Goal[] = [
    {
      id: 'goal-semester-1',
      title: 'Ace Algorithms Midterm (90%+)',
      targetDate: toDateKey(addDays(today, 5)),
      subjectId: 'cs-201',
      milestones: [
        { id: 'gm-1', title: 'Complete all graph lecture notes', completed: true },
        { id: 'gm-2', title: 'Solve 10 shortest-path & DP problems', completed: false },
        { id: 'gm-3', title: 'Take 2 timed practice exams', completed: false },
      ],
      createdAt: today.toISOString(),
    },
  ]

  return { subjects: STARTER_SUBJECTS, topics, tasks, sessions, goals }
}

export function createSampleData(today = new Date()): TrackerData {
  const logs: TrackerData['logs'] = {}
  const focusValues = [3, 4, 2, 4, 3, 4, 4, 3, 4, 4, 2, 4, 3, 2]
  const studyValues = [1.5, 2, 0.5, 2.5, 1, 3, 1.5, 2, 2.5, 1, 0, 2, 1.5, 1]
  const sleepValues = [7, 7.5, 8, 6.5, 7, 8.5, 8, 7.5, 6, 7, 8, 7.5, 8, 7]
  const waterValues = [6, 8, 5, 7, 8, 8, 6, 7, 8, 6, 5, 8, 7, 4]
  const scrollValues = [1, 0, 2, 0, 1, 0, 0, 1, 0, 0, 2, 0, 0, 0]

  for (let offset = 13; offset >= 0; offset -= 1) {
    const index = 13 - offset
    const date = toDateKey(addDays(today, -offset))
    logs[date] = {
      date,
      values: {
        'focus-sessions': focusValues[index],
        'focused-study': studyValues[index],
        sleep: sleepValues[index],
        water: waterValues[index],
        'late-scroll': scrollValues[index],
      },
      ...(offset === 0 ? { notes: [{ id: 'sample-note', mood: 4, text: 'A steady day. Small steps still count.', createdAt: today.toISOString(), updatedAt: today.toISOString() }] } : {}),
    }
  }

  const examDueAt = new Date(today)
  examDueAt.setDate(examDueAt.getDate() + 5)
  examDueAt.setHours(9, 0, 0, 0)

  const labDueAt = new Date(today)
  labDueAt.setDate(labDueAt.getDate() + 1)
  labDueAt.setHours(17, 0, 0, 0)

  const deadlines: Deadline[] = [
    {
      id: 'sample-deadline',
      title: 'Organic Chemistry Lab #5 Report',
      description: 'Finalize reaction yield table and conclusion section.',
      dueAt: labDueAt.toISOString(),
      reminderMinutes: 180,
      channels: ['inApp'],
      completed: false,
      createdAt: today.toISOString(),
      category: 'lab',
      subjectId: 'chem-102',
      weight: 10,
      subtasks: [
        { id: 'st-1', title: 'Calculate percent yield', completed: true },
        { id: 'st-2', title: 'Write mechanism discussion', completed: false },
      ],
    },
    {
      id: 'sample-exam',
      title: 'Algorithms Midterm Exam',
      description: 'Covers graph search, shortest paths, and dynamic programming.',
      dueAt: examDueAt.toISOString(),
      reminderMinutes: 1440,
      channels: ['inApp'],
      completed: false,
      createdAt: today.toISOString(),
      category: 'exam',
      subjectId: 'cs-201',
      weight: 30,
      subtasks: [
        { id: 'ex-1', title: 'Review BFS/DFS complexity', completed: true },
        { id: 'ex-2', title: 'Practice Dijkstra & Bellman-Ford', completed: false },
        { id: 'ex-3', title: 'Complete timed past paper', completed: false },
      ],
    },
  ]

  const starterStudy = createStarterStudyData(today)

  return {
    habits: STARTER_HABITS,
    logs,
    deadlines,
    ...starterStudy,
    preferences: DEFAULT_PREFERENCES,
  }
}
