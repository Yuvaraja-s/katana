import { Component } from 'react'

/** Shows `fallback` when a child throws, such as a WebGL context that cannot be created. */
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) console.info('[katana] Falling back after an error:', error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
