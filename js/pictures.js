/* Item Maker - pixel pictures on the sides of a part.
   A picture is { n: size, p: colors, d: one letter per pixel }. '.' = nothing painted there.
   z (only on shapes that are not flat) = how deep each pixel sits, in steps of 1/16 of the part, so the paint follows the surface.
   Every shape has six sides: the sides of the box around it. */
(function () {
  'use strict';
  const RIM = window.RIM, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', HEX = /^#[0-9a-f]{6}$/i, SIZES = [1, 8, 16, 32];

  // d = where the side looks, up = the top of its picture, r = the right edge of its picture (seen from outside)
  const SIDES = {
    top: { label: 'Top', ico: '⬆️', d: V(0, 1, 0), up: V(0, 0, 1) }, left: { label: 'Left', ico: '⬅️', d: V(1, 0, 0), up: V(0, 1, 0) },
    front: { label: 'Front', ico: '🙂', d: V(0, 0, -1), up: V(0, 1, 0) }, right: { label: 'Right', ico: '➡️', d: V(-1, 0, 0), up: V(0, 1, 0) },
    back: { label: 'Back', ico: '🔙', d: V(0, 0, 1), up: V(0, 1, 0) }, bottom: { label: 'Bottom', ico: '⬇️', d: V(0, -1, 0), up: V(0, 0, -1) },
  };
  Object.values(SIDES).forEach(s => { s.r = s.up.clone().cross(s.d); });

  const okFace = f => !!f && SIZES.includes(f.n) && Array.isArray(f.p) && f.p.length <= CH.length && f.p.every(c => HEX.test(c)) &&
    typeof f.d === 'string' && f.d.length === f.n * f.n && [...f.d].every(c => c === '.' || (CH.indexOf(c) >= 0 && CH.indexOf(c) < f.p.length)) &&
    (f.z === undefined || (typeof f.z === 'string' && f.z.length === f.d.length && /^[0-7]+$/.test(f.z)));
  function normFaces(faces) {
    const out = {}; let any = false;
    if (faces) Object.keys(SIDES).forEach(k => { if (okFace(faces[k])) { out[k] = { n: faces[k].n, p: faces[k].p.slice(), d: faces[k].d }; if (/[1-7]/.test(faces[k].z || '')) out[k].z = faces[k].z; any = true; } });
    return any ? out : undefined;
  }
  // list of colors (null = empty) <-> picture
  const unpack = f => [...f.d].map(c => c === '.' ? null : f.p[CH.indexOf(c)]);
  function pack(n, px, z) {
    if (!px.some(Boolean)) return null;
    if (!z && px.every(c => c && c === px[0])) return { n: 1, p: [px[0]], d: '0' };
    const count = {}; px.forEach(c => { if (c) count[c] = (count[c] || 0) + 1; });
    const p = Object.keys(count).sort((a, b) => count[b] - count[a]).slice(0, CH.length), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), near = {};
    const index = c => {
      if (!(c in near)) { near[c] = p.indexOf(c); if (near[c] < 0) { const a = rgb(c); let best = 1e9; p.forEach((q, i) => { const b = rgb(q), d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (d < best) { best = d; near[c] = i; } }); } }
      return near[c];
    };
    return { n, p, d: px.map(c => c ? CH[index(c)] : '.').join(''), z };
  }
  function resize(px, n, m) {
    const out = []; for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) out.push(px[Math.floor((y + 0.5) * n / m) * n + Math.floor((x + 0.5) * n / m)]);
    return out;
  }
  // the same part seen in a mirror
  function mirrorFaces(faces) {
    if (!faces) return undefined;
    const back = (s, n) => s && s.match(new RegExp('.{' + n + '}', 'g')).map(r => [...r].reverse().join('')).join('');
    const turn = f => f && Object.assign({ n: f.n, p: f.p.slice(), d: back(f.d, f.n) }, f.z ? { z: back(f.z, f.n) } : {}), out = {};
    Object.keys(SIDES).forEach(k => { const f = turn(faces[k === 'left' ? 'right' : k === 'right' ? 'left' : k]); if (f) out[k] = f; });
    return out;
  }
  // one picture for each depth that is painted on: [how deep, 0 to 1, picture]
  function layers(f) {
    if (!f.z) return [[0, f]];
    return [...'01234567'].map(k => [k / 16, { n: f.n, p: f.p, d: [...f.d].map((c, i) => f.z[i] === k ? c : '.').join('') }]).filter(l => /[^.]/.test(l[1].d));
  }
  const countLayers = faces => faces ? Object.values(faces).reduce((a, f) => a + layers(f).length, 0) : 0;
  // same-colored pixels joined to big rectangles, so Roblox has less to draw
  function rects(f) {
    const used = new Uint8Array(f.n * f.n), out = [], at = (x, y) => f.d[y * f.n + x];
    for (let y = 0; y < f.n; y++) for (let x = 0; x < f.n; x++) {
      const c = at(x, y); if (c === '.' || used[y * f.n + x]) continue;
      let w = 1, h = 1; while (x + w < f.n && at(x + w, y) === c && !used[y * f.n + x + w]) w++;
      grow: while (y + h < f.n) { for (let i = 0; i < w; i++) if (at(x + i, y + h) !== c || used[(y + h) * f.n + x + i]) break grow; h++; }
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used[(y + j) * f.n + x + i] = 1;
      out.push({ x, y, w, h, c: f.p[CH.indexOf(c)] });
    }
    return out;
  }
  // the real box around a shape, measured in the part's own directions
  function bounds(o) {
    const b = new THREE.Box3(), e = V(0, 0, 0);
    RIM.bake(o).forEach(p => {
      const a = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)].map((x, i) => x.applyQuaternion(p.q).multiplyScalar(p.size.getComponent(i) / 2));
      for (let i = 0; i < 3; i++) {
        const [x, y, z] = a.map(v => Math.abs(v.getComponent(i)));
        e.setComponent(i, p.shape === 'Ball' ? Math.hypot(x, y, z) : p.shape === 'Cylinder' ? x + Math.hypot(y, z) : x + y + z);
      }
      b.expandByPoint(p.pos.clone().add(e)); b.expandByPoint(p.pos.clone().sub(e));
    });
    return b;
  }
  // where a side's picture is: x = right, y = up, z = away from the part
  function sideFrame(o, key, lift, deep) {
    const s = SIDES[key], b = bounds(o), size = b.getSize(V(0, 0, 0)), len = v => Math.abs(v.dot(size));
    return { pos: b.getCenter(V(0, 0, 0)).addScaledVector(s.d, len(s.d) * (0.5 - (deep || 0)) + (lift || 0)), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(s.r, s.up, s.d)), w: len(s.r), h: len(s.up) };
  }

  const cache = new Map();
  function texture(f) {
    const key = f.p.join() + f.d; let t = cache.get(key); if (t) return t;
    const c = document.createElement('canvas'); c.width = c.height = f.n; const g = c.getContext('2d');
    rects(f).forEach(r => { g.fillStyle = r.c; g.fillRect(r.x, r.y, r.w, r.h); });
    t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    if (cache.size > 150) { const old = cache.keys().next().value; cache.get(old).dispose(); cache.delete(old); }
    cache.set(key, t); return t;
  }

  // ready-made patterns: (x, y, n) -> 0 nothing, 1 first color, 2 second color
  const bitmap = rows => (x, y, n) => { const k = rows.length, r = rows[Math.floor(y * k / n)]; return r[Math.floor(x * k / n)] === '#' ? 1 : r[Math.floor(x * k / n)] === 'o' ? 2 : 0; };
  const PATTERNS = [
    ['🦓', 'Stripes', (x, y, n) => Math.floor(y / (n / 8)) % 2 ? 2 : 1],
    ['🏁', 'Checkers', (x, y, n) => (Math.floor(x / (n / 8)) + Math.floor(y / (n / 8))) % 2 ? 2 : 1],
    ['🍬', 'Diagonal', (x, y, n) => Math.floor((x + y) / (n / 8)) % 4 < 2 ? 1 : 2],
    ['🐞', 'Dots', (x, y, n) => { const k = n / 4; return Math.hypot(x % k - (k - 1) / 2, y % k - (k - 1) / 2) < k * 0.36 ? 2 : 1; }],
    ['🧱', 'Bricks', (x, y, n) => { const k = n / 4, r = Math.floor(y / k); return y % k === 0 || (x + (r % 2) * k) % (2 * k) === 0 ? 2 : 1; }],
    ['🌲', 'Planks', (x, y, n) => y % (n / 4) === 0 || (x * 7 + Math.floor(y / (n / 4)) * 5) % n === 0 ? 2 : 1],
    ['🌿', 'Camo', (x, y, n) => { const u = x / n * TAU, v = y / n * TAU; return Math.sin(u * 2 + Math.sin(v) * 2) + Math.cos(v * 2 + Math.sin(u * 2)) > 0.35 ? 2 : 1; }],
    ['🐯', 'Tiger', (x, y, n) => Math.sin(y / n * TAU * 3 + Math.sin(x / n * TAU) * 1.6) > 0.45 ? 2 : 1],
    ['🔲', 'Frame', (x, y, n) => { const k = n / 8; return x < k || y < k || x >= n - k || y >= n - k ? 1 : 0; }],
    ['❤️', 'Heart', bitmap(['........', '.##..##.', '########', '########', '.######.', '..####..', '...##...', '........'])],
    ['⭐', 'Star', bitmap(['................', '.......##.......', '.......##.......', '......####......', '......####......', '.##############.', '..############..', '...##########...', '....########....', '....########....', '...####..####...', '...###....###...', '..##........##..', '................', '................', '................'])],
    ['🙂', 'Face', bitmap(['................', '................', '...##......##...', '...##......##...', '...##......##...', '................', '................', '................', '..#..........#..', '..##........##..', '...###....###...', '.....######.....', '................', '................', '................', '................'])],
  ];
  const TAU = Math.PI * 2;

  Object.assign(RIM, { SIDES, PIC: { normFaces, unpack, pack, resize, mirrorFaces, layers, countLayers, rects, bounds, sideFrame, texture, PATTERNS } });
})();
