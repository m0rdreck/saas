import AuthLayout from '~/layouts/auth'
import { Form, Link } from '@adonisjs/inertia/react'
import { useLinkToken } from '~/hooks/use_link_token'
export default function Accept() {
  const [tenantId, token] = useLinkToken().split('.')
  return (
    <>
      <h1 className="auth__title">Invitation à une équipe</h1>
      {tenantId && token ? (
        <Form route="tenancy.accept">
          <input type="hidden" name="tenantId" value={tenantId} />
          <input type="hidden" name="token" value={token} />
          <button className="btn btn--primary">Accepter comme technicien</button>
        </Form>
      ) : (
        <p>Rouvrez le lien reçu par email avec votre compte vérifié.</p>
      )}
      <Link route="dashboard">Mes organisations</Link>
    </>
  )
}
Accept.layout = [AuthLayout]
