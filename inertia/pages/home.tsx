import { Head, usePage } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import MarketingLayout from '~/layouts/marketing'

export default function Home({
  brand,
  headline,
  description,
  days,
}: {
  brand: string
  headline: string
  description: string
  days: number
}) {
  const { user } = usePage().props
  return (
    <main className="home">
      <Head title={brand} />
      <article className="prose-card">
        <div className="pc-top">
          <span className="pc-status mono tag" style={{ color: 'var(--ok)' }}>
            <span className="dot" /> {brand}
          </span>
        </div>
        <h1 className="pc-lead">{headline}</h1>
        <p className="pc-para">{description}</p>
        <p className="pc-para">
          Essai de {days} jours sans carte bancaire. Pendant le pilote, utilisez uniquement des
          données fictives.
        </p>
        <div className="planning-links">
          {user ? (
            <Link className="btn btn--primary" route="dashboard">
              Mes organisations
            </Link>
          ) : (
            <Link className="btn btn--primary" route="new_account.create">
              Créer mon compte
            </Link>
          )}
        </div>
      </article>
    </main>
  )
}
Home.layout = [MarketingLayout]
