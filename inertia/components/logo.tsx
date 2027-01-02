import { Link } from '@adonisjs/inertia/react'
export default function Logo({ size = 26 }: { size?: number }) {
  return (
    <Link route="home" aria-label="Accueil du site" style={{ display: 'inline-flex' }}>
      <img src="/icons/app.svg" width={size} height={size} alt="" />
    </Link>
  )
}
