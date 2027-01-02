import { useEffect, useState } from 'react'

function takeFragment() {
  const token = window.location.hash.slice(1)
  if (token) window.history.replaceState(window.history.state, '', window.location.pathname)
  return token
}

// Read before Inertia takes its initial history snapshot.
let initialToken =
  typeof window !== 'undefined' &&
  ['/verify-email', '/reset-password', '/invitations/accept'].includes(window.location.pathname)
    ? takeFragment()
    : ''

export function useLinkToken() {
  const [token, setToken] = useState(initialToken)
  useEffect(() => {
    initialToken = ''
    // Following an email link in the waiting tab changes only the fragment.
    const path = window.location.pathname
    function readLink() {
      if (window.location.pathname !== path) return
      const fragment = takeFragment()
      if (fragment) setToken(fragment)
    }
    // Inertia snapshots the fragment on popstate, before hashchange fires.
    window.addEventListener('popstate', readLink, true)
    window.addEventListener('hashchange', readLink)
    return () => {
      window.removeEventListener('popstate', readLink, true)
      window.removeEventListener('hashchange', readLink)
    }
  }, [])
  return token
}
