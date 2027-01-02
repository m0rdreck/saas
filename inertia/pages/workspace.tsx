import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Link, Form } from '@adonisjs/inertia/react'

export default function Workspace({
  tenant,
  role,
  activity,
  tickets,
  allowances,
}: {
  tenant: { id: string; name: string }
  role: string
  activity: { upcoming: number; inProgress: number; unpublished: number }
  allowances?: {
    sandbox: boolean
    state: string
    trialEnd: string | null
    seats: number
    maxSeats: number
    bytes: number
    maxBytes: number
    publications: number
    maxPublications: number
  }
  tickets?: { open: number; waiting: number }
}) {
  return (
    <Page title={tenant.name} description={role === 'owner' ? 'Propriétaire' : 'Technicien'}>
      <div className="planning-links">
        <Link
          className="btn btn--primary"
          route="interventions.index"
          routeParams={{ tenantId: tenant.id }}
        >
          Planning
        </Link>
      </div>
      <section className="planning-filters" aria-label="Activité">
        <Link
          className="planning-visit"
          route="interventions.index"
          routeParams={{ tenantId: tenant.id }}
          data={{ status: 'upcoming' }}
        >
          À venir<strong>{activity.upcoming}</strong>
        </Link>
        <Link
          className="planning-visit"
          route="interventions.index"
          routeParams={{ tenantId: tenant.id }}
          data={{ status: 'in_progress' }}
        >
          En cours<strong>{activity.inProgress}</strong>
        </Link>
        <Link
          className="planning-visit"
          route="interventions.index"
          routeParams={{ tenantId: tenant.id }}
          data={{ status: 'unpublished' }}
        >
          Terminées sans publication<strong>{activity.unpublished}</strong>
        </Link>
        {tickets && (
          <>
            <Link
              className="planning-visit"
              route="tickets.index"
              routeParams={{ tenantId: tenant.id }}
              data={{ status: 'open' }}
            >
              Tickets ouverts<strong>{tickets.open}</strong>
            </Link>
            <Link
              className="planning-visit"
              route="tickets.index"
              routeParams={{ tenantId: tenant.id }}
              data={{ status: 'waiting' }}
            >
              Tickets en attente<strong>{tickets.waiting}</strong>
            </Link>
          </>
        )}
      </section>
      {role === 'owner' && (
        <nav className="planning-links">
          <Link route="customers.index" routeParams={{ tenantId: tenant.id }}>
            Clients
          </Link>
          <Link route="tickets.index" routeParams={{ tenantId: tenant.id }}>
            Tickets
          </Link>
          <Link route="settings.show" routeParams={{ tenantId: tenant.id }}>
            Mon entreprise
          </Link>
          <Link
            className="btn btn--primary"
            route="tenancy.members"
            routeParams={{ tenantId: tenant.id }}
          >
            Gérer mon équipe
          </Link>
        </nav>
      )}
      {allowances && (
        <section>
          <h2>
            {allowances.state === 'trial' && allowances.trialEnd
              ? 'Essai jusqu’au ' +
                new Date(allowances.trialEnd).toLocaleDateString('fr-FR', {
                  timeZone: 'Europe/Paris',
                })
              : allowances.state === 'read_only'
                ? 'Lecture seule'
                : allowances.state === 'grace'
                  ? 'Paiement à régulariser'
                  : 'Abonnement actif'}
          </h2>
          {allowances.sandbox && (
            <div className="planning-links">
              <Form route="billing.checkout" routeParams={{ tenantId: tenant.id }}>
                <button className="btn btn--primary">Souscrire en mode test</button>
              </Form>
              <Form route="billing.portal" routeParams={{ tenantId: tenant.id }}>
                <button className="btn btn--secondary">Portail de test</button>
              </Form>
            </div>
          )}
          <p>
            Places utilisées ou réservées · {allowances.seats} / {allowances.maxSeats}
          </p>
          <p>
            Premières publications · {allowances.publications} / {allowances.maxPublications}
          </p>
          <p>
            Stockage · {(allowances.bytes / 1048576).toFixed(2)} / {allowances.maxBytes / 1048576}{' '}
            Mo
          </p>
        </section>
      )}
    </Page>
  )
}
Workspace.layout = [AppLayout]
