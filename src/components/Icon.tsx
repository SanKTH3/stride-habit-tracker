import type { SVGProps } from 'react'

export type IconName =
  | 'home' | 'habits' | 'chart' | 'settings' | 'plus' | 'chevron-left'
  | 'chevron-right' | 'check' | 'minus' | 'more' | 'flame' | 'target'
  | 'calendar' | 'sparkle' | 'edit' | 'trash' | 'close' | 'cloud' | 'palette'
  | 'logout' | 'menu' | 'moon' | 'sun' | 'info' | 'arrow-up' | 'notes'
  | 'deadline' | 'bell' | 'mail' | 'grip' | 'archive' | 'restore'
  | 'search' | 'upload' | 'download' | 'zap' | 'book' | 'star'
  | 'play' | 'pause' | 'sliders' | 'clock' | 'dumbbell' | 'run'
  | 'droplet' | 'lotus' | 'brain' | 'apple' | 'phone-off' | 'leaf'
  | 'wallet' | 'pen'

export function Icon({ name, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }

  const paths: Record<IconName, React.ReactNode> = {
    home: <><path d="m3 11 9-7 9 7"/><path d="M5.5 10v10h13V10M9 20v-6h6v6"/></>,
    habits: <><rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8 12 2.6 2.5L16 9"/></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.14.36.35.7.6 1 .3.28.69.42 1.1.4h.09v4h-.09a1.7 1.7 0 0 0-1.7.6Z"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    'chevron-left': <path d="m15 18-6-6 6-6"/>,
    'chevron-right': <path d="m9 18 6-6-6-6"/>,
    check: <path d="m5 12 4.5 4.5L19 7"/>,
    minus: <path d="M5 12h14"/>,
    more: <><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none"/></>,
    flame: <path d="M12 22c4 0 7-2.7 7-6.7 0-2.8-1.6-5.2-4.7-7.4.2 2-1.1 3.2-2 3.8.1-3.7-2.2-6.8-4.7-8.7.2 3.5-2.6 5.7-2.6 9.5C5 17.7 8.2 22 12 22Z"/>,
    target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></>,
    sparkle: <><path d="m12 3 1.4 4.6L18 9l-4.6 1.4L12 15l-1.4-4.6L6 9l4.6-1.4L12 3Z"/><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z"/></>,
    edit: <><path d="m14 5 5 5M4 20l3.5-.7L20 6.8 17.2 4 4.7 16.5 4 20Z"/></>,
    trash: <><path d="M4 7h16M9 3h6l1 4H8l1-4ZM7 7l1 14h8l1-14M10 11v6M14 11v6"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    cloud: <path d="M7 18a5 5 0 1 1 1.5-9.8A6 6 0 0 1 20 11a3.5 3.5 0 0 1-1 6.9H7Z"/>,
    palette: <><path d="M12 3a9 9 0 0 0 0 18h1.2a1.8 1.8 0 0 0 1.4-2.9 1.8 1.8 0 0 1 1.4-2.9h1.5A3.5 3.5 0 0 0 21 11.7 9 9 0 0 0 12 3Z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="7" r="1" fill="currentColor"/><circle cx="15" cy="7.5" r="1" fill="currentColor"/></>,
    logout: <><path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
    moon: <path d="M20 15.4A8.5 8.5 0 0 1 8.6 4a8.5 8.5 0 1 0 11.4 11.4Z"/>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></>,
    'arrow-up': <path d="m7 13 5-5 5 5M12 8v10"/>,
    notes: <><path d="M6 3h9l3 3v15H6z"/><path d="M15 3v4h4M9 11h6M9 15h6"/></>,
    deadline: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z"/><path d="M10 21h4"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    grip: <><circle cx="8" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="16" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="8" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="8" cy="18" r="1" fill="currentColor" stroke="none"/><circle cx="16" cy="18" r="1" fill="currentColor" stroke="none"/></>,
    archive: <><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4"/></>,
    restore: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></>,
    upload: <><path d="M12 16V4m0 0-4 4m4-4 4 4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></>,
    download: <><path d="M12 4v12m0 0-4-4m4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></>,
    zap: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5Z"/><path d="M4 5.5v16M8 7h8M8 11h6"/></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9Z"/>,
    play: <path d="m7 5 12 7-12 7V5Z"/>,
    pause: <><path d="M8 5v14M16 5v14"/></>,
    sliders: <><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="var(--surface)"/><circle cx="15" cy="12" r="2" fill="var(--surface)"/><circle cx="11" cy="18" r="2" fill="var(--surface)"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    dumbbell: <><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></>,
    run: <><circle cx="15" cy="5" r="1.8"/><path d="m7 20 3.5-5.5L13 16l-1 4M10 11l3-2.5 3.5 2.5L19 9.5M8 14l2.5-3"/></>,
    droplet: <path d="M12 3.5C12 3.5 6 10.2 6 14.5a6 6 0 0 0 12 0C18 10.2 12 3.5 12 3.5Z"/>,
    lotus: <><path d="M12 5c2.2 3.2 2.2 6.8 0 10-2.2-3.2-2.2-6.8 0-10Z"/><path d="M12 15c3.6-.5 6.2-2.6 7-6-3 .5-5.4 2.2-7 6Z"/><path d="M12 15c-3.6-.5-6.2-2.6-7-6 3 .5 5.4 2.2 7 6Z"/><path d="M5 19h14"/></>,
    brain: <><path d="M9.5 4.5a3.5 3.5 0 0 0-3.3 4.7A3.2 3.2 0 0 0 5 15a3.3 3.3 0 0 0 4.5 3.5V4.5Z"/><path d="M14.5 4.5a3.5 3.5 0 0 1 3.3 4.7A3.2 3.2 0 0 1 19 15a3.3 3.3 0 0 1-4.5 3.5V4.5Z"/><path d="M9.5 9.5H12m0 4.5h2.5"/></>,
    apple: <><path d="M12 7c-2.5-1.5-6-.5-6 3.5 0 4.2 2.5 8.5 5 8.5 1 0 1-.5 1-.5s0 .5 1 .5c2.5 0 5-4.3 5-8.5 0-4-3.5-5-6-3.5Z"/><path d="M12 7c.2-2 1.5-3.5 3-4"/></>,
    'phone-off': <><rect x="7" y="3" width="10" height="18" rx="2"/><path d="m3 3 18 18"/></>,
    leaf: <><path d="M5 19C5 11 11 5 19 5c0 8-6 14-14 14Z"/><path d="M5 19 13 11"/></>,
    wallet: <><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M16 12.5h5v3h-5a1.5 1.5 0 0 1 0-3Z"/></>,
    pen: <><path d="m14 5 5 5L8 21H3v-5L14 5Z"/></>,
  }

  return <svg viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>{paths[name]}</svg>
}
