import { Icon } from './Icon'

interface LoginScreenProps {
  configured: boolean
  configurationError: string | null
  authError: string | null
  onSignIn: () => Promise<void>
  onDemo: () => void
}

export function LoginScreen({ configured, configurationError, authError, onSignIn, onDemo }: LoginScreenProps) {
  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="login-card__visual" aria-hidden="true">
          <div className="orb orb--one" />
          <div className="orb orb--two" />
          <div className="mini-week">
            <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span>
            <i className="done"/><i className="done"/><i/><i className="done"/><i/>
          </div>
          <div className="login-streak"><Icon name="flame" /> <strong>12</strong><span>day rhythm</span></div>
        </div>
        <div className="login-card__content">
          <div className="brand brand--login"><span className="brand__mark">S</span><span className="brand__name">.stride</span></div>
          <span className="eyebrow">PROGRESS, MADE VISIBLE</span>
          <h1>Build a life that feels like yours.</h1>
          <p>Track the small actions that shape your days—with clarity, compassion, and no pressure to be perfect.</p>
          {configured ? (
            <button className="button button--google" onClick={() => void onSignIn()}>
              <span className="google-mark">G</span> Continue with Google
            </button>
          ) : (
            <div className="setup-notice"><Icon name="info" /><span>{configurationError || 'Cloud login is unavailable for this deployment.'}</span></div>
          )}
          {authError && <div className="login-error" role="alert"><Icon name="info" /><span>{authError}</span></div>}
          <button className="button button--soft button--wide" onClick={onDemo}>Continue offline</button>
          <small>{configured ? 'Your tracker stays synced across your devices. Offline mode remains on this browser only.' : 'Offline mode remains available while cloud login is being configured.'}</small>
        </div>
      </section>
    </main>
  )
}
