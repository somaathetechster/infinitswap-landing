'use client';
// Phone and tablet menu.
import { useEffect, useRef, useState } from 'react';
import { Cta } from './Cta';
import { LINKS } from './content';

export default function SiteMenu({ pages, current }: { pages: { href: string; label: string }[]; current?: string }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add('menu-open');
    sheet.current?.querySelector('a')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [button.current, ...(sheet.current?.querySelectorAll<HTMLElement>('a') ?? [])].filter(
        Boolean,
      ) as HTMLElement[];
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i + 1) % items.length;
      e.preventDefault();
      items[next]?.focus();
    };
    const wide = window.matchMedia('(min-width:1041px)');
    const close = () => {
      if (wide.matches) setOpen(false);
    };
    document.addEventListener('keydown', key);
    wide.addEventListener('change', close);
    return () => {
      document.documentElement.classList.remove('menu-open');
      document.removeEventListener('keydown', key);
      wide.removeEventListener('change', close);
    };
  }, [open]);
  return (
    <>
      <button
        ref={button}
        type="button"
        className="menubtn"
        aria-expanded={open}
        aria-controls="menusheet"
        onClick={() => setOpen(!open)}
      >
        {open ? 'Close' : 'Menu'}
      </button>
      <div ref={sheet} id="menusheet" className={open ? 'open' : ''} hidden={!open}>
        <nav aria-label="Menu">
          {pages.map((p) => (
            <a
              key={p.href}
              className="big"
              href={p.href}
              aria-current={current === p.href ? 'page' : undefined}
              onClick={() => setOpen(false)}
              {...(p.href === '/#countries' ? { 'data-flags': '' } : {})}
            >
              {p.label}
            </a>
          ))}
        </nav>
        <div className="row">
          <Cta to="whatsapp" />
          <Cta to="open" tone="pink" />
          <Cta to="demo">Book a merchant demo</Cta>
        </div>
        <p>
          Sign in: <a href={LINKS.web}>Web chat</a> <a href={LINKS.login}>Merchant dashboard</a>
        </p>
      </div>
    </>
  );
}
