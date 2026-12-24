// The parts of the day. Words come from content.js. `h1` is set on whichever section opens a page.
import {
  APIS,
  ART,
  ASKS,
  FAQ,
  FLAG_NAMES,
  GLOW,
  ITEMS,
  LINES,
  MONEY,
  NETS,
  PARTNERS,
  SHOP,
  STEPS,
  WINDOWS,
} from './content';
import { Cta } from './Cta';

type Head = { h1?: boolean; title?: string; text?: string };
function Heading({ h1, title, text }: Head) {
  const T = h1 ? 'h1' : 'h2';
  return (
    <div className="head">
      <T>{title}</T>
      {text ? <p>{text}</p> : null}
    </div>
  );
}
const html = (s: string) => ({ __html: s });

export function Intro() {
  return (
    <div id="track">
      <div id="stage">
        <section className="layer" id="hero">
          <h1>Pay and get paid across seven countries</h1>
          <div className="side" id="pay">
            <h2>One is paying</h2>
            <p id="status" role="status">
              On WhatsApp or the web, by typing what they want.
            </p>
            <form id="payform">
              <label className="sr" htmlFor="say">
                Type a payment
              </label>
              <input id="say" maxLength={60} autoComplete="off" placeholder="Pay Bisi 5,000" />
              <button type="submit">Send</button>
            </form>
            <div className="row">
              <Cta to="whatsapp" />
              <Cta to="web" tone="alt" />
            </div>
          </div>
          <div id="gap" />
          <div className="side" id="paid">
            <h2>One is getting paid</h2>
            <p>By link, from a dashboard or through our API.</p>
            <div className="row">
              <Cta to="open" tone="pink" />
              <Cta to="docs" tone="alt" />
            </div>
          </div>
          <a className="cue" href="#countries" data-flags="">
            See the seven countries
          </a>
        </section>
        <section className="layer" id="flags" aria-label="Countries">
          <h2 id="countries">Naira, cedis, shillings, francs and rand</h2>
          <ul id="list">
            {FLAG_NAMES.map(([c, m]) => (
              <li key={c}>
                <b>{c}</b>
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export function Morning({
  h1,
  title = 'Good morning. What do you need?',
  text = 'Type it the way you’d text a friend, on WhatsApp or the web. Infinitswap works out the rest and asks before it sends.',
}: Head) {
  const ask = (i: number) => {
    const a = ASKS[i]!;
    return (
      <button
        key={a.n}
        type="button"
        className="ask"
        aria-pressed={i === 0}
        style={{ '--c': a.k, order: i } as React.CSSProperties}
      >
        <small>
          <i aria-hidden="true">{a.n[0]}</i>
          {a.n}, {a.c}
        </small>
        {a.t}
      </button>
    );
  };
  return (
    <section className="s" id="morning" data-sky="0.12,0.5">
      <Heading h1={h1} title={title} text={text} />
      <div id="asks" role="group" aria-label="Example requests">
        <div className="askcol l">{[0, 2, 4].map(ask)}</div>
        <div className="askcol r">{[1, 3, 5].map(ask)}</div>
      </div>
      <div className="row foot">
        <Cta to="whatsapp" />
        <Cta to="web" tone="alt" />
      </div>
      <div className="phonebox">
        <div id="phone">
          <div className="face front">
            <div className="bar">
              <i />
              <b>Infinitswap</b>
            </div>
            <div id="thread" aria-live="polite" />
            <div className="type">Message</div>
          </div>
          <div className="face back">
            <i />
          </div>
        </div>
        <div className="shade" />
      </div>
    </section>
  );
}

export function Midday({
  title = 'Your stablecoins can buy lunch',
  text = 'Turn USDT or USDC into local money in seven countries. You see the rate and the fee before you say yes.',
}: Head) {
  return (
    <section className="s" id="midday" data-sky="0.85,1.15">
      <Heading title={title} text={text} />
      <div className="board">
        <div id="flaps" role="img" aria-label={`100 USDT on Tron, in ${MONEY[2]![1]}. Example rate.`} />
        <p className="small">Example rates. You see the real one in the chat.</p>
      </div>
      <form id="fx">
        {[
          ['I have', 'fxamt'],
          ['Of', 'fxcoin'],
          ['On', 'fxnet'],
          ['I want', 'fxcur'],
        ].map(([l, id]) => (
          <fieldset key={id}>
            <legend>{l}</legend>
            <div className="row" id={id} />
          </fieldset>
        ))}
      </form>
      <noscript>
        <p>
          USDT on {NETS.USDT.join(', ')}. USDC on {NETS.USDC.join(', ')}.
        </p>
      </noscript>
    </section>
  );
}

export function Afternoon({
  h1,
  title = 'Good afternoon. Open your shop.',
  text = 'Type a name and a price. That’s a payment link, and this is where your customer pays.',
}: Head) {
  return (
    <section className="s" id="afternoon" data-sky="1.85,2.1">
      <div className="open">
        <Heading h1={h1} title={title} text={text} />
        <form id="shopform">
          <label>
            Shop name
            <input id="sname" maxLength={18} autoComplete="off" defaultValue="Mama Tee" />
          </label>
          <label>
            Selling
            <input id="sitem" maxLength={22} autoComplete="off" defaultValue="Ankara set" />
          </label>
          <label>
            Price
            <input id="sprice" inputMode="decimal" maxLength={10} autoComplete="off" defaultValue="18,500" />
          </label>
          <label>
            Currency
            <select id="scur" defaultValue="NGN">
              {Object.entries(SHOP).map(([k, v]) => (
                <option key={k} value={k}>
                  {k}, {v[1]}
                </option>
              ))}
            </select>
          </label>
        </form>
      </div>
      <div className="street">
        <div id="shop">
          <div className="sign">
            <b id="signtxt">Mama Tee</b>
          </div>
          <div className="awning" />
          <div className="scallop" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <div className="glass">
            <div className="ticket">
              <span id="titem">Ankara set</span>
              <b id="tprice">₦18,500</b>
            </div>
            <div id="tways" className="row" role="group" aria-label="Pay with" />
            <button id="paybtn" type="button" className="go slip pink">
              Pay
            </button>
            <div id="chit" aria-hidden="true" />
          </div>
          <div className="step" id="slink">
            pay.infinitswap.ai/mama-tee
          </div>
        </div>
        <div id="till">
          <small>Your dashboard</small>
          <b id="bal">₦46,250</b>
          <p id="balnote">Taken today, example shop</p>
          <ol id="sales" aria-live="polite" />
          <Cta to="open" tone="pink">
            Open a business account
          </Cta>
        </div>
      </div>
    </section>
  );
}

export function Itemised({ title = 'Everything your business gets, itemised' }: Head) {
  return (
    <section className="s" id="itemised" data-sky="2.15,2.62">
      <Heading title={title} />
      <div className="paper">
        <p className="top">
          Infinitswap for business<span>Seven countries, one account</span>
        </p>
        <ol id="items">
          {ITEMS.map(([a, b]) => (
            <li key={a}>
              <h3>{a}</h3>
              <p>{b}</p>
            </li>
          ))}
        </ol>
        <div className="total">
          <span>Total</span>
          <b>One account</b>
        </div>
        <i className="bars" aria-hidden="true" />
        <div className="row">
          <Cta to="open" tone="pink" />
          <Cta to="demo" tone="alt" />
        </div>
      </div>
      <div className="printer" aria-hidden="true">
        <span id="count">Printing</span>
      </div>
    </section>
  );
}

export function Developers({
  h1,
  title = 'Or build it into your own product',
  text = 'One API for payments, payouts, accounts, flights, bills, ID checks and invoices.',
}: Head) {
  return (
    <section className="s" id="developers" data-sky="2.68,2.86">
      <Heading h1={h1} title={title} text={text} />
      <div className="desk">
        <div id="apis" role="tablist" aria-label="Products">
          {APIS.map((a, i) => (
            <button
              key={String(a[0])}
              type="button"
              className="api"
              role="tab"
              id={`api-${i}`}
              aria-controls="api-panel"
              aria-selected={i === 0}
              tabIndex={i ? -1 : 0}
            >
              {String(a[0])}
            </button>
          ))}
        </div>
        <pre id="code" />
        <div className="turn" id="api-panel" role="tabpanel" aria-live="polite">
          <div id="thing" dangerouslySetInnerHTML={html(String(APIS[0]![3]))} />
        </div>
      </div>
      <div className="row foot">
        <Cta to="docs">Read the API docs</Cta>
        <span className="small">Shows the idea. Exact calls are in the docs.</span>
      </div>
    </section>
  );
}

export function Evening({ title = 'Good evening. It’s all sorted.' }: Head) {
  const partners = PARTNERS as { name: string; logo: string }[];
  const signs = ['#ffffff', '#ffb8dc', '#9ccbff', '#ffffff', '#ffb8dc', '#9ccbff'];
  return (
    <section className="s" id="evening" data-sky="3,3.5">
      <Heading title={title} />
      <div id="house">
        <div className="roof">
          <svg viewBox="0 0 1240 110" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
            <g fill="#1b1a86">
              <path d="M90 110V72h84v38zM98 72V26h68v46z" />
              <path d="M96 26c0-12 72-12 72 0zM1050 110V80h70v30zM1056 80V44h58v36z" />
              <path d="M640 110V20h4v90zM616 30h52v3h-52zM624 42h36v3h-36z" />
              <path d="M860 110V84h5v26z" />
              <path d="M838 88c4-26 30-34 50-20z" />
            </g>
            <path d="M260 44c60 22 170 22 250 0M260 40v70M510 40v70" fill="none" stroke="#1b1a86" strokeWidth="4" />
            <path d="M292 54l24 5 24-1-3 44h-42z" fill="#fff" />
            <path d="M364 61h34l-4 38h-26z" fill="#fe009c" />
            <path d="M424 58l34-5 4 46h-14l-6-26-5 27h-14z" fill="#4e8fff" />
          </svg>
        </div>
        <div id="wins">
          {WINDOWS.map(([t, a], i) => (
            <button key={a} type="button" className="win lit" style={{ '--g': GLOW[i] } as React.CSSProperties}>
              <span className="pane">
                <svg
                  viewBox="0 0 100 106"
                  preserveAspectRatio="xMidYMax slice"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={html(ART[a as keyof typeof ART])}
                />
              </span>
              <span className="sill" />
              <span className="word2">{t}</span>
            </button>
          ))}
        </div>
        {partners.length >= 3 ? (
          <div id="boards">
            <h3>The companies behind each payment</h3>
            <ul>
              {partners.map((p, i) => (
                <li className="shopb" key={p.name} style={{ '--b': signs[i % signs.length] } as React.CSSProperties}>
                  <span>
                    <img src={p.logo} alt={p.name} loading="lazy" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="ground" aria-hidden="true">
            {signs.slice(0, 5).map((c, i) => (
              <i key={i} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function Night({ title = 'Nothing leaves without your PIN' }: Head) {
  return (
    <section className="s" id="night" data-sky="3.85,4.1">
      <Heading title={title} text="Try it. Any four numbers." />
      <div className="safe">
        <div id="dots" role="status">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div id="keys">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
            <button key={n} type="button" className="key">
              {n}
            </button>
          ))}
        </div>
      </div>
      <ul className="facts">
        <li>You see the name, the amount and the fee before you approve.</li>
        <li>We check ID, so people are who they say they are.</li>
        <li>Every payment gets a receipt, for you and for them.</li>
      </ul>
    </section>
  );
}

export function Late({ page, title = 'Still up? Ask us.' }: { page: string; title?: string }) {
  const mine = FAQ.map((f, i) => ({ ...f, i })).filter((f) => f.on.includes(page));
  const first = mine[0]!;
  return (
    <section className="s" id="late" data-sky="4.2,4.45">
      <Heading title={title} />
      <div className="chat">
        <div id="talk" aria-live="polite">
          <div className="m me">{first.q}</div>
          <div className="m">{first.a}</div>
        </div>
        <div id="qs" role="group" aria-label="Questions">
          {mine.map((f) => (
            <button key={f.i} type="button" className="q" data-i={f.i}>
              {f.q}
            </button>
          ))}
        </div>
        <noscript>
          <dl>
            {mine.map((f) => (
              <div key={f.i}>
                <dt>{f.q}</dt>
                <dd>{f.a}</dd>
              </div>
            ))}
          </dl>
        </noscript>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={html(
          JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: mine.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          }),
        )}
      />
    </section>
  );
}

export function Close({ title = 'Tomorrow starts with one payment' }: Head) {
  return (
    <section className="s" id="dawn" data-sky="4.8,5">
      <h2>{title}</h2>
      <div className="two">
        <div>
          <h3>For you</h3>
          <p>Send, cash out and pay bills from a chat.</p>
          <div className="row">
            <Cta to="whatsapp" />
            <Cta to="web" tone="alt" />
          </div>
        </div>
        <div>
          <h3>For your business</h3>
          <p>Links, accounts, payouts and one API.</p>
          <div className="row">
            <Cta to="open" tone="pink" />
            <Cta to="docs" tone="alt" />
          </div>
        </div>
      </div>
      <div className="word" aria-hidden="true">
        infinitswap
      </div>
      <div id="town" aria-hidden="true" />
    </section>
  );
}

export function Lines({
  set,
  title,
  sky,
  light,
}: {
  set: keyof typeof LINES;
  title: string;
  sky: string;
  light?: boolean;
}) {
  return (
    <section className={'s lines' + (light ? ' onnight' : '')} data-sky={sky}>
      <Heading title={title} />
      <ul className={set}>
        {LINES[set].map(([a, b]) => (
          <li key={a}>
            <h3>{a}</h3>
            <p>{b}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Steps({
  set,
  sky,
  light,
  children,
}: {
  set: keyof typeof STEPS;
  sky: string;
  light?: boolean;
  children?: React.ReactNode;
}) {
  const s = STEPS[set];
  return (
    <section className={'s steps ' + set + (light ? ' onnight' : '')} data-sky={sky}>
      <Heading title={s.h} />
      <ol>
        {s.s.map(([a, b], i) => (
          <li key={a}>
            <b aria-hidden="true">{i + 1}</b>
            <div>
              <h3>{a}</h3>
              <p>{b}</p>
            </div>
          </li>
        ))}
      </ol>
      {children ? <div className="row">{children}</div> : null}
    </section>
  );
}
