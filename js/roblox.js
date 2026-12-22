/* Item Maker - items from the Roblox catalogue.
   The list is in js/catalogue.js. The 3D shape and the picture of an item are loaded from Roblox when it is used.
   A web page is not allowed to ask Roblox for them, but the Android app and "Start Item Maker" can.
   Without them the item is shown as a flat picture; in Roblox Studio it is always the real thing. */
(function () {
  'use strict';
  const RIM = window.RIM, HOST = window.AndroidHost, PIC_HOST = 'https://tr.rbxcdn.com/';
  const ITEMS = (window.RIM_CATALOGUE || []).map(a => ({ id: a[0], name: a[1], group: a[2], place: a[3], pos: a[7], rot: a[8], size: a[6], asset: { id: a[0], mesh: a[4], tex: a[5], bs: a[9], bc: a[10], pic: a[11] } }));

  // numbers from a saved file are checked, because they end up in the Roblox file
  const whole = n => Number.isSafeInteger(n) && n >= 0, three = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
  const okAsset = a => !!a && whole(a.id) && whole(a.mesh) && a.mesh > 0 && whole(a.tex) && three(a.bs) && a.bs.every(v => v > 0) && three(a.bc) && /^[\w\-./]*$/.test(a.pic || '');
  const normAsset = a => ({ id: a.id, mesh: a.mesh, tex: a.tex, bs: a.bs.slice(), bc: a.bc.slice(), pic: a.pic || '' });

  const local = /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  let can = !!(HOST && HOST.fetchAsset);
  const ready = can || !local ? Promise.resolve(can) : fetch('rbx/ping').then(r => r.ok ? r.text() : '').then(t => { can = t.trim() === 'item-maker'; return can; }).catch(() => false);

  const waiting = {}, files = {};
  window.RIM_ASSET = (id, b64) => {   // the Android app answers here
    const w = waiting[id]; delete waiting[id]; if (!w) return;
    if (!b64) return w.no(new Error('not loaded'));
    const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    w.ok(u.buffer);
  };
  function file(id) {
    if (!files[id]) {
      files[id] = ready.then(ok => {
        if (!ok) throw new Error('no way to ask Roblox');
        if (HOST) return new Promise((yes, no) => { waiting[id] = { ok: yes, no }; HOST.fetchAsset(String(id)); });
        return fetch('rbx/asset/' + id).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); });
      });
      files[id].catch(() => { setTimeout(() => { delete files[id]; }, 15000); });   // try again later
    }
    return files[id];
  }

  // reads a Roblox mesh file (versions 1 to 5) and squeezes it into a box of size 1, like the other shapes
  function parseMesh(buf, a) {
    const head = new TextDecoder().decode(new Uint8Array(buf, 0, 13)), ver = (/^version (\d\.\d\d)/.exec(head) || [])[1]; if (!ver) throw new Error('not a mesh');
    const pos = [], nor = [], uv = []; let idx = null;
    const add = (...v8) => {   // some files hold unused points with broken numbers
      const [x, y, z, nx, ny, nz, u, v] = v8.map(n => Number.isFinite(n) ? n : 0);
      pos.push((x - a.bc[0]) / a.bs[0], (y - a.bc[1]) / a.bs[1], (z - a.bc[2]) / a.bs[2]); nor.push(nx * a.bs[0], ny * a.bs[1], nz * a.bs[2]); uv.push(u, v);
    };
    if (ver[0] === '1') {
      const text = new TextDecoder().decode(buf), f = (text.slice(text.indexOf('[')).match(/-?\d+\.?\d*(?:[eE][-+]?\d+)?/g) || []).map(Number), k = ver === '1.00' ? 0.5 : 1;
      for (let i = 0; i + 8 < f.length; i += 9) add(f[i] * k, f[i + 1] * k, f[i + 2] * k, f[i + 3], f[i + 4], f[i + 5], f[i + 6], f[i + 7]);
    } else if ('2345'.includes(ver[0])) {
      const D = new DataView(buf), o = 13, hs = D.getUint16(o, true), old = ver[0] < '4';
      const vs = old ? D.getUint8(o + 2) : 40, nv = D.getUint32(old ? o + hs - 8 : o + 4, true), nf = D.getUint32(old ? o + hs - 4 : o + 8, true);
      const lods = ver[0] === '3' ? D.getUint16(o + 6, true) : old ? 0 : D.getUint16(o + 12, true), bones = old ? 0 : D.getUint16(o + 14, true);
      for (let i = 0, p = o + hs; i < nv; i++, p += vs) { const f = j => D.getFloat32(p + j * 4, true); add(f(0), f(1), f(2), f(3), f(4), f(5), f(6), 1 - f(7)); }
      const fo = o + hs + nv * vs + (bones ? nv * 8 : 0); let n = nf;
      if (lods > 1) { const l = D.getUint32(fo + nf * 12 + 4, true); if (l > 0 && l <= nf) n = l; }   // only the finest version of the shape
      idx = new Uint32Array(n * 3); for (let i = 0; i < n * 3; i++) idx[i] = D.getUint32(fo + i * 4, true);
    } else throw new Error('mesh version ' + ver);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (idx) g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.normalizeNormals(); return g;
  }
  const pic = (url, cors) => new Promise((yes, no) => {
    const i = new Image(); if (cors) i.crossOrigin = 'anonymous';
    i.onload = () => { const t = new THREE.Texture(i); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; yes(t); };
    i.onerror = () => no(new Error('no picture')); i.src = url;
  });

  const shapes = {}, skins = {}, flats = {};   // undefined = not asked yet, null = on its way or not possible
  const rbx = {
    ITEMS, okAsset, normAsset, ready, onload: () => {},
    get can() { return can; },
    url: a => a.pic ? PIC_HOST + a.pic : '',
    // what is loaded so far; asks for the rest and calls onload() when something new is there
    get(a) {
      const load = (box, key, get) => { if (box[key] === undefined) { box[key] = null; get().then(v => { box[key] = v; rbx.onload(); }).catch(() => { setTimeout(() => { if (box[key] === null) delete box[key]; }, 20000); }); } return box[key]; };
      const geo = load(shapes, a.mesh, () => file(a.mesh).then(b => parseMesh(b, a)));
      const skin = a.tex ? load(skins, a.tex, () => file(a.tex).then(b => { const u = URL.createObjectURL(new Blob([b])); return pic(u); })) : null;
      return { geo, skin, flat: geo || !a.pic ? null : load(flats, a.pic, () => pic(PIC_HOST + a.pic, true)) };
    },
  };
  RIM.KINDS.rbx = { name: 'Roblox item', def: [1, 1, 1], gen: () => [{ shape: 'Mesh', pos: new THREE.Vector3(), size: new THREE.Vector3(1, 1, 1), q: new THREE.Quaternion() }] };
  RIM.RBX = rbx;
})();
