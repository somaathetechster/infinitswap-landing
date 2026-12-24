/* eslint-disable no-undef -- browser code */
import * as THREE from 'three';
// A band swept along a closed (or opened) path. Arc-length even, normals from the grid.
export class Ribbon {
  constructor(n = 560, m = 10) {
    this.n = n;
    this.m = m;
    const g = (this.geo = new THREE.BufferGeometry());
    const V = (n + 1) * (m + 1);
    this.P = new Float32Array(V * 3);
    this.N = new Float32Array(V * 3);
    const uv = new Float32Array(V * 2);
    const idx = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const k = i * (m + 1) + j;
        uv[k * 2] = i / n;
        uv[k * 2 + 1] = j / m;
        if (i < n && j < m) {
          const a = k,
            b = k + 1,
            c = k + m + 1,
            d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  }
  // fn(i/n, v in -1..1, out)
  update(fn, closed = true) {
    const { n, m, P, N } = this,
      o = [0, 0, 0],
      w = m + 1;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        fn(i / n, (j / m) * 2 - 1, o);
        const k = (i * w + j) * 3;
        P[k] = o[0];
        P[k + 1] = o[1];
        P[k + 2] = o[2];
      }
    for (let i = 0; i <= n; i++) {
      let i0 = i - 1,
        i1 = i + 1;
      if (closed) {
        if (i0 < 0) i0 = n - 1;
        if (i1 > n) i1 = 1;
      } else {
        i0 = Math.max(0, i0);
        i1 = Math.min(n, i1);
      }
      for (let j = 0; j <= m; j++) {
        const a = (i0 * w + j) * 3,
          b = (i1 * w + j) * 3,
          c = (i * w + Math.max(0, j - 1)) * 3,
          d = (i * w + Math.min(m, j + 1)) * 3,
          k = (i * w + j) * 3;
        const ux = P[b] - P[a],
          uy = P[b + 1] - P[a + 1],
          uz = P[b + 2] - P[a + 2],
          vx = P[d] - P[c],
          vy = P[d + 1] - P[c + 1],
          vz = P[d + 2] - P[c + 2];
        let x = uy * vz - uz * vy,
          y = uz * vx - ux * vz,
          z = ux * vy - uy * vx;
        const l = Math.hypot(x, y, z) || 1;
        N[k] = x / l;
        N[k + 1] = y / l;
        N[k + 2] = z / l;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
  }
}
// arc-length table for a closed path f(t)->[x,y,z], t in 0..2pi
export function arcTable(f, N = 1200) {
  const T = new Float32Array(N + 1),
    L = new Float32Array(N + 1);
  let p = f(0),
    l = 0;
  for (let i = 1; i <= N; i++) {
    const t = (i / N) * Math.PI * 2,
      q = f(t);
    l += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    L[i] = l;
    T[i] = t;
    p = q;
  }
  const out = new Float32Array(1025);
  let k = 0;
  for (let i = 0; i <= 1024; i++) {
    const s = (i / 1024) * l;
    while (k < N - 1 && L[k + 1] < s) k++;
    const u = (s - L[k]) / (L[k + 1] - L[k] || 1);
    out[i] = T[k] + (T[k + 1] - T[k] || 0) * u;
  }
  out[0] = 0;
  out[1024] = Math.PI * 2;
  return {
    len: l,
    t: (s) => {
      const x = Math.max(0, Math.min(1, s)) * 1024,
        i = Math.min(1023, x | 0);
      return out[i] + (out[i + 1] - out[i]) * (x - i);
    },
  };
}
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x) => {
  x = clamp(x);
  return x * x * x * (x * (6 * x - 15) + 10);
};
export const mix = (a, b, t) => a + (b - a) * t;
export function rng(s) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
