import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form, Link } from '@adonisjs/inertia/react'

const labels = {
  name: 'Nom',
  legal_name: 'Raison sociale',
  contact_email: 'E-mail',
  contact_phone: 'Téléphone',
  address: 'Adresse',
}
type Tenant = { id: string; version: number } & Record<keyof typeof labels, string | null>
export default function Settings({ tenant, pending }: { tenant: Tenant; pending: string[] }) {
  const routeParams = { tenantId: tenant.id }
  return (
    <Page
      title="Mon entreprise"
      actions={
        <Link route="tenancy.dashboard" routeParams={routeParams}>
          Accueil
        </Link>
      }
    >
      <Form route="settings.update" routeParams={routeParams} key={tenant.version}>
        {({ errors, processing }) => (
          <div className="auth__form">
            <input type="hidden" name="version" value={tenant.version} />
            {(Object.keys(labels) as (keyof typeof labels)[]).map((name) => (
              <label className="field" key={name}>
                {labels[name]}
                <input
                  className="field__input"
                  name={name}
                  defaultValue={tenant[name] ?? ''}
                  required={name === 'name'}
                  type={name === 'contact_email' ? 'email' : 'text'}
                />
              </label>
            ))}
            <span role="alert">{Object.values(errors).join(' ')}</span>
            <button className="btn btn--primary" disabled={processing}>
              Enregistrer
            </button>
          </div>
        )}
      </Form>
      <section>
        <h2>Données de l’organisation</h2>
        <p>
          Le support vérifie votre identité avant de remettre une copie privée ou de traiter un
          effacement.
        </p>
        {pending.includes('export') ? (
          <p role="status">Demande d’export enregistrée.</p>
        ) : (
          <Form route="settings.request_export" routeParams={routeParams}>
            <button className="btn btn--secondary">Demander un export</button>
          </Form>
        )}
        {pending.includes('erasure') ? (
          <p role="status">Demande d’effacement enregistrée.</p>
        ) : (
          <Form route="settings.request_erasure" routeParams={routeParams}>
            <label>
              <input name="confirmed" type="checkbox" value="yes" required /> Je souhaite demander
              l’effacement des données de cette organisation.
            </label>
            <button className="btn btn--secondary">Demander l’effacement</button>
          </Form>
        )}
      </section>
    </Page>
  )
}
Settings.layout = [AppLayout]
