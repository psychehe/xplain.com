// Minimal hash router: #/, #/setup, #/s/<sessionId>, #/live/<talkId>.
// Hash routes let a QR code open a session directly on any static host.
import { useEffect, useState } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'setup' }
  | { name: 'session'; id: number }
  | { name: 'live'; id: string }

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (parts[0] === 'setup') return { name: 'setup' }
  if (parts[0] === 's' && /^\d+$/.test(parts[1] ?? '')) return { name: 'session', id: Number(parts[1]) }
  if (parts[0] === 'live' && parts[1]) return { name: 'live', id: parts[1] }
  return { name: 'home' }
}

export const href = (path: string) => `#/${path.replace(/^\//, '')}`

export function navigate(path: string) {
  window.location.hash = href(path)
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
