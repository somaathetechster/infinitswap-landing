import type { Metadata } from 'next';
import '../../components/site/site.css';
import { SiteFooter, SiteNav } from '../../components/site/SiteChrome';

export const metadata: Metadata = {
  title: 'Campus ambassadors',
  description: 'Apply to represent Infinitswap at your university.',
  alternates: { canonical: '/campusambassador' },
};

export default function CampusLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="ixdoc">
      <div className="ix ixbar" data-nav="light">
        <SiteNav />
      </div>
      <main id="main" className="campus">
        <header>
          <h1>Campus ambassadors</h1>
        </header>
        {children}
      </main>
      <div className="ix ixbar">
        <SiteFooter />
      </div>
    </div>
  );
}
