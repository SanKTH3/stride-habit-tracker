# .stride

A customizable habit and personal progress tracker built for students, professionals, and anyone who wants to improve their routines in a meaningful, measurable way.

.stride began as a personal project for tracking my own routines without forcing every goal into the same format. Some habits are completed once, some need to be counted several times, and others make more sense as durations. The application brings these different types of progress together in one responsive dashboard.

## Live Demo

Use the deployed application here:

### [Open .stride](https://stridehabits.web.app)

Sign in with Google for private cloud synchronization, or use offline mode to explore the application without an account.

## Preview

<!-- TODO: Create a `docs/images` folder, add your screenshots, and uncomment the examples below. -->
<!-- Recommended screenshots: overview, habits, insights, notes, deadlines, and settings. -->

<!-- ![.stride overview](docs/images/overview.png) -->
<!-- ![Habit insights](docs/images/insights.png) -->
<!-- ![Notes and calendar](docs/images/notes.png) -->

## Demo Video

<!-- TODO: Replace YOUR_VIDEO_ID with the ID from your YouTube URL, then remove this comment. -->

A full walkthrough will be available here:

`https://youtu.be/YOUR_VIDEO_ID`

## Why I Built It

Many habit trackers treat progress as a simple yes-or-no decision. That works for habits such as reading each day, but it is less useful for goals such as studying for two hours, completing several focused work sessions, or reducing an unwanted behavior.

I built .stride to support all of those cases while keeping the experience calm, flexible, and personal. The project also gave me an opportunity to build a complete React application with authentication, cloud persistence, responsive design, data visualization, and production deployment.

## Main Features

- **Flexible habit tracking** — record habits using a checkmark, numerical count, or duration.
- **Habit categories** — classify habits as good, reduce, or neutral without limiting what users can track.
- **Custom targets and units** — track sessions, hours, pages, glasses, repetitions, or any other unit.
- **Free-form values** — type decimal or whole-number values directly, or use the increase and decrease controls.
- **Custom schedules** — choose which weekdays each habit should appear, with Monday as the start of the week.
- **Drag-and-drop ordering** — arrange habits in a personal order shared across the overview and habits workspaces.
- **Historical check-ins** — select previous dates and review or update the habits recorded on those days.
- **Progress insights** — explore weekly or monthly progress with contextual charts and per-habit statistics.
- **Streak tracking** — view current and personal-best streaks from the habits workspace.
- **Daily notes** — save multiple reflections on the same day, then expand, edit, or delete them later.
- **Calendar navigation** — markers show which dates contain notes or activity.
- **Deadline management** — create deadlines with titles, descriptions, due dates, times, and reminder intervals.
- **Reminders** — receive in-app alerts and browser notifications while the application is open.
- **Personal themes** — choose custom accent and page colors; navigation, scrollbars, and branding adapt to the selected theme.
- **Responsive interface** — designed for desktop, tablet, and mobile use.
- **Portable backups** — export personal tracker data as JSON.

## Technology Stack

| Area | Technology |
| --- | --- |
| Language | TypeScript |
| Frontend | React 19 |
| Build tooling | Vite 8 |
| Authentication | Firebase Authentication with Google OAuth |
| Database | Cloud Firestore |
| Hosting | Firebase Hosting |
| Styling | Custom responsive CSS |
| Charts | Custom SVG-based React components |
| Testing | Vitest |

The interface and charts are built without a large UI or charting framework. This keeps the visual system consistent and gave me direct control over responsiveness, accessibility, interaction states, and theme customization.

## Application Workspaces

### Overview

The main daily workspace displays scheduled habits, upcoming deadlines, date navigation, and daily notes. Users can check habits, adjust numerical values, enter values manually, and reorder cards.

### Habits

The habit-management workspace provides a longer-term view of each habit, including its category, schedule, progress for a selected date, and streak information. Habits can be created, edited, reordered, or removed here.

### Notes

Notes are organized by date rather than as one continuous history. Calendar markers identify dates that contain reflections, and each day can hold multiple independently editable notes.

### Deadlines

Deadlines include a title, supporting instructions or description, a due date and time, and a configurable reminder interval. They can be completed, edited, or deleted.

### Insights

The insights workspace turns daily logs into weekly and monthly progress views. It provides a visual summary while retaining enough axis and date context to interpret the data.

### Settings

Users can customize their display name, greeting, accent color, page color, and layout density. Settings also contain authentication controls and JSON data export.

## Architecture and Data Model

The project separates interface components, page-level workspaces, reusable hooks, domain logic, and Firebase integration:

```text
stride-habit-tracker/
├── public/                  # Static assets and runtime Firebase configuration
├── src/
│   ├── components/          # Reusable UI and interaction components
│   ├── context/             # Authentication context
│   ├── data/                # Starter and sample data
│   ├── hooks/               # Tracker state, persistence, and habit ordering
│   ├── lib/                 # Date, progress, reminder, and Firebase logic
│   ├── pages/               # Main application workspaces
│   ├── App.tsx              # Application composition and navigation
│   ├── styles.css           # Responsive design and theme system
│   └── types.ts             # Shared TypeScript models
├── firebase.json            # Firebase Hosting and Firestore configuration
├── firestore.rules          # User-scoped database access rules
├── package.json
└── vite.config.ts
```

Cloud data is organized beneath the authenticated user's Firebase UID:

```text
users/{uid}/habits/{habitId}
users/{uid}/days/{yyyy-mm-dd}
users/{uid}/deadlines/{deadlineId}
users/{uid}/settings/preferences
```

This structure keeps user data isolated and leaves room for future features such as shared groups, scheduled reports, or native mobile clients.

## Technical Decisions

### TypeScript and reusable domain models

Shared types define habits, daily logs, notes, deadlines, preferences, and users. This makes the data flow easier to understand and reduces inconsistencies between the UI and persistence layer.

### Optimistic updates

Habit changes are reflected in the interface immediately and then synchronized to Firestore. This keeps frequent daily interactions responsive instead of making the user wait for every network request.

### User-scoped Firestore storage

Every cloud record is stored below its owner's UID. Firestore security rules require an authenticated user and verify that the requested UID matches the signed-in account.

### Offline mode

The application can run without Firebase by storing data in the browser. Offline mode is explicitly selected rather than silently enabled, so users understand where their information is being stored.

### Lightweight visualizations

Progress charts are implemented as reusable SVG components. For the current scope, this avoids adding a large visualization dependency while still supporting responsive and theme-aware charts.

## Getting Started

### Requirements

- Node.js 20.19 or newer
- pnpm (recommended) or npm
- A Firebase project if you want Google authentication and cloud synchronization

### Installation

Clone the repository:

```bash
git clone <your-repository-url>
cd stride-habit-tracker
```

Install the dependencies:

```bash
pnpm install
```

Start the development server:

```bash
pnpm dev
```

Open `http://localhost:5173` in your browser.

## Firebase Configuration

The deployed version uses Firebase Authentication, Cloud Firestore, and Firebase Hosting. To connect your own Firebase project:

1. Create a Firebase project and register a web application.
2. Enable Google under **Authentication → Sign-in method**.
3. Create a Cloud Firestore database.
4. Copy `.env.example` to `.env.local`.
5. Add your Firebase web configuration values:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

6. Copy `.firebaserc.example` to `.firebaserc` and enter your Firebase project ID.
7. Deploy the included Firestore security rules before using cloud synchronization.

Firebase web configuration identifies the Firebase project but does not grant database access by itself. Access control is enforced by `firestore.rules`. Service-account credentials and other private keys should never be committed to this repository.

## Available Commands

```bash
pnpm dev          # Start the local development server
pnpm build        # Type-check and create a production build
pnpm preview      # Preview the production build locally
pnpm test         # Run the Vitest test suite once
pnpm test:watch   # Run tests in watch mode
```

## Deployment

Create and verify a production build:

```bash
pnpm build
pnpm preview
```

Authenticate with Firebase and deploy the hosting target and security rules:

```bash
pnpm dlx firebase-tools login
pnpm dlx firebase-tools deploy --only firestore:rules,hosting
```

The current production version is available at [https://stridehabits.web.app](https://stridehabits.web.app).

## Testing

The Vitest suite covers core logic such as:

- Habit completion and progress calculations
- Streak calculations
- Date and calendar helpers
- Habit ordering
- Deadline reminder timing
- Firebase configuration handling
- Sample data integrity

Run all tests with:

```bash
pnpm test
```

## Security and Privacy

- Google authentication is handled by Firebase Authentication.
- Firestore rules restrict each user's records to that user.
- No service-account keys are required in the browser application.
- Local environment files are excluded from version control.
- Offline data remains in the browser's local storage unless exported by the user.
- JSON export gives users a portable copy of their tracker data.

## Current Limitations

- Browser notifications currently require the application to be open.
- Reliable background push notifications require Firebase Cloud Messaging and a server-side scheduler.
- Email reminders require a backend function and an email delivery provider.
- Offline data is tied to the current browser unless the user exports a backup.
- JSON backups can be exported, but importing them is not yet available.

These limitations are shown honestly in the interface so the application does not claim that a notification or email has been delivered when no background service exists.

## What I Learned

Building .stride helped me practise how to:

- Design a maintainable React and TypeScript application
- Model different kinds of user progress with shared domain types
- Build responsive and accessible interactive components
- Implement Google OAuth and authenticated cloud persistence
- Structure Firestore data and write user-scoped security rules
- Keep the UI responsive through optimistic state updates
- Build reusable date, streak, reminder, ordering, and progress logic
- Create theme-aware data visualizations without a charting library
- Develop and deploy a production application with Firebase Hosting
- Improve a product iteratively in response to real daily use

## Future Improvements

- Background push notifications with Firebase Cloud Messaging
- Optional email deadline reminders
- Importing previously exported JSON backups
- Habit tags, folders, and filtering for larger collections
- Weekly and monthly summary reports
- Improved accessibility testing and keyboard-based reordering
- Progressive Web App support and richer offline behavior
- End-to-end tests for authentication and core user workflows
- Optional shared accountability groups without public rankings

## Author

Built by **San K** as a personal productivity tool and portfolio project.

## Project Status

.stride is actively developed and already deployed for real use. The current version focuses on reliable personal tracking, flexible customization, and private user data rather than social competition or punishment-based habit mechanics.
