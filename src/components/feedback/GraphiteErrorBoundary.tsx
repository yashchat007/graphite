import { AlertCircle, Triangle } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Background } from '../layout/Background'
import { Button } from '../ui/Button'
import { GlassCard } from '../ui/GlassCard'

type Props = {
  children: ReactNode
  /** Shorter title when nested inside the dashboard shell */
  compact?: boolean
}

type State = {
  hasError: boolean
}

export class GraphiteErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Graphite render error', error, info.componentStack)
  }

  private retry = () => {
    this.setState({ hasError: false })
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) return this.props.children

    const shell = (
      <GlassCard className={this.props.compact ? 'm-4 p-6' : 'p-8'}>
        <div className="mb-4 flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-lavender/20 bg-white/70"
            aria-hidden
          >
            <Triangle className="h-4 w-4 text-lavender-light" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-heading">Graphite</h1>
            <p className="text-sm text-muted">Something went wrong</p>
          </div>
        </div>
        <p className="mb-4 flex gap-2 text-sm text-body" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-lavender" aria-hidden />
          The app hit an unexpected error. Your data on this device was not cleared.
        </p>
        <Button type="button" variant="primary" onClick={this.retry}>
          Retry
        </Button>
      </GlassCard>
    )

    if (this.props.compact) {
      return <div className="min-h-screen bg-bg p-2">{shell}</div>
    }

    return (
      <>
        <Background />
        <div className="flex min-h-screen items-center justify-center p-6">
          <div className="w-full max-w-md">{shell}</div>
        </div>
      </>
    )
  }
}