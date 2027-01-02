import { Link } from '@adonisjs/inertia/react'
import { DateTime } from 'luxon'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'

const states = {
  draft: 'À planifier',
  planned: 'Planifiées',
  in_progress: 'En cours',
  completed: 'Terminées',
  cancelled: 'Annulées',
  upcoming: 'À venir',
  unpublished: 'En attente de publication',
}
type Item = {
  id: string
  title: string
  customer: string
  reference: number
  status: keyof typeof states
  planned_start: string | null
  planned_end: string | null
  actual_start: string | null
  actual_end: string | null
  assignee_membership_id?: string
}
type Filters = {
  page: number
  limit: number
  date?: string
  status?: string
  customerId?: string
  ticketId?: string
  assigneeId?: string
  q?: string | null
}
type Props = {
  tenantId: string
  owner: boolean
  filters: Filters
  total: number
  items: Item[]
  members: { id: string; email: string }[]
  today: string
}
const paris = (value: string) => DateTime.fromISO(value).setZone('Europe/Paris').setLocale('fr')
function interval(start: string, end: string | null) {
  const from = paris(start)
  const until = end ? paris(end) : null
  return (
    from.toFormat('dd/MM HH:mm') +
    (until ? ' – ' + until.toFormat(from.hasSame(until, 'day') ? 'HH:mm' : 'dd/MM HH:mm') : '')
  )
}
export default function Planning({
  tenantId,
  items,
  members,
  owner,
  total,
  filters,
  today,
}: Props) {
  const routeParams = { tenantId }
  const names = new Map(members.map((m) => [m.id, m.email]))
  const groups = Map.groupBy(items, (item) =>
    item.planned_start ? paris(item.planned_start).toFormat('cccc d LLLL yyyy') : 'Sans créneau'
  )
  return (
    <Page
      title={owner ? 'Planning' : 'Mes interventions'}
      description="Horaires de Paris"
      actions={
        <Link route="tenancy.dashboard" routeParams={routeParams}>
          Accueil
        </Link>
      }
    >
      <nav className="planning-links" aria-label="Vues du planning">
        <Link route="interventions.index" routeParams={routeParams}>
          Toutes
        </Link>
        <Link route="interventions.index" routeParams={routeParams} data={{ date: today }}>
          Aujourd’hui
        </Link>
        {(owner
          ? (['draft', 'in_progress', 'completed'] as const)
          : (['in_progress', 'completed'] as const)
        ).map((status) => (
          <Link
            key={status}
            route="interventions.index"
            routeParams={routeParams}
            data={{ status }}
          >
            {states[status]}
          </Link>
        ))}
      </nav>
      <form method="get" className="planning-filters" key={JSON.stringify(filters)}>
        <label>
          Client, titre ou référence
          <input
            name="q"
            className="field__input"
            type="search"
            defaultValue={filters.q ?? ''}
            maxLength={120}
          />
        </label>
        <label>
          Jour
          <input className="field__input" type="date" name="date" defaultValue={filters.date} />
        </label>
        <label>
          État
          <select name="status" className="field__input" defaultValue={filters.status}>
            <option value="">Tous</option>
            {Object.entries(states)
              .filter(([id]) => owner || !['draft', 'cancelled'].includes(id))
              .map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
          </select>
        </label>
        {owner && (
          <label>
            Intervenant
            <select className="field__input" name="assigneeId" defaultValue={filters.assigneeId}>
              <option value="">Tous</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.email}
                </option>
              ))}
            </select>
          </label>
        )}
        {filters.customerId && <input type="hidden" name="customerId" value={filters.customerId} />}
        {filters.ticketId && <input type="hidden" name="ticketId" value={filters.ticketId} />}
        <button className="btn btn--secondary">Filtrer</button>
      </form>
      <p>
        {total} intervention{total !== 1 ? 's' : ''}
      </p>
      {!items.length && <p>Aucune intervention pour cette sélection.</p>}
      {Array.from(groups, ([day, rows]) => (
        <section key={day} className="planning-group">
          <h2>{day}</h2>
          {rows.map((item) => (
            <Link
              className="planning-visit"
              key={item.id}
              route="interventions.show"
              routeParams={{ tenantId, id: item.id }}
            >
              <strong>
                I-{item.reference} · {item.title}
              </strong>
              <span>
                {item.customer} · {states[item.status]}
              </span>
              {item.planned_start && (
                <span>Prévu le {interval(item.planned_start, item.planned_end)}</span>
              )}
              {item.actual_start && (
                <span>Réel le {interval(item.actual_start, item.actual_end)}</span>
              )}
              {item.assignee_membership_id && <span>{names.get(item.assignee_membership_id)}</span>}
            </Link>
          ))}
        </section>
      ))}
      <nav className="planning-links" aria-label="Pages">
        {filters.page > 1 && (
          <Link
            route="interventions.index"
            routeParams={routeParams}
            data={{ ...filters, page: filters.page - 1 }}
          >
            Précédent
          </Link>
        )}
        {filters.page * filters.limit < total && filters.page < 10000 && (
          <Link
            route="interventions.index"
            routeParams={routeParams}
            data={{ ...filters, page: filters.page + 1 }}
          >
            Suivant
          </Link>
        )}
      </nav>
    </Page>
  )
}
Planning.layout = [AppLayout]
