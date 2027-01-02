import { useEffect, useState } from 'react'
import { router } from '@inertiajs/react'
import { urlFor } from '~/client'

const labels = {
  queued: 'En attente',
  sending: 'Envoi en cours',
  sent: 'Accepté par le service de messagerie',
  failed: 'Échec, lien révoqué',
  uncertain: 'Envoi incertain, lien révoqué',
}
export type ShareInfo = {
  links: { id: string; expires_at: string }[]
  deliveries: { id: string; status: keyof typeof labels; created_at: string }[]
}
async function request(path: string, method: 'POST' | 'DELETE', body: Record<string, unknown>) {
  const token = document.cookie
    .split('; ')
    .find((s) => s.startsWith('XSRF-TOKEN='))
    ?.slice(11)
  if (!token) throw new Error('Session expirée')
  const response = await fetch(path, {
    method,
    headers: {
      'accept': 'application/json',
      'content-type': 'application/json',
      'x-xsrf-token': decodeURIComponent(token),
    },
    body: JSON.stringify(body),
    cache: 'no-store',
    redirect: 'error',
  })
  if (!response.ok) throw new Error('Requête refusée')
  return response.status === 204 ? null : response.json()
}
export default function ShareReport({
  tenantId,
  reportId,
  versionId,
  links,
  deliveries,
}: ShareInfo & { tenantId: string; reportId: string; versionId: string }) {
  const [created, setCreated] = useState<{ url: string; id: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [operation, setOperation] = useState(() => crypto.randomUUID())
  const params = { tenantId, id: reportId }
  const active = deliveries.some((d) => d.status === 'queued' || d.status === 'sending')
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => router.reload({ only: ['publication'] }), 5000)
    return () => clearInterval(timer)
  }, [active])
  async function act(action: () => Promise<void>) {
    setBusy(true)
    setNotice('')
    try {
      await action()
      router.reload({ only: ['publication'] })
    } catch {
      setNotice('Action impossible. Vérifiez la connexion et les droits puis réessayez.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="auth__form">
      <h2>Partager la version actuelle</h2>
      <p>
        Le lien est valable sept jours. Toute personne qui le possède peut télécharger le rapport.
      </p>
      <button
        className="btn btn--secondary"
        disabled={busy}
        onClick={() =>
          act(async () =>
            setCreated(await request(urlFor('shares.store', params), 'POST', { versionId }))
          )
        }
      >
        Créer un lien privé
      </button>
      {created && (
        <>
          <label>
            Lien à copier
            <input
              className="field__input"
              value={created.url}
              readOnly
              onFocus={(e) => e.currentTarget.select()}
            />
          </label>
          <button
            className="btn btn--secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(created.url)
                setNotice('Lien copié.')
              } catch {
                setNotice('Sélectionnez le lien pour le copier.')
              }
            }}
          >
            Copier le lien
          </button>
        </>
      )}
      {links.map((link) => (
        <div key={link.id}>
          Accès jusqu’au {new Date(link.expires_at).toLocaleString('fr-FR')}{' '}
          <button
            className="btn btn--secondary"
            disabled={busy}
            onClick={() =>
              act(async () => {
                await request(urlFor('shares.revoke', { tenantId, id: link.id }), 'DELETE', {})
                if (created?.id === link.id) setCreated(null)
              })
            }
          >
            Révoquer ce lien
          </button>
        </div>
      ))}
      <form
        className="auth__form"
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const email = new FormData(form).get('email')
          void act(async () => {
            await request(urlFor('shares.send', params), 'POST', {
              versionId,
              operationId: operation,
              email,
              confirmed: true,
            })
            setOperation(crypto.randomUUID())
            form.reset()
            setNotice('Demande enregistrée.')
          })
        }}
      >
        <label>
          Destinataire
          <input className="field__input" type="email" name="email" required maxLength={254} />
        </label>
        <label>
          <input required type="checkbox" /> Je confirme le destinataire et la version actuelle.
        </label>
        <button className="btn btn--primary" disabled={busy || active}>
          Envoyer le lien par e-mail
        </button>
      </form>
      <p role="status">{notice}</p>
      {deliveries.map((d) => (
        <p key={d.id}>
          {new Date(d.created_at).toLocaleString('fr-FR')} · {labels[d.status]}
        </p>
      ))}
    </section>
  )
}
