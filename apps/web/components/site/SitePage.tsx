// A page with the living sky behind it.
import './site.css';
import SiteEngine from './SiteEngine';
import { SiteFooter, SiteNav } from './SiteChrome';

export default function SitePage({
  children,
  current,
  start = 'light',
}: {
  children: React.ReactNode;
  current?: string;
  start?: 'light' | 'dark';
}) {
  return (
    <div className="ix ix-day" data-nav={start}>
      <link
        rel="preload"
        as="font"
        type="font/woff2"
        href="/fonts/protest-strike-latin.woff2"
        crossOrigin="anonymous"
      />
      <link
        rel="preload"
        as="font"
        type="font/woff2"
        href="/fonts/familjen-grotesk-latin.woff2"
        crossOrigin="anonymous"
      />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <canvas id="gl" aria-hidden="true" />
      <SiteNav current={current} />
      <main id="main">{children}</main>
      <SiteFooter />
      <div id="hud">
        <span id="clock" aria-hidden="true" />
        <button id="pause" type="button" aria-label="Pause motion" />
      </div>
      <div id="note" role="status" />
      <SiteEngine />
      <noscript>
        <link rel="stylesheet" href="/site/still.css" />
      </noscript>
    </div>
  );
}
