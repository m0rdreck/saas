import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Link } from '@adonisjs/inertia/react'

export default function Workspace({
  tenant,
  role,
}: {
  tenant: { id: string; name: string }
  role: string
}) {
  return (
    <Page title={tenant.name} description={role === 'owner' ? 'Propriétaire' : 'Technicien'}>
      {role === 'owner' && (
        <Link
          className="btn btn--primary"
          route="tenancy.members"
          routeParams={{ tenantId: tenant.id }}
        >
          Gérer mon équipe
        </Link>
      )}
    </Page>
  )
}
Workspace.layout = [AppLayout]
