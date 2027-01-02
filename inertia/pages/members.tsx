import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form, Link } from '@adonisjs/inertia/react'
type State = 'pending' | 'accepted' | 'expired' | 'revoked' | 'active' | 'disabled'
type Row = { id: string; email: string; status: State }
const labels: Record<State, string> = {
  pending: 'En attente',
  accepted: 'Acceptée',
  expired: 'Expirée',
  revoked: 'Révoquée',
  active: 'Actif',
  disabled: 'Désactivé',
}
const tone: Record<State, string> = {
  active: 'badge--ok',
  accepted: 'badge--ok',
  pending: '',
  expired: 'badge--muted',
  revoked: 'badge--muted',
  disabled: 'badge--muted',
}
function Pill({ status }: { status: State }) {
  return <span className={'badge badge--sm ' + tone[status]}>{labels[status]}</span>
}
function Action({
  route,
  tenantId,
  id,
  label,
}: {
  route: 'tenancy.disable' | 'tenancy.revoke' | 'tenancy.resend'
  tenantId: string
  id: string
  label: string
}) {
  return (
    <Form route={route} routeParams={{ tenantId, id }}>
      {({ processing }) => (
        <button disabled={processing} className="btn btn--secondary">
          {label}
        </button>
      )}
    </Form>
  )
}
export default function Members({
  tenantId,
  members,
  invitations,
}: {
  tenantId: string
  members: (Row & { role: string })[]
  invitations: Row[]
}) {
  return (
    <Page
      title="Équipe"
      actions={
        <Link route="tenancy.dashboard" routeParams={{ tenantId }}>
          Retour à l’espace
        </Link>
      }
    >
      <section className="section">
        <h2 className="section__title">Membres</h2>
        <div className="roster" style={{ marginTop: 14 }}>
          {members.map((m) => (
            <div key={m.id} className="roster__row">
              <div className="roster__main">
                <span className="roster__email">{m.email}</span>
                <div className="roster__meta">
                  <span className="badge badge--sm">
                    {m.role === 'owner' ? 'Propriétaire' : 'Technicien'}
                  </span>
                  <Pill status={m.status} />
                </div>
              </div>
              {m.role === 'technician' && m.status === 'active' && (
                <div className="roster__actions">
                  <Action
                    route="tenancy.disable"
                    tenantId={tenantId}
                    id={m.id}
                    label="Désactiver"
                  />
                  <details>
                    <summary>Transférer la propriété</summary>
                    <Form
                      route="tenancy.transfer"
                      routeParams={{ tenantId, id: m.id }}
                      resetOnError
                    >
                      <p>Vous deviendrez technicien et perdrez vos droits de gestion.</p>
                      <label className="field">
                        Confirmez votre mot de passe
                        <input
                          className="field__input"
                          type="password"
                          autoComplete="current-password"
                          name="password"
                          required
                        />
                      </label>
                      <button className="btn btn--secondary">Transférer à {m.email}</button>
                    </Form>
                  </details>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">Inviter un technicien</h2>
        <Form route="tenancy.invite" routeParams={{ tenantId }} resetOnSuccess>
          {({ errors, processing }) => (
            <div className="auth__form" style={{ marginTop: 14 }}>
              <label className="field">
                Email
                <input
                  className="field__input"
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                />
              </label>
              <span className="field__error" role="alert">
                {errors.email}
              </span>
              <button className="btn btn--primary" disabled={processing}>
                Envoyer l’invitation
              </button>
            </div>
          )}
        </Form>
        {invitations.length > 0 && (
          <div className="roster" style={{ marginTop: 18 }}>
            {invitations.map((i) => (
              <div key={i.id} className="roster__row">
                <div className="roster__main">
                  <span className="roster__email">{i.email}</span>
                  <div className="roster__meta">
                    <Pill status={i.status} />
                  </div>
                </div>
                {i.status === 'pending' && (
                  <div className="roster__actions">
                    <Action route="tenancy.resend" tenantId={tenantId} id={i.id} label="Renvoyer" />
                    <Action route="tenancy.revoke" tenantId={tenantId} id={i.id} label="Révoquer" />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </Page>
  )
}
Members.layout = [AppLayout]
