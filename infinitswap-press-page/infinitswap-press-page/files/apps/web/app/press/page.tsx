import '../../components/site/site.css';
import '../../components/press/press.css';
import '../../components/press/guide.css';
import { SiteFooter, SiteNav } from '../../components/site/SiteChrome';
import LogoPicker from '../../components/press/LogoPicker';
import CopyText from '../../components/press/CopyText';
import { GUIDE } from '../../components/press/guide';

export const metadata = {
  alternates: { canonical: '/press' },
  title: 'Press and media',
  description: 'Download the Infinitswap logo, copy a description of the company, and read our brand guidelines.',
};

const EMAIL = 'marketing@infinitswap.ai';
const ZIP = '/press/infinitswap-logos.zip';

export default function PressPage() {
  return (
    <div className="ixpress">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="ix ixbar" data-nav="dark">
        <SiteNav />
      </div>
      <main id="main">
        <header className="top">
          <h1>Press and media</h1>
          <p>Writing about us, or putting our logo next to yours? Start here.</p>
          <div className="acts">
            <a className="act" href={ZIP} download>
              Download all logos
            </a>
            <a className="act paper" href="#guidelines">
              See the brand guidelines
            </a>
          </div>
        </header>
        <section className="part white" id="logos">
          <h2>Get the logo you need</h2>
          <LogoPicker />
        </section>
        <section className="part day" id="about-us">
          <h2>Words you can use</h2>
          <div className="pair">
            <div className="copies">
              <CopyText
                title="One line"
                text="Infinitswap lets people and businesses pay and get paid across seven African countries."
              />
              <CopyText
                title="Short"
                text="Infinitswap lets people and businesses pay and get paid across Nigeria, Ghana, Uganda, Kenya, Rwanda, Tanzania and South Africa, by chat, on the web or through one API. Infinitswap is a financial platform, not a bank."
              />
            </div>
            <dl>
              <div>
                <dt>Our name</dt>
                <dd>Infinitswap. One word, capital I, no capital S.</dd>
              </div>
              <div>
                <dt>Company</dt>
                <dd>Infinitswap Technologies Limited</dd>
              </div>
              <div>
                <dt>Website</dt>
                <dd>www.infinitswap.ai</dd>
              </div>
            </dl>
          </div>
        </section>
        <section className="part blue" id="using-our-logo">
          <h2>Using our logo</h2>
          <div className="three">
            <div>
              <h3>Go ahead</h3>
              <p>
                Use it, unchanged, to show that you work with us, accept payments through us, or are writing about us.
              </p>
            </div>
            <div>
              <h3>Ask us first</h3>
              <p>
                If it’s for an advert or something you sell, if it’s bigger than your own logo, or if it could look like
                we endorse or own your product.
              </p>
            </div>
            <div>
              <h3>Talk to us</h3>
              <p>For interviews, partnerships, or a file you can’t find here.</p>
              <a className="act pink" href={`mailto:${EMAIL}`}>
                {EMAIL}
              </a>
            </div>
          </div>
        </section>
        <div className="bk" dangerouslySetInnerHTML={{ __html: GUIDE }} />
      </main>
      <div className="ix ixbar">
        <SiteFooter />
      </div>
    </div>
  );
}
