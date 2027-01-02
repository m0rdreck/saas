import NewVisit from '~/components/new_visit'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form, Link } from '@adonisjs/inertia/react'
import TicketFields, { states, type Ticket } from '~/components/ticket_fields'
type Props = {
  tenantId: string
  ticket: Ticket
  history: {
    id: string
    action: keyof typeof states | 'created' | 'updated'
    created_at: string
    reason: string | null
  }[]
  choices: (keyof typeof states)[]
}
const labels = { ...states, created: 'Création', updated: 'Modification' }
const tone: Record<string, string> = {
  open: '',
  waiting: 'badge--muted',
  in_progress: 'badge--ok',
  resolved: 'badge--ok',
  closed: 'badge--muted',
}
export default function ShowTicket({ tenantId, ticket, history, choices }: Props) {
  const routeParams = { tenantId, id: ticket.id }
  return (
    <Page
      title={'T-' + ticket.reference + ' · ' + ticket.subject}
      description={
        <span className={'badge badge--sm ' + (tone[ticket.status] ?? '')}>
          {states[ticket.status]}
        </span>
      }
      actions={
        <Link route="tickets.index" routeParams={{ tenantId }}>
          Tickets
        </Link>
      }
    >
      <div className="auth__form" key={ticket.version}>
        <Link route="customers.show" routeParams={{ tenantId, id: ticket.customer_id }}>
          Fiche client
        </Link>
        {['closed', 'resolved'].includes(ticket.status) ? (
          <p>{ticket.description}</p>
        ) : (
          <Form route="tickets.update" routeParams={routeParams}>
            {({ errors, processing }) => (
              <div className="auth__form">
                <input type="hidden" name="version" value={ticket.version} />
                <TicketFields ticket={ticket} />
                <span role="alert">{Object.values(errors).join(' ')}</span>
                <button className="btn btn--secondary" disabled={processing}>
                  Enregistrer
                </button>
              </div>
            )}
          </Form>
        )}
        <Form route="tickets.status" routeParams={routeParams}>
          {({ errors, processing }) => (
            <div className="auth__form">
              <input type="hidden" name="version" value={ticket.version} />
              <label>
                Nouvel état
                <select className="field__input" name="status">
                  {choices.map((v) => (
                    <option key={v} value={v}>
                      {states[v]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Motif d’attente, de réouverture ou résumé de résolution
                <textarea className="field__input" name="reason" maxLength={2000} />
              </label>
              <span role="alert">{Object.values(errors).join(' ')}</span>
              <button className="btn btn--primary" disabled={processing}>
                Changer l’état
              </button>
            </div>
          )}
        </Form>
        <h2 className="section__title">Historique</h2>
        <div className="timeline">
          {history.map((e) => (
            <div key={e.id} className="timeline__item">
              <div className="timeline__time">
                {new Date(e.created_at).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}
              </div>
              <div className="timeline__label">{labels[e.action]}</div>
              {e.reason && <div className="timeline__reason">{e.reason}</div>}
            </div>
          ))}
        </div>
      </div>
      {ticket.status !== 'closed' && (
        <NewVisit tenantId={tenantId} customerId={ticket.customer_id} ticketId={ticket.id} />
      )}
      <Link route="interventions.index" routeParams={{ tenantId }} data={{ ticketId: ticket.id }}>
        Interventions associées
      </Link>
    </Page>
  )
}
ShowTicket.layout = [AppLayout]
