// Header and footer used on every marketing page. Not used on /kyc, /account-recovery or /payment-complete.
import SiteMenu from './SiteMenu';
import { Cta } from './Cta';
import { LINKS } from './content';

export const PAGES = [
  { href: '/personal', label: 'Personal' },
  { href: '/business', label: 'Business' },
  { href: '/developers', label: 'Developers' },
  { href: '/#countries', label: 'Countries' },
];

export function SiteNav({ current }: { current?: string }) {
  return (
    <header id="nav">
      <a className="brand" href="/" aria-label="Infinitswap home">
        <i aria-hidden="true" />
        infinitswap
      </a>
      <nav className="wide" aria-label="Main">
        {PAGES.map((p) => (
          <a
            key={p.href}
            href={p.href}
            aria-current={current === p.href ? 'page' : undefined}
            {...(p.href === '/#countries' ? { 'data-flags': '' } : {})}
          >
            {p.label}
          </a>
        ))}
      </nav>
      <details className="signin wide">
        <summary>Sign in</summary>
        <div>
          <a href={LINKS.web}>Web chat</a>
          <a href={LINKS.login}>Merchant dashboard</a>
        </div>
      </details>
      <span className="wide">
        <Cta to="demo" tone="alt">
          Book a merchant demo
        </Cta>
      </span>
      <SiteMenu pages={PAGES} current={current} />
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="sitefoot">
      <div className="cols">
        <nav aria-label="Products">
          <b>Products</b>
          <a href="/personal">Personal</a>
          <a href="/business">Business</a>
          <a href="/developers">Developers</a>
          <a href="/#countries" data-flags="">
            Countries
          </a>
        </nav>
        <nav aria-label="Company">
          <b>Company</b>
          <a href="/about">About</a>
          <a href="/campusambassador">Campus ambassadors</a>
          <a href="/about#contact">Contact</a>
          <a href="mailto:support@infinitswap.ai">support@infinitswap.ai</a>
        </nav>
        <nav aria-label="Legal">
          <b>Legal</b>
          <a href="/legal/privacy">Privacy</a>
          <a href="/legal/terms">Terms</a>
          <a href="/legal/refund">Refunds</a>
          <a href="/account-recovery">Lost your number?</a>
        </nav>
        <nav aria-label="Social">
          <b>Follow</b>
          <a href="https://www.instagram.com/chatwithinfinitswapai/" target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <a href="https://x.com/infinitswap" target="_blank" rel="noopener noreferrer">
            X
          </a>
        </nav>
        <div className="start">
          <b>Start</b>
          <div className="row">
            <Cta to="whatsapp" />
            <Cta to="open" tone="pink" />
          </div>
        </div>
      </div>
      <p>
        © 2026 Infinitswap Technologies Limited. Infinitswap is a financial platform, not a bank. Powered by Domani.
      </p>
    </footer>
  );
}
