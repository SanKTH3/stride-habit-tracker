import { useEffect } from 'react'
import type { DashboardWidgetConfig } from '../types'
import { DASHBOARD_WIDGET_LABELS, DEFAULT_DASHBOARD_LAYOUT } from '../lib/study'
import { Icon } from './Icon'

interface DashboardCustomizerProps {
  layout: DashboardWidgetConfig[]
  onChange: (layout: DashboardWidgetConfig[]) => void
  onClose: () => void
}

export function DashboardCustomizer({ layout, onChange, onClose }: DashboardCustomizerProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function toggleVisible(index: number) {
    onChange(layout.map((item, idx) => (idx === index ? { ...item, visible: !item.visible } : item)))
  }

  function move(index: number, delta: -1 | 1) {
    const target = index + delta
    if (target < 0 || target >= layout.length) return
    const next = [...layout]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    onChange(next)
  }

  function resetDefault() {
    onChange(DEFAULT_DASHBOARD_LAYOUT.map((item) => ({ ...item })))
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="customizer-title">
        <header className="modal__header">
          <div>
            <span className="eyebrow">ACADEMIC COMMAND CENTER</span>
            <h2 id="customizer-title">Customize your overview</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </header>

        <div className="customizer-body">
          <p className="customizer-hint">Show, hide, or reorder sections to match how you plan and study.</p>
          <div className="customizer-list">
            {layout.map((item, index) => {
              const meta = DASHBOARD_WIDGET_LABELS[item.id]
              return (
                <div key={item.id} className={`customizer-row ${item.visible ? '' : 'customizer-row--hidden'}`}>
                  <div className="customizer-row__order">
                    <button
                      type="button"
                      className="icon-button icon-button--small"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                      aria-label={`Move ${meta.title} up`}
                    >
                      <Icon name="chevron-left" className="rotate-up" />
                    </button>
                    <button
                      type="button"
                      className="icon-button icon-button--small"
                      disabled={index === layout.length - 1}
                      onClick={() => move(index, 1)}
                      aria-label={`Move ${meta.title} down`}
                    >
                      <Icon name="chevron-right" className="rotate-down" />
                    </button>
                  </div>
                  <div className="customizer-row__text">
                    <strong>{meta.title}</strong>
                    <small>{meta.hint}</small>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.visible}
                    aria-label={`Toggle ${meta.title}`}
                    className={`toggle ${item.visible ? 'active' : ''}`}
                    onClick={() => toggleVisible(index)}
                  >
                    <span />
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        <footer className="modal__footer customizer-footer">
          <button type="button" className="button button--ghost" onClick={resetDefault}>
            <Icon name="restore" /> Reset to Academic Command Center
          </button>
          <button type="button" className="button button--primary" onClick={onClose}>Done</button>
        </footer>
      </section>
    </div>
  )
}
