import { useEffect, useState } from 'react'

export function useLinkToken() {
  // Read the one-time token from the URL fragment once, at mount. The fragment
  // never reaches the server, so this is the only place it is captured.
  const [token] = useState(() => window.location.hash.slice(1))
  useEffect(() => {
    if (token) window.history.replaceState(window.history.state, '', window.location.pathname)
  }, [token])
  return token
}
