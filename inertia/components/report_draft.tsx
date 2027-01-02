import { router } from '@inertiajs/react'
import { useEffect, useState } from 'react'
import { Form } from '@adonisjs/inertia/react'
import { urlFor } from '~/client'

const fields = {
  summary: 'Résumé',
  actions: 'Travail effectué',
  observations: 'Observations pour le client',
  recommendations: 'Suites recommandées',
}
export type Draft = {
  id: string | null
  version: number
  data: Partial<Record<keyof typeof fields, string | null>>
  photos: { id: string }[]
}
export default function ReportDraft({
  draft,
  onDirty,
  tenantId,
  id,
}: {
  onDirty: (dirty: boolean) => void
  draft: Draft
  tenantId: string
  id: string
}) {
  const params = { tenantId, id }
  const [order, setOrder] = useState<string[] | null>(null)
  const current = draft.photos.map((p) => p.id)
  const ids =
    order && order.length === current.length && order.every((key) => current.includes(key))
      ? order
      : current
  const [preview, setPreview] = useState(false)
  const [values, setValues] = useState(draft.data)
  const dirty =
    ids.some((key, index) => key !== current[index]) ||
    (Object.keys(fields) as (keyof typeof fields)[]).some(
      (name) => (values[name] ?? '').trim() !== (draft.data[name] ?? '')
    )
  useEffect(() => {
    onDirty(dirty)
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    const stop = router.on('before', (event) => {
      const visit = event.detail.visit
      if (
        visit.method === 'get' &&
        visit.url.pathname !== location.pathname &&
        !window.confirm('Quitter la fiche et perdre les modifications du brouillon ?')
      )
        event.preventDefault()
    })
    return () => {
      stop()
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirty, onDirty])
  const version = <input type="hidden" name="version" value={draft.version} />
  function move(index: number, offset: number) {
    const next = [...ids]
    const [value] = next.splice(index, 1)
    next.splice(index + offset, 0, value)
    setOrder(next)
  }
  return (
    <section className="auth__form">
      <h2>Compte rendu</h2>
      <p>
        {draft.version
          ? 'Brouillon enregistré · version ' + draft.version
          : 'Brouillon à enregistrer'}
      </p>
      {dirty && (
        <p role="status">
          Modifications non enregistrées. Enregistrez le brouillon avant de publier.
        </p>
      )}
      <Form route="reports.update" routeParams={params}>
        {({ errors, processing }) => (
          <div className="auth__form">
            {version}
            {(Object.keys(fields) as (keyof typeof fields)[]).map((name) => (
              <label key={name}>
                {fields[name]}
                <textarea
                  className="field__input"
                  name={name}
                  rows={4}
                  maxLength={name === 'actions' ? 8000 : name === 'summary' ? 2000 : 4000}
                  value={values[name] ?? ''}
                  onChange={(event) => setValues({ ...values, [name]: event.target.value })}
                />
              </label>
            ))}
            {ids.map((photoId, index) => (
              <div key={photoId}>
                <input type="hidden" name="photoIds[]" value={photoId} />
                <img
                  className="report-photo"
                  src={urlFor('reports.photo', { ...params, photoId })}
                  alt={'Photo ' + (index + 1)}
                />
                <button
                  type="button"
                  className="btn btn--secondary"
                  disabled={!index}
                  onClick={() => move(index, -1)}
                >
                  Monter
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  disabled={index === ids.length - 1}
                  onClick={() => move(index, 1)}
                >
                  Descendre
                </button>
              </div>
            ))}
            <span role="alert">{Object.values(errors).join(' ')}</span>
            <button disabled={processing} className="btn btn--primary">
              Enregistrer le brouillon
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              aria-expanded={preview}
              onClick={() => setPreview(!preview)}
            >
              Aperçu du texte
            </button>
            {preview && (
              <article>
                {(Object.keys(fields) as (keyof typeof fields)[]).map(
                  (name) =>
                    values[name] && (
                      <section key={name}>
                        <h3>{fields[name]}</h3>
                        <p style={{ whiteSpace: 'pre-wrap' }}>{values[name]}</p>
                      </section>
                    )
                )}
              </article>
            )}
          </div>
        )}
      </Form>
      <h3>Photos · {ids.length} / 10</h3>
      {ids.length < 10 && (
        <Form key={draft.version} route="reports.upload" routeParams={params}>
          {({ processing, errors }) => (
            <div className="auth__form">
              {version}
              <label>
                JPEG, PNG ou WebP · 10 Mo maximum
                <input
                  type="file"
                  name="photo"
                  aria-describedby="photo-help"
                  required
                  accept="image/jpeg,image/png,image/webp"
                />
              </label>
              <span role="alert">{Object.values(errors).join(' ')}</span>
              <p id="photo-help" className="section__description">
                Sans accès à l’appareil photo, choisissez une photo de la galerie. Pour une image
                HEIC, exportez une copie en JPEG avant l’envoi.
              </p>
              <button disabled={processing} className="btn btn--secondary">
                {processing ? 'Envoi en cours…' : 'Ajouter la photo'}
              </button>
            </div>
          )}
        </Form>
      )}
      {ids.map((photoId, index) => (
        <Form key={photoId} route="reports.remove" routeParams={{ ...params, photoId }}>
          {version}
          <button className="btn btn--secondary">Retirer la photo {index + 1}</button>
        </Form>
      ))}
    </section>
  )
}
