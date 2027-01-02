import MarketingLayout from '~/layouts/marketing'

export default function ServerError() {
  return (
    <div className="home">
      <article className="prose-card">
        <div className="pc-top">
          <span className="pc-status mono tag" style={{ color: '#c0392b' }}>
            <span className="dot" /> 500
          </span>
        </div>
        <h1 className="pc-lead">Service indisponible</h1>
        <p className="pc-para">
          Réessayez dans quelques instants. Si le problème persiste, contactez le support.
        </p>
      </article>
    </div>
  )
}

ServerError.layout = [MarketingLayout]
