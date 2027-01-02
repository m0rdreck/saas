import { Head, usePage } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import MarketingLayout from '~/layouts/marketing'

export default function Home({
  brand,
  headline,
  description,
  days,
  publicInfo,
}: {
  brand: string
  headline: string
  description: string
  days: number
  publicInfo: { title: string; paragraphs: string[] }[]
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
        <ul className="links">
          <li>
            <div className="lrow">
              <span className="lrow__bullet" />
              <span className="lrow__title">Planning &amp; interventions</span>
              <span className="lrow__desc">créneaux, affectation</span>
            </div>
          </li>
          <li>
            <div className="lrow">
              <span className="lrow__bullet" />
              <span className="lrow__title">Photos &amp; rapport PDF</span>
              <span className="lrow__desc">sur place, figé</span>
            </div>
          </li>
          <li>
            <div className="lrow">
              <span className="lrow__bullet" />
              <span className="lrow__title">Lien privé client</span>
              <span className="lrow__desc">partagé, révocable</span>
            </div>
          </li>
        </ul>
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
        {publicInfo.map(({ title, paragraphs }) => (
          <details key={title}>
            <summary>{title}</summary>
            {paragraphs.map((text) => (
              <p key={text} className="pc-para">
                {text}
              </p>
            ))}
          </details>
        ))}
      </article>
    </main>
  )
}
Home.layout = [MarketingLayout]
