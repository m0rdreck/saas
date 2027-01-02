import NetworkStatus from '~/components/network_status'
import { usePage } from '@inertiajs/react'
import Logo from '~/components/logo'
import { type ReactNode } from 'react'
import { House, LogOut } from 'lucide-react'
import { Form } from '@adonisjs/inertia/react'
import FlashToasts from '~/components/flash_toasts'
import ThemeToggle from '~/components/theme_toggle'
import NavLink from '~/components/nav_link'

export default function AppLayout({ children }: { children: ReactNode }) {
  const { workspace } = usePage<{ workspace: { id: string; name: string } | null }>().props
  return (
    <>
      <NetworkStatus />
      <header className="header header--bar">
        <div className="header__inner">
          <Logo size={28} />
          <div className="header__right">
            <ThemeToggle />
            <Form route="session.destroy">
              <button type="submit" className="btn btn--secondary btn--sm">
                <LogOut size={15} /> Déconnexion
              </button>
            </Form>
          </div>
        </div>
      </header>

      <nav className="subnav">
        <div className="subnav__inner">
          {/*
            Top-level app navigation. Add a NavLink here for every new area of
            your app. It marks itself active on the current page.
          */}
          <NavLink exact route="dashboard" className="subnav__item">
            <House size={14} />
            Mes organisations
          </NavLink>
          {workspace && (
            <NavLink
              route="tenancy.dashboard"
              routeParams={{ tenantId: workspace.id }}
              className="subnav__item"
              title={workspace.name}
            >
              <span>{workspace.name}</span>
            </NavLink>
          )}
        </div>
      </nav>

      <div className="app-main">{children}</div>
      <FlashToasts />
    </>
  )
}
