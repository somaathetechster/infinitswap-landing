/* eslint-disable no-undef -- browser code */
// Starts everything that moves on a page and returns a function that stops it again.
import * as THREE from 'three';
import { Band, FLAGS } from './band.js';
import { clamp, mix } from './ribbon.js';
import { setupSections } from './sections.js';
import { readPayment } from './payment.js';
import { SKY, HOURS } from './sky.js';

const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lerp = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : mix(a, b, t));
const range = (x, a, b) => clamp((x - a) / (b - a));
const load = (u) =>
  new Promise((a, b) => {
    const i = new Image();
    i.onload = () => a(i);
    i.onerror = b;
    i.src = u;
  });

export function startSite(root) {
  const stop = new AbortController(),
    on = (t, e, f, o = {}) => t.addEventListener(e, f, { ...o, signal: stop.signal }),
    timers = new Set();
  const later = (f, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      f();
    }, ms);
    timers.add(id);
    return id;
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    portrait = matchMedia('(max-aspect-ratio:105/100)');
  const S = { paused: calm, calm, time: 2, ptr: { x: 0, y: 0 }, later, on, visitor: false };
  let dead = false,
    raf = 0,
    last = 0,
    wheel = 0,
    quality = 1,
    seen = 0,
    slow = 0,
    W = 1,
    H = 1,
    B = null,
    R = null;
  const cv = $('#gl', root),
    stage = $('#stage', root),
    hero = $('#hero', root),
    flags = $('#flags', root),
    nav = $('#nav', root),
    labels = $$('#list li', root);
  let track = $('#track', root);

  // buttons whose address isn't ready yet say so instead of jumping
  const say = (t) => {
    const n = $('#note', root);
    n.textContent = t;
    clearTimeout(say.t);
    say.t = later(() => {
      n.textContent = '';
    }, 2800);
  };
  $$('[data-soon]', root).forEach((a) =>
    on(a, 'click', (e) => {
      e.preventDefault();
      say(a.dataset.soon);
    }),
  );

  try {
    R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFShadowMap;
  } catch {
    // no 3D here: show a still picture and a plain list of flags instead
    root.classList.add('nogl');
    track = null;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = '/site/still.css';
    document.head.append(l);
    on(l, 'load', () => later(measure, 50));
  }
  const day = setupSections(root, S);

  // ---------- where in the day are we?
  let knots = [
    [0, 0],
    [1, 0],
  ];
  const introEnd = () => (track ? Math.max(1, track.offsetHeight - innerHeight) : 0);
  function measure() {
    const top = scrollY + root.getBoundingClientRect().top;
    knots = track
      ? [
          [0, 0],
          [introEnd(), 0],
        ]
      : [];
    for (const e of $$('[data-sky]', root)) {
      const [a, b] = e.dataset.sky.split(',').map(Number),
        t = e.getBoundingClientRect().top + scrollY - top,
        s = t - innerHeight * 0.35;
      knots.push([s, a], [Math.max(s + 40, t + e.offsetHeight - innerHeight * 0.75), b]);
    }
    const end = document.documentElement.scrollHeight - innerHeight;
    knots = knots.map((k) => [Math.min(k[0], end), k[1]]);
    if (knots.length < 2)
      knots = [
        [0, 0],
        [1, 0],
      ];
  }
  const at = (list, x) => {
    let i = 0;
    while (i < list.length - 2 && list[i + 1][0] <= x) i++;
    const A = list[i],
      Z = list[i + 1];
    return [A, Z, clamp((x - A[0]) / (Z[0] - A[0] || 1))];
  };
  const phase = () => {
    const [A, Z, t] = at(knots, scrollY);
    return mix(A[1], Z[1], t);
  };
  function paintSky(ph) {
    const [A, Z, t] = at(SKY, ph),
      v = (k) => lerp(A[k], Z[k], t),
      sun = v(5);
    if (B.mob) {
      sun[0] = mix(0.5, sun[0], 0.72);
      if (ph > 3.6 && ph < 4.7) sun[1] = Math.max(sun[1], ph > 3.7 ? 0.95 : 0);
    }
    B.setSky({
      top: v(1),
      low: v(2),
      lit: v(3),
      dim: v(4),
      sun,
      sunCol: v(6),
      stars: v(7),
      moon: v(8),
      cover: v(9),
      slide: (-scrollY / innerHeight) * 0.1,
    });
  }
  let clockText = '';
  const clock = $('#clock', root);
  function tellTime(ph) {
    const [A, Z, t] = at(HOURS, ph),
      h = mix(A[1], Z[1], t) % 24,
      m = Math.floor((h % 1) * 12) * 5,
      s = `${((Math.floor(h) + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
    if (s != clockText) clock.textContent = clockText = s;
  }

  function size() {
    W = document.documentElement.clientWidth;
    H = stage ? stage.clientHeight : innerHeight;
    const k = clamp(Math.min(W / 1260, H / 690), 0.74, 1.35);
    root.style.setProperty('--k', k);
    if (R) {
      R.setPixelRatio(Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.75) * quality);
      R.setSize(cv.clientWidth, cv.clientHeight, false);
    }
    if (B) {
      const gap = $('#gap', root),
        g = gap?.getBoundingClientRect(),
        t = stage?.getBoundingClientRect();
      B.resize(cv.clientWidth, cv.clientHeight, { y: g ? g.top - t.top : 0, h: g ? g.height : 0 }, portrait.matches);
    }
    measure();
  }

  // ---------- type a payment, watch it come round
  const form = $('#payform', root);
  if (form)
    on(form, 'submit', (e) => {
      e.preventDefault();
      const box = $('#say', root),
        p = readPayment((box.value || box.placeholder).trim());
      if (B) {
        const i = ((Math.floor((((((B.mob ? 0.86 : 0.87) * B.rep + B.off * B.rep) % 1) + 1) % 1) * 4) % 4) + 4) % 4;
        B.pays[i] = p;
        B.draw(B.fa, i);
        B.draw(B.fb, i);
        B.push = 0.16;
      }
      $('#status', root).textContent = `${p.amt} for ${p.shop}. Watch it come round as a receipt.`;
      box.value = '';
    });

  const toFlags = (smooth) => {
    if (track) scrollTo({ top: introEnd() * 0.93, behavior: smooth && !calm ? 'smooth' : 'instant' });
  };
  $$('[data-flags]', root).forEach((b) =>
    on(b, 'click', (e) => {
      if (!track) return;
      e.preventDefault();
      history.replaceState(null, '', '#countries');
      toFlags(true);
    }),
  );

  const vis = (e, o) => {
    e.style.opacity = o;
    e.style.visibility = o > 0.02 ? 'visible' : 'hidden';
  };
  let prevY = scrollY,
    odd = false,
    tone = '';
  on(
    window,
    'scroll',
    () => {
      wheel = Math.min(4000, wheel + 300);
      const y = scrollY;
      if (Math.abs(y - prevY) > 8) {
        nav.classList.toggle('away', y > prevY && y > introEnd() + 80);
        prevY = y;
      }
    },
    { passive: true },
  );
  on(nav, 'focusin', () => nav.classList.remove('away'));
  on(
    window,
    'pointermove',
    (e) => {
      if (e.pointerType != 'touch')
        S.ptr = { x: (e.clientX / innerWidth) * 2 - 1, y: -((e.clientY / innerHeight) * 2 - 1) };
    },
    { passive: true },
  );

  function frame(dt) {
    if (!S.paused) S.time += dt;
    const step = S.paused ? 0 : dt,
      L = introEnd(),
      ph = phase(),
      t = ph < 0.24 || ph > 2.98 ? 'light' : 'dark';
    if (t != tone) root.dataset.nav = tone = t;
    tellTime(ph);
    day.tick(dt, S.time, ph);
    root.toggleAttribute('data-past', !track || scrollY > L);
    const past = Math.max(0, scrollY - L),
      heavy = !!track && past < H * 1.3,
      a = track ? range(clamp(scrollY / L), 0.07, 0.66) : 1;
    if (hero && heavy) {
      vis(hero, 1 - range(a, 0, 0.2));
      vis(flags, range(a, 0.8, 1));
    }
    if (!B) return;
    paintSky(ph);
    B.tick(
      S.time,
      S.paused && B.push > 0.004 ? dt : step,
      a,
      track ? (past / cv.clientHeight) * 10 : 99,
      S.paused ? { x: 0, y: 0 } : S.ptr,
      S.paused ? 0 : wheel,
    );
    wheel *= 0.93;
    if (heavy && a > 0.78) {
      const z = B.mob ? 1 : +root.style.getPropertyValue('--k') || 1;
      labels.forEach((l, k) => {
        const [x, y] = B.label(k);
        l.style.transform = B.mob
          ? `translate(${W * 0.06}px,${y}px) translateY(-50%)`
          : `translate(${x / z}px,${y / z}px) translateX(-50%)`;
      });
    }
    odd = !odd;
    if (heavy || odd) B.render(R, heavy ? dt : dt * 2);
  } // once only the sky is left, half the frames are enough

  const pause = $('#pause', root),
    label = () => {
      pause.innerHTML = S.paused ? '<b>▶</b><span>Play motion</span>' : '<b>II</b><span>Pause motion</span>';
      pause.setAttribute('aria-label', S.paused ? 'Play motion' : 'Pause motion');
    };
  on(pause, 'click', () => {
    S.paused = !S.paused;
    label();
  });
  label();

  const watch = new ResizeObserver(size);
  watch.observe(root);
  on(window, 'resize', size);
  const fonts = Promise.all(
    ['400 80px "Protest Strike"', '500 30px "Familjen Grotesk"', '700 30px "Familjen Grotesk"'].map((f) =>
      document.fonts.load(f, 'Aa₦₵'),
    ),
  );
  Promise.all([fonts, ...(track ? FLAGS.map((f) => load(`/site/flags/${f}.svg`)) : [])])
    .then(([, ...im]) => {
      if (dead) return;
      day.fit();
      size();
      if (R) {
        B = new Band(im, !!track);
        B.skyEvery = W < 700 ? 0.08 : 0.05;
        size();
      }
      root.classList.add('ready');
      if (track && location.hash == '#countries') toFlags(false);
    })
    .catch(() => root.classList.add('ready'));

  const showSpeed = location.hash == '#fps';
  let fpsN = 0,
    fpsT = 0;
  raf = requestAnimationFrame(function tick(n) {
    const dt = Math.min(0.05, (n - last) / 1000 || 0),
      real = n - last;
    last = n;
    frame(dt);
    if (showSpeed) {
      fpsN++;
      fpsT += real;
      if (fpsT > 500) {
        clock.textContent = clockText = `${Math.round((fpsN * 1000) / fpsT)} fps, ${Math.round(quality * 100)}%`;
        fpsN = fpsT = 0;
      }
    }
    if (B && ++seen > 12) slow += dt;
    if (seen >= 60) {
      if (slow / (seen - 12) > 0.03 && quality > 0.6) {
        quality *= 0.85;
        size();
      }
      seen = slow = 0;
    } // a struggling device draws slightly fewer pixels
    raf = requestAnimationFrame(tick);
  });

  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    stop.abort();
    watch.disconnect();
    timers.forEach(clearTimeout);
    day.stop();
    B?.dispose();
    R?.dispose();
    root.classList.remove('ready');
  };
}
