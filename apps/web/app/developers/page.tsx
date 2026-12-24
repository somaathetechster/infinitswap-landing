import type { Metadata } from 'next';
import SitePage from '../../components/site/SitePage';
import { Cta } from '../../components/site/Cta';
import { Close, Developers, Late, Lines, Steps } from '../../components/site/sections';

export const metadata: Metadata = {
  title: 'One API for payments, payouts, bills, flights and ID checks',
  description:
    'Build payments, payouts, virtual accounts, bills, flights, invoices and ID checks into your product with one Infinitswap API across seven African countries.',
  alternates: { canonical: '/developers' },
};

export default function DevelopersPage() {
  return (
    <SitePage current="/developers" start="dark">
      <Developers
        h1
        title="One API for payments, payouts, flights and more"
        text="Pick a product to see what you ask for and what comes back."
      />
      <Lines set="developers" title="What you can build with" sky="3,3.4" light />
      <Steps set="developers" sky="3.7,4.1" light>
        <Cta to="docs">Read the API docs</Cta>
        <Cta to="open" tone="pink" />
      </Steps>
      <Late page="developers" title="Questions builders ask" />
      <Close />
    </SitePage>
  );
}
