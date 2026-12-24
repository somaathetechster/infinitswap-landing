import '../components/site/site.css';
import { SiteFooter, SiteNav } from '../components/site/SiteChrome';

export default function NotFound() {
  return (
    <div className="ixdoc">
      <div className="ix ixbar" data-nav="light">
        <SiteNav />
      </div>
      <main id="main">
        <header>
          <h1>This page isn’t here</h1>
          <p className="when">
            The link may be old.{' '}
            <a href="/" style={{ textDecoration: 'underline' }}>
              Go to the homepage
            </a>
          </p>
        </header>
      </main>
      <div className="ix ixbar">
        <SiteFooter />
      </div>
    </div>
  );
}
