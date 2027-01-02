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
type Tenant = { id: string; version: number; hasLogo: boolean } & Record<
  keyof typeof labels,
  string | null
>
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
          <div className="auth__form panel">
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
            {tenant.hasLogo && (
              <>
                <img
                  src={`/app/${tenant.id}/settings/logo?v=${tenant.version}`}
                  alt="Logo actuel"
                  style={{ maxWidth: '100%', maxHeight: 96 }}
                />
                <label>
                  <input type="checkbox" name="removeLogo" value="yes" /> Retirer le logo
                </label>
              </>
            )}
            <label className="field">
              Logo de l’entreprise (JPEG, PNG ou WebP, 10 Mo maximum)
              <input
                className="field__input"
                type="file"
                name="logo"
                accept="image/jpeg,image/png,image/webp"
              />
            </label>
            <span role="alert">{Object.values(errors).join(' ')}</span>
            <button className="btn btn--primary" disabled={processing}>
              Enregistrer
            </button>
          </div>
        )}
      </Form>
      <section className="danger-zone">
        <div>
          <h2 className="section__title">Données de l’organisation</h2>
          <p className="section__description">
            Le support vérifie votre identité avant de remettre une copie privée ou de traiter un
            effacement.
          </p>
        </div>
        <div className="danger-zone__row">
          {pending.includes('export') ? (
            <span className="badge badge--sm">Demande d’export enregistrée</span>
          ) : (
            <Form route="settings.request_export" routeParams={routeParams}>
              <button className="btn btn--secondary">Demander un export</button>
            </Form>
          )}
        </div>
        {pending.includes('erasure') ? (
          <span className="badge badge--sm badge--warn">Demande d’effacement enregistrée</span>
        ) : (
          <Form route="settings.request_erasure" routeParams={routeParams}>
            <label style={{ display: 'block', marginBottom: 10 }}>
              <input name="confirmed" type="checkbox" value="yes" required /> Je souhaite demander
              l’effacement des données de cette organisation.
            </label>
            <button className="btn btn--danger">Demander l’effacement</button>
          </Form>
        )}
      </section>
    </Page>
  )
}
Settings.layout = [AppLayout]
