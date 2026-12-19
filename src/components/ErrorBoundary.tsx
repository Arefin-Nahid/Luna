import { Component, type ErrorInfo, type ReactNode } from 'react'

/** Last line of defence: shows a calm recovery screen instead of a blank page. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(_e: Error, _i: ErrorInfo) { /* nothing is logged: Luna never sends data to third parties */ }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="max-w-sm">
          <h1 className="text-2xl">Something went wrong</h1>
          <p className="mt-2 text-charcoal/70">Your data is safe. Please reload Luna to continue.</p>
          <button onClick={() => location.reload()} className="mt-5 min-h-11 rounded-lg bg-primary px-5 text-sm font-medium text-primary-fg">Reload</button>
        </div>
      </div>
    )
  }
}
