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
    function readLink() {
      const fragment = takeFragment()
      if (fragment) setToken(fragment)
    }
    window.addEventListener('hashchange', readLink)
    return () => window.removeEventListener('hashchange', readLink)
  }, [])
  return token
}
