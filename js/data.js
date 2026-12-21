/* Item Maker - shapes, materials, particle presets, attach points, ready-made items.
   Every shape is built only from real Roblox part shapes (Block, Ball, Cylinder, Wedge,
   CornerWedge), so what you see is exactly what gets exported. */
(function () {
  'use strict';
  const DEG = Math.PI / 180;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const qE = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * DEG, y * DEG, z * DEG));
  const qBasis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const P = (shape, pos, size, q) => ({ shape, pos: V(...pos), size: V(...size), q: q || new THREE.Quaternion() });
  const UP = qE(0, 0, 90);   // cylinder standing up (Roblox cylinders lie along X)
  const FRONT = qE(0, 90, 0); // cylinder axis pointing front/back

  // flat triangle: base centre b, tip direction u, width direction v, height h, half width hw, thickness t
  function tri(b, u, v, h, hw, t) {
    const w = u.clone().cross(v), c = b.clone().addScaledVector(u, h / 2);
    return [
      { shape: 'Wedge', pos: c.clone().addScaledVector(v, hw / 2), size: V(t, h, hw), q: qBasis(w.clone().negate(), u, v.clone().negate()) },
      { shape: 'Wedge', pos: c.clone().addScaledVector(v, -hw / 2), size: V(t, h, hw), q: qBasis(w, u, v) },
    ];
  }
  function pyr(cy, h, w, flip) {
    const out = [];
    for (let k = 0; k < 4; k++) {
      let q = qE(0, 90 * k, 0);
      const pos = V(-w / 4, 0, w / 4).applyQuaternion(q);
      if (flip) { const f = qE(180, 0, 0); q = f.clone().multiply(q); pos.applyQuaternion(f); }
      pos.y += cy;
      out.push({ shape: 'CornerWedge', pos, size: V(w / 2, h, w / 2), q });
    }
    return out;
  }
  function ringXZ(n, R, t) {
    const out = [], L = 2 * (R + t / 2) * Math.tan(Math.PI / n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 360;
      out.push(P('Cylinder', [R * Math.cos(a * DEG), 0, R * Math.sin(a * DEG)], [L, t, t], qE(0, 90 - a, 0)));
    }
    return out;
  }


  // 3x5 pixel letters, built from blocks so they export perfectly
  const FONT = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
    4: '101101111001001', 5: '111100110001110', 6: '011100110101010', 7: '111001010010010', 8: '010101010101010',
    9: '010101011001110', '!': '010010010000010', '?': '110001010000010', '-': '000000111000000', '+': '000010111010000',
  };
  const cleanText = t => String(t == null ? 'HI' : t).toUpperCase().replace(/[^A-Z0-9!?+\- ]/g, '').slice(0, 10) || 'HI';
  const textCells = t => Math.max(3, 4 * cleanText(t).length - 1);
  function textPrims(t) {
    const s = cleanText(t), W = textCells(t), c = 1 / W, out = [];
    for (let row = 0; row < 5; row++) {
      let run = -1;
      for (let x = 0; x <= W; x++) {
        const g = FONT[s[Math.floor(x / 4)]], col = x % 4;
        const on = x < W && col < 3 && !!g && g[row * 3 + col] === '1';
        if (on && run < 0) run = x;
        if (!on && run >= 0) { const len = x - run; out.push(P('Block', [0.5 - (run + len / 2) * c, (2 - row) * c, 0], [len * c, c, 1])); run = -1; }
      }
    }
    if (!out.length) out.push(P('Block', [0, 0, 0], [c, c, 1]));
    return out;
  }

  // move + turn a list of parts
  function xf(prims, q, t) {
    prims.forEach(p => { p.pos.applyQuaternion(q).add(t); p.q = q.clone().multiply(p.q); });
    return prims;
  }
  const qTo = dir => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
  function ringXY(n, R, t, cx, cy) {
    const out = [], L = 2 * (R + t / 2) * Math.tan(Math.PI / n);
    for (let i = 0; i < n; i++) { const a = (i / n) * 360; out.push(P('Cylinder', [cx + R * Math.cos(a * DEG), cy + R * Math.sin(a * DEG), 0], [L, t, t], qE(0, 0, a + 90))); }
    return out;
  }
  // stack of discs following a profile d(h), h from 0..1
  function lathe(n, y0, y1, d) {
    const out = [], hh = (y1 - y0) / n;
    for (let i = 0; i < n; i++) { const w = d((i + 0.5) / n); out.push(P('Cylinder', [0, y0 + (i + 0.5) * hh, 0], [hh, w, w], UP)); }
    return out;
  }

  // pyramid with a base that is wx wide and wz deep
  function pyr2(cy, h, wx, wz) {
    return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map((s, k) => ({
      shape: 'CornerWedge', pos: V(s[0] * wx / 4, cy, s[1] * wz / 4), size: k % 2 ? V(wz / 2, h, wx / 2) : V(wx / 2, h, wz / 2), q: qE(0, 90 * k, 0),
    }));
  }
  // stick from point a to point b (t thick, tz deep)
  function rod(a, b, t, tz) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), len = d.length();
    return P('Cylinder', A.clone().add(B).multiplyScalar(0.5).toArray(), [len, t, tz || t], new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), d.normalize()));
  }
  // curved bar: part of a circle from angle a0 to a1
  function arcXY(a0, a1, n, R, t, tz, cx, cy) {
    const out = [], step = (a1 - a0) / n, L = 2 * (R + t / 2) * Math.tan(step / 2 * DEG);
    for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * step; out.push(P('Block', [cx + R * Math.cos(a * DEG), cy + R * Math.sin(a * DEG), 0], [L, t, tz], qE(0, 0, a + 90))); }
    return out;
  }
  const NOQ = new THREE.Quaternion();

  const KINDS = {
    block: { name: 'Block', def: [1.5, 1.5, 1.5], gen: () => [P('Block', [0, 0, 0], [1, 1, 1])] },
    ball: { name: 'Ball', def: [1.5, 1.5, 1.5], gen: () => [P('Ball', [0, 0, 0], [1, 1, 1])] },
    cylinder: { name: 'Cylinder', def: [1.2, 1.6, 1.2], gen: () => [P('Cylinder', [0, 0, 0], [1, 1, 1], UP)] },
    coin: { name: 'Coin', def: [1.4, 1.4, 1], gen: () => [P('Cylinder', [0, 0, 0], [0.2, 1, 1], FRONT)] },
    wedge: { name: 'Ramp', def: [1.5, 1.5, 1.5], gen: () => [P('Wedge', [0, 0, 0], [1, 1, 1])] },
    corner: { name: 'Corner', def: [1.5, 1.5, 1.5], gen: () => [P('CornerWedge', [0, 0, 0], [1, 1, 1])] },
    pyramid: { name: 'Pyramid', def: [1.5, 1.5, 1.5], gen: () => pyr(0, 1, 1) },
    cone: {
      name: 'Cone', def: [1.3, 1.8, 1.3], gen: () => {
        const n = 14, out = [];
        for (let i = 0; i < n; i++) { const d = 1 - i / n; out.push(P('Cylinder', [0, -0.5 + (i + 0.5) / n, 0], [1 / n, d, d], UP)); }
        return out;
      }
    },
    diamond: { name: 'Gem', def: [1.2, 1.8, 1.2], gen: () => pyr(0.2, 0.6, 1).concat(pyr(-0.3, 0.4, 1, true)) },
    ring: { name: 'Ring', def: [2, 1.2, 2], gen: () => ringXZ(18, 0.42, 0.16) },
    arch: {
      name: 'Arch', def: [2, 2, 1.2], gen: () => {
        const n = 10, R = 0.42, t = 0.16, out = [], L = 2 * (R + t / 2) * Math.tan(Math.PI / (2 * n));
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n) * 180;
          out.push(P('Cylinder', [R * Math.cos(a * DEG), R * Math.sin(a * DEG) - 0.25, 0], [L, t, t], qE(0, 0, a + 90)));
        }
        return out;
      }
    },
    star: {
      name: 'Star', def: [1.8, 1.8, 1], gen: () => {
        let out = [];
        for (let i = 0; i < 5; i++) {
          const a = (90 + i * 72) * DEG, u = V(Math.cos(a), Math.sin(a), 0), v = V(-Math.sin(a), Math.cos(a), 0);
          out = out.concat(tri(V(0, 0, 0), u, v, 0.5, 0.2, 0.25));
        }
        return out;
      }
    },
    heart: {
      name: 'Heart', def: [1.8, 1.8, 1], gen: () => [
        P('Block', [0, -0.037, 0], [0.5, 0.5, 0.3], qE(0, 0, 45)),
        P('Cylinder', [-0.177, 0.14, 0], [0.3, 0.5, 0.5], FRONT),
        P('Cylinder', [0.177, 0.14, 0], [0.3, 0.5, 0.5], FRONT),
      ]
    },
    triangle: { name: 'Triangle', def: [1.5, 1.5, 0.8], gen: () => tri(V(0, -0.5, 0), V(0, 1, 0), V(1, 0, 0), 1, 0.5, 0.3) },
    cross: { name: 'Plus', def: [1.6, 1.6, 1], gen: () => [P('Block', [0, 0, 0], [1, 0.3, 0.3]), P('Block', [0, 0, 0], [0.3, 1, 0.3])] },
    arrow: {
      name: 'Arrow', def: [1.5, 2, 1], gen: () =>
        [P('Block', [0, -0.22, 0], [0.26, 0.56, 0.25])].concat(tri(V(0, 0.05, 0), V(0, 1, 0), V(1, 0, 0), 0.45, 0.4, 0.25))
    },
    bolt: {
      name: 'Lightning', def: [1.6, 2.2, 0.8], gen: () => [
        P('Block', [0.1, 0.27, 0], [0.2, 0.5, 0.25], qE(0, 0, -22)),
        P('Block', [0, 0, 0], [0.52, 0.16, 0.25], qE(0, 0, 12)),
        P('Block', [-0.1, -0.2, 0], [0.2, 0.3, 0.25], qE(0, 0, -22)),
      ].concat(tri(V(-0.155, -0.33, 0), V(-0.37, -0.93, 0).normalize(), V(0.93, -0.37, 0).normalize(), 0.2, 0.1, 0.25))
    },
    moon: {
      name: 'Moon', def: [1.8, 1.8, 0.9], gen: () => {
        const out = [], n = 17;
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1), a = (-115 + 230 * t) * DEG, d = 0.07 + 0.25 * Math.sin(Math.PI * t);
          out.push(P('Ball', [-0.36 * Math.cos(a) + 0.12, 0.38 * Math.sin(a), 0], [d, d, d]));
        }
        return out;
      }
    },
    cloud: {
      name: 'Cloud', def: [2.2, 1.6, 1.6], gen: () => [
        P('Ball', [-0.26, -0.06, 0], [0.45, 0.45, 0.45]), P('Ball', [0, 0.08, 0], [0.6, 0.6, 0.6]),
        P('Ball', [0.27, -0.05, 0], [0.42, 0.42, 0.42]), P('Ball', [0.08, -0.1, 0.14], [0.45, 0.45, 0.45]),
        P('Ball', [-0.1, -0.1, -0.14], [0.45, 0.45, 0.45]),
      ]
    },
    flower: {
      name: 'Flower', def: [1.8, 1.8, 1], gen: () => {
        const out = [P('Ball', [0, 0, 0], [0.32, 0.32, 0.3])];
        for (let i = 0; i < 6; i++) {
          const a = i * 60;
          out.push(P('Ball', [0.3 * Math.cos(a * DEG), 0.3 * Math.sin(a * DEG), 0], [0.4, 0.3, 0.16], qE(0, 0, a)));
        }
        return out;
      }
    },
    wing: {
      name: 'Wing', def: [2.6, 2.6, 0.6], gen: () => {
        const out = [];
        for (let i = 0; i < 6; i++) {
          const a = 8 + i * 17, len = 0.95 - i * 0.09, d = V(Math.cos(a * DEG), Math.sin(a * DEG), 0);
          out.push(P('Ball', [-0.45 + d.x * len / 2, -0.4 + d.y * len / 2, 0], [len, 0.2, 0.5], qE(0, 0, a)));
        }
        return out;
      }
    },
    horn: {
      name: 'Horn', def: [1.4, 1.8, 0.9], gen: () => {
        const out = [], n = 13;
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1), d = 0.5 * (1 - t) + 0.07;
          out.push(P('Ball', [-0.22 + 0.55 * t * t, -0.42 + 0.9 * t, 0], [d, d, d]));
        }
        return out;
      }
    },
    spiral: {
      name: 'Spiral', def: [1.6, 2.2, 1.6], gen: () => {
        const out = [], n = 30;
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1), a = t * 3 * 360 * DEG;
          out.push(P('Ball', [0.38 * Math.cos(a), -0.44 + 0.88 * t, 0.38 * Math.sin(a)], [0.15, 0.15, 0.15]));
        }
        return out;
      }
    },
    capsule: {
      name: 'Pill', def: [1.4, 2, 1.4], gen: () => [
        P('Cylinder', [0, 0, 0], [0.5, 0.5, 0.5], UP), P('Ball', [0, 0.25, 0], [0.5, 0.5, 0.5]), P('Ball', [0, -0.25, 0], [0.5, 0.5, 0.5]),
      ]
    },
    bone: {
      name: 'Bone', def: [1.5, 2, 1.5], gen: () => [
        P('Cylinder', [0, 0, 0], [0.72, 0.16, 0.16], UP),
        P('Ball', [-0.1, 0.38, 0], [0.24, 0.24, 0.24]), P('Ball', [0.1, 0.38, 0], [0.24, 0.24, 0.24]),
        P('Ball', [-0.1, -0.38, 0], [0.24, 0.24, 0.24]), P('Ball', [0.1, -0.38, 0], [0.24, 0.24, 0.24]),
      ]
    },
    gear: {
      name: 'Gear', def: [1.8, 1.8, 1], gen: () => {
        const out = [P('Cylinder', [0, 0, 0], [0.25, 0.74, 0.74], FRONT)];
        for (let i = 0; i < 8; i++) {
          const a = i * 45;
          out.push(P('Block', [0.41 * Math.cos(a * DEG), 0.41 * Math.sin(a * DEG), 0], [0.18, 0.17, 0.25], qE(0, 0, a)));
        }
        return out;
      }
    },
    dome: { name: 'Dome', def: [1.8, 0.9, 1.8], gen: () => lathe(10, -0.5, 0.5, h => Math.sqrt(1 - h * h)) },
    tube: {
      name: 'Tube', def: [1.6, 1.6, 1.6], gen: () => {
        const n = 16, R = 0.43, t = 0.14, out = [], L = 2 * (R + t / 2) * Math.tan(Math.PI / n);
        for (let i = 0; i < n; i++) { const a = (i / n) * 360; out.push(P('Block', [R * Math.cos(a * DEG), 0, R * Math.sin(a * DEG)], [L, 1, t], qE(0, 90 - a, 0))); }
        return out;
      }
    },
    hexagon: { name: 'Hexagon', def: [1.6, 1.2, 1.6], gen: () => [0, 60, 120].map(a => P('Block', [0, 0, 0], [0.5, 1, 0.866], qE(0, a, 0))) },
    frame: {
      name: 'Cage', def: [1.6, 1.6, 1.6], gen: () => {
        const out = [], t = 0.09, e = 0.5 - t / 2;
        [-e, e].forEach(a => [-e, e].forEach(b => { out.push(P('Block', [0, a, b], [1, t, t]), P('Block', [a, 0, b], [t, 1, t]), P('Block', [a, b, 0], [t, t, 1])); }));
        return out;
      }
    },
    stairs: {
      name: 'Stairs', def: [1.6, 1.6, 1.6], gen: () => {
        const out = [];
        for (let i = 0; i < 4; i++) out.push(P('Block', [0, -0.5 + (i + 1) / 8, -0.5 + (i + 0.5) / 4], [1, (i + 1) / 4, 0.25]));
        return out;
      }
    },
    drop: {
      name: 'Drop', def: [1.3, 1.8, 1.3], gen: () => {
        const out = [], n = 9;
        for (let i = 0; i < n; i++) { const t = i / (n - 1), d = 0.72 * Math.pow(1 - t, 1.4) + 0.05; out.push(P('Ball', [0, -0.14 + 0.6 * t, 0], [d, d, d])); }
        return out;
      }
    },
    flame: {
      name: 'Flame', def: [1.3, 2, 1.3], gen: () => {
        const out = [], n = 11;
        for (let i = 0; i < n; i++) { const t = i / (n - 1), d = 0.62 * Math.pow(1 - t, 1.15) + 0.05; out.push(P('Ball', [0.13 * Math.sin(t * 6.3) * t, -0.19 + 0.66 * t, 0], [d, d, d])); }
        return out;
      }
    },
    wave: {
      name: 'Wave', def: [2.4, 1.2, 0.8], gen: () => {
        const out = [], n = 19;
        for (let i = 0; i < n; i++) { const t = i / (n - 1); out.push(P('Ball', [-0.44 + 0.88 * t, 0.3 * Math.sin(t * 9.42), 0], [0.2, 0.2 / 0.5, 0.2 / 0.33])); }
        return out;
      }
    },
    bow: {
      name: 'Bow', def: [2, 1.2, 0.8], gen: () =>
        tri(V(0.5, 0, 0), V(-1, 0, 0), V(0, 1, 0), 0.46, 0.4, 0.4).concat(tri(V(-0.5, 0, 0), V(1, 0, 0), V(0, 1, 0), 0.46, 0.4, 0.4), [P('Ball', [0, 0, 0], [0.2, 0.34, 0.5])])
    },
    crownshape: {
      name: 'Crown', def: [1.6, 1.3, 1.6], gen: () => {
        let out = ringXZ(16, 0.4, 0.2); out.forEach(p => { p.pos.y = -0.38; p.size.y = 0.24; });
        for (let i = 0; i < 5; i++) { const a = (i * 72 + 90) * DEG; out = out.concat(xf(pyr(0.1, 0.8, 0.26), new THREE.Quaternion(), V(0.4 * Math.cos(a), 0, 0.4 * Math.sin(a)))); }
        return out;
      }
    },
    sun: {
      name: 'Sun', def: [1.8, 1.8, 0.8], gen: () => {
        let out = [P('Cylinder', [0, 0, 0], [0.3, 0.56, 0.56], FRONT)];
        for (let i = 0; i < 8; i++) { const a = i * 45 * DEG, u = V(Math.cos(a), Math.sin(a), 0), v = V(-Math.sin(a), Math.cos(a), 0); out = out.concat(tri(u.clone().multiplyScalar(0.27), u, v, 0.23, 0.09, 0.25)); }
        return out;
      }
    },
    snowflake: {
      name: 'Snowflake', def: [1.8, 1.8, 0.6], gen: () => {
        const out = [P('Ball', [0, 0, 0], [0.2, 0.2, 0.6])];
        for (let i = 0; i < 3; i++) out.push(P('Block', [0, 0, 0], [0.92, 0.08, 0.35], qE(0, 0, 90 + i * 60)));
        for (let i = 0; i < 6; i++) {
          const a = (90 + i * 60) * DEG, c = V(Math.cos(a), Math.sin(a), 0).multiplyScalar(0.3);
          out.push(P('Block', [c.x, c.y, 0], [0.24, 0.07, 0.35], qE(0, 0, 90 + i * 60 + 55)), P('Block', [c.x, c.y, 0], [0.24, 0.07, 0.35], qE(0, 0, 90 + i * 60 - 55)));
        }
        return out;
      }
    },
    note: {
      name: 'Music note', def: [1.3, 1.9, 0.7], gen: () => [
        P('Ball', [0.1, -0.36, 0], [0.4, 0.28, 0.6], qE(0, 0, -20)), P('Block', [-0.07, 0.02, 0], [0.07, 0.78, 0.25]),
        P('Block', [-0.2, 0.33, 0], [0.32, 0.13, 0.25], qE(0, 0, 28)),
      ]
    },
    leaf: { name: 'Leaf', def: [1.2, 1.9, 0.8], gen: () => [P('Ball', [0, 0.07, 0], [0.62, 0.86, 0.22]), P('Block', [0, -0.42, 0], [0.06, 0.16, 0.1]), P('Block', [0, 0.05, 0], [0.03, 0.7, 0.26])] },
    tree: {
      name: 'Tree', def: [1.5, 2.2, 1.5], gen: () =>
        [P('Cylinder', [0, -0.38, 0], [0.24, 0.2, 0.2], UP)].concat(pyr(-0.08, 0.4, 0.95), pyr(0.16, 0.36, 0.75), pyr(0.36, 0.28, 0.5))
    },
    mushroom: {
      name: 'Mushroom', def: [1.6, 1.7, 1.6], gen: () =>
        [P('Cylinder', [0, -0.25, 0], [0.5, 0.3, 0.3], UP)].concat(lathe(8, -0.02, 0.5, h => Math.sqrt(1 - h * h)))
    },
    fish: {
      name: 'Fish', def: [2, 1.2, 0.7], gen: () =>
        [P('Ball', [-0.1, 0, 0], [0.72, 0.56, 0.8])].concat(tri(V(0.5, 0, 0), V(-1, 0, 0), V(0, 1, 0), 0.36, 0.3, 0.3), tri(V(-0.12, 0.2, 0), V(0.3, 1, 0).normalize(), V(1, -0.3, 0).normalize(), 0.24, 0.16, 0.2))
    },
    butterfly: {
      name: 'Butterfly', def: [2, 1.7, 0.6], gen: () => [
        P('Cylinder', [0, 0, 0], [0.62, 0.09, 0.3], UP),
        P('Ball', [0.25, 0.17, 0], [0.5, 0.52, 0.2], qE(0, 0, -22)), P('Ball', [-0.25, 0.17, 0], [0.5, 0.52, 0.2], qE(0, 0, 22)),
        P('Ball', [0.2, -0.22, 0], [0.38, 0.38, 0.2], qE(0, 0, 15)), P('Ball', [-0.2, -0.22, 0], [0.38, 0.38, 0.2], qE(0, 0, -15)),
      ]
    },
    paw: {
      name: 'Paw', def: [1.6, 1.6, 0.6], gen: () => [
        P('Ball', [0, -0.16, 0], [0.56, 0.46, 0.7]), P('Ball', [-0.32, 0.12, 0], [0.22, 0.27, 0.6]), P('Ball', [-0.11, 0.3, 0], [0.22, 0.27, 0.6]),
        P('Ball', [0.11, 0.3, 0], [0.22, 0.27, 0.6]), P('Ball', [0.32, 0.12, 0], [0.22, 0.27, 0.6]),
      ]
    },
    shield: {
      name: 'Shield', def: [1.7, 2, 0.5], gen: () =>
        [P('Block', [0, 0.22, 0], [0.9, 0.56, 0.5])].concat(tri(V(0, -0.06, 0), V(0, -1, 0), V(1, 0, 0), 0.44, 0.45, 0.5))
    },
    blade: {
      name: 'Blade', def: [1, 2.6, 0.5], gen: () =>
        [P('Block', [0, -0.12, 0], [0.5, 0.76, 0.2])].concat(tri(V(0, 0.26, 0), V(0, 1, 0), V(1, 0, 0), 0.24, 0.25, 0.2))
    },
    key: {
      name: 'Key', def: [1.2, 2.2, 0.5], gen: () =>
        ringXY(10, 0.17, 0.09, 0, 0.3).concat([P('Block', [0, -0.18, 0], [0.09, 0.64, 0.4]), P('Block', [0.11, -0.44, 0], [0.16, 0.08, 0.4]), P('Block', [0.09, -0.3, 0], [0.12, 0.08, 0.4])])
    },
    rocket: {
      name: 'Rocket', def: [1.4, 2.4, 1.4], gen: () =>
        [P('Cylinder', [0, -0.07, 0], [0.6, 0.36, 0.36], UP)].concat(lathe(6, 0.23, 0.5, h => 0.36 * (1 - h) + 0.03),
          tri(V(0, -0.5, 0), V(0, 1, 0), V(1, 0, 0), 0.34, 0.4, 0.05), tri(V(0, -0.5, 0), V(0, 1, 0), V(0, 0, 1), 0.34, 0.4, 0.05))
    },
    mace: {
      name: 'Spiky ball', def: [1.7, 1.7, 1.7], gen: () => {
        let out = [P('Ball', [0, 0, 0], [0.56, 0.56, 0.56])];
        [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(d => { const dir = V(...d); out = out.concat(xf(pyr(0, 0.27, 0.24), qTo(dir), dir.clone().multiplyScalar(0.365))); });
        return out;
      }
    },
    egg: { name: 'Egg', def: [1.3, 1.7, 1.3], gen: () => [P('Ball', [0, -0.12, 0], [1, 0.76, 1]), P('Ball', [0, 0.08, 0], [0.82, 0.84, 0.82])] },
    barrel: { name: 'Barrel', def: [1.4, 1.7, 1.4], gen: () => lathe(9, -0.5, 0.5, h => 0.78 + 0.22 * Math.sin(Math.PI * h)) },
    donut: {
      name: 'Donut', def: [1.8, 0.65, 1.8], gen: () => {
        const n = 16, R = 0.32, t = 0.36, out = [], L = 2 * (R + t / 2) * Math.tan(Math.PI / n);
        for (let i = 0; i < n; i++) { const a = (i / n) * 360; out.push(P('Cylinder', [R * Math.cos(a * DEG), 0, R * Math.sin(a * DEG)], [L, 1, t], qE(0, 90 - a, 0))); }
        return out;
      }
    },
    spikes: {
      name: 'Spikes', def: [2.2, 1, 0.6], gen: () => {
        let out = [];
        [0.7, 1, 0.85, 0.6].forEach((hh, i) => { out = out.concat(xf(pyr2(-0.5 + hh / 2, hh, 0.25, 1), NOQ, V(-0.375 + i * 0.25, 0, 0))); });
        return out;
      }
    },
    check: { name: 'Check mark', def: [1.5, 1.5, 0.4], gen: () => [P('Block', [0.3, -0.225, 0], [0.6, 0.16, 1], qE(0, 0, 49.4)), P('Block', [-0.15, 0.01, 0], [1.1, 0.16, 1], qE(0, 0, -53.8))] },
    speech: {
      name: 'Speech bubble', def: [2, 1.5, 0.3], gen: () =>
        [P('Block', [0, 0.12, 0], [1, 0.5, 1]), P('Block', [0, 0.12, 0], [0.8, 0.7, 1])]
          .concat([[0.4, 0.37], [-0.4, 0.37], [0.4, -0.13], [-0.4, -0.13]].map(c => P('Cylinder', [c[0], c[1], 0], [1, 0.2, 0.2], FRONT)),
            tri(V(0.2, -0.22, 0), V(0.25, -1, 0).normalize(), V(1, 0.25, 0).normalize(), 0.28, 0.12, 1))
    },
    anchor: {
      name: 'Anchor', def: [1.6, 2, 0.4], gen: () =>
        ringXY(8, 0.09, 0.05, 0, 0.41).concat([P('Block', [0, -0.05, 0], [0.08, 0.8, 0.6]), P('Block', [0, 0.2, 0], [0.44, 0.07, 0.6])],
          arcXY(200, 340, 7, 0.36, 0.08, 0.6, 0, -0.08),
          tri(V(0.36, -0.24, 0), V(0.3, 1, 0).normalize(), V(1, -0.3, 0).normalize(), 0.2, 0.1, 0.6),
          tri(V(-0.36, -0.24, 0), V(-0.3, 1, 0).normalize(), V(1, 0.3, 0).normalize(), 0.2, 0.1, 0.6))
    },
    crystal: {
      name: 'Crystal', def: [1.6, 1.9, 1.4], gen: () => {
        const shard = (w, hh, tip, q, at) => xf([P('Block', [0, hh / 2, 0], [w, hh, w])].concat(pyr(hh + tip / 2, tip, w)), q, V(...at));
        return shard(0.3, 0.6, 0.3, qE(0, 20, 0), [0, -0.5, 0]).concat(shard(0.22, 0.36, 0.22, qE(0, 0, -30), [0.12, -0.5, 0.03]),
          shard(0.2, 0.3, 0.2, qE(0, 0, 32), [-0.12, -0.5, 0.05]), shard(0.16, 0.2, 0.18, qE(-32, 0, 0), [0.02, -0.5, -0.1]));
      }
    },
    ghost: {
      name: 'Ghost', def: [1.5, 1.8, 1.5], gen: () =>
        [P('Ball', [0, 0.1, 0], [0.8, 0.8, 0.8]), P('Cylinder', [0, -0.1, 0], [0.4, 0.8, 0.8], UP)].concat(
          [0, 72, 144, 216, 288].map(a => P('Ball', [0.27 * Math.cos(a * DEG), -0.32, 0.27 * Math.sin(a * DEG)], [0.32, 0.36, 0.32])),
          [P('Ball', [0.43, 0, 0], [0.26, 0.18, 0.18]), P('Ball', [-0.43, 0, 0], [0.26, 0.18, 0.18])])
    },
    cathead: {
      name: 'Cat head', def: [1.5, 1.4, 1.3], gen: () =>
        [P('Ball', [0, -0.1, 0], [1, 0.8, 0.85])].concat(xf(pyr2(0, 0.34, 0.3, 0.3), qE(0, 0, -14), V(0.3, 0.3, 0)), xf(pyr2(0, 0.34, 0.3, 0.3), qE(0, 0, 14), V(-0.3, 0.3, 0)))
    },
    spider: {
      name: 'Spider', def: [2, 1.2, 2], gen: () => {
        const out = [P('Ball', [0, 0, 0.12], [0.4, 0.34, 0.5]), P('Ball', [0, -0.02, -0.2], [0.26, 0.24, 0.26])];
        [-1, 1].forEach(s => [-0.3, -0.1, 0.1, 0.3].forEach(z => {
          out.push(rod([s * 0.1, 0, z * 0.4], [s * 0.32, 0.2, z], 0.05), rod([s * 0.32, 0.2, z], [s * 0.5, -0.3, z * 1.25], 0.05), P('Ball', [s * 0.32, 0.2, z], [0.06, 0.06, 0.06]));
        }));
        return out;
      }
    },
    batwing: {
      name: 'Bat wing', def: [2.6, 2.4, 0.4], gen: () => {
        const R = V(-0.48, -0.05, 0), ang = [38, 10, -18, -48], len = [0.85, 0.98, 0.82, 0.6];
        const dir = a => V(Math.cos(a * DEG), Math.sin(a * DEG), 0), perp = u => V(-u.y, u.x, 0);
        let out = [];
        ang.forEach((a, i) => { const u = dir(a); out = out.concat(tri(R, u, perp(u), len[i], 0.055, 0.6)); });
        for (let i = 0; i < 3; i++) {
          const u = dir((ang[i] + ang[i + 1]) / 2), hh = 0.8 * Math.min(len[i], len[i + 1]);
          out = out.concat(tri(R.clone().addScaledVector(u, hh), u.clone().negate(), perp(u), hh, hh * Math.tan(15 * DEG), 0.25));
        }
        return out;
      }
    },
    antler: {
      name: 'Antler', def: [1.4, 1.8, 0.5], gen: () => [
        rod([0, -0.5, 0], [0.15, 0, 0], 0.11, 0.7), rod([0.15, 0, 0], [0.3, 0.45, 0], 0.09, 0.6),
        rod([0.08, -0.2, 0], [-0.2, 0.1, 0], 0.08, 0.55), rod([0.18, 0.1, 0], [-0.1, 0.42, 0], 0.07, 0.5), rod([0.25, 0.3, 0], [0.5, 0.5, 0], 0.07, 0.5),
        P('Ball', [0.15, 0, 0], [0.12, 0.12, 0.7]), P('Ball', [0.3, 0.45, 0], [0.09, 0.09, 0.6]), P('Ball', [-0.2, 0.1, 0], [0.08, 0.08, 0.55]),
        P('Ball', [-0.1, 0.42, 0], [0.07, 0.07, 0.5]), P('Ball', [0.5, 0.5, 0], [0.07, 0.07, 0.5]),
      ]
    },
    planet: {
      name: 'Planet', def: [2, 2, 2], gen: () => {
        const n = 16, R = 0.39, ring = [], L = 2 * (R + 0.11) * Math.tan(Math.PI / n);
        for (let i = 0; i < n; i++) { const a = (i / n) * 360; ring.push(P('Block', [R * Math.cos(a * DEG), 0, R * Math.sin(a * DEG)], [L, 0.04, 0.22], qE(0, 90 - a, 0))); }
        return [P('Ball', [0, 0, 0], [0.52, 0.52, 0.52])].concat(xf(ring, qE(18, 0, 14), V(0, 0, 0)));
      }
    },
    hammer: { name: 'Hammer', def: [1.3, 2, 1.3], gen: () => [P('Block', [0, 0.32, 0], [1, 0.36, 0.5]), P('Cylinder', [0, -0.18, 0], [0.64, 0.17, 0.17], UP)] },
    axe: {
      name: 'Axe', def: [1.4, 2.2, 0.5], gen: () =>
        [P('Block', [0.12, 0, 0], [0.1, 1, 0.5]), P('Block', [0.02, 0.25, 0], [0.2, 0.26, 0.4])].concat(tri(V(-0.42, 0.25, 0), V(1, 0, 0), V(0, 1, 0), 0.42, 0.3, 0.36))
    },
    trident: {
      name: 'Trident', def: [1.3, 2.8, 0.35], gen: () =>
        [P('Block', [0, -0.15, 0], [0.08, 0.7, 0.5]), P('Block', [0, 0.14, 0], [0.7, 0.07, 0.5]), P('Block', [0.31, 0.25, 0], [0.08, 0.22, 0.5]),
          P('Block', [-0.31, 0.25, 0], [0.08, 0.22, 0.5]), P('Block', [0, 0.27, 0], [0.08, 0.26, 0.5])]
          .concat(tri(V(0.31, 0.36, 0), V(0, 1, 0), V(1, 0, 0), 0.12, 0.08, 0.5), tri(V(-0.31, 0.36, 0), V(0, 1, 0), V(1, 0, 0), 0.12, 0.08, 0.5), tri(V(0, 0.4, 0), V(0, 1, 0), V(1, 0, 0), 0.1, 0.08, 0.5))
    },
    trophy: {
      name: 'Trophy', def: [1.7, 1.9, 1.7], gen: () =>
        lathe(6, 0, 0.5, h => 0.38 + 0.3 * Math.sqrt(h)).concat([P('Cylinder', [0, -0.14, 0], [0.3, 0.13, 0.13], UP), P('Cylinder', [0, -0.33, 0], [0.08, 0.36, 0.36], UP), P('Cylinder', [0, -0.435, 0], [0.13, 0.55, 0.55], UP)],
          arcXY(-80, 80, 5, 0.14, 0.05, 0.1, 0.3, 0.26), arcXY(100, 260, 5, 0.14, 0.05, 0.1, -0.3, 0.26))
    },
    bottle: {
      name: 'Potion bottle', def: [1.3, 1.8, 1.3], gen: () =>
        [P('Ball', [0, -0.17, 0], [0.96, 0.66, 0.96]), P('Cylinder', [0, -0.45, 0], [0.1, 0.5, 0.5], UP), P('Cylinder', [0, 0.27, 0], [0.26, 0.3, 0.3], UP), P('Cylinder', [0, 0.43, 0], [0.07, 0.42, 0.42], UP)]
    },
    bell: {
      name: 'Bell', def: [1.5, 1.6, 1.5], gen: () =>
        lathe(8, -0.4, 0.38, h => h < 0.12 ? 1 : 0.42 + 0.42 * Math.cos(h * Math.PI / 2)).concat([P('Ball', [0, 0.38, 0], [0.42, 0.16, 0.42]), P('Cylinder', [0, 0.46, 0], [0.08, 0.14, 0.14], UP), P('Ball', [0, -0.42, 0], [0.18, 0.16, 0.18])])
    },
    umbrella: {
      name: 'Umbrella', def: [2, 2, 2], gen: () =>
        lathe(6, 0.1, 0.45, h => Math.sqrt(1 - h * h)).concat([P('Cylinder', [0, -0.1, 0], [0.75, 0.05, 0.05], UP), P('Cylinder', [0, 0.47, 0], [0.06, 0.05, 0.05], UP)],
          arcXY(180, 360, 5, 0.06, 0.05, 0.05, 0.06, -0.46))
    },
    plane: {
      name: 'Plane', def: [2, 1, 2], gen: () => [
        P('Cylinder', [0, 0, 0], [0.9, 0.4, 0.2], FRONT), P('Ball', [0, 0, -0.45], [0.2, 0.4, 0.2]), P('Block', [0, -0.03, -0.06], [1, 0.08, 0.24]),
        P('Block', [0, 0.03, 0.4], [0.4, 0.06, 0.14]), P('Block', [0, 0.3, 0.42], [0.03, 0.4, 0.12]), P('Block', [0, 0, -0.5], [0.5, 0.06, 0.02], qE(0, 0, 35)),
      ]
    },
    ufo: { name: 'UFO', def: [2, 0.9, 2], gen: () => lathe(5, -0.5, -0.05, h => 0.55 + 0.45 * Math.sin(Math.PI * h)).concat([P('Ball', [0, -0.02, 0], [0.5, 1.04, 0.5])]) },
    mustache: {
      name: 'Mustache', def: [2, 0.8, 0.4], gen: () => {
        const out = [];
        [-1, 1].forEach(s => { for (let i = 0; i < 10; i++) { const t = i / 9, d = 0.3 * (1 - t) + 0.1; out.push(P('Ball', [s * (0.06 + 0.37 * t), 0.02 - 0.2 * Math.sin(Math.PI * t * 0.85) + 0.24 * t * t * t, 0], [0.16, d, 1])); } });
        return out;
      }
    },
    hourglass: { name: 'Hourglass', def: [1.2, 1.8, 1.2], gen: () => lathe(10, -0.42, 0.42, h => 0.12 + 0.76 * Math.abs(2 * h - 1)).concat([P('Cylinder', [0, 0.46, 0], [0.08, 1, 1], UP), P('Cylinder', [0, -0.46, 0], [0.08, 1, 1], UP)]) },
    snowman: { name: 'Snowman', def: [1.4, 2, 1.4], gen: () => [P('Ball', [0, -0.27, 0], [0.7, 0.46, 0.7]), P('Ball', [0, 0.07, 0], [0.52, 0.34, 0.52]), P('Ball', [0, 0.33, 0], [0.38, 0.26, 0.38])] },
    lollipop: { name: 'Lollipop', def: [1.2, 2.2, 0.5], gen: () => [P('Cylinder', [0, 0.22, 0], [1, 0.56, 1], FRONT), P('Block', [0, -0.28, 0], [0.1, 0.44, 0.3])] },
    candy: {
      name: 'Candy', def: [2, 1, 0.8], gen: () =>
        tri(V(0.5, 0, 0), V(-1, 0, 0), V(0, 1, 0), 0.32, 0.36, 0.5).concat(tri(V(-0.5, 0, 0), V(1, 0, 0), V(0, 1, 0), 0.32, 0.36, 0.5), [P('Ball', [0, 0, 0], [0.5, 0.9, 1])])
    },
    cupcake: {
      name: 'Cupcake', def: [1.4, 1.6, 1.4], gen: () =>
        lathe(5, -0.5, -0.05, h => 0.62 + 0.26 * h).concat(lathe(6, -0.05, 0.38, h => 0.98 * Math.sqrt(1 - h * h * 0.9)), [P('Ball', [0, 0.42, 0], [0.22, 0.19, 0.22])])
    },
    carrot: {
      name: 'Carrot', def: [0.8, 2, 0.8], gen: () =>
        lathe(8, -0.5, 0.3, h => 0.1 + 0.75 * h).concat([P('Ball', [-0.14, 0.4, 0], [0.24, 0.22, 0.24]), P('Ball', [0.14, 0.4, 0], [0.24, 0.22, 0.24]), P('Ball', [0, 0.43, 0.1], [0.24, 0.14, 0.24])])
    },
    ladder: {
      name: 'Ladder', def: [1.2, 2.2, 0.3], gen: () =>
        [P('Block', [0.4, 0, 0], [0.14, 1, 1]), P('Block', [-0.4, 0, 0], [0.14, 1, 1])].concat([-0.36, -0.12, 0.12, 0.36].map(y => P('Block', [0, y, 0], [0.7, 0.07, 0.8])))
    },
    table: {
      name: 'Table', def: [2, 1.2, 1.4], gen: () =>
        [P('Block', [0, 0.42, 0], [1, 0.16, 1])].concat([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(s => P('Block', [0.42 * s[0], -0.08, 0.4 * s[1]], [0.1, 0.84, 0.14])))
    },
    gift: {
      name: 'Gift', def: [1.4, 1.5, 1.4], gen: () => [P('Block', [0, -0.14, 0], [0.86, 0.72, 0.86]), P('Block', [0, 0.2, 0], [1, 0.18, 1]),
        P('Ball', [0.15, 0.38, 0], [0.3, 0.2, 0.18], qE(0, 0, 25)), P('Ball', [-0.15, 0.38, 0], [0.3, 0.2, 0.18], qE(0, 0, -25)), P('Ball', [0, 0.34, 0], [0.13, 0.13, 0.16])]
    },
    candycane: {
      name: 'Candy cane', def: [1.6, 2.2, 1.6], gen: () => {
        const n = 9, R = 0.19, t = 0.13, L = 2 * (R + t / 2) * Math.tan(Math.PI / (2 * n)), out = [P('Cylinder', [0.19, -0.13, 0], [0.74, t, t], UP), P('Ball', [0.19, -0.49, 0], [t, 0.02, t]), P('Ball', [-0.19, 0.24, 0], [t, t, t])];
        for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 180; out.push(P('Cylinder', [R * Math.cos(a * DEG), 0.24 + R * Math.sin(a * DEG), 0], [L, t, t], qE(0, 0, a + 90))); }
        return out;
      }
    },
    bauble: { name: 'Bauble', def: [1.3, 1.5, 1.3], gen: () => [P('Ball', [0, -0.08, 0], [0.96, 0.84, 0.96]), P('Cylinder', [0, 0.37, 0], [0.12, 0.26, 0.26], UP)].concat(ringXY(8, 0.05, 0.03, 0, 0.45)) },
    smile: {
      name: 'Smile', def: [1.6, 1.6, 0.4], gen: () =>
        [P('Ball', [0.2, 0.22, 0], [0.17, 0.26, 1]), P('Ball', [-0.2, 0.22, 0], [0.17, 0.26, 1])].concat(arcXY(205, 335, 8, 0.4, 0.1, 1, 0, 0.06))
    },
    pumpkin: {
      name: 'Pumpkin', def: [1.7, 1.5, 1.7], gen: () =>
        [0, 60, 120, 180, 240, 300].map(a => P('Ball', [0.24 * Math.cos(a * DEG), -0.08, 0.24 * Math.sin(a * DEG)], [0.5, 0.8, 0.5])).concat([P('Cylinder', [0.02, 0.38, 0], [0.24, 0.13, 0.13], qE(0, 0, 78))])
    },
    house: {
      name: 'House', def: [1.6, 1.7, 1.5], gen: () =>
        [P('Block', [0, -0.2, 0], [0.8, 0.6, 0.84]), P('Block', [0.26, 0.32, 0.1], [0.13, 0.34, 0.15])].concat(tri(V(0, 0.1, 0), V(0, 1, 0), V(1, 0, 0), 0.4, 0.5, 1))
    },
    car: {
      name: 'Car', def: [1.3, 1, 2.2], gen: () =>
        [P('Block', [0, -0.08, 0], [0.86, 0.4, 1]), P('Block', [0, 0.28, 0.06], [0.72, 0.4, 0.5])].concat([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(s => P('Cylinder', [0.42 * s[0], -0.33, 0.29 * s[1]], [0.14, 0.34, 0.2])))
    },
    text: { name: 'Letters', def: [1.4, 1.4, 0.25], gen: o => textPrims(o && o.text) },
  };
  const KIND_ORDER = Object.keys(KINDS);
  const KIND_GROUPS = [
    { name: '🧱 Building blocks', kinds: ['block', 'ball', 'cylinder', 'coin', 'wedge', 'corner', 'pyramid', 'cone', 'dome', 'egg', 'tube', 'barrel', 'hexagon', 'ring', 'donut', 'arch', 'triangle', 'capsule', 'cross', 'frame', 'stairs', 'spikes', 'ladder', 'table'] },
    { name: '⭐ Signs and symbols', kinds: ['star', 'heart', 'diamond', 'arrow', 'bolt', 'moon', 'sun', 'snowflake', 'drop', 'note', 'check', 'speech', 'anchor', 'smile', 'text'] },
    { name: '🌿 Nature and animals', kinds: ['cloud', 'flower', 'leaf', 'tree', 'mushroom', 'flame', 'wave', 'crystal', 'fish', 'butterfly', 'spider', 'cathead', 'paw', 'wing', 'batwing', 'horn', 'antler', 'bone'] },
    { name: '⚔️ Tools and weapons', kinds: ['blade', 'shield', 'hammer', 'axe', 'trident', 'mace', 'key', 'gear'] },
    { name: '⛄ Winter and parties', kinds: ['gift', 'candycane', 'bauble', 'snowman', 'pumpkin', 'candy', 'lollipop', 'cupcake'] },
    { name: '🎉 Fun stuff', kinds: ['crownshape', 'bow', 'mustache', 'ghost', 'rocket', 'plane', 'ufo', 'planet', 'trophy', 'bottle', 'bell', 'umbrella', 'hourglass', 'spiral', 'carrot', 'house', 'car'] },
  ];


  // Turn a shape + its size into final Roblox-style parts (position, rotation, size each)
  function bake(obj) {
    const S = V(...obj.scale);
    return KINDS[obj.kind].gen(obj).map(p => {
      let { shape } = p; const pos = p.pos.clone(), q = p.q.clone(), size = p.size.clone();
      if (obj.flip) {
        pos.x = -pos.x; q.set(q.x, -q.y, -q.z, q.w);
        if (shape === 'CornerWedge') { q.multiply(qE(0, 90, 0)); size.set(size.z, size.y, size.x); }
      }
      const ax = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)].map(a => a.applyQuaternion(q).multiply(S));
      const ns = V(size.x * ax[0].length(), size.y * ax[1].length(), size.z * ax[2].length());
      const x = ax[0].clone().normalize();
      const y = ax[1].clone().addScaledVector(x, -ax[1].dot(x)).normalize();
      const z = x.clone().cross(y);
      return { shape, pos: pos.multiply(S), size: ns, q: qBasis(x, y, z) };
    });
  }

  function convex(verts, faces) {
    const pos = [], c = V(0, 0, 0);
    verts.forEach(v => c.add(V(...v))); c.multiplyScalar(1 / verts.length);
    faces.forEach(f => {
      const pts = f.map(i => V(...verts[i]));
      const n = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0]));
      const fc = V(0, 0, 0); pts.forEach(p => fc.add(p)); fc.multiplyScalar(1 / pts.length);
      if (n.dot(fc.sub(c)) < 0) pts.reverse();
      for (let i = 1; i < pts.length - 1; i++) [pts[0], pts[i], pts[i + 1]].forEach(p => pos.push(p.x, p.y, p.z));
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }
  const GEO = {
    Block: new THREE.BoxGeometry(1, 1, 1),
    Ball: new THREE.SphereGeometry(0.5, 28, 18),
    Cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 28).rotateZ(Math.PI / 2),
    Wedge: convex([[-.5, -.5, -.5], [.5, -.5, -.5], [-.5, -.5, .5], [.5, -.5, .5], [-.5, .5, .5], [.5, .5, .5]],
      [[0, 1, 3, 2], [2, 3, 5, 4], [0, 1, 5, 4], [0, 2, 4], [1, 3, 5]]),
    CornerWedge: convex([[-.5, -.5, -.5], [.5, -.5, -.5], [-.5, -.5, .5], [.5, -.5, .5], [.5, .5, -.5]],
      [[0, 1, 3, 2], [1, 3, 4], [0, 1, 4], [0, 2, 4], [2, 3, 4]]),
  };

  const MATS = {
    Plastic: { label: 'Plastic', id: 256, r: 0.55, m: 0 },
    SmoothPlastic: { label: 'Smooth', id: 272, r: 0.28, m: 0 },
    Neon: { label: 'Neon glow', id: 288, neon: true },
    Metal: { label: 'Metal', id: 1088, r: 0.32, m: 0.9 },
    Foil: { label: 'Shiny foil', id: 1072, r: 0.12, m: 1 },
    Glass: { label: 'Glass', id: 1568, r: 0.05, m: 0.1, glass: true },
    Ice: { label: 'Ice', id: 1536, r: 0.12, m: 0.2 },
    Wood: { label: 'Wood', id: 512, r: 0.85, m: 0 },
    Fabric: { label: 'Fabric', id: 1312, r: 1, m: 0 },
    Marble: { label: 'Marble', id: 784, r: 0.2, m: 0.05 },
    Sand: { label: 'Sand', id: 1296, r: 1, m: 0 },
    DiamondPlate: { label: 'Steel plate', id: 1056, r: 0.45, m: 0.75 },
    ForceField: { label: 'Force field', id: 1584, ff: true },
  };

  // tex: sparkle | fire | smoke  (these exist inside Roblox, so they always load)
  const PRESETS = {
    sparkle: { label: 'Sparkles', tex: 'sparkle', c1: '#fff3a0', c2: '#ffffff', rate: 18, life: [0.8, 1.4], speed: [1, 3], size: [0.55, 0], spread: 180, acc: 0, glow: 1 },
    fire: { label: 'Fire', tex: 'fire', c1: '#ffb02e', c2: '#ff2a00', rate: 45, life: [0.5, 0.9], speed: [3, 5], size: [1.1, 0.15], spread: 14, acc: 2, glow: 0.9 },
    smoke: { label: 'Smoke', tex: 'smoke', c1: '#c9c9c9', c2: '#777777', rate: 12, life: [1.6, 2.4], speed: [1, 2], size: [0.6, 2], spread: 18, acc: 0.5, glow: 0 },
    magic: { label: 'Magic dust', tex: 'sparkle', c1: '#d78bff', c2: '#5ef2ff', rate: 26, life: [1, 1.8], speed: [0.5, 1.5], size: [0.45, 0], spread: 180, acc: -2.5, glow: 1 },
    rainbow: { label: 'Rainbow', tex: 'sparkle', c1: '#ff4d4d', c2: '#4d79ff', rainbow: true, rate: 30, life: [1, 1.6], speed: [1.5, 3], size: [0.5, 0.1], spread: 180, acc: 0, glow: 1 },
    snow: { label: 'Snow', tex: 'smoke', c1: '#ffffff', c2: '#e6f4ff', rate: 22, life: [1.8, 2.6], speed: [0.3, 1], size: [0.14, 0.14], spread: 180, acc: -1.5, glow: 0.3 },
    bubbles: { label: 'Bubbles', tex: 'smoke', c1: '#9be8ff', c2: '#ffffff', rate: 10, life: [1.5, 2.5], speed: [0.8, 1.6], size: [0.2, 0.35], spread: 40, acc: 1, glow: 0.4 },
    embers: { label: 'Embers', tex: 'sparkle', c1: '#ffd257', c2: '#ff4b1f', rate: 22, life: [1, 2], speed: [1.5, 3], size: [0.22, 0], spread: 30, acc: 1.5, glow: 1 },
    fireflies: { label: 'Fireflies', tex: 'smoke', c1: '#d8ff5c', c2: '#7dff3a', rate: 7, life: [2, 3.5], speed: [0.3, 0.9], size: [0.14, 0.1], spread: 180, acc: 0.2, glow: 1 },
    fountain: { label: 'Fountain', tex: 'smoke', c1: '#6fd3ff', c2: '#ffffff', rate: 55, life: [0.9, 1.3], speed: [5, 7], size: [0.22, 0.12], spread: 12, acc: -12, glow: 0.6 },
    confetti: { label: 'Confetti', tex: 'sparkle', c1: '#ff4d4d', c2: '#4d79ff', rainbow: true, rate: 35, life: [1.6, 2.4], speed: [2.5, 4.5], size: [0.32, 0.26], spread: 55, acc: -6, glow: 0.6 },
    aura: { label: 'Aura', tex: 'smoke', c1: '#b28cff', c2: '#5ef2ff', rate: 9, life: [1.4, 2], speed: [0.2, 0.6], size: [1.2, 2.2], spread: 180, acc: 0.4, glow: 1 },
    bluefire: { label: 'Blue fire', tex: 'fire', c1: '#7fe3ff', c2: '#2a4bff', rate: 45, life: [0.5, 0.9], speed: [3, 5], size: [1.1, 0.15], spread: 14, acc: 2, glow: 0.9 },
    darkfire: { label: 'Shadow fire', tex: 'fire', c1: '#c04dff', c2: '#30104f', rate: 45, life: [0.6, 1], speed: [2.5, 4.5], size: [1.2, 0.2], spread: 16, acc: 2, glow: 0.7 },
    poison: { label: 'Slime bubbles', tex: 'smoke', c1: '#a6ff3a', c2: '#2fb84a', rate: 12, life: [1.2, 2], speed: [0.6, 1.4], size: [0.16, 0.42], spread: 35, acc: 0.8, glow: 0.5 },
    mist: { label: 'Mist', tex: 'smoke', c1: '#ffffff', c2: '#cfe6ff', rate: 8, life: [2.4, 3.4], speed: [0.2, 0.7], size: [1.2, 2.6], spread: 180, acc: -0.3, glow: 0 },
    lava: { label: 'Lava drips', tex: 'smoke', c1: '#ffd257', c2: '#ff3a0a', rate: 14, life: [0.8, 1.2], speed: [0, 0.4], size: [0.26, 0.1], spread: 180, acc: -9, glow: 1 },
    rain: { label: 'Rain', tex: 'smoke', c1: '#7fb8ff', c2: '#cfe6ff', rate: 40, life: [0.5, 0.8], speed: [0, 0.5], size: [0.18, 0.12], spread: 180, acc: -25, glow: 0.2 },
    galaxy: { label: 'Galaxy', tex: 'sparkle', c1: '#8b5cf6', c2: '#33c3ff', rate: 24, life: [1.5, 2.5], speed: [0.3, 1], size: [0.35, 0], spread: 180, acc: 0, glow: 1 },
    petals: { label: 'Petals', tex: 'smoke', c1: '#ff8fb8', c2: '#ffd1e3', rate: 10, life: [2, 3], speed: [0.3, 1], size: [0.22, 0.18], spread: 180, acc: -1.5, glow: 0 },
    gold: { label: 'Gold dust', tex: 'sparkle', c1: '#ffd257', c2: '#fff3a0', rate: 28, life: [0.8, 1.4], speed: [0.5, 1.5], size: [0.3, 0], spread: 180, acc: -2, glow: 1 },
    electric: { label: 'Electric', tex: 'sparkle', c1: '#8ff6ff', c2: '#3b6bff', rate: 50, life: [0.15, 0.35], speed: [3, 7], size: [0.4, 0], spread: 180, acc: 0, glow: 1 },
  };
  const TEX_URL = {
    sparkle: 'rbxasset://textures/particles/sparkles_main.dds',
    fire: 'rbxasset://textures/particles/fire_main.dds',
    smoke: 'rbxasset://textures/particles/smoke_main.dds',
  };

  // Where the item goes on the avatar. pos = the real Roblox attachment point on the dummy.
  const ATTACH = {
    hat: { label: '🎩 Head', att: 'HatAttachment', pos: [0, 5.1, 0], cam: [3, 1.5, -6.5], spawn: [0, 0.6, 0] },
    face: { label: '😎 Face', att: 'FaceFrontAttachment', pos: [0, 4.5, -0.6], cam: [2, 0.6, -5.5], spawn: [0, 0, -0.3] },
    neck: { label: '📿 Neck', att: 'NeckAttachment', pos: [0, 4, 0], cam: [2.5, 1, -6.5], spawn: [0, 0, -0.7] },
    rshoulder: { label: '🦜 Shoulder', att: 'RightShoulderAttachment', pos: [1.5, 4, 0], cam: [4, 1.5, -6], spawn: [0, 0.6, 0] },
    back: { label: '🎒 Back', att: 'BodyBackAttachment', pos: [0, 3, 0.5], cam: [4, 2, 7], spawn: [0, 0, 0.6] },
    front: { label: '👕 Chest', att: 'BodyFrontAttachment', pos: [0, 3, -0.5], cam: [2.5, 1, -6.5], spawn: [0, 0, -0.4] },
    waist: { label: '👖 Waist', att: 'WaistCenterAttachment', pos: [0, 2, 0], cam: [3, 1.5, -7], spawn: [0, 0, -0.8] },
    tail: { label: '🦊 Tail', att: 'WaistBackAttachment', pos: [0, 2, 0.5], cam: [5, 2, 6], spawn: [0, 0, 0.6] },
    hand: { label: '✋ In hand', att: null, pos: [1.5, 3.5, -1.5], cam: [5.5, 2, -6], spawn: [0, 0.8, 0], tool: true },
    prop: { label: '🧸 Just a prop', att: null, pos: [0, 2, 0], cam: [4, 2.5, -7], spawn: [0, 0, 0], prop: true },
  };

  // Ready-made items. Positions are measured from the attach point.
  const T = (kind, pos, scale, color, x) => Object.assign({ kind, pos, scale, color }, x || {});
  const TEMPLATES = [
    {
      id: 'crown', name: 'Crown', at: 'hat', make: () => {
        const o = [T('ring', [0, 0.12, 0], [1.5, 2.2, 1.5], '#ffc61a', { mat: 'Foil', name: 'Band' })];
        for (let i = 0; i < 6; i++) {
          const a = i * 60 * DEG, x = 0.63 * Math.cos(a), z = 0.63 * Math.sin(a);
          o.push(T('cone', [x, 0.55, z], [0.3, 0.6, 0.3], '#ffc61a', { mat: 'Foil', name: 'Spike' }));
          o.push(T('ball', [x, 0.9, z], [0.17, 0.17, 0.17], i % 2 ? '#ff3355' : '#33c3ff', { mat: 'Neon', name: 'Jewel' }));
        }
        return o;
      }
    },
    {
      id: 'halo', name: 'Angel halo', at: 'hat', make: () => [
        T('ring', [0, 0.65, 0], [1.7, 0.9, 1.7], '#ffe45c', { mat: 'Neon', name: 'Halo', fx: { bob: true, bobAmp: 0.08, bobSpeed: 0.5, glow: true, glowColor: '#ffe45c', parts: true, pPreset: 'sparkle', pAmount: 0.5 } }),
      ]
    },
    {
      id: 'wizard', name: 'Wizard hat', at: 'hat', make: () => [
        T('cylinder', [0, 0.06, 0], [2.5, 0.12, 2.5], '#5b2bd9', { mat: 'Fabric', name: 'Brim' }),
        T('cone', [0, 1.05, 0], [1.35, 1.9, 1.35], '#5b2bd9', { mat: 'Fabric', name: 'Hat', fx: { parts: true, pPreset: 'magic', pAmount: 0.6 } }),
        T('cylinder', [0, 0.24, 0], [1.4, 0.2, 1.4], '#ffc61a', { mat: 'Foil', name: 'Band' }),
        T('star', [0, 0.85, -0.52], [0.5, 0.5, 0.18], '#ffe45c', { mat: 'Neon', name: 'Star', rot: [-17, 0, 0] }),
      ]
    },
    {
      id: 'tophat', name: 'Top hat', at: 'hat', make: () => [
        T('cylinder', [0, 0.06, 0], [2.1, 0.12, 2.1], '#22232b', { name: 'Brim' }),
        T('cylinder', [0, 0.75, 0], [1.35, 1.3, 1.35], '#22232b', { name: 'Hat' }),
        T('cylinder', [0, 0.28, 0], [1.4, 0.26, 1.4], '#e63946', { mat: 'Fabric', name: 'Ribbon' }),
      ]
    },
    {
      id: 'propeller', name: 'Propeller cap', at: 'hat', make: () => [
        T('ball', [0, -0.12, 0], [1.4, 0.9, 1.4], '#ff4d4d', { name: 'Cap' }),
        T('cylinder', [0, 0.42, 0], [0.1, 0.4, 0.1], '#ffd23f', { name: 'Stick' }),
        T('block', [0, 0.62, 0], [1.5, 0.05, 0.22], '#33c3ff', { name: 'Propeller', fx: { spin: true, spinAxis: 'y', spinSpeed: 540 } }),
        T('ball', [0, 0.64, 0], [0.18, 0.18, 0.18], '#ffd23f', { name: 'Knob' }),
      ]
    },
    {
      id: 'catears', name: 'Cat ears', at: 'hat', make: () => [
        T('triangle', [0.38, 0.22, 0], [0.55, 0.65, 0.5], '#3a3a44', { name: 'Right ear', rot: [0, 0, -14] }),
        T('triangle', [0.38, 0.19, -0.06], [0.33, 0.42, 0.3], '#ff8fb8', { name: 'Right inside', rot: [0, 0, -14] }),
        T('triangle', [-0.38, 0.22, 0], [0.55, 0.65, 0.5], '#3a3a44', { name: 'Left ear', rot: [0, 0, 14] }),
        T('triangle', [-0.38, 0.19, -0.06], [0.33, 0.42, 0.3], '#ff8fb8', { name: 'Left inside', rot: [0, 0, 14] }),
      ]
    },
    {
      id: 'horns', name: 'Dragon horns', at: 'hat', make: () => [
        T('horn', [0.42, 0.25, 0], [0.75, 1, 0.5], '#d7263d', { name: 'Right horn' }),
        T('horn', [-0.42, 0.25, 0], [0.75, 1, 0.5], '#d7263d', { name: 'Left horn', flip: true }),
      ]
    },
    {
      id: 'headphones', name: 'Headphones', at: 'hat', make: () => [
        T('arch', [0, -0.13, 0], [1.75, 1.75, 1.1], '#22232b', { name: 'Band' }),
        T('cylinder', [0.74, -0.62, 0], [0.7, 0.26, 0.7], '#22232b', { name: 'Right cup', rot: [0, 0, 90] }),
        T('cylinder', [-0.74, -0.62, 0], [0.7, 0.26, 0.7], '#22232b', { name: 'Left cup', rot: [0, 0, 90] }),
        T('cylinder', [0.88, -0.62, 0], [0.4, 0.05, 0.4], '#00e5ff', { mat: 'Neon', name: 'Right light', rot: [0, 0, 90], fx: { rainbow: true } }),
        T('cylinder', [-0.88, -0.62, 0], [0.4, 0.05, 0.4], '#00e5ff', { mat: 'Neon', name: 'Left light', rot: [0, 0, 90], fx: { rainbow: true } }),
      ]
    },
    {
      id: 'glasses', name: 'Cool glasses', at: 'face', make: () => [
        T('coin', [0.27, 0.12, -0.03], [0.46, 0.4, 0.3], '#111118', { mat: 'SmoothPlastic', name: 'Right lens' }),
        T('coin', [-0.27, 0.12, -0.03], [0.46, 0.4, 0.3], '#111118', { mat: 'SmoothPlastic', name: 'Left lens' }),
        T('block', [0, 0.16, -0.03], [0.14, 0.05, 0.05], '#111118', { name: 'Bridge' }),
        T('block', [0.56, 0.16, 0.3], [0.04, 0.05, 0.7], '#111118', { name: 'Right arm' }),
        T('block', [-0.56, 0.16, 0.3], [0.04, 0.05, 0.7], '#111118', { name: 'Left arm' }),
      ]
    },
    {
      id: 'pet', name: 'Shoulder gem', at: 'rshoulder', make: () => [
        T('diamond', [0.2, 1.1, 0], [0.5, 0.85, 0.5], '#3df5ff', { mat: 'Neon', name: 'Gem', fx: { spin: true, spinSpeed: 120, bob: true, bobAmp: 0.15, glow: true, glowColor: '#3df5ff', parts: true, pPreset: 'sparkle', pColor: '#aefbff', pAmount: 0.6 } }),
      ]
    },
    {
      id: 'wings', name: 'Angel wings', at: 'back', make: () => [
        T('wing', [1.35, 0.9, 0.3], [2.6, 2.6, 0.5], '#ffffff', { name: 'Right wing', rot: [0, -15, 0] }),
        T('wing', [-1.35, 0.9, 0.3], [2.6, 2.6, 0.5], '#ffffff', { name: 'Left wing', rot: [0, 15, 0], flip: true }),
      ]
    },
    {
      id: 'jetpack', name: 'Jetpack', at: 'back', make: () => [
        T('capsule', [0.4, 0.1, 0.42], [0.7, 1.6, 0.7], '#c9ced6', { mat: 'Metal', name: 'Right tank' }),
        T('capsule', [-0.4, 0.1, 0.42], [0.7, 1.6, 0.7], '#c9ced6', { mat: 'Metal', name: 'Left tank' }),
        T('block', [0, 0.2, 0.3], [0.6, 0.8, 0.3], '#e63946', { name: 'Middle' }),
        T('cylinder', [0.4, -0.85, 0.42], [0.5, 0.3, 0.5], '#444a57', { mat: 'Metal', name: 'Right jet', rot: [180, 0, 0], fx: { parts: true, pPreset: 'fire', glow: true, glowColor: '#ff8a1e' } }),
        T('cylinder', [-0.4, -0.85, 0.42], [0.5, 0.3, 0.5], '#444a57', { mat: 'Metal', name: 'Left jet', rot: [180, 0, 0], fx: { parts: true, pPreset: 'fire' } }),
      ]
    },
    {
      id: 'tail', name: 'Fox tail', at: 'tail', make: () => [
        T('horn', [0, 0.55, 0.75], [1.5, 1.7, 0.6], '#ff8a1e', { name: 'Tail', rot: [0, -90, 0], mat: 'Fabric' }),
      ]
    },
    {
      id: 'starorbit', name: 'Star orbit', at: 'hat', make: () => [0, 120, 240].map((a, i) =>
        T('star', [1.5 * Math.cos(a * DEG), 0.1, 1.5 * Math.sin(a * DEG)], [0.5, 0.5, 0.18], ['#ffe45c', '#3df5ff', '#ff4f8b'][i], { mat: 'Neon', name: 'Star ' + (i + 1), rot: [0, 90 - a, 0],
          fx: { orbit: true, orbitSpeed: 0.3, spin: true, spinAxis: 'z', spinSpeed: 150, trail: true, trailColor: ['#ffe45c', '#3df5ff', '#ff4f8b'][i], trailLife: 0.7 } }))
    },
    {
      id: 'bowhat', name: 'Big bow', at: 'hat', make: () => [
        T('bow', [0, 0.32, 0], [1.9, 1, 0.5], '#ff4f8b', { mat: 'Fabric', name: 'Bow', rot: [-12, 0, 0] }),
      ]
    },
    {
      id: 'mushhat', name: 'Mushroom hat', at: 'hat', make: () => [
        T('dome', [0, 0.38, 0], [2.3, 1, 2.3], '#e63946', { name: 'Cap' }),
        T('cylinder', [0, -0.08, 0], [1.3, 0.2, 1.3], '#fff3dc', { name: 'Under' }),
        T('ball', [0.55, 0.55, -0.6], [0.4, 0.3, 0.4], '#ffffff', { name: 'Spot' }), T('ball', [-0.6, 0.5, -0.45], [0.34, 0.26, 0.34], '#ffffff', { name: 'Spot' }),
        T('ball', [0, 0.82, 0], [0.45, 0.2, 0.45], '#ffffff', { name: 'Spot' }), T('ball', [0.1, 0.55, 0.8], [0.4, 0.3, 0.4], '#ffffff', { name: 'Spot' }),
      ]
    },
    {
      id: 'butterflywings', name: 'Butterfly wings', at: 'back', make: () => [
        T('ball', [1.05, 0.75, 0.2], [1.9, 2, 0.12], '#8b5cf6', { name: 'Right top wing', rot: [0, 0, -25], mat: 'Foil', alpha: 0.2, fx: { swing: true, swingAxis: 'y', swingAngle: 22, swingSpeed: 1.2 } }),
        T('ball', [0.8, -0.55, 0.2], [1.3, 1.3, 0.12], '#ff4f8b', { name: 'Right low wing', rot: [0, 0, 20], mat: 'Foil', alpha: 0.2, fx: { swing: true, swingAxis: 'y', swingAngle: 22, swingSpeed: 1.2 } }),
        T('ball', [-1.05, 0.75, 0.2], [1.9, 2, 0.12], '#8b5cf6', { name: 'Left top wing', rot: [0, 0, 25], mat: 'Foil', alpha: 0.2, fx: { swing: true, swingAxis: 'y', swingAngle: -22, swingSpeed: 1.2 } }),
        T('ball', [-0.8, -0.55, 0.2], [1.3, 1.3, 0.12], '#ff4f8b', { name: 'Left low wing', rot: [0, 0, -20], mat: 'Foil', alpha: 0.2, fx: { swing: true, swingAxis: 'y', swingAngle: -22, swingSpeed: 1.2 } }),
      ]
    },
    {
      id: 'mace', name: 'Spiky mace', at: 'hand', make: () => [
        T('cylinder', [0, 0.5, 0], [0.2, 2, 0.2], '#6b4226', { mat: 'Wood', name: 'Stick' }),
        T('mace', [0, 1.85, 0], [1.3, 1.3, 1.3], '#8f98a8', { mat: 'Metal', name: 'Spiky ball' }),
        T('ball', [0, -0.55, 0], [0.3, 0.3, 0.3], '#8f98a8', { mat: 'Metal', name: 'End' }),
      ]
    },
    {
      id: 'firesword', name: 'Fire blade', at: 'hand', make: () => [
        T('cylinder', [0, 0, 0], [0.22, 0.9, 0.22], '#22232b', { name: 'Grip' }),
        T('block', [0, 0.52, 0], [1, 0.16, 0.3], '#ffc61a', { mat: 'Foil', name: 'Guard' }),
        T('blade', [0, 2.1, 0], [0.8, 3, 0.4], '#ff8a1e', { mat: 'Neon', name: 'Blade', fx: { parts: true, pPreset: 'fire', pAmount: 0.5, pSize: 0.7, glow: true, glowColor: '#ff8a1e', glowBright: 1.2, fade: true, fadeColor: '#ffe45c', fadeSpeed: 1.2, trail: true, trailColor: '#ff8a1e', trailLife: 0.4 } }),
      ]
    },
    {
      id: 'shield', name: 'Hero shield', at: 'hand', make: () => [
        T('shield', [0, 0.3, -0.25], [1.9, 2.3, 0.3], '#2f6bff', { mat: 'Metal', name: 'Shield' }),
        T('star', [0, 0.55, -0.42], [0.9, 0.9, 0.15], '#ffe45c', { mat: 'Foil', name: 'Star' }),
        T('block', [0, 0.3, -0.05], [0.2, 0.7, 0.15], '#22232b', { name: 'Strap' }),
      ]
    },
    {
      id: 'rocketpet', name: 'Rocket buddy', at: 'rshoulder', make: () => [
        T('rocket', [0.9, 1.1, 0], [0.7, 1.2, 0.7], '#ff4d4d', { name: 'Rocket', rot: [0, 0, -90], fx: { orbit: true, orbitSpeed: 0.25, bob: true, bobAmp: 0.15, parts: true, pPreset: 'embers', trail: true, trailColor: '#ffc61a', trailLife: 0.6 } }),
      ]
    },
    {
      id: 'sword', name: 'Sword', at: 'hand', make: () => [
        T('cylinder', [0, 0, 0], [0.22, 0.9, 0.22], '#6b4226', { mat: 'Wood', name: 'Grip' }),
        T('ball', [0, -0.52, 0], [0.32, 0.32, 0.32], '#ffc61a', { mat: 'Foil', name: 'Pommel' }),
        T('block', [0, 0.52, 0], [1.1, 0.16, 0.3], '#ffc61a', { mat: 'Foil', name: 'Guard' }),
        T('block', [0, 1.9, 0], [0.38, 2.6, 0.1], '#dfe6ee', { mat: 'Metal', name: 'Blade' }),
        T('triangle', [0, 3.45, 0], [0.38, 0.5, 0.33], '#dfe6ee', { mat: 'Metal', name: 'Tip' }),
      ]
    },
    {
      id: 'wand', name: 'Magic wand', at: 'hand', make: () => [
        T('cylinder', [0, 0.6, 0], [0.13, 1.9, 0.13], '#2b2d42', { name: 'Stick' }),
        T('star', [0, 1.8, 0], [0.75, 0.75, 0.25], '#ffe45c', { mat: 'Neon', name: 'Star', fx: { spin: true, spinSpeed: 120, glow: true, glowColor: '#ffe45c', parts: true, pPreset: 'magic' } }),
      ]
    },
    {
      id: 'balloon', name: 'Balloon', at: 'hand', make: () => [
        T('cylinder', [0, 1.3, 0], [0.04, 2.6, 0.04], '#ffffff', { name: 'String' }),
        T('ball', [0, 3.2, 0], [1.2, 1.45, 1.2], '#ff4d6d', { mat: 'SmoothPlastic', name: 'Balloon', alpha: 0.15 }),
        T('cone', [0, 2.44, 0], [0.2, 0.16, 0.2], '#ff4d6d', { name: 'Knot', rot: [180, 0, 0] }),
      ]
    },
    {
      id: 'ghostpet', name: 'Ghost buddy', at: 'rshoulder', groups: { Ghost: { bob: true, bobAmp: 0.15, bobSpeed: 0.5 } }, make: () => [
        T('ghost', [0, 0.95, 0], [0.9, 1.1, 0.9], '#ffffff', { mat: 'SmoothPlastic', alpha: 0.2, name: 'Ghost', grp: 'Ghost', fx: { glow: true, glowColor: '#bfe9ff', glowBright: 1 } }),
        T('ball', [0.15, 1.1, -0.34], [0.14, 0.2, 0.08], '#22232b', { name: 'Right eye', grp: 'Ghost' }),
        T('ball', [-0.15, 1.1, -0.34], [0.14, 0.2, 0.08], '#22232b', { name: 'Left eye', grp: 'Ghost' }),
      ]
    },
    {
      id: 'planetpet', name: 'Tiny planet', at: 'rshoulder', make: () => [
        T('planet', [0, 1, 0], [1.3, 1.3, 1.3], '#ff8a1e', { name: 'Planet', fx: { spin: true, spinSpeed: 40 } }),
        T('ball', [0.95, 1, 0], [0.25, 0.25, 0.25], '#c9ced6', { name: 'Moon', fx: { orbit: true, orbitSpeed: 0.4 } }),
      ]
    },
    {
      id: 'ufohat', name: 'UFO hat', at: 'hat', groups: { UFO: { bob: true, bobAmp: 0.1, bobSpeed: 0.4 } }, make: () => [
        T('ufo', [0, 1.1, 0], [2.2, 0.8, 2.2], '#aeb6c2', { mat: 'Metal', name: 'Saucer', grp: 'UFO' }),
        T('cone', [0, 0.3, 0], [1.2, 0.85, 1.2], '#7dff9a', { mat: 'ForceField', name: 'Beam', grp: 'UFO' }),
      ].concat([0, 120, 240].map((a, i) => T('ball', [1.02 * Math.cos(a * DEG), 0.95, 1.02 * Math.sin(a * DEG)], [0.17, 0.17, 0.17], ['#ffe45c', '#ff4f8b', '#3df5ff'][i],
        { mat: 'Neon', name: 'Light ' + (i + 1), grp: 'UFO', fx: { orbit: true, orbitSpeed: 0.5 } })))
    },
    {
      id: 'spiderpet', name: 'Spider friend', at: 'rshoulder', make: () => [
        T('spider', [0, 0.2, 0], [1, 0.6, 1], '#22232b', { name: 'Spider' }),
        T('ball', [0.06, 0.22, -0.32], [0.07, 0.07, 0.07], '#ff2a2a', { mat: 'Neon', name: 'Right eye' }),
        T('ball', [-0.06, 0.22, -0.32], [0.07, 0.07, 0.07], '#ff2a2a', { mat: 'Neon', name: 'Left eye' }),
      ]
    },
    {
      id: 'batwings', name: 'Bat wings', at: 'back', make: () => [
        T('batwing', [1.4, 0.7, 0.25], [2.6, 2.4, 0.3], '#3a2a55', { name: 'Right wing', rot: [0, -15, 0], fx: { swing: true, swingAxis: 'y', swingAngle: 14, swingSpeed: 0.8 } }),
        T('batwing', [-1.4, 0.7, 0.25], [2.6, 2.4, 0.3], '#3a2a55', { name: 'Left wing', rot: [0, 15, 0], flip: true, fx: { swing: true, swingAxis: 'y', swingAngle: -14, swingSpeed: 0.8 } }),
      ]
    },
    {
      id: 'viking', name: 'Viking helmet', at: 'hat', make: () => [
        T('dome', [0, 0.3, 0], [1.5, 0.7, 1.5], '#9aa3ad', { mat: 'Metal', name: 'Helmet' }),
        T('ring', [0, 0, 0], [1.6, 0.9, 1.6], '#ffc61a', { mat: 'Foil', name: 'Rim' }),
        T('horn', [0.85, 0.5, 0], [0.7, 0.95, 0.45], '#fff3dc', { name: 'Right horn' }),
        T('horn', [-0.85, 0.5, 0], [0.7, 0.95, 0.45], '#fff3dc', { name: 'Left horn', flip: true }),
      ]
    },
    {
      id: 'antlers', name: 'Antlers', at: 'hat', make: () => [
        T('antler', [0.45, 0.65, 0], [1.1, 1.5, 0.4], '#8a5a2b', { mat: 'Wood', name: 'Right antler' }),
        T('antler', [-0.45, 0.65, 0], [1.1, 1.5, 0.4], '#8a5a2b', { mat: 'Wood', name: 'Left antler', flip: true }),
      ]
    },
    {
      id: 'mustache', name: 'Mustache', at: 'face', make: () => [
        T('mustache', [0, -0.08, -0.06], [1, 0.45, 0.2], '#4a2c12', { name: 'Mustache' }),
      ]
    },
    {
      id: 'bellcollar', name: 'Bell collar', at: 'neck', make: () => [
        T('ring', [0, -0.03, 0], [1.5, 0.9, 1.35], '#d7263d', { mat: 'Fabric', name: 'Collar' }),
        T('bell', [0, -0.3, -0.66], [0.4, 0.42, 0.4], '#ffc61a', { mat: 'Foil', name: 'Bell', fx: { swing: true, swingAxis: 'z', swingAngle: 12, swingSpeed: 1.5 } }),
      ]
    },
    {
      id: 'speechhi', name: 'Hi bubble', at: 'hat', groups: { Bubble: { bob: true, bobAmp: 0.1, bobSpeed: 0.5 } }, make: () => [
        T('speech', [0, 1.7, 0], [2.2, 1.5, 0.25], '#ffffff', { mat: 'SmoothPlastic', name: 'Bubble', grp: 'Bubble' }),
        T('text', [0, 1.88, -0.14], [1.3, 1.3, 0.1], '#22232b', { text: 'HI!', name: 'HI!', grp: 'Bubble' }),
      ]
    },
    {
      id: 'crystalback', name: 'Crystal back', at: 'back', make: () => [
        T('crystal', [0, 0.6, 0.45], [1.6, 1.9, 1.2], '#3df5ff', { mat: 'Neon', alpha: 0.15, rot: [40, 0, 0], name: 'Big crystal', fx: { glow: true, glowColor: '#3df5ff', parts: true, pPreset: 'galaxy', pAmount: 0.5 } }),
        T('crystal', [0.75, 0.1, 0.35], [1, 1.2, 0.8], '#8b5cf6', { mat: 'Neon', alpha: 0.15, rot: [35, 0, -35], name: 'Right crystal' }),
        T('crystal', [-0.75, 0.1, 0.35], [1, 1.2, 0.8], '#8b5cf6', { mat: 'Neon', alpha: 0.15, rot: [35, 0, 35], name: 'Left crystal' }),
      ]
    },
    {
      id: 'spikeback', name: 'Dino spikes', at: 'back', make: () => [
        T('spikes', [0, 0.1, 0.3], [2.3, 0.7, 0.5], '#2ecc71', { rot: [0, 90, 90], name: 'Spikes' }),
      ]
    },
    {
      id: 'planepet', name: 'Sky plane', at: 'hat', make: () => [
        T('plane', [1.7, 0.7, 0], [1.2, 0.6, 1.2], '#ff4d4d', { name: 'Plane', fx: { orbit: true, orbitSpeed: 0.35, trail: true, trailColor: '#ffffff', trailLife: 0.6, bob: true, bobAmp: 0.12, bobSpeed: 0.4 } }),
      ]
    },
    {
      id: 'thorhammer', name: 'Thunder hammer', at: 'hand', make: () => [
        T('cylinder', [0, 0.55, 0], [0.2, 2, 0.2], '#6b4226', { mat: 'Wood', name: 'Handle' }),
        T('block', [0, 1.75, 0], [1.5, 0.8, 0.8], '#9aa3ad', { mat: 'Metal', name: 'Head', fx: { parts: true, pPreset: 'electric', glow: true, glowColor: '#8ff6ff', glowBright: 1.5 } }),
        T('block', [0.6, 1.75, 0], [0.12, 0.86, 0.86], '#ffc61a', { mat: 'Foil', name: 'Right band' }),
        T('block', [-0.6, 1.75, 0], [0.12, 0.86, 0.86], '#ffc61a', { mat: 'Foil', name: 'Left band' }),
      ]
    },
    {
      id: 'battleaxe', name: 'Battle axe', at: 'hand', make: () => [
        T('axe', [-0.144, 1.1, 0], [1.2, 2.4, 0.35], '#aeb6c2', { mat: 'Metal', name: 'Right blade' }),
        T('axe', [0.144, 1.1, 0], [1.2, 2.4, 0.35], '#aeb6c2', { mat: 'Metal', name: 'Left blade', flip: true }),
        T('cylinder', [0, 0.15, 0], [0.24, 0.9, 0.24], '#6b4226', { mat: 'Wood', name: 'Grip' }),
      ]
    },
    {
      id: 'trident', name: 'Sea trident', at: 'hand', make: () => [
        T('trident', [0, 1.6, 0], [1.1, 3.6, 0.3], '#ffc61a', { mat: 'Foil', name: 'Trident', fx: { parts: true, pPreset: 'bubbles', glow: true, glowColor: '#33c3ff' } }),
      ]
    },
    {
      id: 'potion', name: 'Magic potion', at: 'hand', make: () => [
        T('bottle', [0, 0.5, 0], [0.9, 1.3, 0.9], '#bfe9ff', { mat: 'Glass', alpha: 0.5, name: 'Bottle' }),
        T('ball', [0, 0.28, 0], [0.64, 0.6, 0.64], '#b6f23a', { mat: 'Neon', name: 'Potion', fx: { parts: true, pPreset: 'poison', glow: true, glowColor: '#b6f23a', glowBright: 1.2 } }),
        T('cylinder', [0, 1.2, 0], [0.3, 0.2, 0.3], '#6b4226', { mat: 'Wood', name: 'Cork' }),
      ]
    },
    {
      id: 'trophy', name: 'Winner trophy', at: 'hand', make: () => [
        T('block', [0, 0.1, 0], [0.9, 0.25, 0.9], '#22232b', { name: 'Base' }),
        T('trophy', [0, 0.95, 0], [1.3, 1.5, 1.3], '#ffc61a', { mat: 'Foil', name: 'Cup', fx: { parts: true, pPreset: 'gold', pAmount: 0.6 } }),
        T('star', [0, 1.25, -0.42], [0.4, 0.4, 0.12], '#ffffff', { mat: 'Neon', name: 'Star' }),
      ]
    },
    {
      id: 'umbrella', name: 'Umbrella', at: 'hand', make: () => [
        T('umbrella', [0, 1.35, 0], [2.6, 2.8, 2.6], '#ff4d4d', { name: 'Umbrella' }),
      ]
    },
    {
      id: 'santahat', name: 'Winter hat', at: 'hat', make: () => [
        T('cylinder', [0, 0.02, 0], [1.5, 0.32, 1.5], '#ffffff', { mat: 'Fabric', name: 'Fluffy band' }),
        T('cone', [0, 0.72, 0], [1.3, 1.2, 1.3], '#d7263d', { mat: 'Fabric', name: 'Hat' }),
        T('ball', [0, 1.35, 0], [0.42, 0.42, 0.42], '#ffffff', { mat: 'Fabric', name: 'Pompom', fx: { parts: true, pPreset: 'snow', pAmount: 0.6 } }),
      ]
    },
    {
      id: 'reindeer', name: 'Reindeer', at: 'hat', make: () => [
        T('antler', [0.45, 0.65, 0], [1, 1.4, 0.4], '#8a5a2b', { mat: 'Wood', name: 'Right antler' }),
        T('antler', [-0.45, 0.65, 0], [1, 1.4, 0.4], '#8a5a2b', { mat: 'Wood', name: 'Left antler', flip: true }),
        T('ball', [0, -0.58, -0.68], [0.3, 0.3, 0.3], '#ff2a2a', { mat: 'Neon', name: 'Nose', fx: { glow: true, glowColor: '#ff2a2a', glowBright: 1, pulse: true, pulseAmt: 0.1 } }),
      ]
    },
    {
      id: 'giftbox', name: 'Surprise gift', at: 'prop', groups: { Gift: { hop: true, hopAmp: 0.3, hopSpeed: 1.2 } }, make: () => [
        T('block', [0, 0, 0], [1.6, 1.3, 1.6], '#d7263d', { name: 'Box', grp: 'Gift' }), T('block', [0, 0.72, 0], [1.75, 0.3, 1.75], '#e63946', { name: 'Lid', grp: 'Gift' }),
        T('block', [0, 0.1, 0], [0.32, 1.56, 1.78], '#ffe45c', { mat: 'Foil', name: 'Ribbon', grp: 'Gift' }), T('block', [0, 0.1, 0], [1.78, 1.56, 0.32], '#ffe45c', { mat: 'Foil', name: 'Ribbon', grp: 'Gift' }),
        T('bow', [0, 1.12, 0], [1.3, 0.7, 0.5], '#ffe45c', { mat: 'Foil', name: 'Bow', grp: 'Gift', fx: { parts: true, pPreset: 'confetti', pAmount: 0.5 } }),
      ]
    },
    {
      id: 'canestick', name: 'Candy cane', at: 'hand', make: () => [
        T('candycane', [0, 1, 0], [2.2, 3, 2.2], '#ffffff', { mat: 'SmoothPlastic', name: 'Candy cane' }),
      ].concat([-0.2, 0.3, 0.8, 1.3].map(y => T('cylinder', [0.418, y, 0], [0.31, 0.2, 0.31], '#d7263d', { mat: 'SmoothPlastic', name: 'Stripe' })))
    },
    {
      id: 'snowglobe', name: 'Snow globe', at: 'hand', make: () => [
        T('cylinder', [0, 0.35, 0], [1.1, 0.35, 1.1], '#6b4226', { mat: 'Wood', name: 'Base' }),
        T('tree', [0, 1.05, 0], [0.7, 1.05, 0.7], '#0b8f4d', { name: 'Tree', fx: { parts: true, pPreset: 'snow', pAmount: 0.8, pSpeed: 0.5, pLife: 0.5 } }),
        T('ball', [0, 1.15, 0], [1.5, 1.5, 1.5], '#dff4ff', { mat: 'Glass', alpha: 0.7, name: 'Glass' }),
      ]
    },
    {
      id: 'smileymask', name: 'Smiley mask', at: 'face', make: () => [
        T('coin', [0, 0, -0.12], [1.25, 1.25, 0.6], '#ffe45c', { mat: 'SmoothPlastic', name: 'Face' }),
        T('smile', [0, 0, -0.2], [1.05, 1.05, 0.08], '#22232b', { name: 'Smile' }),
      ]
    },
    {
      id: 'snowpet', name: 'Snowman buddy', at: 'rshoulder', groups: { Snowman: { hop: true, hopAmp: 0.15, hopSpeed: 1 } }, make: () => [
        T('snowman', [0, 0.75, 0], [0.8, 1.2, 0.8], '#ffffff', { name: 'Snowman', grp: 'Snowman', fx: { parts: true, pPreset: 'snow', pAmount: 0.5 } }),
        T('cone', [0, 1.14, -0.25], [0.08, 0.26, 0.08], '#ff8a1e', { name: 'Nose', grp: 'Snowman', rot: [-90, 0, 0] }),
        T('ball', [0.06, 1.2, -0.13], [0.05, 0.05, 0.05], '#22232b', { name: 'Right eye', grp: 'Snowman' }),
        T('ball', [-0.06, 1.2, -0.13], [0.05, 0.05, 0.05], '#22232b', { name: 'Left eye', grp: 'Snowman' }),
      ]
    },
    {
      id: 'lolly', name: 'Lollipop', at: 'hand', make: () => [
        T('cylinder', [0, 0.5, 0], [0.1, 1.8, 0.1], '#ffffff', { name: 'Stick' }),
        T('coin', [0, 1.75, 0], [1.1, 1.1, 1.2], '#ff4f8b', { mat: 'SmoothPlastic', name: 'Candy', fx: { rainbow: true, rainbowSpeed: 0.2, spin: true, spinAxis: 'z', spinSpeed: 60 } }),
      ]
    },
    {
      id: 'icecream', name: 'Ice cream', at: 'hand', make: () => [
        T('cone', [0, 0.35, 0], [0.7, 1.3, 0.7], '#e0a458', { rot: [180, 0, 0], name: 'Cone' }),
        T('ball', [0, 1.15, 0], [0.85, 0.8, 0.85], '#ff8fb8', { name: 'Strawberry' }),
        T('ball', [0, 1.7, 0], [0.7, 0.65, 0.7], '#fff3dc', { name: 'Vanilla' }),
        T('ball', [0, 2.1, 0], [0.25, 0.25, 0.25], '#d7263d', { mat: 'SmoothPlastic', name: 'Cherry' }),
      ]
    },
  ];

  window.RIM = { KIND_GROUPS, cleanText, textCells, KINDS, KIND_ORDER, bake, GEO, MATS, PRESETS, TEX_URL, ATTACH, TEMPLATES, DEG };
})();
