/* eslint-disable no-undef -- browser code */
// The receipt loop, the seven flags it unwinds into, and the sky behind the whole page.
import * as THREE from 'three';
import { Ribbon, arcTable, mix, clamp, rng } from './ribbon.js';
export const PAYS = [
  {
    say: ['Pay Mama Tee Stores', '18,500 naira'],
    amt: '₦18,500',
    shop: 'Mama Tee Stores',
    from: 'Ada O.',
    how: 'Paid from WhatsApp',
    to: 'To your bank account',
    place: 'Lagos',
  },
  {
    say: ['Send 350 cedis to', 'Kofi’s Phones'],
    amt: 'GH₵350',
    shop: 'Kofi’s Phones',
    from: 'Esi M.',
    how: 'Paid from web chat',
    to: 'To your mobile money',
    place: 'Accra',
  },
  {
    say: ['Pay Lumo Studio', '50 USDT'],
    amt: '50 USDT',
    shop: 'Lumo Studio',
    from: 'Tunde A.',
    how: 'Paid with a payment link',
    to: 'To your balance',
    place: 'Abuja',
  },
  {
    say: ['Pay Baraka Electronics', '4,200 shillings'],
    amt: 'KSh 4,200',
    shop: 'Baraka Electronics',
    from: 'Wanjiru K.',
    how: 'Collected through the API',
    to: 'To your mobile money',
    place: 'Nairobi',
  },
];
const INK = '#070b3d',
  BLUE = '#0827dc',
  PINK = '#fe009c';
const SL = 1024,
  SW = 512; // slot length and paper width in px
function slotCtx(g, i, mir, f) {
  g.save();
  g.beginPath();
  g.rect(i * SL, 0, SL, SW);
  g.clip();
  g.translate(i * SL, SW);
  g.rotate(-Math.PI / 2);
  if (mir) {
    g.translate(SW, 0);
    g.scale(-1, 1);
  }
  f(g);
  g.restore();
} // now x: across the paper, y: along it
const rr = (g, x, y, w, h, r) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const D = '"Protest Strike"',
  B = '"Familjen Grotesk"';
function fit(g, t, font, size, max) {
  let s = size;
  do {
    g.font = font.replace('$', s);
    s -= 2;
  } while (g.measureText(t).width > max && s > 12);
}
const S = (x, a, b) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  },
  TAU = Math.PI * 2;
export const FLAGS = ['ng', 'gh', 'ug', 'ke', 'rw', 'tz', 'za'];

// One band, two states: receipts in a loop, then flags in a line.
export class Band {
  constructor(flagImages, loop = true) {
    const s = (this.scene = new THREE.Scene());
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.05, 120);
    this.off = 0;
    this.vel = 0;
    this.px = this.py = 0;
    this.push = 0;
    this.skyEvery = 0.05;
    this.sky = this.backdrop();
    this.meshes = [];
    this.loop = loop;
    if (!loop) return;
    this.hemi = new THREE.HemisphereLight('#e9f3ff', '#a9c8ea', 1.75);
    s.add(this.hemi);
    const k = (this.key = new THREE.DirectionalLight('#fff1d6', 2));
    k.position.set(5, 9, 12);
    k.castShadow = true;
    k.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches ? 1024 : 2048);
    k.shadow.radius = 6;
    k.shadow.bias = -0.001;
    k.shadow.normalBias = 0.05;
    Object.assign(k.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 40 });
    s.add(k);
    this.pays = PAYS.slice();
    this.fa = this.face(false);
    this.fb = this.face(true);
    this.flagImages = flagImages;
    this.flagCanvas = document.createElement('canvas');
    this.flagCanvas.width = 4096;
    this.flagCanvas.height = 439;
    this.flagTex = new THREE.CanvasTexture(this.flagCanvas);
    this.flagTex.colorSpace = THREE.SRGBColorSpace;
    this.flagTex.anisotropy = 8;
    this.u = { flagMap: { value: this.flagTex }, flagMix: { value: 0 } };
    this.rib = new Ribbon(440, 10);
    this.meshes = [
      [this.fa, THREE.FrontSide],
      [this.fb, THREE.BackSide],
    ].map(([f, side]) => {
      const m = new THREE.MeshStandardMaterial({ map: f.t, roughness: 0.55, side, shadowSide: THREE.DoubleSide });
      this.paintOver(m);
      const x = new THREE.Mesh(this.rib.geo, m);
      x.castShadow = x.receiveShadow = true;
      s.add(x);
      return x;
    });
  }
  // the flags sweep outwards from the middle of the band
  paintOver(m) {
    m.onBeforeCompile = (x) => {
      Object.assign(x.uniforms, this.u);
      x.vertexShader = x.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vRaw;varying vec3 vPos;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvRaw=uv;vPos=position;');
      x.fragmentShader = x.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
      varying vec2 vRaw;varying vec3 vPos;uniform sampler2D flagMap;uniform float flagMix;
`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
      float mid=abs(vRaw.x-.5)*2.;
      diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(flagMap,vRaw).rgb,smoothstep(0.,.1,flagMix*1.12-mid));`,
        );
    };
  }
  drawFlags() {
    const g = this.flagCanvas.getContext('2d'),
      W = this.flagCanvas.width,
      H = this.flagCanvas.height,
      w = W / 7;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, W, H);
    this.flagImages.forEach((im, k) => {
      const x = (6 - k) * w,
        p = 5;
      g.save();
      if (this.mob) {
        g.transform(0, 1, -1, 0, x + w - p, 0);
        g.drawImage(im, 0, 0, H, w - 2 * p);
      } // the line hangs downwards on a phone
      else {
        g.translate(x + w - p, H);
        g.rotate(Math.PI);
        g.drawImage(im, 0, 0, w - 2 * p, H);
      }
      g.restore();
    });
    this.flagTex.needsUpdate = true;
  }
  // The clouds are the costly part, so they are painted into a small picture a few times a second
  // and stretched. Sun, moon and stars are drawn sharp on top at full size.
  backdrop() {
    const V = () => ({ value: new THREE.Vector3() }),
      vertexShader = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}';
    const noise = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`;
    const plane = (m) => {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
      q.frustumCulled = false;
      return q;
    };
    this.rt = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: false });
    this.cloudScene = new THREE.Scene();
    this.flat = new THREE.Camera();
    this.clouds = new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      uniforms: {
        t: { value: 0 },
        a: { value: 1.7 },
        top: V(),
        low: V(),
        lit: V(),
        dim: V(),
        cover: { value: 1 },
        slide: { value: 0 },
      },
      vertexShader,
      fragmentShader: `precision highp float;varying vec2 u;uniform float t,a,cover,slide;uniform vec3 top,low,lit,dim;${noise}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float v=0.,k=.5;for(int i=0;i<5;i++){v+=k*n(p);p=p*2.03+vec2(1.7,9.2);k*=.5;}return v;}
    void main(){vec2 p=u,q=vec2(p.x*a,p.y);vec3 c=mix(low,top,smoothstep(-.05,.95,p.y));
      vec2 s=vec2(q.x*1.35+t*.012,q.y*2.5+slide);float w=fb(s*1.1+vec2(0.,t*.006));float dd=fb(s+w*.7);
      float base=.70-.36*(1.-smoothstep(.05,.85,p.y));float k=smoothstep(base-.12,base+.17,dd)*cover;
      float l=clamp((dd-fb(s+vec2(.10,.16)+w*.7))*3.2+.62,0.,1.);
      gl_FragColor=vec4(mix(c,mix(dim,lit,l),k*.93),k);}`,
    });
    this.cloudScene.add(plane(this.clouds));
    const m = new THREE.ShaderMaterial({
      depthWrite: false,
      uniforms: {
        map: { value: this.rt.texture },
        t: this.clouds.uniforms.t,
        a: this.clouds.uniforms.a,
        sun: { value: new THREE.Vector4(0.8, 1.4, 0.06, 0) },
        sunCol: V(),
        stars: { value: 0 },
        moon: { value: 0 },
      },
      vertexShader,
      fragmentShader: `precision highp float;varying vec2 u;uniform sampler2D map;uniform float t,a,stars,moon;uniform vec3 sunCol;uniform vec4 sun;${noise}
    void main(){vec4 m=texture2D(map,u);vec3 c=m.rgb;float open=1.-m.a*.93;vec2 q=vec2(u.x*a,u.y);
      if(sun.w>.001){float d=length(q-vec2(sun.x*a,sun.y));c=mix(c,max(c,sunCol),(exp(-d*d*7.)*.55+exp(-d*9.)*.35)*sun.w*open);
        float disc=smoothstep(sun.z+.003,sun.z-.003,d),bite=smoothstep(sun.z+.003,sun.z-.003,length(q-vec2(sun.x*a,sun.y)-vec2(sun.z*.46,sun.z*.2)));
        disc=mix(disc,disc*(1.-bite),moon);c=mix(c,mix(mix(vec3(1.),sunCol,.10),vec3(1.,.97,.93),moon),disc*sun.w*open);}
      if(stars>.01){vec2 g=q*46.,id=floor(g);float r=h(id);vec2 o=vec2(h(id+3.1),h(id+7.7))*.7+.15;c+=smoothstep(.11*r,.0,length(fract(g)-o))*step(.80,r)*stars*open*(.55+.45*sin(t*(1.+r*2.)+r*40.))*smoothstep(.05,.5,u.y);}
      c+=(h(gl_FragCoord.xy+t)-.5)*.010;gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),1.);
      #include <colorspace_fragment>
    }`,
    });
    const q = plane(m);
    q.renderOrder = -10;
    this.scene.add(q);
    this.skyAge = 9;
    return m;
  }
  // colours for one moment of the day
  setSky(v) {
    const c = this.clouds.uniforms,
      k = this.sky.uniforms;
    c.top.value.set(...v.top);
    c.low.value.set(...v.low);
    c.lit.value.set(...v.lit);
    c.dim.value.set(...v.dim);
    c.cover.value = v.cover;
    c.slide.value = v.slide;
    k.sun.value.set(...v.sun);
    k.sunCol.value.set(...v.sunCol);
    k.stars.value = v.stars;
    k.moon.value = v.moon;
  }
  render(r, dt) {
    this.skyAge += dt;
    if (this.skyAge >= this.skyEvery) {
      this.skyAge = 0;
      r.setRenderTarget(this.rt);
      r.render(this.cloudScene, this.flat);
      r.setRenderTarget(null);
    }
    r.render(this.scene, this.cam);
  }
  dispose() {
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    this.clouds.dispose();
    this.rt.dispose();
    this.flagTex?.dispose();
    this.key?.dispose();
  }
  face(receipt) {
    const c = document.createElement('canvas');
    c.width = SL * 4;
    c.height = SW;
    const g = c.getContext('2d');
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(2, 1);
    t.anisotropy = 8;
    const f = { c, g, t, receipt };
    for (let i = 0; i < 4; i++) this.draw(f, i);
    return f;
  }
  draw(f, i) {
    const p = this.pays[i],
      g = f.g;
    slotCtx(g, i, f.receipt, (g) => {
      if (f.receipt) {
        g.fillStyle = '#fff';
        g.fillRect(0, 0, SW, SL);
        const r = rng(i + 2);
        for (let k = 0; k < 90; k++) {
          g.fillStyle = `rgba(20,30,110,${r() * 0.025})`;
          g.fillRect(0, r() * SL, SW, 1 + r() * 3);
        }
        g.fillStyle = INK;
        g.textAlign = 'center';
        fit(g, p.shop, `$px ${D}`, 58, 440);
        g.fillText(p.shop, 256, 118);
        g.font = `500 28px ${B}`;
        g.fillText(p.place, 256, 162);
        g.setLineDash([3, 9]);
        g.lineWidth = 3;
        g.strokeStyle = INK;
        const L = (y) => {
          g.beginPath();
          g.moveTo(36, y);
          g.lineTo(476, y);
          g.stroke();
        };
        L(204);
        g.font = `600 34px ${B}`;
        g.fillText('Payment received', 256, 268);
        fit(g, p.amt, `$px ${D}`, 132, 446);
        g.fillStyle = PINK;
        g.fillText(p.amt, 256, 400);
        g.fillStyle = INK;
        L(456);
        g.textAlign = 'left';
        [
          ['From', p.from],
          ['How', p.how],
          ['Where', p.to],
        ].forEach((a, k) => {
          const y = 520 + k * 56;
          g.font = `500 28px ${B}`;
          g.globalAlpha = 0.65;
          g.fillText(a[0], 40, y);
          g.globalAlpha = 1;
          g.font = `700 29px ${B}`;
          g.fillText(a[1], 134, y);
        });
        L(676);
        // bars from the shop's own name
        let x = 70;
        const q = p.shop + p.amt + p.from;
        for (let k = 0; x < 440; k++) {
          const w = 2 + ((q.charCodeAt(k % q.length) * (k + 3)) % 8);
          if (k % 2 == 0) g.fillRect(x, 714, w, 92);
          x += w + 2;
        }
        g.textAlign = 'center';
        g.font = `500 25px ${B}`;
        g.fillText('Example payment', 256, 850);
        g.setLineDash([12, 10]);
        g.lineWidth = 2;
        g.globalAlpha = 0.35;
        g.beginPath();
        g.moveTo(0, 1012);
        g.lineTo(SW, 1012);
        g.stroke();
        g.globalAlpha = 1;
        g.setLineDash([]);
      } else {
        g.fillStyle = BLUE;
        g.fillRect(0, 0, SW, SL);
        // customer bubble
        g.fillStyle = PINK;
        rr(g, 60, 96, 412, 208, [44, 44, 8, 44]);
        g.fillStyle = '#fff';
        g.textAlign = 'left';
        const m = p.say;
        const fs = Math.min(
          ...m.map((l) => {
            fit(g, l, `$px ${D}`, 50, 352);
            return +g.font.match(/([\d.]+)px/)[1];
          }),
        );
        g.font = `${fs}px ${D}`;
        m.forEach((l, k) => g.fillText(l, 92, 176 + k * 64));
        // reply
        g.fillStyle = '#fff';
        rr(g, 40, 346, 400, 236, [44, 44, 44, 8]);
        g.fillStyle = INK;
        g.font = `500 32px ${B}`;
        g.fillText('That’s', 74, 410);
        fit(g, p.amt, `$px ${D}`, 84, 330);
        g.fillText(p.amt, 74, 492);
        g.font = `500 32px ${B}`;
        g.fillText('Shall I send it?', 74, 546);
        g.fillStyle = PINK;
        rr(g, 252, 624, 220, 86, [43, 43, 8, 43]);
        g.fillStyle = '#fff';
        g.font = `${38}px ${D}`;
        g.fillText('Yes, send', 284, 681);
        g.fillStyle = '#fff';
        rr(g, 40, 752, 400, 128, [44, 44, 44, 8]);
        g.fillStyle = INK;
        fit(g, 'Sent to ' + p.shop, `700 $px ${B}`, 34, 336);
        g.fillText('Sent to ' + p.shop, 74, 826);
      }
    });
    f.t.needsUpdate = true;
  }
  resize(w, h, box, mob) {
    this.w = w;
    this.h = h;
    this.mob = mob;
    const c = this.cam;
    c.aspect = w / h;
    c.updateProjectionMatrix();
    this.vw = (10 * w) / h;
    this.D = 5 / Math.tan((15 * Math.PI) / 180);
    this.clouds.uniforms.a.value = w / h;
    const small = Math.min(1, Math.sqrt(150000 / (w * h)));
    this.rt.setSize(Math.max(64, Math.round(w * small)), Math.max(64, Math.round(h * small)));
    this.skyAge = 9;
    const vw = this.vw;
    if (!this.loop) return;
    if (mob) {
      box.h = Math.max(150, box.h);
      const u = 10 / h,
        bw = Math.min(0.56, box.h * u * 0.19),
        A = Math.min(w * u * 0.5 - bw - 0.06, box.h * u * 1.05),
        B = box.h * u * 0.5 - bw,
        cy = 5 - (box.y + box.h / 2) * u;
      this.hero = {
        f: (t) => [A * Math.sin(t), B * (Math.sin(2 * t) + 0.06 * Math.sin(6 * t)), 0.7 * Math.cos(t)],
        cy,
        bw,
      };
    } else {
      const A = Math.min(vw * 0.415, 8.2),
        B = 2.98;
      this.hero = {
        f: (t) => [A * Math.sin(t), B * (Math.sin(2 * t) + 0.065 * Math.sin(6 * t)), 1.25 * Math.cos(t)],
        cy: -1.3,
        bw: 0.95,
      };
    }
    this.hero.tab = arcTable(this.hero.f);
    this.rep = 2 * Math.max(1, Math.round(this.hero.tab.len / 2 / (((2 * this.hero.bw * SL) / SW) * 4)));
    if (mob) {
      this.lineLen = Math.min(6.75, vw * 0.46 * 0.75 * 7);
      this.lineHalf = ((this.lineLen / 7) * 4) / 3 / 2;
      this.lineX = vw / 2 - this.lineHalf - 0.28;
      this.lineY = -0.62;
    } else {
      this.lineLen = Math.min(vw * 0.955, 21);
      this.lineHalf = ((this.lineLen / 7) * 0.75) / 2;
      this.lineX = 0;
      this.lineY = 0.35;
    }
    this.drawFlags();
  }
  // a: receipts to flags. lift: how far the page has carried the flags up
  tick(time, dt, a, lift, ptr, speed) {
    const on = lift < 13;
    this.meshes.forEach((m) => (m.visible = on));
    this.clouds.uniforms.t.value = time;
    this.lift = lift;
    const cam = this.cam;
    this.px += (ptr.x - this.px) * Math.min(1, dt * 3);
    this.py += (ptr.y - this.py) * Math.min(1, dt * 3);
    cam.position.set(this.px * 1.1, this.py * 0.7, this.D);
    cam.lookAt(this.px * 0.15, this.py * 0.1, 0);
    cam.updateMatrixWorld();
    if (!on || !this.loop) return;
    const E = a,
      { f, tab, bw, cy } = this.hero,
      mob = this.mob,
      e = 1e-3;
    this.vel += ((0.012 + clamp(speed * 0.00002, 0, 0.1) + this.push) * (1 - a) - this.vel) * Math.min(1, dt * 2.5);
    this.push *= Math.pow(0.25, dt);
    this.off += dt * this.vel;
    for (const x of [this.fa.t, this.fb.t]) {
      x.offset.x = (this.off * this.rep) % 1;
      x.repeat.x = this.rep;
    }
    this.u.flagMix.value = S(a, 0.3, 0.86);
    const turn = 1 - S(a, 0.02, 0.5),
      { lineLen: W, lineHalf: hw, lineX: lx, lineY: ly } = this;
    this.rib.update((s, v, o) => {
      const t = tab.t(s),
        P = f(t),
        Q = f(t + e),
        R = f(t - e);
      let tx = Q[0] - R[0],
        ty = Q[1] - R[1],
        tz = Q[2] - R[2],
        l = Math.hypot(tx, ty, tz);
      tx /= l;
      ty /= l;
      tz /= l;
      let nx = -ty,
        ny = tx;
      const nl = Math.hypot(nx, ny) || 1;
      nx /= nl;
      ny /= nl;
      const bx = -tz * ny,
        by = tz * nx,
        bz = tx * ny - ty * nx;
      // two half turns, one per stroke; they spin out as the band opens
      const ph =
        Math.PI * (S(t, -0.12, 0.62) + S(t, Math.PI - 0.12, Math.PI + 0.62) + S(t, TAU - 0.12, TAU + 0.62)) * turn +
        0.16 * Math.sin(t * 2 + time * 0.5) +
        0.1 * Math.sin(t * 3 - time * 0.7);
      const c = Math.cos(ph),
        n = Math.sin(ph),
        qx = -(nx * n - bx * c),
        qy = -(ny * n - by * c),
        qz = bz * c,
        rp = 0.05 * Math.sin(t * 6 + time * 0.8) + 0.09 * (1 - v * v);
      let x = P[0] + (nx * c + bx * n) * v * bw + qx * rp,
        y = cy + P[1] + (ny * c + by * n) * v * bw + qy * rp + Math.sin(time * 0.5) * 0.05,
        z = P[2] + bz * n * v * bw + qz * rp;
      if (E > 0) {
        // the line of flags, moving in the wind
        const g = s * TAU * 7,
          wind = 0.13 * Math.sin(s * 23 - time * 1.7 + v * 0.5) + 0.05 * Math.sin(s * 61 - time * 2.6 - v);
        let X, Y;
        if (mob) {
          X = lx - v * hw + 0.05 * Math.sin(s * 14 + time);
          Y = ly + (s - 0.5) * W;
        } else {
          X = (0.5 - s) * W;
          Y = ly - v * hw + 0.2 * Math.sin(s * 7.5 - time * 0.7) + 0.03 * Math.sin(g);
        }
        const k = E * E * E * (E * (6 * E - 15) + 10);
        x = mix(x, X, k);
        y = mix(y, Y, k);
        z = mix(z, 0.4 + wind, k) + Math.sin(k * Math.PI) * 1.3;
      }
      o[0] = x;
      o[1] = y + lift;
      o[2] = z;
    }, E < 0.02);
  }
  screen(x, y, z = 0) {
    const v = this._v || (this._v = new THREE.Vector3());
    v.set(x, y, z).project(this.cam);
    return [(v.x * 0.5 + 0.5) * this.w, (-v.y * 0.5 + 0.5) * this.h];
  }
  label(k) {
    const s = (k + 0.5) / 7;
    return this.mob
      ? this.screen(-this.vw / 2, this.lineY + (0.5 - s) * this.lineLen, 0.4)
      : this.screen((s - 0.5) * this.lineLen, this.lineY - this.lineHalf - 0.42, 0.4);
  }
}
