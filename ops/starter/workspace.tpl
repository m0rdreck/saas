import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Link } from '@adonisjs/inertia/react'

type Props = { tenant: { id: string; name: string }; role: string }
export default function Workspace({ tenant, role }: Props) {
  const routeParams = { tenantId: tenant.id }
  return (
    <Page title={tenant.name}>
      {role === 'owner' && (
        <nav className="planning-links">
          <Link route="tenancy.members" routeParams={routeParams}>
            Gérer mon équipe
          </Link>
          <Link route="settings.show" routeParams={routeParams}>
            Mon entreprise
          </Link>
        </nav>
      )}
    </Page>
  )
}
Workspace.layout = [AppLayout]
