import MarketingLayout from '~/layouts/marketing'

export default function NotFound() {
  return (
    <div className="home">
      <article className="prose-card">
        <div className="pc-top">
          <span className="pc-status mono tag" style={{ color: 'var(--subtle)' }}>
            <span className="dot" /> 404
          </span>
        </div>
        <h1 className="pc-lead">Page introuvable</h1>
        <p className="pc-para">Vérifiez l’adresse ou revenez à l’accueil.</p>
      </article>
    </div>
  )
}

NotFound.layout = [MarketingLayout]
