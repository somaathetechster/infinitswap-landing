// Shared layout for About and the legal pages: same header and footer as the rest of the site,
// with the text on a plain white sheet so it is easy to read. No moving parts here.
import './site/site.css';
import type { ReactNode } from 'react';
import { SiteFooter, SiteNav } from './site/SiteChrome';

export type TocItem = { id: string; label: string };

export function LegalShell({
  eyebrow,
  title,
  updated,
  updatedLabel = 'Last updated',
  intro,
  toc,
  children,
}: {
  eyebrow?: string;
  title: string;
  updated?: string;
  updatedLabel?: string;
  intro?: ReactNode;
  toc?: TocItem[];
  children: ReactNode;
}) {
  return (
    <div className="ixdoc">
      <div className="ix ixbar" data-nav="light">
        <SiteNav />
      </div>
      <main id="main">
        <header>
          {eyebrow ? <p className="kind">{eyebrow}</p> : null}
          <h1>{title}</h1>
          {updated ? (
            <p className="when">
              {updatedLabel}: {updated}
            </p>
          ) : null}
        </header>
        <div className="sheet">
          {toc && toc.length > 0 ? (
            <nav aria-label="On this page">
              <p>On this page</p>
              <ul>
                {toc.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          <div className="text">
            {intro ? <div className="intro">{intro}</div> : null}
            {children}
          </div>
        </div>
      </main>
      <div className="ix ixbar">
        <SiteFooter />
      </div>
    </div>
  );
}

export function LegalSection({
  id,
  index,
  title,
  tone = 'default',
  children,
}: {
  id: string;
  index?: string;
  title: string;
  tone?: 'default' | 'highlight' | 'warn';
  children: ReactNode;
}) {
  return (
    <section id={id} className={tone}>
      <h2>
        {index ? <span>{index}</span> : null}
        {title}
      </h2>
      {children}
    </section>
  );
}

export function ContactCard({
  id = 'contact',
  heading = 'Contact',
  blurb,
  email = 'support@infinitswap.ai',
  phone = '+234 907 960 7916',
  address = '17, Onyeneke Chukwu Street, Achara Layout, Enugu, Nigeria',
  hours = 'Available 24 hours',
  note,
}: {
  id?: string;
  heading?: string;
  blurb?: ReactNode;
  email?: string;
  phone?: string;
  address?: string;
  hours?: string;
  note?: ReactNode;
}) {
  return (
    <section id={id} className="contact">
      <h2>{heading}</h2>
      {blurb ? <p>{blurb}</p> : null}
      <dl>
        {email ? (
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${email}`}>{email}</a>
            </dd>
          </div>
        ) : null}
        {phone ? (
          <div>
            <dt>Phone</dt>
            <dd>
              <a href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a>
            </dd>
          </div>
        ) : null}
        {address ? (
          <div>
            <dt>Address</dt>
            <dd>{address}</dd>
          </div>
        ) : null}
        {hours ? (
          <div>
            <dt>Support hours</dt>
            <dd>{hours}</dd>
          </div>
        ) : null}
      </dl>
      {note ? <p className="note">{note}</p> : null}
    </section>
  );
}
