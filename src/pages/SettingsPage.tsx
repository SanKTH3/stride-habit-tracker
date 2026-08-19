import type { Preferences, UserProfile } from '../types'
import { Icon } from '../components/Icon'

interface SettingsPageProps {
  preferences: Preferences
  user: UserProfile
  firebaseConfigured: boolean
  firebaseError: string | null
  onUpdate: (updates: Partial<Preferences>) => void
  onResetDemo: () => void
  onExport: () => void
  onSignIn: () => Promise<void>
  onSignOut: () => Promise<void>
  onOpenMenu: () => void
}

export function SettingsPage({ preferences, user, firebaseConfigured, firebaseError, onUpdate, onResetDemo, onExport, onSignIn, onSignOut, onOpenMenu }: SettingsPageProps) {
  return (
    <div className="page page--narrow">
      <header className="page-header"><div className="page-header__title"><button className="icon-button mobile-menu" onClick={onOpenMenu} aria-label="Open navigation"><Icon name="menu" /></button><div><span className="eyebrow">MAKE IT YOURS</span><h1>Settings</h1><p>Adjust your space to fit the way you think.</p></div></div></header>

      <section className="settings-card card"><header><span className="settings-icon"><Icon name="palette" /></span><div><h2>Appearance</h2><p>Personalize how Stride feels.</p></div></header><div className="settings-list">
        <label className="settings-row"><div><strong>Your name</strong><span>Used in your daily greeting.</span></div><input value={preferences.displayName} onChange={(event) => onUpdate({ displayName: event.target.value })} /></label>
        <label className="settings-row"><div><strong>Your greeting</strong><span>Choose how Stride welcomes you each day.</span></div><input value={preferences.greeting} onChange={(event) => onUpdate({ greeting: event.target.value })} placeholder="Welcome back" /></label>
        <div className="settings-row"><div><strong>Accent color</strong><span>Choose any color for buttons, highlights, and active states.</span></div><label className="settings-color-wheel"><input type="color" value={preferences.accent} onInput={(event) => onUpdate({ accent: event.currentTarget.value })} aria-label="Choose accent color" /><span>{preferences.accent.toUpperCase()}</span></label></div>
        <div className="settings-row"><div><strong>Page color</strong><span>Set your workspace background. Stride adjusts the surfaces and text automatically.</span></div><label className="settings-color-wheel"><input type="color" value={preferences.pageColor} onInput={(event) => onUpdate({ pageColor: event.currentTarget.value })} aria-label="Choose page color" /><span>{preferences.pageColor.toUpperCase()}</span></label></div>
        <label className="settings-row"><div><strong>Compact cards</strong><span>Fit more habits on your daily view.</span></div><button className={`toggle ${preferences.compactMode ? 'active' : ''}`} onClick={() => onUpdate({ compactMode: !preferences.compactMode })} role="switch" aria-checked={preferences.compactMode}><span /></button></label>
      </div></section>

      <section className="settings-card card"><header><span className="settings-icon settings-icon--blue"><Icon name="cloud" /></span><div><h2>Account & sync</h2><p>Keep your progress safe and available.</p></div></header><div className="settings-list">
        <div className="settings-row"><div className="account-summary"><div className="avatar">{user.photoURL ? <img src={user.photoURL} alt="" /> : user.displayName.charAt(0)}</div><div><strong>{user.isDemo ? 'Offline mode' : user.displayName}</strong><span>{user.isDemo ? 'Data is stored only in this browser.' : user.email}</span></div></div><span className={`status-pill ${user.isDemo ? '' : 'status-pill--connected'}`}>{user.isDemo ? 'Offline' : 'Connected'}</span></div>
        {user.isDemo && firebaseConfigured && <div className="settings-row"><div><strong>Turn on cloud sync</strong><span>Sign in with Google to use Stride across devices.</span></div><button className="button button--google button--small" onClick={() => void onSignIn()}><span className="google-mark">G</span> Sign in</button></div>}
        {user.isDemo && !firebaseConfigured && <div className="settings-row settings-row--warning"><div><strong>Cloud login needs configuration</strong><span>{firebaseError || 'Add the Firebase web configuration to this deployment.'}</span></div><Icon name="info" /></div>}
        <div className="settings-row"><div><strong>Export your data</strong><span>Download a portable JSON backup of habits, progress, and preferences.</span></div><button className="button button--ghost" onClick={onExport}>Download backup</button></div>
        <div className="settings-row"><div><strong>{user.isDemo ? 'Reset offline data' : 'Sign out'}</strong><span>{user.isDemo ? 'Restore the example habits and progress.' : 'Your cloud data will stay safe.'}</span></div>{user.isDemo ? <button className="button button--ghost" onClick={() => window.confirm('Reset all offline changes?') && onResetDemo()}>Reset offline data</button> : <button className="button button--ghost" onClick={() => void onSignOut()}>Sign out</button>}</div>
      </div></section>

      <section className="privacy-note"><Icon name="info" /><p><strong>Your data is yours.</strong> Cloud records are isolated by your Google account ID through Firestore security rules. Stride does not include ads, social rankings, or public profiles.</p></section>
    </div>
  )
}
