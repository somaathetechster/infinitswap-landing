/* eslint-disable no-undef -- browser code */
// Brings each section to life. The words are already on the page (sections.tsx); this only adds behaviour,
// and everything it adds is removed again by stop().
import { ASKS, NETS, MONEY, SHOP, APIS, FAQ } from '../content.js';
const el = (t, c, h) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (h != null) e.innerHTML = h;
  return e;
};
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function setupSections(root, S) {
  const $ = (s, r = root) => r.querySelector(s),
    $$ = (s, r = root) => [...r.querySelectorAll(s)],
    ticks = [],
    fits = [],
    undo = [],
    made = (e) => {
      undo.push(() => e.remove());
      return e;
    },
    near = (e, m = 0) => {
      const r = e.getBoundingClientRect();
      return r.bottom > -m && r.top < innerHeight + m;
    };
  const mid = (e) => {
    const r = e.getBoundingClientRect();
    return r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.06;
  };

  // ---------- morning: messages on both sides, one phone that answers
  if ($('#asks')) {
    const phone = $('#phone'),
      thread = $('#thread'),
      box = $('.phonebox'),
      btn = $$('.ask').sort((a, b) => a.style.order - b.style.order); // the page lists them by column; ASKS is 0 to 5
    for (let i = 0; i < 13; i++) {
      const e = made(el('div', 'edge'));
      e.style.transform = `translateZ(${i * 2 - 12}px)`;
      phone.append(e);
    }
    btn.forEach(
      (b, i) =>
        (b.onclick = () => {
          touched = true;
          play(i, true);
        }),
    );
    thread.innerHTML = '';
    let touched = false,
      cur = -1,
      turn = 0,
      ang = -200,
      spin = 0,
      run = 0,
      timers = [],
      wait = 0;
    const put = (c, h) => {
      const m = el('div', 'm ' + c, h);
      thread.append(m);
      while (thread.children.length > 6) thread.firstChild.remove();
      return m;
    };
    function play(i, flip) {
      cur = i;
      timers.forEach(clearTimeout);
      timers = [];
      const a = ASKS[i],
        k = S.calm ? 0 : 1;
      btn.forEach((b, j) => b.setAttribute('aria-pressed', j == i));
      if (flip && !S.calm) spin += 360;
      wait = 0;
      const at = (ms, f) => timers.push(S.later(f, ms * k));
      at(flip ? 430 : 0, () => {
        thread.innerHTML = '';
        put('me', a.t);
      });
      let w;
      at(1000, () => (w = put('wait', '...')));
      at(1700, () => {
        w.remove();
        put('', `${a.r[0]}<b>${a.r[1]}</b>`);
      });
      at(2700, () => put('me', a.y));
      at(3500, () => put('done', a.d));
    }
    btn[0].setAttribute('aria-pressed', true);
    ticks.push((dt) => {
      if (!near(box, 300)) return;
      const r = box.getBoundingClientRect(),
        p = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * 0.5 + r.height * 0.5)));
      if (p > 0.25)
        btn.forEach((b, i) => {
          if (!b.classList.contains('in')) {
            b.style.transitionDelay = i * 0.11 + 's';
            b.classList.add('in');
            S.later(() => (b.style.transitionDelay = ''), 1400);
          }
        });
      const e = 1 - Math.pow(1 - p, 2.2),
        goal = -205 + e * 193 + spin;
      turn += (goal - turn) * (S.calm ? 1 : Math.min(1, dt * 5.5));
      const small = innerWidth <= 900 ? 0.92 : Math.max(0.72, Math.min(1.22, (innerHeight - 70) / 730));
      phone.style.transform = `translateY(${(1 - e) * -60}px) scale(${small}) rotateX(${4 - S.ptr.y * 4}deg) rotateY(${turn + (S.paused ? 0 : S.ptr.x * 7)}deg) rotateZ(${(1 - e) * -9}deg)`;
      if (p > 0.62 && cur < 0) play(0, false);
      if (cur >= 0 && !touched && !S.paused && mid(box)) {
        wait += dt;
        if (wait > 6.2) play((cur + 1) % ASKS.length, true);
      }
    });
  }

  // ---------- midday: a flip board
  if ($('#flaps')) {
    const board = $('#flaps'),
      cols = 13,
      rows = 4,
      cells = [],
      abc = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789,';
    board.innerHTML = '';
    for (let i = 0; i < cols * rows; i++) {
      const c = el(
        'div',
        'fl' + (i >= cols * 3 ? ' hot' : ''),
        '<span class="t"><u></u></span><span class="b"><u></u></span><span class="f"><u></u></span><span class="g"><u></u></span>',
      );
      c.now = ' ';
      board.append(c);
      cells.push(c);
    }
    const face = (c, k, v) => (c.querySelector('.' + k + ' u').textContent = v == ' ' ? '\u00a0' : v);
    const step = (c, v) => {
      face(c, 't', v);
      face(c, 'g', v);
      face(c, 'f', c.now);
      face(c, 'b', c.now);
      c.classList.remove('go1');
      void c.offsetWidth;
      c.classList.add('go1');
      const old = c.now;
      c.now = v;
      S.later(() => {
        if (c.now == v) {
          face(c, 'b', v);
          face(c, 'f', v);
        }
      }, 185);
    };
    const st = { amt: 100, coin: 'USDT', net: 'Tron', cur: 'KES' };
    let touched = false,
      wait = 0,
      job = 0;
    function show(quick) {
      const m = MONEY.find((x) => x[0] == st.cur),
        v = Math.round(st.amt * m[2]),
        t = [`${st.amt} ${st.coin}`, `ON ${st.net.toUpperCase()}`, 'GETS YOU', `${st.cur} ${v.toLocaleString('en')}`];
      board.setAttribute('aria-label', t.join(', ') + '. Example rate.');
      const id = ++job;
      t.map((x) => x.padEnd(cols).slice(0, cols))
        .join('')
        .split('')
        .forEach((ch, i) => {
          const c = cells[i];
          if (c.now == ch) return;
          if (quick || S.calm) {
            c.now = ch;
            'tbfg'.split('').forEach((k) => face(c, k, ch));
            return;
          }
          const n = 2 + ((i * 7) % 4);
          for (let k = 0; k < n; k++)
            S.later(
              () => {
                if (id == job) step(c, k == n - 1 ? ch : abc[1 + Math.floor(Math.random() * (abc.length - 1))]);
              },
              (i % cols) * 26 + k * 195,
            );
        });
    }
    const picks = (id, key, vals, name = (x) => x) => {
      const w = $(id);
      w.innerHTML = '';
      vals.forEach((v) => {
        const b = el('button', 'pick', name(v));
        b.type = 'button';
        b.setAttribute('aria-pressed', st[key] == v);
        b.onclick = () => {
          touched = true;
          st[key] = v;
          if (key == 'coin' && !NETS[v].includes(st.net)) st.net = NETS[v][0];
          draw();
          show();
        };
        w.append(b);
      });
    };
    const draw = () => {
      picks('#fxamt', 'amt', [10, 50, 100, 500, 1000]);
      picks('#fxcoin', 'coin', ['USDT', 'USDC']);
      picks('#fxnet', 'net', NETS[st.coin]);
      picks(
        '#fxcur',
        'cur',
        MONEY.map((m) => m[0]),
        (c) => MONEY.find((m) => m[0] == c)[1],
      );
    };
    draw();
    cells.forEach((c) => 'tbfg'.split('').forEach((k) => face(c, k, ' ')));
    $('#fx').onsubmit = (e) => e.preventDefault();
    let on = false;
    ticks.push((dt) => {
      if (!near(board)) return;
      if (!on && mid(board)) {
        on = true;
        show();
      }
      if (on && !touched && !S.paused) {
        wait += dt;
        if (wait > 4.6) {
          wait = 0;
          const i = MONEY.findIndex((m) => m[0] == st.cur);
          st.cur = MONEY[(i + 1) % MONEY.length][0];
          draw();
          show();
        }
      }
    });
  }

  // ---------- afternoon: the visitor's own shop
  if ($('#shop')) {
    const n = $('#sname'),
      it = $('#sitem'),
      pr = $('#sprice'),
      cu = $('#scur'),
      sign = $('#signtxt'),
      box = $('.sign'),
      ways = $('#tways'),
      pay = $('#paybtn'),
      sales = $('#sales'),
      bal = $('#bal'),
      chit = $('#chit');
    const tint = {
        NGN: '#0827dc',
        GHS: '#fe009c',
        KES: '#5a1fd6',
        UGX: '#0827dc',
        TZS: '#fe009c',
        RWF: '#5a1fd6',
        ZAR: '#0827dc',
      },
      ink = { GHS: '#070b3d', TZS: '#070b3d' };
    let way = '',
      sum = 0,
      shown = 0;
    const num = () => Math.min(99999999, parseFloat(pr.value.replace(/[^\d.]/g, '')) || 0),
      money = (v) => SHOP[cu.value][0] + Math.round(v).toLocaleString('en');
    function fit() {
      sign.style.fontSize = '100px';
      const w = sign.offsetWidth || 1;
      sign.style.fontSize = Math.min((100 * box.clientWidth * 0.9) / w, box.clientHeight * 0.86) + 'px';
    }
    function draw() {
      const nm = n.value.trim() || 'Your shop',
        S1 = SHOP[cu.value];
      sign.textContent = nm;
      $('#titem').textContent = it.value.trim() || 'Something good';
      $('#tprice').textContent = money(num());
      $('#shop').style.setProperty('--s', tint[cu.value]);
      $('#shop').style.setProperty('--on', ink[cu.value] || '#fff');
      $('#slink').textContent =
        'pay.infinitswap.ai/' +
        (nm
          .toLowerCase()
          .normalize('NFD')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'your-shop');
      if (!S1[2].includes(way)) way = S1[2][0];
      if (ways.dataset.for != cu.value) {
        ways.dataset.for = cu.value;
        ways.innerHTML = '';
        S1[2].forEach((w) => {
          const b = el('button', 'way', w);
          b.type = 'button';
          b.onclick = () => {
            way = w;
            draw();
          };
          ways.append(b);
        });
      }
      [...ways.children].forEach((b) => b.setAttribute('aria-pressed', b.textContent == way));
      pay.textContent = 'Pay ' + money(num());
      fit();
    }
    const add = (who, v, how) => {
      const li = el('li', '', `<span>${esc(who)}<br><small>${esc(how)}</small></span><b>${esc(money(v))}</b>`);
      sales.prepend(li);
      while (sales.children.length > 3) sales.lastChild.remove();
    };
    function open() {
      sales.innerHTML = '';
      sum = 0;
      const v = num() || 1;
      add('Kemi', v * 0.5, SHOP[cu.value][2][0]);
      add('Ibrahim', v * 2, SHOP[cu.value][2][1]);
      sum = shown = v * 2.5;
      bal.textContent = money(sum);
    }
    [n, it, pr].forEach((x) => (x.oninput = draw));
    pr.onchange = () => {
      const v = num();
      pr.value = v ? v.toLocaleString('en') : '';
      draw();
    };
    cu.onchange = () => {
      draw();
      open();
    };
    $('#shopform').onsubmit = (e) => e.preventDefault();
    $('#balnote').textContent = 'Taken today, example shop';
    pay.onclick = () => {
      const v = num();
      chit.innerHTML = `Paid<b>${esc(money(v))}</b>${esc(sign.textContent)}`;
      chit.classList.remove('out');
      void chit.offsetWidth;
      chit.classList.add('out');
      S.later(
        () => {
          sum += v;
          add('You', v, way);
        },
        S.calm ? 0 : 900,
      );
    };
    draw();
    open();
    fits.push(draw);
    S.on(window, 'resize', fit);
    ticks.push((dt) => {
      if (Math.abs(shown - sum) > 0.5) {
        shown += (sum - shown) * Math.min(1, dt * 7);
        if (Math.abs(shown - sum) < 0.6) shown = sum;
        bal.textContent = money(shown);
      }
    });
  }

  // ---------- itemised: the page is the paper, the till stays put
  if ($('.printer')) {
    const li = $$('#items li'),
      c = $('#count'),
      pr = $('.printer');
    let was = '';
    ticks.push(() => {
      if (!near(pr)) return;
      const y = pr.getBoundingClientRect().top;
      let k = 0;
      for (const l of li) if (l.getBoundingClientRect().top < y) k++;
      const t = k < 1 ? 'Printing' : k >= li.length ? 'Thank you' : `${k} of ${li.length} printed`;
      if (t != was) c.textContent = was = t;
    });
  }

  // ---------- developers: each product comes back as a real thing
  if ($('#apis')) {
    const code = $('#code'),
      thing = $('#thing'),
      desk = $('.desk');
    let cur = 0,
      touched = false,
      wait = 0;
    const tabs = $$('.api');
    tabs.forEach((b, i) => {
      b.onclick = () => {
        touched = true;
        pick(i);
      };
      b.onkeydown = (e) => {
        const d = /Down|Right/.test(e.key) ? 1 : /Up|Left/.test(e.key) ? -1 : 0;
        if (d) {
          e.preventDefault();
          touched = true;
          const n = (i + d + APIS.length) % APIS.length;
          pick(n);
          tabs[n].focus();
        }
      };
    });
    const src = (a) =>
      `infinitswap.<i>${a[1]}</i>({\n${Object.entries(a[2])
        .map(([k, v]) => `  ${k}: <u>${typeof v == 'number' ? v : `"${v}"`}</u>`)
        .join(',\n')}\n})`;
    function pick(i, still) {
      cur = i;
      wait = 0;
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', k == i);
        t.tabIndex = k == i ? 0 : -1;
      });
      code.innerHTML = src(APIS[i]);
      if (still || S.calm) {
        thing.innerHTML = APIS[i][3];
        return;
      }
      thing.getAnimations().forEach((a) => a.cancel());
      thing.animate([{ transform: 'rotateY(-10deg) rotateX(3deg)' }, { transform: 'rotateY(90deg) rotateX(3deg)' }], {
        duration: 190,
        easing: 'ease-in',
      }).onfinish = () => {
        if (cur != i) return;
        thing.innerHTML = APIS[i][3];
        thing.animate(
          [
            { transform: 'rotateY(-90deg) rotateX(3deg) translateY(-24px)' },
            { transform: 'rotateY(-10deg) rotateX(3deg)' },
          ],
          { duration: 460, easing: 'cubic-bezier(.2,1.4,.4,1)' },
        );
      };
    }
    pick(0, true);
    ticks.push((dt) => {
      if (!near(desk)) return;
      thing.style.transform = `rotateY(${-10 + S.ptr.x * 9}deg) rotateX(${3 - S.ptr.y * 6}deg)`;
      if (!touched && !S.paused && mid(desk)) {
        wait += dt;
        if (wait > 3.6) pick((cur + 1) % APIS.length);
      }
    });
  }

  // ---------- evening: lights come on
  if ($('#wins')) {
    const wrap = $('#wins'),
      W = $$('.win');
    W.forEach((b, i) => {
      b.classList.remove('lit', 'say');
      b.onclick = () => {
        touched = true;
        speak(i);
      };
    });
    let touched = false,
      last = [],
      k = 0,
      wait = 0;
    const order = [1, 4, 2, 7, 0, 5, 3, 6];
    function speak(i) {
      W[i].classList.add('lit', 'say');
      last = last.filter((x) => x != i);
      last.push(i);
      while (last.length > (innerWidth <= 900 ? 1 : 2)) W[last.shift()].classList.remove('say');
    }
    ticks.push((dt) => {
      if (!near(wrap)) return;
      const r = wrap.getBoundingClientRect(),
        p = (innerHeight * 0.86 - r.top) / (r.height * 0.9);
      let n = Math.floor(p * 9);
      W.forEach((w, i) => {
        if (order.indexOf(i) < n) w.classList.add('lit');
      });
      if (n > 0 && !touched && !S.paused) {
        wait -= dt;
        if (wait <= 0) {
          let i = order[k % 8];
          for (let g = 0; g < 8 && !W[i].classList.contains('lit'); g++) i = order[++k % 8];
          speak(i);
          k++;
          wait = 2.7;
        }
      }
    });
  }

  // ---------- night: the PIN
  if ($('#keys')) {
    const keys = $('#keys'),
      dots = $('#dots');
    let n = 0,
      lock = false;
    const paint = () => {
      dots.innerHTML = '<span></span>'.repeat(4);
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i < n));
    };
    $$('.key').forEach((b) => {
      b.onclick = () => {
        if (lock) return;
        n++;
        paint();
        if (n == 4) {
          lock = true;
          S.later(() => (dots.textContent = 'Approved by you'), 260);
          S.later(() => {
            n = 0;
            lock = false;
            paint();
          }, 2300);
        }
      };
    });
    void keys;
  }

  // ---------- late: questions as a chat
  if ($('#talk')) {
    const talk = $('#talk'),
      say = (c, t) => {
        talk.append(el('div', 'm ' + c, t));
        while (talk.children.length > 4) talk.firstChild.remove();
      };
    let tm;
    $$('.q').forEach((b) => {
      b.onclick = () => {
        clearTimeout(tm);
        talk.querySelector('.wait')?.remove();
        const f = FAQ[+b.dataset.i];
        say('me', f.q);
        say('wait', '...');
        tm = S.later(
          () => {
            talk.querySelector('.wait')?.remove();
            say('', f.a);
          },
          S.calm ? 0 : 650,
        );
      };
    });
  }

  // ---------- dawn: rooftops along the bottom
  if ($('#town')) {
    const box = $('#town'),
      c = document.createElement('canvas');
    const draw = () => {
      const w = box.clientWidth,
        h = box.clientHeight,
        r = Math.min(2, devicePixelRatio || 1);
      if (!w) return;
      c.width = w * r;
      c.height = h * r;
      const g = c.getContext('2d');
      g.scale(r, r);
      let s = 7;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (const [layer, col, k] of [
        [0, '#2b1f9e', 0.92],
        [1, '#070b3d', 0.62],
      ]) {
        let x = -20;
        while (x < w + 20) {
          const bw = h * (0.24 + rnd() * 0.42),
            bh = h * k * (0.42 + rnd() * 0.58);
          g.fillStyle = col;
          g.fillRect(x, h - bh, bw + 1, bh);
          const t = rnd();
          if (t < 0.3) {
            g.fillRect(x + bw * 0.2, h - bh - h * 0.07, bw * 0.26, h * 0.07);
            g.beginPath();
            g.ellipse(x + bw * 0.33, h - bh - h * 0.07, bw * 0.13, h * 0.022, 0, 0, 7);
            g.fill();
          } else if (t < 0.5) {
            g.fillRect(x + bw * 0.6, h - bh - h * 0.2, 2, h * 0.2);
            g.fillRect(x + bw * 0.6 - h * 0.04, h - bh - h * 0.17, h * 0.08, 2);
          } else if (t < 0.66) {
            g.beginPath();
            g.moveTo(x - 3, h - bh);
            g.lineTo(x + bw / 2, h - bh - h * 0.11);
            g.lineTo(x + bw + 3, h - bh);
            g.fill();
          }
          if (layer) {
            const u = h * 0.052;
            for (let yy = h - bh + u * 1.4; yy < h - u; yy += u * 2.1)
              for (let xx = x + u; xx < x + bw - u * 1.2; xx += u * 1.9)
                if (rnd() < 0.36) {
                  g.fillStyle = rnd() < 0.72 ? '#ffe9b0' : '#ff8fd0';
                  g.fillRect(xx, yy, u * 0.82, u * 1.05);
                }
          }
          x += bw + (rnd() < 0.2 ? h * 0.05 : 0);
        }
      }
      // a yellow bus, first one out
      const bx = w * 0.7,
        bh = h * 0.2,
        bw = bh * 2.35,
        by = h - bh * 1.02;
      g.fillStyle = '#ffc21a';
      g.beginPath();
      g.roundRect(bx, by - bh * 0.12, bw, bh * 0.95, [bh * 0.2, bh * 0.34, bh * 0.08, bh * 0.08]);
      g.fill();
      g.fillStyle = '#070b3d';
      g.fillRect(bx, by + bh * 0.44, bw, bh * 0.07);
      g.fillRect(bx, by + bh * 0.57, bw, bh * 0.07);
      g.fillStyle = '#fff3c4';
      for (let i = 0; i < 4; i++) g.fillRect(bx + bw * (0.06 + i * 0.235), by + bh * 0.03, bw * 0.185, bh * 0.29);
      g.fillStyle = '#04062a';
      for (const q of [0.2, 0.78]) {
        g.beginPath();
        g.arc(bx + bw * q, h - bh * 0.16, bh * 0.17, 0, 7);
        g.fill();
      }
      const lg = g.createLinearGradient(bx + bw, 0, bx + bw + h * 0.9, 0);
      lg.addColorStop(0, 'rgba(255,240,170,.6)');
      lg.addColorStop(1, 'rgba(255,240,170,0)');
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(bx + bw, by + bh * 0.5);
      g.lineTo(bx + bw + h * 0.9, by + bh * 0.25);
      g.lineTo(bx + bw + h * 0.9, h);
      g.lineTo(bx + bw, by + bh * 0.66);
      g.fill();
      c.toBlob((b) => {
        if (!b) return;
        const old = draw.u;
        box.style.backgroundImage = `url(${(draw.u = URL.createObjectURL(b))})`;
        if (old) S.later(() => URL.revokeObjectURL(old), 1000);
      });
    };
    const word = $('.word'),
      pen = document.createElement('canvas').getContext('2d'),
      fw = () => {
        pen.font = '100px "Protest Strike"';
        word.style.fontSize =
          (100 * document.documentElement.clientWidth * 0.955) / (pen.measureText('infinitswap').width * 0.98) + 'px';
      };
    fits.push(draw, fw);
    S.on(window, 'resize', () => {
      draw();
      fw();
    });
    draw();
  }
  return {
    tick(dt, time, ph) {
      for (const f of ticks) f(dt, time, ph);
    },
    fit() {
      fits.forEach((f) => f());
    },
    stop() {
      undo.forEach((f) => f());
    },
  };
}
