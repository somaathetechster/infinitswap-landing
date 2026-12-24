// Every button that leaves the page. Chat-shaped for customers, paper-shaped for businesses.
import { DOCS_URL, LINKS } from './content';
import { WA_PREFILL, waLink } from '../../lib/whatsapp';

const KINDS = {
  whatsapp: { href: waLink(WA_PREFILL.start), label: 'Start on WhatsApp', slip: false },
  web: { href: LINKS.web, label: 'Start on web', slip: false },
  open: { href: LINKS.open, label: 'Open an account', slip: true },
  demo: { href: LINKS.demo, label: 'Book a demo', slip: true },
  docs: { href: DOCS_URL, label: 'API docs', slip: true },
};

export function Cta({
  to,
  tone = '',
  children,
}: {
  to: keyof typeof KINDS;
  tone?: '' | 'pink' | 'alt';
  children?: React.ReactNode;
}) {
  const k = KINDS[to];
  const cls = ['go', k.slip ? 'slip' : '', tone].filter(Boolean).join(' ');
  if (!k.href)
    return (
      <a className={cls} href="#" data-soon="The API docs open soon.">
        {children ?? k.label}
      </a>
    );
  return (
    <a className={cls} href={k.href}>
      {children ?? k.label}
    </a>
  );
}
