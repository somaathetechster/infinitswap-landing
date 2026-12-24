import type { Metadata } from 'next';
import SitePage from '../../components/site/SitePage';
import { Close, Late, Lines, Midday, Morning, Night, Steps } from '../../components/site/sections';

export const metadata: Metadata = {
  title: 'Send money, cash out and pay bills by chat',
  description:
    'Send to banks and mobile money, turn USDT and USDC into local cash, buy airtime, pay for light and TV. All from WhatsApp or your browser, in seven African countries.',
  alternates: { canonical: '/personal' },
};

export default function Personal() {
  return (
    <SitePage current="/personal">
      <Morning
        h1
        title="Send, cash out and pay bills by text"
        text="Say what you need on WhatsApp or the web, check the details, and approve with your PIN. There’s no app to download."
      />
      <Lines set="personal" title="Things people ask for every day" sky="0.6,0.8" />
      <Midday />
      <Steps set="personal" sky="1.5,2.1" />
      <Night />
      <Late page="personal" />
      <Close />
    </SitePage>
  );
}
