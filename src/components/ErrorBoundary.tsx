import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Stride UI error:', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="app-loader error-boundary">
        <span className="brand__mark">S</span>
        <div className="error-boundary__card card">
          <span className="eyebrow">SOMETHING WENT WRONG</span>
          <h2>Stride hit an unexpected snag</h2>
          <p>{this.state.message}</p>
          <button
            className="button button--primary"
            onClick={() => window.location.reload()}
          >
            Reload Stride
          </button>
        </div>
      </div>
    )
  }
}
