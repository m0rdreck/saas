import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Link } from '@adonisjs/inertia/react'
import { states, type Ticket } from '~/components/ticket_fields'
type Props = {
  tenantId: string
  items: Pick<Ticket, 'id' | 'subject' | 'reference' | 'status' | 'priority'>[]
  total: number
  filters: { page: number; date?: string; customerId?: string; status?: string; priority?: string }
}
export default function Tickets({ tenantId, items, total, filters }: Props) {
  return (
    <Page
      title="Tickets"
      description="Ouvrez une fiche client pour créer une demande."
      actions={
        <Link route="customers.index" routeParams={{ tenantId }}>
          Clients
        </Link>
      }
    >
      <form method="get" className="auth__form">
        {filters.customerId && <input type="hidden" name="customerId" value={filters.customerId} />}
        <select
          name="status"
          aria-label="État"
          defaultValue={filters.status}
          className="field__input"
        >
          <option value="">Tous les états</option>
          {Object.entries(states).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
        <select
          name="priority"
          aria-label="Priorité"
          defaultValue={filters.priority}
          className="field__input"
        >
          <option value="">Toutes les priorités</option>
          <option value="normal">Normale</option>
          <option value="high">Haute</option>
        </select>
        <label>
          Date d’ouverture
          <input name="date" type="date" defaultValue={filters.date} className="field__input" />
        </label>
        <button className="btn btn--secondary">Filtrer</button>
        <p>{total} résultat(s)</p>
        {items.map((t) => (
          <Link key={t.id} route="tickets.show" routeParams={{ tenantId, id: t.id }}>
            T-{t.reference} · {t.subject} · {states[t.status]}
            {t.priority === 'high' ? ' · Prioritaire' : ''}
          </Link>
        ))}
        {filters.page > 1 && (
          <button name="page" value={filters.page - 1}>
            Précédent
          </button>
        )}
        {filters.page * 25 < total && (
          <button name="page" value={filters.page + 1}>
            Suivant
          </button>
        )}
      </form>
    </Page>
  )
}
Tickets.layout = [AppLayout]
