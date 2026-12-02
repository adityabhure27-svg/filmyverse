import { config } from '../config';

export function WelcomeScreen({ onStart, onPrivacy, loading, error }: { onStart: () => void; onPrivacy: () => void; loading: boolean; error: string }) {
  return (
    <section className="welcome fade-in" aria-labelledby="hero">
      {(config.presenterLogo || config.presenterText) && (
        <div className="presenter">
          {config.presenterLogo && <img src={config.presenterLogo} alt={config.presenterText || 'Presenter logo'} />}
          {config.presenterText && !config.presenterLogo && <span>{config.presenterText}</span>}
        </div>
      )}
      <div>
        <h1 id="hero" className="hero-title">
          FILMYVERSE
        </h1>
        <p className="hero-tag">{config.tagline}</p>
      </div>
      <ol className="how" aria-label="How it works">
        <li>Scan</li>
        <li>Create</li>
        <li>Capture</li>
        <li>Share</li>
      </ol>
      <div className="cta-wrap">
        <button type="button" className="btn btn-primary" onClick={onStart} disabled={loading || !!error}>
          {loading ? <span className="spinner" aria-hidden="true" /> : null}
          Start Creating
        </button>
        {error && (
          <p className="notice" data-tone="error" role="alert">
            {error}
          </p>
        )}
        <p className="small muted" style={{ maxWidth: '34ch' }}>
          No app, no sign-in. Your photos stay in this browser.{' '}
          <button type="button" className="btn-ghost" onClick={onPrivacy} style={{ border: 'none', background: 'none', textDecoration: 'underline', color: 'var(--c-gold-hi)', cursor: 'pointer', padding: 0 }}>
            Privacy details
          </button>
        </p>
      </div>
    </section>
  );
}
