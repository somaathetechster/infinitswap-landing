import type { Metadata } from 'next';
import SitePage from '../components/site/SitePage';
import {
  Afternoon,
  Close,
  Developers,
  Evening,
  Intro,
  Itemised,
  Late,
  Midday,
  Morning,
  Night,
} from '../components/site/sections';

export const metadata: Metadata = {
  title: { absolute: 'Infinitswap | Pay and get paid across seven African countries' },
  description:
    'Send money, cash out USDT and pay bills by chatting on WhatsApp or the web. Collect with payment links, a dashboard or one API. Live in Nigeria, Ghana, Kenya and more.',
  alternates: { canonical: '/' },
};

const company = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Infinitswap',
  legalName: 'Infinitswap Technologies Limited',
  url: 'https://www.infinitswap.ai',
  logo: 'https://www.infinitswap.ai/site/mark.png',
  email: 'support@infinitswap.ai',
  sameAs: ['https://x.com/infinitswap', 'https://www.instagram.com/chatwithinfinitswapai/'],
};

export default function Home() {
  return (
    <SitePage>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(company) }} />
      <Intro />
      <Morning />
      <Midday />
      <Afternoon />
      <Itemised />
      <Developers />
      <Evening />
      <Night />
      <Late page="home" />
      <Close />
    </SitePage>
  );
}
