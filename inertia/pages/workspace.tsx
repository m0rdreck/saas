import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Link, Form } from '@adonisjs/inertia/react'

function Meter({
  label,
  used,
  max,
  text,
}: {
  label: string
  used: number
  max: number
  text?: string
}) {
  const pct = max > 0 ? Math.min(100, (used / max) * 100) : 0
  return (
    <div className="meter">
      <div className="meter__top">
        <span className="meter__label">{label}</span>
        <span className="meter__value">{text ?? `${used} / ${max}`}</span>
      </div>
      <div className="meter__track">
        <div
          className={'meter__fill' + (pct >= 90 ? ' meter__fill--warn' : '')}
          style={{ width: pct + '%' }}
        />
      </div>
    </div>
  )
}

export default function Workspace({
  tenant,
  role,
  activity,
  tickets,
  allowances,
}: {
  tenant: { id: string; name: string; logoVersion?: number }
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
    <Page
      title={tenant.name}
      actions={
        tenant.logoVersion && (
          <img
            src={`/app/${tenant.id}/settings/logo?v=${tenant.logoVersion}`}
            alt="Logo de l’entreprise"
            style={{ width: 72, height: 48, objectFit: 'contain' }}
          />
        )
      }
      description={role === 'owner' ? 'Propriétaire' : 'Technicien'}
    >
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
        <section className="section">
          <div className="quota__head">
            <span className={'badge' + (allowances.state === 'read_only' ? ' badge--warn' : '')}>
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
            </span>
            {allowances.sandbox && (
              <>
                <Form route="billing.checkout" routeParams={{ tenantId: tenant.id }}>
                  <button className="btn btn--primary btn--sm">Souscrire en mode test</button>
                </Form>
                <Form route="billing.portal" routeParams={{ tenantId: tenant.id }}>
                  <button className="btn btn--secondary btn--sm">Portail de test</button>
                </Form>
              </>
            )}
          </div>
          <div className="meters">
            <Meter
              label="Places utilisées ou réservées"
              used={allowances.seats}
              max={allowances.maxSeats}
            />
            <Meter
              label="Premières publications"
              used={allowances.publications}
              max={allowances.maxPublications}
            />
            <Meter
              label="Stockage"
              used={allowances.bytes}
              max={allowances.maxBytes}
              text={
                (allowances.bytes / 1048576).toFixed(2) +
                ' / ' +
                allowances.maxBytes / 1048576 +
                ' Mo'
              }
            />
          </div>
        </section>
      )}
    </Page>
  )
}
Workspace.layout = [AppLayout]
