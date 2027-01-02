import { Form } from '@adonisjs/inertia/react'
export default function NewVisit({
  tenantId,
  customerId,
  ticketId,
  address,
}: {
  tenantId: string
  customerId: string
  ticketId?: string
  address?: string | null
}) {
  return (
    <details>
      <summary>Nouvelle intervention</summary>
      <Form route="interventions.store" routeParams={{ tenantId }}>
        {({ errors, processing }) => (
          <div className="auth__form">
            <input type="hidden" name="customerId" value={customerId} />
            {ticketId && <input type="hidden" name="ticketId" value={ticketId} />}
            <label>
              Titre
              <input className="field__input" name="title" required maxLength={180} />
            </label>
            <label>
              Lieu
              <input
                className="field__input"
                name="address_snapshot"
                defaultValue={address ?? ''}
              />
            </label>
            <label>
              Équipement
              <input className="field__input" name="equipment_label" />
            </label>
            <label>
              Consignes
              <textarea className="field__input" name="description" />
            </label>
            <label>
              Notes internes
              <textarea className="field__input" name="internal_notes" />
            </label>
            <span role="alert">{Object.values(errors).join(' ')}</span>
            <button className="btn btn--primary" disabled={processing}>
              Créer le brouillon
            </button>
          </div>
        )}
      </Form>
    </details>
  )
}
