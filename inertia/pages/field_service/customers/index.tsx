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
        <p className="section__description">{total} résultat(s)</p>
        {items.length === 0 ? (
          <p className="section__description">
            {q || archived === '1'
              ? 'Aucun client ne correspond à cette recherche.'
              : 'Aucun client pour le moment. Créez-en un ci-dessous.'}
          </p>
        ) : (
          <div className="roster">
            {items.map((item) => (
              <Link
                key={item.id}
                className="roster__row"
                route="customers.show"
                routeParams={{ tenantId, id: item.id }}
              >
                <div className="roster__main">
                  <span className="roster__email">{item.name}</span>
                  <span className="section__description">
                    {[item.city, item.email, item.phone].filter(Boolean).join(' · ') || '—'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
        <form method="get" className="planning-links">
          <input type="hidden" name="q" value={q} />
          <input type="hidden" name="archived" value={archived} />
          <input type="hidden" name="limit" value={limit} />
          {page > 1 && (
            <button className="btn btn--secondary btn--sm" name="page" value={page - 1}>
              Précédent
            </button>
          )}
          {page * limit < total && page < 10000 && (
            <button className="btn btn--secondary btn--sm" name="page" value={page + 1}>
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
