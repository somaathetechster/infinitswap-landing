/* eslint-disable no-undef -- browser code */
// Reads a typed payment such as "abeg send 25k to Nkechi Fabrics". Demo only: nothing is sent anywhere.
export function readPayment(v) {
  const n = (v.match(/\d[\d,.]*\s*k?\b/i) || ['5,000'])[0].trim();
  let num = parseFloat(n.replace(/,/g, ''));
  if (/k$/i.test(n)) num *= 1000;
  num = Math.min(num || 0, 99999999);
  const l = v.toLowerCase(),
    c = /usdt/.test(l)
      ? ['', ' USDT']
      : /usdc/.test(l)
        ? ['', ' USDC']
        : /cedi|₵|ghs|gh/.test(l)
          ? ['GH₵', '', ' cedis']
          : /ugx|uganda/.test(l)
            ? ['UGX ', '', ' Uganda shillings']
            : /tzs|tanzania/.test(l)
              ? ['TZS ', '', ' Tanzania shillings']
              : /rwf|rwanda|franc/.test(l)
                ? ['RWF ', '', ' Rwanda francs']
                : /kes|ksh|kenya|shilling|bob/.test(l)
                  ? ['KSh ', '', ' shillings']
                  : /\br\s?\d|rand|zar/.test(l)
                    ? ['R', '', ' rand']
                    : ['₦', '', ' naira'];
  const f = num.toLocaleString('en', { maximumFractionDigits: 2 }),
    amt = c[0] + f + c[1];
  const name =
    v
      .replace(/\d[\d,.]*\s*k?\b/gi, ' ')
      .replace(/[₦₵$#<>]/g, ' ')
      .replace(
        /\b(please|pls|abeg|pay|send|transfer|give|to|for|the|sum|of|naira|ngn|cedis?|gh|ghs|ugx|tzs|rwf|kes|zar|usdt|usdc|ksh|kenyan?|ugandan?|tanzanian?|rwandan?|shillings?|francs?|bob|rands?|now|worth|r)\b/gi,
        ' ',
      )
      .replace(/[.,!?]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 22)
      .replace(/(^|\s)\S/g, (m) => m.toUpperCase()) || 'Your shop';
  return {
    say: ['Pay ' + name, f + (c[2] || c[1])],
    amt,
    shop: name,
    from: 'You',
    how: 'Paid from web chat',
    to: 'To their balance',
    place: 'Example shop',
  };
}
