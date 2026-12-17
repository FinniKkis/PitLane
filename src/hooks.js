import { useState, useEffect } from 'react'

export function useRemote(loader, fallback) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({ status: 'loading', data: fallback })
  useEffect(() => {
    let active = true
    setState({ status: 'loading', data: fallback })
    loader()
      .then((data) => {
        if (!active) return
        const empty = !data || data.length === 0
        setState({ status: empty ? 'empty' : 'ready', data: empty ? fallback : data })
      })
      .catch((error) => {
        if (active)
          setState({ status: error.message === '429' ? 'limit' : 'error', data: fallback })
      })
    return () => {
      active = false
    }
  }, [loader, fallback, attempt])
  return { ...state, retry: () => setAttempt((n) => n + 1) }
}
