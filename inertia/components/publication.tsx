import ShareReport, { type ShareInfo } from './share_report.js'
import { Form } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import { useEffect } from 'react'
import { urlFor } from '~/client'

export type PublicationInfo = ShareInfo & {
  id: string
  version: number
  current: string | null
  correcting: boolean
  pending: boolean
  operationId: string
  versions: { id: string; revision: number; status: string; published_at: string | null }[]
}
export default function Publication({
  info,
  owner,
  tenantId,
  visitId,
  photos,
}: {
  info: PublicationInfo
  owner: boolean
  tenantId: string
  visitId: string
  photos: { id: string }[]
}) {
  const routeParams = { tenantId, id: info.id }
  useEffect(() => {
    if (!info.pending) return
    const timer = setInterval(
      () => router.reload({ only: ['publication', 'draft', 'visit'] }),
      4000
    )
    return () => clearInterval(timer)
  }, [info.pending])
  return (
    <section className="auth__form">
      <h2>Rapport PDF</h2>
      {info.pending ? (
        <p role="status">Génération en cours…</p>
      ) : !info.current || (owner && info.correcting) ? (
        <Form route="publications.store" routeParams={routeParams}>
          {({ processing, errors }) => (
            <div className="auth__form">
              <input type="hidden" name="version" value={info.version} />
              <input type="hidden" name="operationId" value={info.operationId} />
              <input type="hidden" name="interventionId" value={visitId} />
              {photos.map((photo, index) => (
                <label key={photo.id}>
                  <input type="checkbox" name="photoIds[]" defaultChecked value={photo.id} />{' '}
                  Inclure la photo {index + 1}
                </label>
              ))}
              <input type="hidden" name="selection" value="explicit" />
              <label>
                <input required type="checkbox" /> Je confirme la publication de la dernière version
                enregistrée.
              </label>
              <span role="alert">{Object.values(errors).join(' ')}</span>
              <button className="btn btn--primary" disabled={processing}>
                Publier le PDF
              </button>
            </div>
          )}
        </Form>
      ) : owner ? (
        <Form route="publications.correct" routeParams={routeParams}>
          <input type="hidden" name="version" value={info.version} />
          <input type="hidden" name="interventionId" value={visitId} />
          <label>
            Motif de correction
            <textarea className="field__input" name="reason" required maxLength={2000} />
          </label>
          <button className="btn btn--secondary">Préparer une correction</button>
        </Form>
      ) : null}
      {info.versions.map((v) => (
        <div key={v.id}>
          {v.status === 'published' ? (
            <a download href={urlFor('publications.download', { ...routeParams, versionId: v.id })}>
              Télécharger la version {v.revision}
              {info.current === v.id ? ' · actuelle' : ''}
            </a>
          ) : v.status === 'failed' ? (
            <p role="alert">
              Échec de la version {v.revision}. Vous pouvez relancer la publication.
            </p>
          ) : null}
        </div>
      ))}
      {info.current && (
        <ShareReport
          key={info.current}
          tenantId={tenantId}
          reportId={info.id}
          versionId={info.current}
          links={info.links}
          deliveries={info.deliveries}
        />
      )}
    </section>
  )
}
