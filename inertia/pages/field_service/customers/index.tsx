import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form, Link } from '@adonisjs/inertia/react'
import CustomerFields, { type Customer } from '~/components/customer_fields'

type Props = {
  tenantId: string
  items: Pick<Customer, 'id' | 'name' | 'city' | 'email' | 'phone'>[]
  page: number
  limit: number
  total: number
  q: string
  archived: string
}
export default function Customers({ tenantId, items, page, limit, total, q, archived }: Props) {
  const routeParams = { tenantId }
  return (
    <Page
      title="Clients"
      actions={
        <Link route="tenancy.dashboard" routeParams={routeParams}>
          Accueil
        </Link>
      }
    >
      <div className="auth__form">
        <form method="get" className="auth__form">
          <label className="field">
            Nom, e-mail, téléphone ou ville
            <input className="field__input" name="q" defaultValue={q} maxLength={120} />
          </label>
          <select
            aria-label="État"
            name="archived"
            defaultValue={archived}
            className="field__input"
          >
            <option value="0">Actifs</option>
            <option value="1">Archivés</option>
          </select>
          <button className="btn btn--secondary">Rechercher</button>
        </form>
        <p>{total} résultat(s)</p>
        {items.map((item) => (
          <Link key={item.id} route="customers.show" routeParams={{ tenantId, id: item.id }}>
            {[item.name, item.city, item.email, item.phone].filter(Boolean).join(' · ')}
          </Link>
        ))}
        <form method="get">
          <input type="hidden" name="q" value={q} />
          <input type="hidden" name="archived" value={archived} />
          <input type="hidden" name="limit" value={limit} />
          {page > 1 && (
            <button name="page" value={page - 1}>
              Précédent
            </button>
          )}
          {page * limit < total && page < 10000 && (
            <button name="page" value={page + 1}>
              Suivant
            </button>
          )}
        </form>
        <details>
          <summary>Nouveau client</summary>
          <Form route="customers.store" routeParams={routeParams}>
            {({ errors, processing }) => (
              <div className="auth__form">
                <CustomerFields />
                <span role="alert">{Object.values(errors).join(' ')}</span>
                <button className="btn btn--primary" disabled={processing}>
                  Créer le client
                </button>
              </div>
            )}
          </Form>
        </details>
      </div>
    </Page>
  )
}
Customers.layout = [AppLayout]
