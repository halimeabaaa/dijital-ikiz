import React from 'react'

export class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <h2>Bir hata oluştu</h2>
          <p>{this.state.error?.message || 'Beklenmeyen hata.'}</p>
          <button type="button" onClick={() => this.setState({ hasError: false, error: null })}>
            Tekrar dene
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
