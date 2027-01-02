import NewVisit from '~/components/new_visit'
import TicketFields from '~/components/ticket_fields'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form, Link } from '@adonisjs/inertia/react'
import CustomerFields, { type Customer } from '~/components/customer_fields'
export default function Show({
  tenantId,
  customer,
  tickets,
  operationId,
}: {
  tenantId: string
  customer: Customer
  operationId: string
  tickets: { id: string; subject: string; reference: number }[]
}) {
  const routeParams = { tenantId, id: customer.id }
  return (
    <Page
      title={customer.name ?? 'Client'}
      actions={
        <Link route="customers.index" routeParams={{ tenantId }}>
          Clients
        </Link>
      }
    >
      <Form key={customer.version} route="customers.update" routeParams={routeParams}>
        {({ errors, processing }) => (
          <fieldset className="auth__form" disabled={!!customer.archived_at}>
            <input type="hidden" name="version" value={customer.version} />
            <CustomerFields customer={customer} />
            <span role="alert">{Object.values(errors).join(' ')}</span>
            {!customer.archived_at && (
              <button className="btn btn--primary" disabled={processing}>
                Enregistrer
              </button>
            )}
          </fieldset>
        )}
      </Form>
      <Form
        route={customer.archived_at ? 'customers.restore' : 'customers.archive'}
        routeParams={routeParams}
      >
        <input type="hidden" name="version" value={customer.version} />
        <button className="btn btn--secondary">
          {customer.archived_at ? 'Restaurer' : 'Archiver'}
        </button>
      </Form>
      <section className="auth__form">
        <h2>Tickets récents</h2>
        {tickets.map((t) => (
          <Link key={t.id} route="tickets.show" routeParams={{ tenantId, id: t.id }}>
            T-{t.reference} · {t.subject}
          </Link>
        ))}
        <Link route="tickets.index" routeParams={{ tenantId }} data={{ customerId: customer.id }}>
          Tout l’historique des tickets
        </Link>
        {!customer.archived_at && (
          <details>
            <summary>Nouveau ticket</summary>
            <Form route="tickets.store" routeParams={{ tenantId }}>
              {({ errors, processing }) => (
                <div className="auth__form">
                  <input type="hidden" name="customerId" value={customer.id} />
                  <input type="hidden" name="operationId" value={operationId} />
                  <TicketFields />
                  <span role="alert">{Object.values(errors).join(' ')}</span>
                  <button className="btn btn--primary" disabled={processing}>
                    Créer le ticket
                  </button>
                </div>
              )}
            </Form>
          </details>
        )}
      </section>
      {!customer.archived_at && (
        <NewVisit tenantId={tenantId} customerId={customer.id} address={customer.address} />
      )}
      <Link
        route="interventions.index"
        routeParams={{ tenantId }}
        data={{ customerId: customer.id }}
      >
        Interventions associées
      </Link>
    </Page>
  )
}
Show.layout = [AppLayout]
