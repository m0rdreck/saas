import { useEffect, useState } from 'react'
import { router } from '@inertiajs/react'

export default function NetworkStatus() {
  const [online, setOnline] = useState(navigator.onLine)
  const [error, setError] = useState('')
  useEffect(() => {
    const offline = () => setOnline(false)
    const reconnect = () => {
      setOnline(true)
      setError('Connexion rétablie. Vérifiez votre saisie avant de réessayer.')
      router.reload({ only: ['workspace', 'user'], onSuccess: () => setError('') })
    }
    const guard = (event: Event) => {
      if (!navigator.onLine) {
        event.preventDefault()
        event.stopPropagation()
        offline()
      }
    }
    const stop = router.on('networkError', (event) => {
      event.preventDefault()
      setError('Connexion interrompue. Vérifiez le dernier enregistrement avant de réessayer.')
    })
    const refused = router.on('httpException', (event) => {
      if ([401, 403, 404].includes(event.detail.response.status)) {
        event.preventDefault()
        router.clearHistory()
        window.location.replace('/app')
      }
    })
    window.addEventListener('offline', offline)
    window.addEventListener('online', reconnect)
    document.addEventListener('submit', guard, true)
    return () => {
      stop()
      refused()
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', reconnect)
      document.removeEventListener('submit', guard, true)
    }
  }, [])
  if (online && !error) return null
  return (
    <p className="network-status" role="alert">
      {online
        ? error
        : 'Hors connexion. Vos modifications restent sur cette page. Réessayez après reconnexion.'}
    </p>
  )
}
