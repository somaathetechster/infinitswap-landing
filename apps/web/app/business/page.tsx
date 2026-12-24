import type { Metadata } from 'next';
import SitePage from '../../components/site/SitePage';
import { Cta } from '../../components/site/Cta';
import { Afternoon, Close, Developers, Itemised, Late, Steps } from '../../components/site/sections';

export const metadata: Metadata = {
  title: 'Payment links, payouts and accounts for African businesses',
  description:
    'Get paid by link, checkout, virtual account or stablecoin, then pay out to banks and mobile money. Invoices, flights, bills and ID checks from one Infinitswap business account.',
  alternates: { canonical: '/business' },
};

export default function Business() {
  return (
    <SitePage current="/business" start="dark">
      <Afternoon
        h1
        title="Get paid by link, dashboard or API"
        text="Type a name and a price. That’s a payment link, and this is where your customer pays, in any of seven countries."
      />
      <Itemised />
      <Developers />
      <Steps set="business" sky="3.05,3.6" light>
        <Cta to="open" tone="pink" />
        <Cta to="demo" tone="alt" />
      </Steps>
      <Late page="business" title="Before you open" />
      <Close />
    </SitePage>
  );
}
