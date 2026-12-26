/* eslint-disable no-undef -- browser code */
// Every word and example on the site, in one place. Money amounts and rates are examples.
// Where buttons go. DOCS_URL is empty until the API docs are public: buttons then say so instead of breaking.
export const DOCS_URL = '';
export const LINKS = {
  web: 'https://chat.infinitswap.ai',
  open: 'https://merchant.infinitswap.ai/register',
  login: 'https://merchant.infinitswap.ai/login',
  demo: 'https://merchant.infinitswap.ai/book-demo',
};
// Partner logos. The partner wall only appears once at least three are here.
// `bg` is the tile colour: each logo sits on its own brand background, never recoloured.
export const PARTNERS = [
  { name: 'Reloadly', logo: '/site/partners/reloadly.png', bg: '#ffffff' },
  { name: 'Flutterwave', logo: '/site/partners/flutterwave.svg', bg: '#ffffff' },
  { name: 'PAJ Cash', logo: '/site/partners/paj-cash.png', bg: '#0061ed' },
  { name: 'Honeycoin', logo: '/site/partners/honeycoin.png', bg: '#ffffff' },
  { name: 'Root', logo: '/site/partners/root.png', bg: '#181818' },
];
export const FLAG_NAMES = [
  ['Nigeria', 'Naira'],
  ['Ghana', 'Cedi'],
  ['Uganda', 'Uganda shilling'],
  ['Kenya', 'Kenya shilling'],
  ['Rwanda', 'Rwanda franc'],
  ['Tanzania', 'Tanzania shilling'],
  ['South Africa', 'Rand'],
];
export const ASKS = [
  {
    n: 'Ada',
    c: 'Lagos',
    k: '#0827dc',
    t: 'Send 15k to Tolu, GTBank',
    r: ['Tolu Bakare, GTBank', '₦15,000'],
    y: 'Yes, send',
    d: 'Sent. Tolu has it.',
    tag: 'Send money',
  },
  {
    n: 'Tunde',
    c: 'Abuja',
    k: '#fe009c',
    t: 'Abeg buy me 2GB',
    r: ['2GB, valid 30 days', 'To this number'],
    y: 'Buy am',
    d: '2GB don land.',
    tag: 'Airtime and data',
  },
  {
    n: 'Esi',
    c: 'Accra',
    k: '#5a1fd6',
    t: '200 cedis to my sister on MTN',
    r: ['Efua Mensah, MTN MoMo', 'GH₵200'],
    y: 'Yes',
    d: 'Sent to her mobile money.',
    tag: 'Mobile money',
  },
  {
    n: 'Ngozi',
    c: 'Enugu',
    k: '#0827dc',
    t: 'Renew my DSTV before the match',
    r: ['DSTV Compact', '1 month'],
    y: 'Renew it',
    d: 'Renewed. Enjoy the match.',
    tag: 'TV',
  },
  {
    n: 'Wanjiru',
    c: 'Nairobi',
    k: '#fe009c',
    t: 'Cash out 50 USDT',
    r: ['50 USDT to shillings', 'To your mobile money'],
    y: 'Go ahead',
    d: 'Shillings on the way.',
    tag: 'Cash out',
  },
  {
    n: 'Musa',
    c: 'Kano',
    k: '#5a1fd6',
    t: 'Buy light, 10,000',
    r: ['Prepaid meter', '₦10,000'],
    y: 'Yes',
    d: 'Token: 4821 7730 1956 0042',
    tag: 'Electricity',
  },
];
export const NETS = {
  USDT: ['Tron', 'Ethereum', 'Base', 'BNB Chain', 'Solana'],
  USDC: ['Ethereum', 'Base', 'BNB Chain', 'Solana'],
};
export const MONEY = [
  ['NGN', 'Naira', 1520],
  ['GHS', 'Cedis', 11.2],
  ['KES', 'Kenya shillings', 129],
  ['UGX', 'Uganda shillings', 3600],
  ['TZS', 'Tanzania shillings', 2500],
  ['RWF', 'Rwanda francs', 1450],
  ['ZAR', 'Rand', 17.4],
]; // example rates only
export const SHOP = {
  NGN: ['₦', 'Nigeria', ['Bank transfer', 'Card', 'USDT']],
  GHS: ['GH₵', 'Ghana', ['Mobile money', 'Card', 'USDT']],
  KES: ['KSh ', 'Kenya', ['Mobile money', 'Card', 'USDT']],
  UGX: ['UGX ', 'Uganda', ['Mobile money', 'Card', 'USDT']],
  TZS: ['TZS ', 'Tanzania', ['Mobile money', 'Card', 'USDT']],
  RWF: ['RWF ', 'Rwanda', ['Mobile money', 'Card', 'USDT']],
  ZAR: ['R', 'South Africa', ['Bank transfer', 'Card', 'USDT']],
};
export const ITEMS = [
  ['Payment links', 'Share one link anywhere. Your customer opens it and pays.'],
  ['Checkout', 'Your name and logo on the page where people pay.'],
  ['Virtual accounts', 'Give each customer their own account number, so you know who paid.'],
  ['Invoices', 'Send a bill, see when it’s opened, know when it’s paid.'],
  ['Payouts', 'Pay staff, suppliers and riders to banks and mobile money.'],
  ['Cross-border transfers', 'Collect in one country and pay out in another.'],
  ['Stablecoin payments', 'Accept USDT and USDC. Keep it, or take it out as local money.'],
  ['Bills and airtime', 'Pay for power, data and TV, or sell them to your own customers.'],
  ['Flights', 'Search and book flights, or add booking to your own app.'],
  ['ID checks', 'Know who you’re dealing with before money moves.'],
  ['Chat assistant', 'Customers ask, pay and get answers in a conversation.'],
  ['Dashboard', 'Every sale, payout and balance in one place, on your phone too.'],
];
export const APIS = [
  [
    'Payments',
    'payments',
    { amount: 18500, currency: 'NGN', for: 'Ankara set' },
    `<div class="o slip"><small>Payment received</small><b>₦18,500</b><p>Ankara set</p><p>Mama Tee Stores</p><i class="bars"></i></div>`,
  ],
  [
    'Payouts',
    'payouts',
    { amount: 350, currency: 'GHS', to: 'Mobile money' },
    `<div class="o note"><b class="cur">GH₵</b><b>350</b><p>Paid out to Kofi’s mobile money</p></div>`,
  ],
  [
    'Virtual accounts',
    'accounts',
    { customer: 'Ada Obi', currency: 'NGN' },
    `<div class="o passbook"><small>Account for Ada Obi</small><b>00 1234 5678</b><p>Money sent here is matched to Ada</p></div>`,
  ],
  [
    'Flights',
    'flights',
    { from: 'LOS', to: 'ACC', date: '14 Feb' },
    `<div class="o pass"><div><small>Lagos</small><b>LOS</b></div><span class="plane"></span><div><small>Accra</small><b>ACC</b></div><footer><span>14 Feb</span><span>Seat 12A</span><span>Ada Obi</span></footer></div>`,
  ],
  [
    'Bills and airtime',
    'bills',
    { type: 'electricity', amount: 10000, currency: 'NGN' },
    `<div class="o token"><small>Electricity token</small><b>4821 7730<br>1956 0042</b><p>₦10,000 of light</p></div>`,
  ],
  [
    'ID checks',
    'identity',
    { country: 'NG', document: 'National ID' },
    `<div class="o id"><span class="face"></span><div><small>Identity</small><b>Ada Obi</b><p>Document matches</p><p>Face matches</p></div><em>Verified</em></div>`,
  ],
  [
    'Invoices',
    'invoices',
    { to: 'Lumo Studio', amount: 240, currency: 'USDC' },
    `<div class="o inv"><small>Invoice to Lumo Studio</small><ul><li><span>Brand film</span><span>200</span></li><li><span>Edits</span><span>40</span></li></ul><b>240 USDC</b><em>Paid</em></div>`,
  ],
];
// what the windows say, one after another, as the evening comes in
export const WINDOWS = [
  ['Shop closed. Today’s sales are already in the dashboard.', 'shop'],
  ['Light is back. The token came in the chat.', 'lamp'],
  ['DSTV renewed two minutes before kickoff.', 'tv'],
  ['Paid all six staff from the sofa.', 'sofa'],
  ['Rent sent. Receipt sent. Landlord quiet.', 'plant'],
  ['Flight to Accra booked.', 'bag'],
  ['Client in Nairobi just paid the invoice.', 'desk'],
  ['Sent Mum her money. She sent a voice note back.', 'phone'],
];
// who: which pages show it
export const FAQ = [
  {
    q: 'Is Infinitswap a bank?',
    a: 'No. Infinitswap is a financial platform. Payments go through payment providers in each country.',
    on: ['home', 'personal', 'business'],
  },
  {
    q: 'What does it cost?',
    a: 'You see the rate and the fee before you confirm anything. If you don’t like it, say no.',
    on: ['home', 'personal', 'business'],
  },
  { q: 'Do I need an app?', a: 'No. Use WhatsApp, or open the web chat in your browser.', on: ['home', 'personal'] },
  {
    q: 'Which stablecoins work?',
    a: 'USDT on Tron, Ethereum, Base, BNB Chain and Solana. USDC on all of those except Tron.',
    on: ['home', 'personal', 'business', 'developers'],
  },
  {
    q: 'Can I use it for my business?',
    a: 'Yes. Open a business account, send us your business details, and share your first payment link once you’re approved.',
    on: ['home', 'personal'],
  },
  {
    q: 'What if a payment fails?',
    a: 'We tell you in the chat and show you where the money is. If anything looks wrong, a person can step in.',
    on: ['home', 'personal', 'business'],
  },
  {
    q: 'How do I start?',
    a: 'Say hello on WhatsApp or sign up on the web, check your identity once, and set a PIN. Then just ask.',
    on: ['personal'],
  },
  {
    q: 'How do my customers pay me?',
    a: 'However they like where they live: bank transfer, mobile money, card, or USDT. You choose what to accept.',
    on: ['business'],
  },
  {
    q: 'How do I take my money out?',
    a: 'From the dashboard, to a bank account, mobile money or a crypto wallet. Every withdrawal needs your PIN.',
    on: ['business'],
  },
  {
    q: 'Which countries can I build for?',
    a: 'Nigeria, Ghana, Uganda, Kenya, Rwanda, Tanzania and South Africa. Other countries can be requested from your dashboard.',
    on: ['developers'],
  },
  {
    q: 'Do I need a business account to use the API?',
    a: 'Yes. Open one, send us your business details, and you can start building once you’re approved.',
    on: ['developers'],
  },
  {
    q: 'Can I use one part of it?',
    a: 'Yes. Start with payments and add payouts, bills, flights or ID checks when you need them.',
    on: ['developers'],
  },
];
export const LINES = {
  personal: [
    ['Send money', 'To a bank account or mobile money, in any of the seven countries.'],
    ['Cash out', 'Turn USDT or USDC into naira, cedis, shillings, francs or rand.'],
    ['Buy airtime and data', 'For your number or someone else’s.'],
    ['Pay for light and TV', 'Get your electricity token, or renew DSTV, in the same chat.'],
    ['Book a flight', 'Say where and when, and pick from what comes back.'],
    ['Keep every receipt', 'Each payment sends one, and you can ask for a statement.'],
  ],
  developers: [
    ['Payments', 'Take money by bank transfer, mobile money, card or stablecoin.'],
    ['Payouts', 'Send to banks and mobile money across seven countries.'],
    ['Virtual accounts', 'Give each customer an account number, and match payments to people.'],
    ['Flights', 'Search, price and book inside your own product.'],
    ['Bills and airtime', 'Sell power, data, airtime and TV to your users.'],
    ['ID checks', 'Check documents and faces before money moves.'],
    ['Invoices', 'Create, send and track them without building the screens.'],
  ],
};
export const STEPS = {
  personal: {
    h: 'Start in three messages',
    s: [
      ['Say hello', 'On WhatsApp or the web. Infinitswap asks for your name and country.'],
      ['Show it’s you', 'Check your ID once, then choose a PIN.'],
      ['Ask for something', '“Send 5k to Bisi” is enough to begin.'],
    ],
  },
  business: {
    h: 'Open in three steps',
    s: [
      ['Open an account', 'Your name, your business, your country.'],
      ['Send your business details', 'We check them, and tell you if anything is missing.'],
      ['Share your first link', 'Put it in a chat, a bio or on your counter.'],
    ],
  },
  developers: {
    h: 'From zero to first payment',
    s: [
      ['Open a business account', 'It’s the same account your team will use.'],
      ['Get approved', 'Send your business details once.'],
      ['Follow the docs', 'Make your first call, then go live.'],
    ],
  },
};

// ---------- drawings for the evening windows
const D = '#0a0c40',
  man = (x, y, s = 1, f = 1) =>
    `<g transform="translate(${x} ${y}) scale(${s * f} ${s})" fill="${D}"><circle cx="0" cy="-30" r="9"/><path d="M-9-32a9 9 0 0 1 18-1c-4-3-13-4-18 1zM-15 10c-1-20 3-29 15-29s16 9 15 29z"/></g>`,
  wom = (x, y, s = 1) =>
    `<g transform="translate(${x} ${y}) scale(${s})" fill="${D}"><circle cx="0" cy="-30" r="9"/><path d="M-11-30c-2-16 24-17 22 0 5 3 3 8-1 8-1-8-3-12-10-12s-9 4-10 12c-4 0-6-5-1-8zM-14 10c-1-20 3-29 14-29s15 9 14 29z"/><circle cx="4" cy="-45" r="7"/></g>`;
export const ART = {
  shop: `<path d="M8 26h84M8 48h84" stroke="${D}" stroke-width="3"/><g fill="#b5463b"><rect x="14" y="13" width="9" height="13"/><rect x="42" y="11" width="11" height="15"/><rect x="74" y="34" width="10" height="14"/></g><g fill="#2f6f62"><rect x="27" y="15" width="10" height="11"/><rect x="60" y="13" width="9" height="13"/><rect x="16" y="36" width="12" height="12"/></g>${wom(50, 96, 1.05)}<path d="M4 92h92v14H4z" fill="${D}"/>`,
  lamp: `<path d="M50 0v22" stroke="${D}" stroke-width="2"/><path d="M34 34c0-9 7-13 16-13s16 4 16 13z" fill="${D}"/><circle cx="50" cy="37" r="6" fill="#fff"/>${man(28, 102, 1.1)}${wom(72, 104, 1)}`,
  tv: `<rect x="0" y="0" width="100" height="106" fill="#7fc4ff"/><rect x="20" y="18" width="60" height="37" fill="#eafff0"/><path d="M20 38h60v17H20z" fill="#3aa35a"/><circle cx="56" cy="44" r="2.6" fill="#fff"/><path d="M50 18v37" stroke="#fff" stroke-width="1"/>${man(26, 108, 0.95)}${man(52, 110, 0.95)}${man(77, 108, 0.95)}`,
  sofa: `<path d="M10 70c0-8 80-8 80 0v36H10z" fill="#a33b52"/><path d="M4 80h14v26H4zM82 80h14v26H82z" fill="#82283f"/>${man(48, 92, 1.15)}<rect x="60" y="66" width="10" height="16" rx="2" fill="#fff" transform="rotate(14 65 74)"/>`,
  plant: `<path d="M68 106l4-26h18l4 26z" fill="#b5532f"/><g fill="none" stroke="#1f5c43" stroke-width="5" stroke-linecap="round"><path d="M81 80c0-22-4-30-14-36M81 80c1-24 4-34 13-38M81 80c-2-14-10-18-20-18"/></g>${wom(34, 104, 1.25)}`,
  bag: `${man(34, 104, 1.25)}<rect x="60" y="66" width="28" height="36" rx="4" fill="#0827dc"/><path d="M68 66V48h12v18" fill="none" stroke="${D}" stroke-width="3"/><path d="M60 78h28M60 90h28" stroke="#061a94" stroke-width="2"/>`,
  desk: `<rect x="56" y="58" width="32" height="22" rx="2" fill="#0a0c40"/><rect x="59" y="61" width="26" height="16" fill="#bfe6ff"/><path d="M6 82h88v5H6zM12 87h4v20h-4zM84 87h4v20h-4z" fill="${D}"/>${wom(34, 82, 1.1)}`,
  phone: `${wom(44, 104, 1.35)}<rect x="64" y="52" width="11" height="19" rx="2" fill="#fff" transform="rotate(-12 70 60)"/><path d="M12 0v106M88 0v106" stroke="#e58a5b" stroke-width="13"/>`,
};
export const GLOW = ['#ffd9ec', '#ffffff', '#9ccbff', '#ffb8dc', '#ffe9b0', '#ffd0e6', '#dfe8ff', '#ff9fd0'];
