import { useState } from 'react'
import Publication, { type PublicationInfo } from '~/components/publication'
import ReportDraft, { type Draft } from '~/components/report_draft'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form, Link } from '@adonisjs/inertia/react'
import { DateTime } from 'luxon'
const labels = {
  draft: 'Brouillon',
  planned: 'Planifiée',
  in_progress: 'En cours',
  completed: 'Terminée',
  cancelled: 'Annulée',
  created: 'Création',
  corrected: 'Correction des heures',
}
const tone: Record<string, string> = {
  draft: 'badge--muted',
  planned: '',
  in_progress: 'badge--ok',
  completed: 'badge--ok',
  cancelled: 'badge--warn',
}
const date = (v?: string | null) =>
  v ? DateTime.fromISO(v).setZone('Europe/Paris').toFormat("yyyy-MM-dd'T'HH:mm") : ''
type Visit = {
  id: string
  customer_id: string
  ticket_id?: string
  reference: number
  title: string
  description: string | null
  equipment_label: string | null
  address_snapshot: string | null
  internal_notes?: string
  assignee_membership_id?: string
  status: 'draft' | 'planned' | 'in_progress' | 'completed' | 'cancelled'
  version: number
  planned_start: string | null
  planned_end: string | null
  actual_start: string | null
  actual_end: string | null
  published_at?: string
}
type Props = {
  publication: PublicationInfo | null
  draft: Draft | null
  visit: Visit
  owner: boolean
  tenantId: string
  customer: { name: string; phone: string | null }
  members: { id: string; email: string }[]
  history: { id: string; action: keyof typeof labels; reason: string | null; created_at: string }[]
}
export default function VisitPage({
  visit: v,
  publication,
  draft,
  owner,
  tenantId,
  customer,
  members,
  history,
}: Props) {
  const [dirty, setDirty] = useState(false)
  const routeParams = { tenantId, id: v.id }
  const version = <input type="hidden" name="version" value={v.version} />
  const editable = v.status === 'draft' || v.status === 'planned'
  return (
    <Page
      title={'I-' + v.reference + ' · ' + v.title}
      description={
        <span className={'badge badge--sm ' + (tone[v.status] ?? '')}>{labels[v.status]}</span>
      }
    >
      <div key={v.version} className="auth__form">
        {owner ? (
          <Link route="customers.show" routeParams={{ tenantId, id: v.customer_id }}>
            {customer.name}
          </Link>
        ) : (
          <strong>{customer.name}</strong>
        )}
        {owner && v.ticket_id && (
          <Link route="tickets.show" routeParams={{ tenantId, id: v.ticket_id }}>
            Ticket associé
          </Link>
        )}
        <p>
          {customer.phone} {v.address_snapshot}
        </p>
        <p>
          {v.equipment_label} {v.description}
        </p>
        <p>Heure de Paris</p>
        {v.planned_start && (
          <p>
            Prévu le {date(v.planned_start).replace('T', ' ')}{' '}
            {v.planned_end && '→ ' + date(v.planned_end).replace('T', ' ')}
          </p>
        )}
        {v.actual_start && (
          <p>
            Réel le {date(v.actual_start).replace('T', ' ')}{' '}
            {v.actual_end && '→ ' + date(v.actual_end).replace('T', ' ')}
          </p>
        )}
        {owner && editable && (
          <Form route="interventions.update" routeParams={routeParams}>
            {({ errors, processing }) => (
              <div className="auth__form">
                {version}
                <label>
                  Titre
                  <input className="field__input" name="title" required defaultValue={v.title} />
                </label>
                <label>
                  Lieu
                  <input
                    className="field__input"
                    name="address_snapshot"
                    defaultValue={v.address_snapshot ?? ''}
                  />
                </label>
                <label>
                  Équipement
                  <input
                    className="field__input"
                    name="equipment_label"
                    defaultValue={v.equipment_label ?? ''}
                  />
                </label>
                <label>
                  Consignes
                  <textarea
                    className="field__input"
                    name="description"
                    defaultValue={v.description ?? ''}
                  />
                </label>
                <label>
                  Notes internes
                  <textarea
                    className="field__input"
                    name="internal_notes"
                    defaultValue={v.internal_notes ?? ''}
                  />
                </label>
                <label>
                  Intervenant
                  <select
                    className="field__input"
                    name="assigneeId"
                    defaultValue={v.assignee_membership_id ?? ''}
                  >
                    <option value="">Non affectée</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.email}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Début prévu
                  <input
                    className="field__input"
                    type="datetime-local"
                    name="plannedStart"
                    defaultValue={date(v.planned_start)}
                  />
                </label>
                <label>
                  Fin prévue
                  <input
                    className="field__input"
                    type="datetime-local"
                    name="plannedEnd"
                    defaultValue={date(v.planned_end)}
                  />
                </label>
                <span role="alert">{Object.values(errors).join(' ')}</span>
                <button className="btn btn--primary" disabled={processing}>
                  Enregistrer le planning
                </button>
              </div>
            )}
          </Form>
        )}
        {v.status !== 'cancelled' && !v.published_at && (owner || v.status !== 'completed') && (
          <Form route="interventions.status" routeParams={routeParams}>
            {({ processing, errors }) => (
              <div className="auth__form">
                {version}
                {owner && (
                  <label>
                    Motif d’annulation, de clôture exceptionnelle ou de réouverture
                    <textarea className="field__input" name="reason" />
                  </label>
                )}
                {v.status === 'planned' && (
                  <button
                    className="btn btn--primary"
                    name="status"
                    value="in_progress"
                    disabled={processing}
                  >
                    Démarrer
                  </button>
                )}
                {v.status === 'in_progress' && (
                  <button
                    className="btn btn--primary"
                    name="status"
                    value="completed"
                    disabled={processing}
                  >
                    Terminer
                  </button>
                )}
                {owner && v.status === 'completed' && (
                  <button
                    className="btn btn--secondary"
                    name="status"
                    value="in_progress"
                    disabled={processing}
                  >
                    Rouvrir
                  </button>
                )}
                {owner && editable && (
                  <button
                    className="btn btn--secondary"
                    name="status"
                    value="cancelled"
                    disabled={processing}
                  >
                    Annuler l’intervention
                  </button>
                )}
                <span role="alert">{Object.values(errors).join(' ')}</span>
              </div>
            )}
          </Form>
        )}
        {owner && v.actual_start && !v.published_at && (
          <details>
            <summary>Corriger les horaires réels</summary>
            <Form route="interventions.update" routeParams={routeParams}>
              {version}
              <label>
                Début réel
                <input
                  className="field__input"
                  type="datetime-local"
                  name="actualStart"
                  defaultValue={date(v.actual_start)}
                  required
                />
              </label>
              {v.actual_end && (
                <label>
                  Fin réelle
                  <input
                    className="field__input"
                    type="datetime-local"
                    name="actualEnd"
                    defaultValue={date(v.actual_end)}
                    required
                  />
                </label>
              )}
              <label>
                Motif
                <input className="field__input" name="reason" required />
              </label>
              <button className="btn btn--secondary">Corriger</button>
            </Form>
          </details>
        )}
        {owner && (
          <section>
            <h2 className="section__title">Historique</h2>
            <div className="timeline">
              {history.map((e) => (
                <div key={e.id} className="timeline__item">
                  <div className="timeline__time">{date(e.created_at).replace('T', ' ')}</div>
                  <div className="timeline__label">{labels[e.action]}</div>
                  {e.reason && <div className="timeline__reason">{e.reason}</div>}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
      {draft && (
        <ReportDraft onDirty={setDirty} key={v.id} tenantId={tenantId} id={v.id} draft={draft} />
      )}
      {publication && (!draft || !dirty) && v.status === 'completed' && (
        <Publication
          info={publication}
          tenantId={tenantId}
          owner={owner}
          visitId={v.id}
          photos={draft?.photos ?? []}
        />
      )}
      <Link route="interventions.index" routeParams={{ tenantId }}>
        Planning
      </Link>
    </Page>
  )
}
VisitPage.layout = [AppLayout]
