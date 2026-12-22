/* Item Maker - the editor */
(function () {
  'use strict';
  THREE.ColorManagement.legacyMode = false;
  const { KIND_GROUPS, cleanText, textCells, KINDS, KIND_ORDER, bake, GEO, MATS, PRESETS, ATTACH, TEMPLATES, DEG, particleCfg, exportRbxmx, exportObj, T, setLang, getLang, SIDES, PIC, RBX } = window.RIM;
  const SRGB = THREE.SRGBColorSpace, TAU = Math.PI * 2;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const $ = id => document.getElementById(id);
  const r3 = v => Math.round(v * 1000) / 1000;
  const uid = () => Math.random().toString(36).slice(2, 9);

  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    if (props) for (const k in props) {
      const v = props[k];
      if (k === 'class') e.className = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'value') e.value = v;
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : k === 'title' || k === 'aria-label' ? T(v) : v);
    }
    kids.flat(3).forEach(c => { if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(T(c))); });
    return e;
  }

  const COLORS = ['#ffffff', '#c9ced6', '#6b7280', '#22232b', '#6b4226', '#ffd9b3', '#ff4d4d', '#d7263d',
    '#ff8a1e', '#ffc61a', '#ffe45c', '#b6f23a', '#2ecc71', '#0b8f4d', '#3df5ff', '#33c3ff',
    '#2f6bff', '#1b3a9c', '#8b5cf6', '#5b2bd9', '#d78bff', '#ff4f8b', '#ff8fb8', '#00e5a8'];
  const FX0 = {
    glow: false, glowColor: '#ffffff', glowBright: 2, glowRange: 8,
    parts: false, pPreset: 'sparkle', pColor: '', pAmount: 1, pSize: 1, pSpeed: 1, pLife: 1, pGrav: 0, pSpread: -1,
    trail: false, trailColor: '#ffffff', trailLife: 0.8,
    spin: false, spinAxis: 'y', spinSpeed: 90, swing: false, swingAxis: 'z', swingAngle: 25, swingSpeed: 0.8,
    orbit: false, orbitSpeed: 0.3, bob: false, bobAmp: 0.25, bobSpeed: 0.6, shake: false, shakeAmt: 0.05, shakeSpeed: 1,
    pulse: false, pulseAmt: 0.2, pulseSpeed: 0.8, hop: false, hopAmp: 0.6, hopSpeed: 1,
    outline: false, outlineColor: '#ffffff', disco: false, discoSpeed: 3,
    rainbow: false, rainbowSpeed: 0.3, fade: false, fadeColor: '#ff4f8b', fadeSpeed: 0.5, flash: false, flashSpeed: 1,
  };
  const hasMotion = fx => fx.spin || fx.swing || fx.orbit || fx.bob || fx.shake || fx.hop;
  function normObj(o) {
    return {
      id: o.id || uid(), name: o.name || KINDS[o.kind].name, kind: o.kind,
      pos: (o.pos || [0, 0, 0]).slice(), rot: (o.rot || [0, 0, 0]).slice(), scale: (o.scale || KINDS[o.kind].def).slice(),
      color: o.color || '#ffffff', mat: MATS[o.mat] ? o.mat : 'Plastic', alpha: o.alpha || 0, flip: !!o.flip,
      fx: Object.assign({}, FX0, o.fx || {}), text: o.kind === 'text' ? cleanText(o.text) : undefined, group: o.group || undefined, twin: o.twin || undefined,
      faces: PIC.normFaces(o.faces), asset: o.kind === 'rbx' && RBX.okAsset(o.asset) ? RBX.normAsset(o.asset) : undefined, plain: (o.kind === 'rbx' && o.plain) || undefined,
    };
  }
  const normGroup = g => ({ id: g.id || uid(), name: g.name || 'Group', fx: Object.assign({}, FX0, g.fx || {}) });

  let state = { name: 'My Item', rig: 'R15', attach: 'hat', objects: [], groups: [] };
  let sel = null;        // one part (its id)
  let multi = null;      // several parts that move together: picked parts, a group, or everything
  let selGroup = null;   // set when `multi` is a whole group
  let joinMode = false;
  let tool = 'translate', snap = false, playing = true, night = 0, adv = false;
  let undoStack = [], redoStack = [], last = '';

  const getObj = id => state.objects.find(o => o.id === id);
  const getGroup = id => state.groups.find(g => g.id === id);
  const members = gid => state.objects.filter(o => o.group === gid);
  const picked = () => (multi || []).map(getObj).filter(Boolean);
  const isAll = () => !!multi && !selGroup && multi.length > 0 && multi.length === state.objects.length;
  const centerOf = objs => { const c = V(0, 0, 0); objs.forEach(o => c.add(V(...o.pos))); return objs.length ? c.multiplyScalar(1 / objs.length) : c; };
  function tidyGroups() {
    state.groups = state.groups.filter(g => members(g.id).length >= 2);
    state.objects.forEach(o => { if (o.group && !getGroup(o.group)) delete o.group; });
    if (selGroup && !getGroup(selGroup)) selGroup = null;
    state.objects.forEach(o => { if (o.twin && (getObj(o.twin) || {}).twin !== o.id) delete o.twin; });
  }

  /* ---------------- 3D setup ---------------- */
  const canvas = $('c'), view = $('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
  const orbit = new THREE.OrbitControls(camera, canvas);
  orbit.enableDamping = true; orbit.dampingFactor = 0.12; orbit.minDistance = 1.5; orbit.maxDistance = 40;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x5a5f80, 0.3));
  const sun = new THREE.DirectionalLight(0xffffff, 0.55); sun.position.set(4, 9, -6); scene.add(sun);

  function gradTex(top, bottom) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  const BG = [['🌙 Night', '#0f1436', '#2b2f6b'], ['☀️ Day', '#6fc3ff', '#e4f4ff'], ['🌇 Sunset', '#3b1c5a', '#ff9a5a'], ['🚀 Space', '#02030a', '#141a3d'], ['🍬 Candy', '#ff9fd0', '#fff0b3']]
    .map(b => ({ label: b[0], tex: gradTex(b[1], b[2]) }));
  const BLACK = new THREE.Color(0, 0, 0);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(7, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#8f9bff', transparent: true, opacity: 0.16, depthWrite: false }));
  scene.add(ground);
  const grid = new THREE.GridHelper(14, 14, 0x9aa4ff, 0x5a63b8); grid.material.transparent = true; grid.material.opacity = 0.35; grid.position.y = 0.002;
  scene.add(grid);

  /* ---------------- avatar dummy ---------------- */
  const rigHolder = new THREE.Group(); scene.add(rigHolder);
  const rigMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, metalness: 0, envMapIntensity: 0.25 });
  function faceTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#1b2145'; g.beginPath(); g.arc(42, 50, 9, 0, 7); g.arc(86, 50, 9, 0, 7); g.fill();
    g.strokeStyle = '#1b2145'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(64, 62, 30, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  const FACE = faceTex();
  // clothes for the dummy: skin, shirt, pants
  const SKINS = [['#b9c0cf', '#7f8cab', '#5f6a88'], ['#f5cd30', '#0d69ac', '#a4bd47'], ['#ffd9b3', '#ff4d4d', '#2f6bff'], ['#c68642', '#2ecc71', '#22232b'], ['#8d5524', '#ff8fb8', '#8b5cf6'], ['#3a3a44', '#22232b', '#22232b']];
  const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage full or blocked */ } };
  const stored = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  let skinI = parseInt(stored('itemmaker_skin'), 10) || 0;
  function buildRig(type) {
    const g = new THREE.Group();
    const sk = SKINS[skinI % SKINS.length], skin = rigMat(sk[0]), shirt = rigMat(sk[1]), pants = rigMat(sk[2]);
    const box = (m, w, hh, d, x, y, z, parent) => { const b = new THREE.Mesh(GEO.Block, m); b.scale.set(w, hh, d); b.position.set(x, y, z); (parent || g).add(b); return b; };
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 28), skin); head.position.set(0, 4.5, 0); g.add(head);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: FACE, transparent: true, depthWrite: false }));
    face.position.set(0, 4.5, -0.605); face.rotation.y = Math.PI; g.add(face);
    const arms = [1, -1].map(s => { const a = new THREE.Group(); a.position.set(1.5 * s, 3.5, 0); g.add(a); return a; });
    const legs = [1, -1].map(s => { const l = new THREE.Group(); l.position.set(0.5 * s, 2, 0); g.add(l); return l; });
    if (type === 'R6') {
      box(shirt, 2, 2, 1, 0, 3, 0);
      arms.forEach(a => box(skin, 1, 2, 1, 0, -0.5, 0, a));
      legs.forEach(l => box(pants, 1, 2, 1, 0, -1, 0, l));
    } else {
      box(shirt, 2, 1.52, 1, 0, 3.24, 0); box(shirt, 1.96, 0.42, 0.98, 0, 2.23, 0);
      arms.forEach(a => { box(skin, 0.96, 0.92, 0.96, 0, 0.04, 0, a); box(skin, 0.92, 0.72, 0.92, 0, -0.82, 0, a); box(skin, 0.96, 0.28, 0.96, 0, -1.36, 0, a); });
      legs.forEach(l => { box(pants, 0.96, 0.9, 0.96, 0, -0.47, 0, l); box(pants, 0.92, 0.74, 0.92, 0, -1.31, 0, l); box(pants, 0.96, 0.28, 0.98, 0, -1.86, 0, l); });
    }
    g.userData.rArm = arms[0]; g.userData.arms = arms; g.userData.legs = legs;
    return g;
  }
  let rig = null;
  function refreshRig() {
    if (rig) rigHolder.remove(rig);
    rig = null;
    const at = ATTACH[state.attach];
    if (state.rig !== 'none' && !at.prop) {
      rig = buildRig(state.rig); rigHolder.add(rig);
      rig.userData.rArm.rotation.x = at.tool ? Math.PI / 2 : 0;
    }
    marker.position.set(...at.pos);
  }
  const marker = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffc928', transparent: true, opacity: 0.9, depthTest: false }));
  marker.renderOrder = 5; scene.add(marker);

  /* ---------------- building parts ---------------- */
  function makeMaterial(o, thumb) {
    const M = MATS[o.mat] || MATS.Plastic, color = new THREE.Color(o.color);
    let op = 1 - o.alpha; if (M.glass && o.kind !== 'rbx') op = Math.min(op, 0.55);
    let m;
    if (o.kind === 'rbx') m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, envMapIntensity: 0.6 });
    else if (M.neon) m = new THREE.MeshBasicMaterial({ color });
    else if (M.ff) { m = new THREE.MeshBasicMaterial({ color, blending: THREE.AdditiveBlending, depthWrite: false }); op = Math.min(op, 0.45); }
    else m = new THREE.MeshStandardMaterial({ color, roughness: M.r, metalness: thumb ? M.m * 0.35 : M.m, envMapIntensity: 0.9 });
    m.userData.baseOp = op;
    m.transparent = op < 1 || o.fx.flash; m.opacity = op;
    return m;
  }
  let stencilN = 0;
  const freeGroup = g => { g.userData.mat.dispose(); if (g.userData.omat) g.userData.omat.dispose(); g.userData.fmats.forEach(m => m.dispose()); };
  const SHEET = new THREE.PlaneGeometry(1, 1), CARD = new THREE.PlaneGeometry(1, 1).rotateY(Math.PI);
  function buildGroup(o, thumb) {
    const g = new THREE.Group(), an = new THREE.Group(), mat = makeMaterial(o, thumb), meshes = [];
    g.position.set(...o.pos); g.rotation.set(o.rot[0] * DEG, o.rot[1] * DEG, o.rot[2] * DEG); g.add(an);
    an.matrixAutoUpdate = false;
    const glowy = o.kind !== 'rbx' && (o.mat === 'Neon' || o.mat === 'ForceField');
    for (const p of bake(o)) {
      const m = new THREE.Mesh(GEO[p.shape], mat);
      m.position.copy(p.pos); m.quaternion.copy(p.q); m.scale.copy(p.size); m.userData.bloom = glowy;
      if (p.shape === 'Mesh') {   // an item from Roblox; a flat picture stands there until its real shape is loaded
        const r = o.asset ? RBX.get(o.asset) : {}; m.geometry = r.geo || GEO.Block;
        if (r.geo) mat.map = o.plain ? null : r.skin;
        else if (r.flat) { const s = Math.max(p.size.x, p.size.y) * 1.35; m.geometry = CARD; m.scale.set(s, s, 1); mat.map = r.flat; mat.side = THREE.DoubleSide; mat.alphaTest = 0.4; }
        else mat.wireframe = true;
      }
      an.add(m); meshes.push(m);
    }
    const fmats = [];
    if (o.faces) Object.keys(o.faces).forEach(k => {   // the pictures on the sides
      PIC.layers(o.faces[k]).forEach(([deep, pic]) => {
      const f = PIC.sideFrame(o, k, 0.008, deep), map = PIC.texture(pic);
      const fm = glowy ? new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.5 }) : new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.5, roughness: 0.7, envMapIntensity: 0.6 });
      const s = new THREE.Mesh(SHEET, fm); s.position.copy(f.pos); s.quaternion.copy(f.q); s.scale.set(f.w, f.h, 1); s.raycast = () => {};
      an.add(s); fmats.push(fm);
      });
    });
    let omat = null;
    if (o.fx.outline) {
      // A slightly bigger copy seen from the inside makes the outline. The part marks the pixels it covers,
      // and the outline is only drawn outside of them, so no lines show up in the middle of a shape.
      const ref = (stencilN++ % 255) + 1, t = 0.035;
      mat.stencilWrite = true; mat.stencilRef = ref; mat.stencilFunc = THREE.AlwaysStencilFunc; mat.stencilZPass = THREE.ReplaceStencilOp;
      omat = new THREE.MeshBasicMaterial({ color: o.fx.outlineColor, side: THREE.BackSide, transparent: true, stencilWrite: true, stencilRef: ref, stencilFunc: THREE.NotEqualStencilFunc });
      meshes.forEach(m => {
        const hull = new THREE.Mesh(m.geometry, omat); hull.scale.set(1 + 2 * t / m.scale.x, 1 + 2 * t / m.scale.y, 1 + 2 * t / m.scale.z);
        hull.renderOrder = 2; hull.raycast = () => {}; m.add(hull);
      });
    }
    let light = null;
    if (o.fx.glow && !thumb) { light = new THREE.PointLight(o.fx.glowColor, 1, o.fx.glowRange, 1.6); an.add(light); }
    g.userData = { id: o.id, anim: an, mat, omat, fmats, meshes, light };
    return g;
  }
  const itemRoot = new THREE.Group(); scene.add(itemRoot);
  const groups = new Map();   // part id -> its 3D object
  function rebuild(o) {
    const old = groups.get(o.id);
    if (old) { itemRoot.remove(old); freeGroup(old); }
    const g = buildGroup(o); groups.set(o.id, g); itemRoot.add(g);
    if (sel === o.id) attachGizmo();
  }
  function rebuildAll() {
    groups.forEach(g => { itemRoot.remove(g); freeGroup(g); }); groups.clear();
    state.objects.forEach(o => { const g = buildGroup(o); groups.set(o.id, g); itemRoot.add(g); });
    [emitters, trails].forEach(map => map.forEach((e, id) => { if (!getObj(id)) { e.dispose(); map.delete(id); } }));
    attachGizmo();
  }

  /* ---------------- gizmo + selection ---------------- */
  const tc = new THREE.TransformControls(camera, canvas);
  tc.setSize(0.85); scene.add(tc);
  const pivot = new THREE.Object3D(); scene.add(pivot);
  const selBox = new THREE.Box3Helper(new THREE.Box3(), 0xffc928); selBox.visible = false; scene.add(selBox);
  let dragStart = null;

  function attachGizmo() {
    tc.detach();
    if (multi) { multi = multi.filter(id => groups.get(id)); if (!multi.length) { multi = null; selGroup = null; } }
    const modeling = tool === 'model';   // the model tool has its own arrows, one on every side
    if (multi) {
      pivot.position.copy(centerOf(picked())); pivot.quaternion.identity(); pivot.scale.set(1, 1, 1); pivot.updateMatrix();
      if (!modeling) tc.attach(pivot);
    } else if (sel && groups.get(sel)) { if (!modeling) tc.attach(groups.get(sel)); }
    else sel = null;
    if (!modeling) { tc.setMode(tool); tc.setSpace(tool === 'translate' ? 'world' : 'local'); }
    tc.setTranslationSnap(snap ? 0.25 : null); tc.setRotationSnap(snap ? 15 * DEG : null); tc.setScaleSnap(snap ? 0.1 : null);
  }
  const ptr = { x: 0, y: 0 }, ptr0 = { x: 0, y: 0 };
  ['pointermove', 'pointerdown'].forEach(n => window.addEventListener(n, e => { ptr.x = e.clientX; ptr.y = e.clientY; }, true));
  function readGroup(o, g) {
    o.pos = g.position.toArray().map(r3);
    o.rot = [g.rotation.x, g.rotation.y, g.rotation.z].map(a => r3(a / DEG));
  }
  tc.addEventListener('dragging-changed', e => {
    orbit.enabled = !e.value;
    if (e.value) {
      ptr0.x = ptr.x; ptr0.y = ptr.y;
      if (multi) {
        pivot.updateMatrix();
        dragStart = { inv: pivot.matrix.clone().invert(), items: picked().map(o => { const g = groups.get(o.id); g.updateMatrix(); return { o, m: g.matrix.clone(), s: o.scale.slice() }; }) };
      }
    } else {
      if (multi) rebuildAll();
      else {
        const o = getObj(sel), g = groups.get(sel);
        if (o && g) {
          readGroup(o, g);
          o.scale = o.scale.map((s, i) => Math.max(0.03, r3(s * Math.abs(g.scale.getComponent(i)))));
          rebuild(o);
        }
      }
      dragStart = null; commit();
    }
  });
  tc.addEventListener('objectChange', () => {
    // gentle whole-size dragging: right/up = bigger, left/down = smaller
    if (tool === 'scale' && (tc.axis === 'XYZ' || multi) && tc.object) tc.object.scale.setScalar(Math.min(8, Math.max(0.1, Math.exp(((ptr.x - ptr0.x) - (ptr.y - ptr0.y)) * 0.006))));
    else if (tool === 'scale' && tc.object) tc.object.scale.set(...tc.object.scale.toArray().map(v => Math.min(8, Math.max(0.1, Math.abs(v)))));
    if (multi && dragStart) {
      pivot.updateMatrix();
      const M = pivot.matrix.clone().multiply(dragStart.inv), f = Math.cbrt(Math.abs(M.determinant()));
      const p = V(), q = new THREE.Quaternion(), s = V();
      dragStart.items.forEach(it => {
        const g = groups.get(it.o.id);
        M.clone().multiply(it.m).decompose(p, q, s);
        g.position.copy(p); g.quaternion.copy(q); g.scale.set(f, f, f);
        readGroup(it.o, g); it.o.scale = it.s.map(v => Math.max(0.03, r3(v * f)));
      });
    }
  });

  // on a phone only one panel fits under the 3D view
  const small = () => window.matchMedia('(max-width: 900px), (max-height: 520px)').matches;
  function setSheet(w) {
    document.body.classList.toggle('sheet-left', w === 'left'); document.body.classList.toggle('sheet-right', w === 'right');
    document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.sheet === w));
  }
  document.querySelectorAll('#nav button').forEach(b => b.addEventListener('click', () => setSheet(b.classList.contains('on') ? '' : b.dataset.sheet)));
  /* try it: the dummy runs, jumps and dances with the item on */
  const ACTS = [['run', '🏃 Run'], ['jump', '🐸 Jump'], ['dance', '🕺 Dance']];
  let act = null, actT = 0;
  function poseRig() {
    if (!act) return;
    let x = 0, y = 0, z = 0, ry = 0, arm = [0, 0], leg = [0, 0]; const t = actT;
    if (act === 'run') {
      const a = t * 1.3, s = Math.sin(t * 9) * 0.9; x = 1.7 * Math.cos(a); z = 1.7 * Math.sin(a); y = Math.abs(Math.sin(t * 9)) * 0.14; ry = Math.PI - a; arm = [s, -s]; leg = [-s, s];
    } else if (act === 'jump') {
      const k = Math.abs(Math.sin(t * 3.2)); y = k * 1.7; arm = [k * 2.8, k * 2.8]; leg = [k * 0.5, -k * 0.4];
    } else {
      const b = Math.sin(t * 6); y = Math.abs(b) * 0.22; ry = Math.sin(t * 1.5) * 1.1 + (t % 6 > 5 ? (t % 6 - 5) * TAU : 0); arm = [1.9 + b, 1.9 - b]; leg = [b * 0.4, -b * 0.4];
    }
    [rigHolder, itemRoot].forEach(g => { g.position.set(x, y, z); g.rotation.y = ry; });
    if (rig) { rig.userData.legs.forEach((l, i) => { l.rotation.x = leg[i]; }); rig.userData.arms.forEach((a, i) => { if (i || !ATTACH[state.attach].tool) a.rotation.x = arm[i]; }); }
  }
  function stopAct() {
    if (!act) return;
    act = null; [rigHolder, itemRoot].forEach(g => { g.position.set(0, 0, 0); g.rotation.y = 0; g.updateMatrixWorld(true); });
    refreshRig(); marker.visible = true; $('btnAct').textContent = T('🏃 Try it'); $('btnAct').classList.remove('on');
  }
  function nextAct() {
    if (state.rig === 'none' || ATTACH[state.attach].prop) return toast('The dummy is hidden right now.');
    const i = ACTS.findIndex(a => a[0] === act) + 1;
    if (i >= ACTS.length) { stopAct(); lookAtItem(); return; }
    if (!act) {
      select(null); const back = ['back', 'tail'].includes(state.attach) ? 1 : -1, far = camera.aspect < 1 ? 1.5 : 1;
      orbit.target.set(0, 3.2, 0); camera.position.set(4.5 * far, 3.2 + 2.2 * far, 10.5 * far * back); orbit.update();
      toast('Click again for the next move.');
    }
    act = ACTS[i][0]; actT = 0; marker.visible = false; $('btnAct').textContent = T(ACTS[i][1]); $('btnAct').classList.add('on'); beep('pop'); star('try');
  }
  function afterSelect() {
    if (sel || multi) stopAct();
    if (small() && (sel || multi) && !joinMode && !brush) setSheet('right');
    attachGizmo(); renderProps(); renderParts();
    $('btnAll').classList.toggle('on', isAll());
  }
  function select(id) { sel = id; multi = null; selGroup = null; afterSelect(); }
  function selectMulti(ids, gid) {
    if (!ids.length) return select(null);
    if (ids.length === 1 && !gid) return select(ids[0]);
    sel = null; multi = ids.slice(); selGroup = gid || null; afterSelect();
  }
  const selectGroup = gid => selectMulti(members(gid).map(o => o.id), gid);
  function clickPart(id, additive) {
    const o = getObj(id); if (!o) return select(null);
    if (brush && !additive) {
      const b = JSON.parse(brush);
      o.color = b.color; o.mat = b.mat; o.alpha = b.alpha; o.fx = Object.assign({}, FX0, b.fx); o.faces = PIC.normFaces(b.faces); if (!o.faces) delete o.faces;
      rebuild(o); commit(); return;
    }
    if (additive) {
      const ids = multi ? multi.slice() : sel ? [sel] : [], i = ids.indexOf(id);
      if (i >= 0) ids.splice(i, 1); else ids.push(id);
      return selectMulti(ids, null);
    }
    const inSame = o.group && (selGroup === o.group || (sel && (getObj(sel) || {}).group === o.group));
    if (o.group && !inSame) selectGroup(o.group); else select(id);
  }
  const ray = new THREE.Raycaster(); let down = null;
  function aim(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, camera);
  }
  canvas.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, gizmo: !!tc.axis };
    const fb = faceAt(e), o = getObj(sel), g = groups.get(sel);
    if (fb && o && g) {
      const f = fb.userData.face;
      faceDrag = { o, f, n: f.dir.clone().applyQuaternion(g.quaternion), p0: fb.position.clone(), s0: o.scale[f.axis], pos0: V(...o.pos) };
      faceDrag.t0 = axisT(faceDrag) || 0; down.gizmo = true; orbit.enabled = false;
    }
  });
  canvas.addEventListener('pointerup', e => {
    if (!down || down.gizmo || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    const additive = joinMode || e.shiftKey || e.ctrlKey || e.metaKey;
    aim(e);
    const hit = ray.intersectObjects(itemRoot.children, true)[0];
    if (texMode) { if (hit) { const g = hit.object.parent.parent, id = g.userData.id, side = sideOfHit(hit, g); setTexMode(false); select(id); texDialog(id, side); } return; }
    if (hit) clickPart(hit.object.parent.parent.userData.id, additive); else if (!additive && !brush) select(null);
  });

  /* ---------------- modeling: pull one side of a part in or out ---------------- */
  // Six arrows, one on every side. Pulling one moves only that side; the other side stays where it is.
  const faceRoot = new THREE.Group(); faceRoot.visible = false; scene.add(faceRoot);
  const faceGeo = new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.1, 0.3], [0.22, 0.3], [0, 0.62]].map(p => new THREE.Vector2(p[0], p[1])), 20);
  const faceBtns = [0, 1, 2, 3, 4, 5].map(i => {
    const axis = i >> 1, sign = i % 2 ? -1 : 1;
    const m = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ color: ['#ff4d6d', '#2ecc71', '#33a0ff'][axis], transparent: true, depthTest: false }));
    m.renderOrder = 6; m.userData.face = { axis, sign, dir: V(axis === 0 ? sign : 0, axis === 1 ? sign : 0, axis === 2 ? sign : 0) };
    faceRoot.add(m); return m;
  });
  let faceDrag = null, faceHot = null, brush = null;
  function faceAt(e) {
    if (!faceRoot.visible) return null;
    aim(e); const hit = ray.intersectObjects(faceBtns, false)[0];
    return hit ? hit.object : null;
  }
  // how far along the pulled side's line the mouse is
  function axisT(fd) {
    const D = ray.ray.direction, w = fd.p0.clone().sub(ray.ray.origin), b = fd.n.dot(D), den = 1 - b * b;
    return den < 1e-4 ? null : (b * D.dot(w) - fd.n.dot(w)) / den;
  }
  // grow (or shrink) one side of a part by d studs
  function pullSide(o, axis, sign, d) {
    const g = groups.get(o.id), s = Math.min(12, Math.max(0.05, r3(o.scale[axis] + d))), real = s - o.scale[axis];
    const n = V(axis === 0 ? sign : 0, axis === 1 ? sign : 0, axis === 2 ? sign : 0).applyQuaternion(g.quaternion);
    o.scale[axis] = s; o.pos = V(...o.pos).addScaledVector(n, real / 2).toArray().map(r3);
    rebuild(o); star('model');
  }
  window.addEventListener('pointermove', e => {
    if (!faceDrag) {
      if (tool === 'model') { faceHot = e.target === canvas ? faceAt(e) : null; if (!brush) canvas.style.cursor = faceHot ? 'grab' : ''; }
      return;
    }
    aim(e); const fd = faceDrag, t = axisT(fd); if (t == null) return;
    let s = fd.s0 + (t - fd.t0); if (snap) s = Math.round(s / 0.25) * 0.25;
    s = Math.min(12, Math.max(0.05, r3(s)));
    fd.o.scale[fd.f.axis] = s; fd.o.pos = fd.pos0.clone().addScaledVector(fd.n, (s - fd.s0) / 2).toArray().map(r3);
    rebuild(fd.o);
  });
  window.addEventListener('pointerup', () => { if (!faceDrag) return; faceDrag = null; orbit.enabled = true; commit(); star('model'); });
  function placeFaces() {
    const o = tool === 'model' && !texMode && !multi && getObj(sel), g = o && groups.get(sel);
    faceRoot.visible = !!g; if (!g) return;
    const k = camera.position.distanceTo(g.position) * 0.1;
    faceBtns.forEach(b => {
      const f = b.userData.face, d = f.dir.clone().applyQuaternion(g.quaternion);
      b.position.copy(g.position).addScaledVector(d, o.scale[f.axis] / 2 + 0.04);
      b.quaternion.setFromUnitVectors(AX.y, d); b.scale.setScalar(k * (b === faceHot || (faceDrag && faceDrag.f === f) ? 1.3 : 1));
    });
  }
  function setBrush(o) {
    brush = o ? JSON.stringify({ color: o.color, mat: o.mat, alpha: o.alpha, fx: o.fx, faces: o.faces }) : null;
    if (o && texMode) setTexMode(false);
    $('btnBrush').classList.toggle('on', !!brush); canvas.style.cursor = brush ? 'copy' : '';
    if (brush) toast('🖌️ Now click other parts to give them the same look. Click Look again to stop.');
  }
  function focusSel() {
    const ids = multi || (sel ? [sel] : state.objects.map(o => o.id)), b = new THREE.Box3();
    itemRoot.updateMatrixWorld(true);
    ids.forEach(id => { const g = groups.get(id); if (g) g.userData.meshes.forEach(m => b.expandByObject(m)); });
    if (b.isEmpty()) return lookAtItem();
    const sp = b.getBoundingSphere(new THREE.Sphere()), dir = camera.position.clone().sub(orbit.target).normalize();
    orbit.target.copy(sp.center); camera.position.copy(sp.center).addScaledVector(dir, Math.max(3, sp.radius * 3.4)); orbit.update();
  }

  /* ---------------- grouping ---------------- */
  function setJoin(v) {
    joinMode = v; $('btnJoin').classList.toggle('on', v);
    if (v) toast('Click all the parts you want to stick together.');
  }
  function groupPicked() {
    const objs = picked(); if (objs.length < 2) return toast('Pick two or more parts first.');
    const g = normGroup({ name: 'Group ' + (state.groups.length + 1) });
    state.groups.push(g); objs.forEach(o => { o.group = g.id; });
    setJoin(false); tidyGroups(); selectGroup(g.id); commit();
    toast('Stuck together! Click once for the group, click again for one part.'); beep('pop'); star('join');
  }
  function ungroup(gid) {
    const ids = members(gid).map(o => o.id);
    state.objects.forEach(o => { if (o.group === gid) delete o.group; });
    tidyGroups(); selectMulti(ids, null); commit(); toast('The parts are free again.');
  }

  /* ---------------- particles + trails ---------------- */
  function dotTex(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (kind === 'sparkle') {
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#fff'; g.beginPath();
      g.moveTo(32, 2); g.lineTo(35, 29); g.lineTo(62, 32); g.lineTo(35, 35); g.lineTo(32, 62); g.lineTo(29, 35); g.lineTo(2, 32); g.lineTo(29, 29); g.fill();
    } else {
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(kind === 'fire' ? 0.35 : 0.5, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    }
    return new THREE.CanvasTexture(c);
  }
  const PTEX = { sparkle: dotTex('sparkle'), fire: dotTex('fire'), smoke: dotTex('smoke') };
  const emitters = new Map(), trails = new Map(), GAIN = { value: 1 };   // GAIN keeps piles of particles from glowing pure white
  const midMesh = g => { const ms = g.userData.meshes; return ms[ms.length >> 1]; };
  class Emitter {
    constructor() {
      this.max = 280; this.list = []; this.acc = 0;
      const g = new THREE.BufferGeometry();
      this.pos = new Float32Array(this.max * 3); this.col = new Float32Array(this.max * 4); this.siz = new Float32Array(this.max);
      g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
      g.setAttribute('acol', new THREE.BufferAttribute(this.col, 4));
      g.setAttribute('asize', new THREE.BufferAttribute(this.siz, 1));
      this.mat = new THREE.ShaderMaterial({
        uniforms: { map: { value: null }, uScale: { value: 1 }, uGain: GAIN }, transparent: true, depthWrite: false,
        vertexShader: 'attribute float asize; attribute vec4 acol; varying vec4 vCol; uniform float uScale; void main(){ vCol=acol; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=asize*uScale/-mv.z; gl_Position=projectionMatrix*mv; }',
        fragmentShader: 'uniform sampler2D map; uniform float uGain; varying vec4 vCol; void main(){ vec4 t=texture2D(map,gl_PointCoord); gl_FragColor=vec4(vCol.rgb*t.rgb, vCol.a*t.a*uGain); }',
      });
      this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; scene.add(this.points);
    }
    get empty() { return !this.list.length; }
    dispose() { scene.remove(this.points); this.points.geometry.dispose(); this.mat.dispose(); }
    update(dt, o, g, on) {
      const c = particleCfg(o.fx), add = c.glow >= 0.5;
      this.mat.uniforms.map.value = PTEX[c.tex];
      this.mat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * DEG / 2));
      this.mat.blending = add ? THREE.AdditiveBlending : THREE.NormalBlending;
      this.points.userData.bloom = add;
      if (on) {
        this.acc += Math.min(c.rate, 150) * dt;
        const root = midMesh(g), q = root.getWorldQuaternion(new THREE.Quaternion());
        while (this.acc >= 1) {
          this.acc -= 1; if (this.list.length >= this.max) continue;
          const pos = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).applyMatrix4(root.matrixWorld);
          let dir;
          const rnd = V(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
          if (c.spread >= 170) dir = rnd.lengthSq() > 0.0001 ? rnd.normalize() : V(0, 1, 0);
          else dir = V(0, 1, 0).applyQuaternion(q).addScaledVector(rnd, Math.tan(Math.min(c.spread, 80) * DEG) * 0.7).normalize();
          const sp = c.speed[0] + Math.random() * (c.speed[1] - c.speed[0]);
          this.list.push({ pos, vel: dir.multiplyScalar(sp), age: 0, life: c.life[0] + Math.random() * (c.life[1] - c.life[0]), hue: Math.random() });
        }
      }
      const c1 = new THREE.Color(c.c1), c2 = new THREE.Color(c.c2), tmp = new THREE.Color();
      const a0 = c.tex === 'smoke' ? 0.55 : 1;
      let n = 0;
      for (let i = this.list.length - 1; i >= 0; i--) {
        const p = this.list[i]; p.age += dt;
        if (p.age >= p.life) { this.list.splice(i, 1); continue; }
        p.vel.y += c.acc * dt; p.pos.addScaledVector(p.vel, dt);
        const t = p.age / p.life;
        if (c.rainbow) tmp.setHSL((p.hue + t * 0.4) % 1, 1, 0.6, SRGB); else tmp.copy(c1).lerp(c2, t);
        const al = a0 * (t < 0.7 ? 1 - 0.3 * (t / 0.7) : 0.7 * (1 - (t - 0.7) / 0.3));
        this.pos.set([p.pos.x, p.pos.y, p.pos.z], n * 3);
        this.col.set([tmp.r, tmp.g, tmp.b, al], n * 4);
        this.siz[n] = Math.max(0.001, c.size[0] + (c.size[1] - c.size[0]) * t) * 1.25;
        n++;
      }
      const geo = this.points.geometry; geo.setDrawRange(0, n);
      geo.attributes.position.needsUpdate = geo.attributes.acol.needsUpdate = geo.attributes.asize.needsUpdate = true;
    }
  }
  class Trail {
    constructor() {
      this.max = 64; this.list = []; this.since = 0;
      const g = new THREE.BufferGeometry(), idx = [];
      this.pos = new Float32Array(this.max * 6); this.col = new Float32Array(this.max * 8);
      g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(this.col, 4));
      for (let i = 0; i < this.max - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      g.setIndex(idx);
      this.mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.userData.bloom = true; scene.add(this.mesh);
    }
    get empty() { return this.list.length < 2; }
    dispose() { scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); }
    update(dt, o, g, on) {
      const life = o.fx.trailLife, L = this.list;
      L.forEach(p => { p.age += dt; });
      while (L.length && L[0].age > life) L.shift();
      if (on) {
        const mw = g.userData.anim.matrixWorld, hy = o.scale[1] / 2, a = V(0, hy, 0).applyMatrix4(mw), b = V(0, -hy, 0).applyMatrix4(mw);
        const lastP = L[L.length - 1]; this.since += dt;
        if (lastP && L.length > 1 && this.since < life / (this.max - 4)) { lastP.a = a; lastP.b = b; lastP.age = 0; }
        else { L.push({ a, b, age: 0 }); this.since = 0; if (L.length > this.max) L.shift(); }
      }
      const c = new THREE.Color(o.fx.trailColor);
      L.forEach((p, i) => {
        const al = Math.max(0, 1 - p.age / life) * 0.75;
        this.pos.set([p.a.x, p.a.y, p.a.z, p.b.x, p.b.y, p.b.z], i * 6);
        this.col.set([c.r, c.g, c.b, al, c.r, c.g, c.b, al], i * 8);
      });
      const geo = this.mesh.geometry; geo.setDrawRange(0, Math.max(0, L.length - 1) * 6);
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    }
  }

  /* ---------------- render (with glow for Neon parts) ---------------- */
  const bloomComposer = new THREE.EffectComposer(renderer); bloomComposer.renderToScreen = false;
  bloomComposer.addPass(new THREE.RenderPass(scene, camera));
  bloomComposer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.25, 0));
  const finalComposer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(256, 256, { samples: 4, stencilBuffer: true }));
  finalComposer.addPass(new THREE.RenderPass(scene, camera));
  finalComposer.addPass(new THREE.ShaderPass(new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, bloomTexture: { value: bloomComposer.renderTarget2.texture } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform sampler2D bloomTexture; varying vec2 vUv; void main(){ gl_FragColor=texture2D(tDiffuse,vUv)+vec4(texture2D(bloomTexture,vUv).rgb,0.0); }',
  }), 'tDiffuse'));
  finalComposer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  function walk(o, fn) { if (!o.visible) return; if (fn(o) === false) return; for (const c of o.children) walk(c, fn); }
  function renderFrame() {
    const swapped = [], hidden = [], bg = scene.background;
    walk(scene, o => {
      if (o === tc) { hidden.push(o); o.visible = false; return false; }
      if (o.userData.bloom) return;
      if (o.isMesh) { if (o.material.transparent) { hidden.push(o); o.visible = false; } else { swapped.push([o, o.material]); o.material = blackMat; } }
      else if (o.isLine || o.isPoints || o.isSprite) { hidden.push(o); o.visible = false; }
    });
    scene.background = BLACK; GAIN.value = 0.3;
    bloomComposer.render();
    scene.background = bg; GAIN.value = 1;
    swapped.forEach(([o, m]) => { o.material = m; }); hidden.forEach(o => { o.visible = true; });
    finalComposer.render();
  }
  function resize() {
    const w = view.clientWidth, hh = view.clientHeight; if (!w || !hh) return;
    const dpr = renderer.getPixelRatio();
    renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix();
    bloomComposer.setSize(w, hh); finalComposer.setSize(w * dpr, hh * dpr);
  }
  new ResizeObserver(resize).observe(view);

  /* ---------------- animation ---------------- */
  const clock = new THREE.Clock(); let time = 0;
  const AX = { x: V(1, 0, 0), y: V(0, 1, 0), z: V(0, 0, 1) }, ONE = V(1, 1, 1), box = new THREE.Box3();
  const mT = new THREE.Matrix4(), mG = new THREE.Matrix4(), mA = new THREE.Matrix4(), cT = new THREE.Color();
  // moves matrix M the same way the Roblox script moves a joint. C = the point an orbit circles around.
  function motion(fx, M, C) {
    if (fx.orbit) M.premultiply(mT.makeTranslation(-C.x, -C.y, -C.z)).premultiply(mT.makeRotationY(time * fx.orbitSpeed * TAU)).premultiply(mT.makeTranslation(C.x, C.y, C.z));
    let x = 0, y = 0, z = 0;
    if (fx.bob) y += Math.sin(time * fx.bobSpeed * TAU) * fx.bobAmp;
    if (fx.hop) y += Math.abs(Math.sin(time * fx.hopSpeed * Math.PI)) * fx.hopAmp;
    if (fx.shake) { const s = time * fx.shakeSpeed; x += Math.sin(s * 37) * fx.shakeAmt; y += Math.sin(s * 41 + 1) * fx.shakeAmt; z += Math.sin(s * 29 + 2) * fx.shakeAmt; }
    if (x || y || z) M.premultiply(mT.makeTranslation(x, y, z));
    if (fx.spin) M.multiply(mT.makeRotationAxis(AX[fx.spinAxis], fx.spinSpeed * DEG * time));
    if (fx.swing) M.multiply(mT.makeRotationAxis(AX[fx.swingAxis], Math.sin(time * fx.swingSpeed * TAU) * fx.swingAngle * DEG));
    return M;
  }
  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05); if (playing) time += dt;
    orbit.update();
    if (act) { actT += dt; poseRig(); }
    const A = attachPos(), move = playing && !tc.dragging;
    const gInfo = {};
    state.groups.forEach(gr => {
      const P = centerOf(members(gr.id)), info = { P, W: null };
      if (move && hasMotion(gr.fx)) info.W = motion(gr.fx, new THREE.Matrix4().makeTranslation(P.x, P.y, P.z), A).multiply(mT.makeTranslation(-P.x, -P.y, -P.z));
      gInfo[gr.id] = info;
    });
    for (const o of state.objects) {
      const g = groups.get(o.id); if (!g) continue;
      const fx = o.fx, u = g.userData, an = u.anim, mat = u.mat, gi = o.group && gInfo[o.group];
      if (move && (hasMotion(fx) || fx.pulse || (gi && gi.W))) {
        mG.compose(g.position, g.quaternion, ONE);
        motion(fx, mA.copy(mG), gi ? gi.P : A);
        if (gi && gi.W) mA.premultiply(gi.W);
        if (fx.pulse) { const k = 1 + Math.sin(time * fx.pulseSpeed * TAU) * fx.pulseAmt; mA.multiply(mT.makeScale(k, k, k)); }
        an.matrix.copy(mG.invert()).multiply(mA);
      } else an.matrix.identity();
      if (fx.rainbow && playing) mat.color.setHSL((time * fx.rainbowSpeed) % 1, 1, 0.58, SRGB);
      else if (fx.disco && playing) mat.color.setHSL((Math.floor(time * fx.discoSpeed) * 0.381966) % 1, 1, 0.58, SRGB);
      else { mat.color.set(o.color); if (fx.fade && playing) mat.color.lerp(cT.set(fx.fadeColor), (Math.sin(time * fx.fadeSpeed * TAU) + 1) / 2); }
      const k = fx.flash && playing ? (Math.sin(time * fx.flashSpeed * TAU) + 1) / 2 : 0;
      mat.opacity = mat.userData.baseOp * (1 - k * 0.85);
      if (u.light) { u.light.color.set(fx.glowColor); if ((fx.rainbow || fx.disco) && playing) u.light.color.copy(mat.color); u.light.intensity = fx.glowBright * 0.6 * (1 - k * 0.85); }
      let em = emitters.get(o.id), tr = trails.get(o.id);
      if (fx.parts && !em) { em = new Emitter(); emitters.set(o.id, em); }
      if (fx.trail && !tr) { tr = new Trail(); trails.set(o.id, tr); }
      if (em || tr) g.updateMatrixWorld(true);
      if (em) { em.update(playing ? dt : 0, o, g, fx.parts && playing); if (!fx.parts && em.empty) { em.dispose(); emitters.delete(o.id); } }
      if (tr) { tr.update(playing ? dt : 0, o, g, fx.trail && playing); if (!fx.trail && tr.empty) { tr.dispose(); trails.delete(o.id); } }
    }
    selBox.visible = false;
    if ((sel || multi) && state.objects.length) {
      box.makeEmpty();
      (multi || [sel]).forEach(id => { const g = groups.get(id); if (g) g.userData.meshes.forEach(m => box.expandByObject(m)); });
      if (!box.isEmpty()) { selBox.box.copy(box).expandByScalar(0.04); selBox.visible = true; }
    }
    marker.scale.setScalar(1 + 0.25 * Math.sin(performance.now() / 250));
    placeFaces();
    renderFrame();
  }

  /* ---------------- thumbnails ---------------- */
  const tRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  tRenderer.setSize(160, 160); tRenderer.outputEncoding = THREE.sRGBEncoding;
  const tScene = new THREE.Scene(), tCam = new THREE.PerspectiveCamera(30, 1, 0.1, 200), tHold = new THREE.Group();
  tScene.add(new THREE.HemisphereLight(0xffffff, 0x666688, 0.85)); tScene.add(tHold);
  const tSun = new THREE.DirectionalLight(0xffffff, 0.8); tSun.position.set(3, 6, -5); tScene.add(tSun);
  function makeThumb(objs, fromBehind, dir) {
    tHold.clear();
    objs.forEach(o => tHold.add(buildGroup(normObj(o), true)));
    const b = new THREE.Box3().setFromObject(tHold), s = new THREE.Sphere(); b.getBoundingSphere(s);
    const d = Math.max(s.radius, 0.2) / Math.sin(15 * DEG) * 1.02;
    tCam.position.copy(s.center).add((dir ? dir.clone().multiplyScalar(2.2).add(V(0.45, dir.y ? 0 : 0.5, dir.z ? 0 : -0.45)) : V(0.45, 0.4, fromBehind ? 1 : -1)).normalize().multiplyScalar(d)); tCam.lookAt(s.center);
    tRenderer.render(tScene, tCam);
    tHold.children.forEach(freeGroup);
    return tRenderer.domElement.toDataURL('image/png');
  }
  const kindThumb = {}, tplThumb = {}, matThumb = {}, partPic = o => o.kind === 'rbx' ? RBX.url(o.asset) : kindThumb[o.kind];

  /* ---------------- sounds, missions, ideas ---------------- */
  const SND = { add: [[520, .09], [780, .12]], del: [[300, .1, 'triangle'], [180, .14, 'triangle']], pop: [[660, .07]], magic: [[880, .06], [1175, .06], [1568, .12]],
    star: [[784, .08], [1175, .2]], win: [[523, .1], [659, .1], [784, .1], [1047, .3]] };
  let actx = null, muted = stored('itemmaker_mute') === '1';
  function beep(kind) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      let t = actx.currentTime;
      SND[kind].forEach(n => {
        const osc = actx.createOscillator(), g = actx.createGain(); osc.type = n[2] || 'sine'; osc.frequency.setValueAtTime(n[0], t);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + n[1]);
        osc.connect(g); g.connect(actx.destination); osc.start(t); osc.stop(t + n[1] + 0.02); t += n[1] * 0.7;
      });
    } catch (e) { /* no sound on this device */ }
  }
  function confetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < 70; i++) {
      const d = h('i', { style: 'left:' + Math.random() * 100 + '%;background:' + COLORS[6 + Math.floor(Math.random() * 18)] + ';animation-duration:' + (1.6 + Math.random() * 1.6) + 's;animation-delay:' + Math.random() * 0.5 + 's;transform:rotate(' + Math.random() * 360 + 'deg)' });
      $('confetti').append(d); setTimeout(() => d.remove(), 4200);
    }
  }
  // missions: try each thing once and earn its star
  const MISSIONS = [['add', '🧊', 'Add a shape'], ['paint', '🎨', 'Paint a part'], ['model', '🧲', 'Pull a side with Model'], ['fx', '✨', 'Switch on an effect'],
    ['join', '🔗', 'Stick parts together'], ['twin', '⇋', 'Make a twin or make more'], ['piece', '⭐', 'Save a piece'], ['photo', '📷', 'Take a photo'], ['send', '🚀', 'Send it to Roblox'],
    ['mirror', '🦋', 'Build with the mirror'], ['try', '🏃', 'Let the dummy run'], ['card', '🃏', 'Make a trading card'],
    ['tex', '🖼️', 'Paint a side'], ['rbx', '🛍️', 'Use a Roblox item']];
  let done = {}; try { done = JSON.parse(stored('itemmaker_stars') || '{}') || {}; } catch (e) { done = {}; }
  const starCount = () => MISSIONS.filter(m => done[m[0]]).length;
  const syncStars = () => { $('btnStars').textContent = '⭐ ' + starCount() + '/' + MISSIONS.length; };
  function star(id) {
    if (done[id]) return;
    done[id] = 1; store('itemmaker_stars', JSON.stringify(done)); syncStars();
    const m = MISSIONS.find(x => x[0] === id), all = starCount() === MISSIONS.length;
    setTimeout(() => { beep(all ? 'win' : 'star'); toast(all ? '🏆 All stars earned! You are a master maker!' : '⭐ Star earned: ' + m[2]); if (all) confetti(); }, 1300);
  }
  function starsDialog() {
    const all = starCount() === MISSIONS.length;
    openModal(h('h2', null, '⭐ My missions'), h('p', null, all ? 'You earned every star. You are a master maker! 🏆' : 'Try each thing once to earn its star.'),
      h('div', { class: 'missions' }, MISSIONS.map(m => h('div', { class: 'mission' + (done[m[0]] ? ' done' : '') }, h('span', { class: 'mi' }, m[1]), h('span', { class: 'mt' }, m[2]), h('span', { class: 'ms' }, done[m[0]] ? '⭐' : '☆')))),
      h('div', { class: 'modalrow' }, h('button', { class: 'btn go', onclick: closeModal }, 'Keep building'), h('button', { class: 'btn', onclick: ideaDialog }, '💡 Give me an idea')));
  }
  const IDEAS = [
    ['fire', 'ice', 'rainbow', 'golden', 'spooky', 'candy', 'robot', 'galaxy', 'jungle', 'tiny', 'giant', 'glowing'],
    ['crown', 'pair of wings', 'sword', 'pet for your shoulder', 'hat', 'jetpack', 'tail', 'shield', 'magic wand', 'mask', 'backpack', 'pair of horns', 'necklace', 'pair of glasses'],
    ['that spins', 'with sparkles', 'with a glowing trail', 'that floats up and down', 'with a twin on the other side', 'made of neon', 'in three colors', 'that blinks', 'with a ring around it', 'with your name on it', 'that jumps'],
  ];
  const IDEAS_DE = [
    ['eine Krone', 'ein Paar Flügel', 'ein Schwert', 'ein Haustier für die Schulter', 'einen Hut', 'ein Jetpack', 'einen Schwanz', 'einen Schild', 'einen Zauberstab', 'eine Maske', 'einen Rucksack', 'ein Paar Hörner', 'eine Halskette', 'eine Brille'],
    ['aus Feuer', 'aus Eis', 'in Regenbogenfarben', 'aus Gold', 'zum Gruseln', 'aus Süßigkeiten', 'im Roboter-Look', 'im Galaxie-Look', 'im Dschungel-Look', 'in winzig', 'in riesig', 'aus Neonlicht'],
    ['mit Glitzer', 'mit leuchtendem Schweif', 'mit Drehung', 'mit Hüpfen', 'mit Blinklicht', 'mit einem Ring drumherum', 'mit deinem Namen drauf', 'mit drei Farben', 'mit einem Stern', 'mit Seifenblasen'],
  ];
  function ideaText() {
    const p = a => a[Math.floor(Math.random() * a.length)], a = p(IDEAS[0]);
    if (getLang() === 'de') return 'Bau ' + IDEAS_DE.map(p).join(' ') + '!';
    return (/^[aeiou]/.test(a) ? 'An ' : 'A ') + a + ' ' + p(IDEAS[1]) + ' ' + p(IDEAS[2]) + '!';
  }
  function ideaDialog() {
    openModal(h('h2', null, 'What to build?'), h('div', { class: 'idea' }, h('span', null, '💡'), document.createTextNode(ideaText())),
      h('div', { class: 'modalrow' }, h('button', { class: 'btn go', onclick: closeModal }, 'I will build it!'), h('button', { class: 'btn', onclick: ideaDialog }, '🎲 Another idea')));
    beep('pop');
  }
  function luckyFx(o) {
    const p = a => a[Math.floor(Math.random() * a.length)], f = {}, shine = p(['parts', 'parts', 'glow', 'outline']);
    f[shine] = true; if (shine === 'parts') f.pPreset = p(Object.keys(PRESETS));
    if (Math.random() < 0.7) f[p(['spin', 'bob', 'swing', 'pulse', 'hop'])] = true;
    if (Math.random() < 0.35) f[p(['rainbow', 'disco', 'fade', 'flash'])] = true;
    f.glowColor = f.trailColor = o.color; o.fx = Object.assign({}, FX0, f);
  }
  function syncMeter() {
    const n = state.objects.reduce((a, o) => a + bake(o).length + PIC.countLayers(o.faces), 0), m = $('meter');
    m.textContent = '🧱 ' + n; m.className = 'chip meter ' + (n > 400 ? 'bad' : n > 150 ? 'warn' : 'ok');
    m.title = T('Your item is made of ' + n + ' Roblox parts. ' + (n > 400 ? 'That is a lot. It can make a game slow.' : n > 150 ? 'That is quite a lot.' : 'That is nice and light.'));
  }

  /* ---------------- state changes ---------------- */
  function save() { try { localStorage.setItem('itemmaker_current', last); } catch (e) { /* storage full or blocked */ } }
  /* mirror mode: two parts can be twins. Changing one changes the other, seen in a mirror that stands at the yellow dot. */
  let mirror = false;
  const mirrorX = () => ATTACH[state.attach].pos[0];
  function pairTwins() {   // finds parts that already look at each other, like the two wings of a ready-made item
    const X = mirrorX(), free = state.objects.filter(o => !o.twin && Math.abs(o.pos[0] - X) > 0.12);
    free.forEach(o => {
      if (o.twin) return;
      const p = free.find(q => q !== o && !q.twin && q.kind === o.kind && Math.abs(q.pos[0] + o.pos[0] - 2 * X) < 0.05 && Math.abs(q.pos[1] - o.pos[1]) < 0.05 && Math.abs(q.pos[2] - o.pos[2]) < 0.05);
      if (p) { o.twin = p.id; p.twin = o.id; }
    });
  }
  function syncMirror() {
    const ids = multi || (sel ? [sel] : []), X = mirrorX(); let changed = false;
    ids.forEach(id => {
      const o = getObj(id); if (!o) return;
      const p = o.twin && getObj(o.twin); if (p && ids.includes(p.id)) return;
      if (Math.abs(o.pos[0] - X) < 0.12) { if (p) { state.objects = state.objects.filter(q => q !== p); delete o.twin; changed = true; } return; }
      if (!p && multi) return;   // new twins only for single parts
      const n = cloneObj(o, true, 2 * X); n.twin = o.id; changed = true; if (o.kind === 'text') n.flip = o.flip;
      if (p) { n.id = p.id; n.name = p.name; n.group = p.group; state.objects[state.objects.indexOf(p)] = n; }
      else { o.twin = n.id; state.objects.push(n); }
    });
    if (changed) { pairTwins(); rebuildAll(); }
  }
  function setMirror(v) {
    mirror = v; $('btnMirror').classList.toggle('on', v); beep('pop');
    if (v) { pairTwins(); toast('Mirror on! Move a part to one side and its twin appears on the other side.'); star('mirror'); }
    if (v && sel) syncMirror();
    commit();
  }
  function commit() {
    tidyGroups();
    if (mirror && JSON.stringify(state) !== last) syncMirror();
    const now = JSON.stringify(state); if (now === last) { renderProps(); return; }
    undoStack.push(last); if (undoStack.length > 80) undoStack.shift(); redoStack = []; last = now; save();
    renderParts(); renderProps(); syncTop();
  }
  function readState(json) {
    const s = JSON.parse(json);
    return {
      name: s.name || 'My Item', rig: ['R15', 'R6', 'none'].includes(s.rig) ? s.rig : 'R15', attach: ATTACH[s.attach] ? s.attach : 'hat',
      objects: (s.objects || []).filter(o => KINDS[o.kind] && (o.kind !== 'rbx' || RBX.okAsset(o.asset))).map(normObj), groups: (s.groups || []).map(normGroup),
    };
  }
  function loadState(json, keepHistory) {
    state = readState(json);
    tidyGroups();
    if (!getObj(sel)) sel = null;
    if (multi) { multi = multi.filter(getObj); if (!multi.length) { multi = null; selGroup = null; } }
    last = JSON.stringify(state);
    if (!keepHistory) { undoStack = []; redoStack = []; }
    refreshRig(); rebuildAll(); renderAll(); save();
  }
  function undo() { if (!undoStack.length) return; redoStack.push(last); loadState(undoStack.pop(), true); }
  function redo() { if (!redoStack.length) return; undoStack.push(last); loadState(redoStack.pop(), true); }

  function attachPos() { return V(...ATTACH[state.attach].pos); }
  function addShape(kind) {
    const at = ATTACH[state.attach], k = KINDS[kind];
    const o = normObj({ kind, scale: k.def.map(v => r3(v * 0.6)), color: COLORS[6 + Math.floor(Math.random() * 18)] });
    if (kind === 'text') { const w = textCells(o.text) * 0.11; o.scale = [r3(w), r3(w), 0.2]; }
    o.pos = attachPos().add(V(...at.spawn)).toArray().map(r3);
    state.objects.push(o); rebuild(o); select(o.id); commit();
    toast(k.name + ' added! Drag the arrows to move it.'); beep('add'); star('add');
  }
  function addTemplate(t, replace) {
    if (replace) { state.objects = []; state.groups = []; }
    if (state.attach !== t.at) { state.attach = t.at; refreshRig(); lookAtItem(); }
    const A = attachPos();
    const gmap = {};
    const made = t.make().map(o => {
      const n = normObj(o); n.pos = [A.x + o.pos[0], A.y + o.pos[1], A.z + o.pos[2]].map(r3);
      if (o.grp) {
        if (!gmap[o.grp]) { gmap[o.grp] = normGroup({ name: o.grp, fx: (t.groups || {})[o.grp] }); state.groups.push(gmap[o.grp]); }
        n.group = gmap[o.grp].id;
      }
      return n;
    });
    state.objects.push(...made);
    if (replace || state.name === 'My Item') state.name = t.name;
    rebuildAll(); selectMulti(made.map(o => o.id), null); commit(); renderAttach();
    return made;
  }
  function setAttach(id) {
    if (id === state.attach) { lookAtItem(); return; }
    const d = V(...ATTACH[id].pos).sub(attachPos());
    state.objects.forEach(o => { o.pos = [o.pos[0] + d.x, o.pos[1] + d.y, o.pos[2] + d.z].map(r3); });
    stopAct(); state.attach = id; refreshRig(); rebuildAll(); lookAtItem(); commit(); renderAttach();
  }
  function lookAtItem() {
    const at = ATTACH[state.attach], t = attachPos().add(V(0, 0.3, 0));
    orbit.target.copy(t); camera.position.copy(t).add(V(...at.cam).multiplyScalar(camera.aspect < 1 ? 1.7 : 1.25)); orbit.update();
  }
  function mirrorFx(fx) {
    if (fx.spinAxis !== 'x') fx.spinSpeed = -fx.spinSpeed;
    if (fx.swingAxis !== 'x') fx.swingAngle = -fx.swingAngle;
    fx.orbitSpeed = -fx.orbitSpeed;
  }
  function cloneObj(o, mirror, shift) {
    const n = normObj(JSON.parse(JSON.stringify(o))); n.id = uid(); delete n.group; delete n.twin;
    if (mirror) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rot[0] * DEG, o.rot[1] * DEG, o.rot[2] * DEG));
      q.set(q.x, -q.y, -q.z, q.w); const e = new THREE.Euler().setFromQuaternion(q);
      n.rot = [e.x, e.y, e.z].map(a => r3(a / DEG)); n.pos[0] = r3(-o.pos[0] + shift); n.flip = !o.flip; mirrorFx(n.fx); n.faces = PIC.mirrorFaces(n.faces);
      n.name = /right/i.test(o.name) ? o.name.replace(/right/i, 'Left') : /left/i.test(o.name) ? o.name.replace(/left/i, 'Right') : o.name + ' twin';
    } else { n.pos[0] = r3(n.pos[0] + shift); n.name = o.name + ' copy'; }
    return n;
  }
  // copies one part, or all picked parts (keeping them a group if they were one)
  function duplicate(objs, mirror, gid) {
    const cx = centerOf(objs).x, shift = mirror ? (Math.abs(cx) < 0.05 ? 1.2 : 0) : 0.7;
    const made = objs.map(o => cloneObj(o, mirror, shift));
    state.objects.push(...made);
    let ng = null;
    if (gid && getGroup(gid)) {
      const src = getGroup(gid); ng = normGroup({ name: src.name + (mirror ? ' twin' : ' copy'), fx: JSON.parse(JSON.stringify(src.fx)) });
      if (mirror) mirrorFx(ng.fx);
      state.groups.push(ng); made.forEach(o => { o.group = ng.id; });
    }
    rebuildAll(); selectMulti(made.map(o => o.id), ng && ng.id); commit(); beep('add'); if (mirror) star('twin');
  }
  // make more copies: in a ring around the yellow dot, in a row, or stacked in a tower
  function repeat(mode, count) {
    const src = multi ? picked() : [getObj(sel)].filter(Boolean); if (!src.length) return;
    const A = attachPos(), made = [];
    const copy = (o, fn) => { const n = normObj(JSON.parse(JSON.stringify(o))); n.id = uid(); delete n.group; delete n.twin; fn(n); made.push(n); };
    if (mode === 'ring') {
      const c = centerOf(src);
      if (Math.hypot(c.x - A.x, c.z - A.z) < 0.15) return toast('Move it sideways, away from the yellow dot, then make a ring.');
      for (let k = 1; k < count; k++) {
        const R = new THREE.Quaternion().setFromAxisAngle(AX.y, TAU * k / count);
        src.forEach(o => copy(o, n => {
          n.pos = V(...o.pos).sub(A).applyQuaternion(R).add(A).toArray().map(r3);
          const e = new THREE.Euler().setFromQuaternion(R.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rot[0] * DEG, o.rot[1] * DEG, o.rot[2] * DEG))));
          n.rot = [e.x, e.y, e.z].map(a => r3(a / DEG));
        }));
      }
    } else if (mode === 'scatter') {   // sprinkle copies around, each a bit different
      const b = new THREE.Box3();
      src.forEach(o => { const g = groups.get(o.id); if (g) g.userData.meshes.forEach(m => b.expandByObject(m)); });
      const R = Math.max(0.5, b.getSize(V()).length() * 0.55);
      for (let k = 1; k < count; k++) {
        const d = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2 * R), f = 0.55 + Math.random() * 0.5, turn = Math.round(Math.random() * 24) * 15;
        src.forEach(o => copy(o, n => {
          n.pos = [o.pos[0] + d.x, o.pos[1] + d.y, o.pos[2] + d.z].map(r3); n.scale = o.scale.map(s => Math.max(0.03, r3(s * f)));
          if (src.length === 1) n.rot[1] = r3(o.rot[1] + turn);
        }));
      }
    } else {
      const b = new THREE.Box3(), ax = mode === 'row' ? 0 : 1;
      src.forEach(o => { const g = groups.get(o.id); if (g) g.userData.meshes.forEach(m => b.expandByObject(m)); });
      const step = Math.max(0.1, b.getSize(V()).getComponent(ax) * 1.04), off = k => mode === 'row' ? (k - (count - 1) / 2) * step : k * step;
      for (let k = 1; k < count; k++) src.forEach(o => copy(o, n => { n.pos[ax] = r3(o.pos[ax] + off(k)); }));
      src.forEach(o => { o.pos[ax] = r3(o.pos[ax] + off(0)); });
    }
    state.objects.push(...made);
    let g = getGroup(selGroup) || (src.length === 1 && getGroup(src[0].group));
    if (!g) { g = normGroup({ name: { ring: 'Ring', row: 'Row', tower: 'Tower', scatter: 'Sprinkle' }[mode] }); state.groups.push(g); }
    src.concat(made).forEach(o => { o.group = g.id; });
    rebuildAll(); selectGroup(g.id); commit();
    beep('add'); star('twin');
    toast('Made ' + count + '! They are stuck together as \u201c' + g.name + '\u201d.');
  }
  const THEMES = [
    { name: '🔥 Fire', c: ['#ff4d1e', '#ffc61a', '#d7263d', '#ff8a1e', '#22232b'] },
    { name: '❄️ Ice', c: ['#bfe9ff', '#33c3ff', '#ffffff', '#2f6bff', '#8ff6ff'] },
    { name: '🍭 Candy', c: ['#ff8fb8', '#3df5ff', '#ffe45c', '#d78bff', '#ffffff'] },
    { name: '🌌 Galaxy', c: ['#5b2bd9', '#1b3a9c', '#d78bff', '#3df5ff', '#22232b'] },
    { name: '🌿 Jungle', c: ['#0b8f4d', '#6b4226', '#b6f23a', '#2ecc71', '#ffd9b3'] },
    { name: '👑 Gold', c: ['#ffc61a', '#fff3a0', '#ff8a1e', '#ffffff', '#6b4226'] },
    { name: '🦇 Shadow', c: ['#22232b', '#8b5cf6', '#6b7280', '#d7263d', '#3a2a55'] },
    { name: '🤖 Robot', c: ['#c9ced6', '#6b7280', '#3df5ff', '#22232b', '#ff4d4d'] },
    { name: '🌈 Rainbow', c: ['#ff4d4d', '#ff8a1e', '#ffe45c', '#2ecc71', '#33c3ff', '#8b5cf6'] },
  ];
  // parts that had the same color before get the same new color
  function applyTheme(objs, th) {
    const seen = {}; let i = 0;
    objs.forEach(o => {
      const k = o.color.toLowerCase(); if (!(k in seen)) seen[k] = th.c[i++ % th.c.length];
      o.color = seen[k]; o.fx.glowColor = o.fx.trailColor = seen[k];
    });
    rebuildAll(); commit();
  }
  // colors that change from one end of the picked parts to the other
  const grad = ['#ff4f8b', '#33c3ff'];
  function applyGrad(objs, axis, rainbow) {
    const v = objs.map(o => o.pos[axis]), lo = Math.min(...v), len = Math.max(...v) - lo, c = new THREE.Color();
    objs.forEach((o, i) => {
      const t = len < 0.05 ? i / Math.max(1, objs.length - 1) : (v[i] - lo) / len, k = axis ? 1 - t : t;   // up and down starts at the top
      o.color = rainbow ? '#' + c.setHSL(k * 0.83, 0.95, 0.6, SRGB).getHexString(SRGB) : mix(grad[0], grad[1], k);
      o.fx.glowColor = o.fx.trailColor = o.color;
    });
    rebuildAll(); beep('magic'); commit();
  }
  const gradSec = objs => {
    const row = (label, rainbow) => h('div', { class: 'row' }, h('span', null, label), h('div', { class: 'chips', style: 'grid-column:2/4' },
      [['↕️', 1, 'From top to bottom'], ['↔️', 0, 'From side to side']].map(a => h('button', { class: 'chip', title: a[2], 'aria-label': a[2], onclick: () => applyGrad(objs, a[1], rainbow) }, a[0]))));
    const pick = i => { const inp = h('input', { type: 'color', value: grad[i], 'aria-label': i ? 'Second color' : 'First color', oninput: () => { grad[i] = inp.value; } }); return inp; };
    return h('div', { class: 'sec' }, h('h3', null, '🌅 Color blend'), h('div', { class: 'colorrow', style: 'margin-top:0' }, pick(0), h('span', null, '➜'), pick(1)), row('🎨 Two colors', false), row('🌈 Rainbow', true));
  };
  const themeSec = (objs, word) => h('div', { class: 'sec' }, h('h3', null, '🖌️ Color themes'),
    h('div', { class: 'chips' }, THEMES.map(th => h('button', { class: 'chip', title: 'Paint ' + word + ' in these colors', onclick: () => applyTheme(objs, th) }, th.name))));
  const repeatRow = (label, mode, counts) => h('div', { class: 'row' }, h('span', null, lab(label)),
    h('div', { class: 'chips', style: 'grid-column:2/4' }, counts.map(c => h('button', { class: 'chip', onclick: () => repeat(mode, c) }, String(c)))));
  const repeatSec = () => h('div', { class: 'sec' }, h('h3', null, '➕ Make more'),
    repeatRow('In a ring', 'ring', [3, 4, 5, 6, 8, 12]), repeatRow('In a row', 'row', [2, 3, 4, 5]), repeatRow('In a tower', 'tower', [2, 3, 4, 5]), repeatRow('Sprinkled', 'scatter', [3, 5, 8]),
    h('p', { class: 'note' }, 'A ring goes around the yellow dot.'));
  function removeMany(ids) {
    if (mirror) ids = ids.concat(ids.map(id => (getObj(id) || {}).twin).filter(Boolean));
    state.objects = state.objects.filter(o => !ids.includes(o.id)); beep('del');
    sel = null; multi = null; selGroup = null; rebuildAll(); commit(); afterSelect();
  }
  function surprise() {
    const t = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];
    const made = addTemplate(t, true), shift = Math.random(), c = new THREE.Color(), hsl = {};
    const hue = hex => { c.set(hex).getHSL(hsl, SRGB); if (hsl.s <= 0.15) return hex; c.setHSL((hsl.h + shift) % 1, hsl.s, hsl.l, SRGB); return '#' + c.getHexString(SRGB); };
    made.forEach(o => { o.color = hue(o.color); o.fx.glowColor = hue(o.fx.glowColor); o.fx.trailColor = hue(o.fx.trailColor); o.fx.fadeColor = hue(o.fx.fadeColor); o.fx.outlineColor = hue(o.fx.outlineColor); });
    const lucky = made[Math.floor(Math.random() * made.length)], roll = Math.random();
    if (roll < 0.3) lucky.mat = 'Neon'; else if (roll < 0.55) { lucky.fx.parts = true; lucky.fx.pPreset = Object.keys(PRESETS)[Math.floor(Math.random() * 6)]; } else if (roll < 0.7) lucky.fx.rainbow = true;
    rebuildAll(); commit();
    toast('Surprise: ' + t.name + '! Change anything you like.'); beep('magic');
  }

  /* ---------------- texture editor: paint every side of a part ---------------- */
  let texMode = false;
  function setTexMode(v) {
    texMode = v; $('btnTex').classList.toggle('on', v); if (v) { setBrush(null); if (joinMode) setJoin(false); toast('Click the side you want to paint.'); }
    if (v) { tc.detach(); faceRoot.visible = false; } else attachGizmo();   // the arrows would be in the way
    canvas.style.cursor = v ? 'crosshair' : '';
  }
  // which side of the part was clicked
  function sideOfHit(hit, g) {
    if (!hit.face) return 'front';
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()).invert());
    return Object.keys(SIDES).reduce((a, k) => SIDES[k].d.dot(n) > SIDES[a].d.dot(n) + 1e-3 ? k : a, 'front');
  }
  // a small picture of one side: the color of the part with the painting on it
  function sidePic(o, key) {
    const c = h('canvas', { class: 'sidepic' }), f = o.faces && o.faces[key]; c.width = c.height = 32;
    const g = c.getContext('2d'); g.fillStyle = o.color; g.fillRect(0, 0, 32, 32); g.imageSmoothingEnabled = false;
    if (f) g.drawImage(PIC.texture(f).image, 0, 0, 32, 32);
    return c;
  }
  // for each pixel: 0 = empty air (or too far away from this side), 1 to 8 = the shape is there, and how deep
  function sideMask(o, key, n) {
    if (o.kind === 'block') return null;
    const g = buildGroup(normObj(Object.assign({}, o, { pos: [0, 0, 0], rot: [0, 0, 0], faces: undefined })), true); g.updateMatrixWorld(true);
    const f = PIC.sideFrame(o, key, 1), s = SIDES[key], rc = new THREE.Raycaster(), out = [];
    const thick = Math.max(0.001, Math.abs(PIC.bounds(o).getSize(V(0, 0, 0)).dot(s.d)));
    rc.far = 1 + Math.max(0.06, thick * 0.499);
    g.userData.meshes.forEach(m => { m.material.side = THREE.DoubleSide; });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      rc.set(f.pos.clone().addScaledVector(s.r, ((x + 0.5) / n - 0.5) * f.w).addScaledVector(s.up, (0.5 - (y + 0.5) / n) * f.h), s.d.clone().negate());
      const hit = rc.intersectObjects(g.userData.meshes, false)[0];
      if (!hit) { out.push(0); continue; }
      const nn = hit.face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld)).normalize(), to = Math.abs(nn.dot(s.d));
      if (to < 0.42) { out.push(0); continue; }   // too steep: that belongs to the side next to it
      const rise = (Math.abs(nn.dot(s.r)) * f.w + Math.abs(nn.dot(s.up)) * f.h) / (2 * n * to);   // the highest corner of the pixel must not sink in
      out.push(1 + THREE.MathUtils.clamp(Math.floor((hit.distance - 1 - rise) / thick * 16 + 0.01), 0, 7));
    }
    freeGroup(g); return out.some(Boolean) ? out : null;
  }
  const depths = mask => mask && mask.some(v => v > 1) ? mask.map(v => Math.max(0, v - 1)).join('') : undefined;
  // a flat stand-in has no sides to paint on
  const noShape = o => o.kind === 'rbx' && !RBX.get(o.asset).geo, NO_SHAPE = 'The sides can be painted as soon as the real 3D shape is loaded.';
  let texTool = 'pen', texColor = '#ff4d4d', texMirror = false;
  function texDialog(id, side) {
    const o = getObj(id); if (!o) return; if (noShape(o)) return toast(NO_SHAPE);
    const faces = {}, steps = []; let n = 16, px = [], mask = null, stroke = null;
    const cv = h('canvas', { class: 'texcanvas', 'aria-label': 'Picture' }), g = cv.getContext('2d'), look = h('img', { class: 'texlook', alt: '' });
    cv.width = cv.height = 512;
    Object.keys(SIDES).forEach(k => { const f = o.faces && o.faces[k]; faces[k] = f ? { n: f.n, px: PIC.unpack(f), z: f.z } : null; });
    const open = k => {
      side = k; const f = faces[k]; n = f ? Math.max(f.n, 8) : 16; px = f ? PIC.resize(f.px, f.n, n) : Array(n * n).fill(null);
      mask = sideMask(o, k, n); steps.length = 0; draw(); paint();
    };
    function paint() {
      const s = 512 / n; g.fillStyle = o.color; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < n * n; i++) {
        const x = i % n * s, y = Math.floor(i / n) * s;
        if (px[i]) { g.fillStyle = px[i]; g.fillRect(x, y, s, s); }
        if (mask && !mask[i]) { g.fillStyle = '#8a90a8'; g.fillRect(x, y, s, s); g.fillStyle = '#a3a9bf'; g.fillRect(x, y, s / 2, s / 2); g.fillRect(x + s / 2, y + s / 2, s / 2, s / 2); }
      }
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < n; i++) { g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); } g.stroke();
    }
    const cur = () => getObj(id);
    function apply() {   // put the painting on the part
      if (mask) px = px.map((c, i) => mask[i] ? c : null);
      faces[side] = px.some(Boolean) ? { n, px: px.slice(), z: depths(mask) } : null;
      const out = {}; Object.keys(faces).forEach(k => { if (faces[k]) out[k] = PIC.pack(faces[k].n, faces[k].px, faces[k].z); });
      const c = cur(); if (!c) return;
      c.faces = PIC.normFaces(out); if (!c.faces) delete c.faces; rebuild(c); showLook(); sides(); star('tex');
    }
    function showLook() { const c = cur(); if (c) look.src = makeThumb([Object.assign({}, c, { pos: [0, 0, 0], rot: [0, 0, 0] })], false, SIDES[side].d); }
    const keep = () => { steps.push({ n, px: px.slice() }); if (steps.length > 40) steps.shift(); };
    const change = fn => { keep(); fn(); paint(); apply(); beep('pop'); };
    function dot(x, y, c) { if (x < 0 || y < 0 || x >= n || y >= n || (mask && !mask[y * n + x])) return; px[y * n + x] = c; }
    function at(e) { const r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * n), Math.floor((e.clientY - r.top) / r.height * n)]; }
    function pen(x, y) { const c = texTool === 'rub' ? null : texColor; dot(x, y, c); if (texMirror) dot(n - 1 - x, y, c); }
    function line(a, b) { const k = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), 1); for (let i = 0; i <= k; i++) pen(Math.round(a[0] + (b[0] - a[0]) * i / k), Math.round(a[1] + (b[1] - a[1]) * i / k)); }
    function flood(x, y) {
      const from = px[y * n + x], list = [[x, y]], seen = new Set(); if (from === texColor) return;
      while (list.length) { const [a, b] = list.pop(), i = b * n + a; if (a < 0 || b < 0 || a >= n || b >= n || seen.has(i) || px[i] !== from || (mask && !mask[i])) continue; seen.add(i); px[i] = texColor; list.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
    }
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); const p = at(e); if (p[0] < 0 || p[1] < 0 || p[0] >= n || p[1] >= n) return;
      if (texTool === 'pick') { texColor = px[p[1] * n + p[0]] || o.color.toLowerCase(); texTool = 'pen'; tools(); return; }
      if (texTool === 'fill') { change(() => flood(p[0], p[1])); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* the finger is already gone */ }
      keep(); stroke = p; pen(p[0], p[1]); paint();
    });
    cv.addEventListener('pointermove', e => { if (!stroke) return; const p = at(e); line(stroke, p); stroke = p; paint(); });
    ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => { if (stroke) { stroke = null; apply(); } }));

    const second = () => { const l = lum(texColor); return mix(texColor, l > 0.18 ? '#000000' : '#ffffff', 0.45); };
    function pattern(fn) { change(() => { const c = [null, texColor, second()]; px = px.map((old, i) => (mask && !mask[i]) ? null : c[fn(i % n, Math.floor(i / n), n)] || old); }); }
    function fromFile(f) {
      const url = URL.createObjectURL(f), i = new Image();
      i.onerror = () => { URL.revokeObjectURL(url); toast('This picture could not be opened.'); };
      i.onload = () => {
        const c = document.createElement('canvas'), s = Math.min(i.width, i.height); c.width = c.height = n; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high';
        q.drawImage(i, (i.width - s) / 2, (i.height - s) / 2, s, s, 0, 0, n, n); URL.revokeObjectURL(url);
        const d = q.getImageData(0, 0, n, n).data, step = v => Math.round(v / 17) * 17;   // fewer colors = bigger same-colored areas
        change(() => { px = px.map((_, k) => d[k * 4 + 3] < 128 ? null : '#' + [0, 1, 2].map(j => step(d[k * 4 + j]).toString(16).padStart(2, '0')).join('')); });
      };
      i.src = url;
    }
    const sideBox = h('div', { class: 'texsides' }), toolBox = h('div', { class: 'textools' });
    function sides() {
      const c = cur() || o;
      sideBox.replaceChildren(...Object.keys(SIDES).map(k => h('button', { class: 'texside' + (k === side ? ' on' : ''), 'aria-pressed': String(k === side), onclick: () => { if (k !== side) open(k); } }, sidePic(c, k), h('span', null, SIDES[k].ico + ' ' + SIDES[k].label))));
    }
    function tools() {
      const t = (id2, ico, label) => h('button', { class: 'chip' + (texTool === id2 ? ' on' : ''), 'aria-pressed': String(texTool === id2), onclick: () => { texTool = id2; tools(); } }, ico + ' ' + label);
      const file = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: () => { if (file.files[0]) fromFile(file.files[0]); } });
      const own = h('input', { type: 'color', value: texColor, 'aria-label': 'Any color you want', oninput: () => { texColor = own.value; } });
      toolBox.replaceChildren(
        h('div', { class: 'chips' }, t('pen', '✏️', 'Pencil'), t('fill', '🎨', 'Fill'), t('rub', '🧽', 'Eraser'), t('pick', '💧', 'Pick a color'),
          h('button', { class: 'chip' + (texMirror ? ' on' : ''), title: 'Paint both halves at once', 'aria-pressed': String(texMirror), onclick: () => { texMirror = !texMirror; tools(); } }, '🦋 Mirror'),
          h('button', { class: 'chip', onclick: () => { const s = steps.pop(); if (!s) return; if (s.n !== n) mask = sideMask(o, side, s.n); n = s.n; px = s.px; paint(); apply(); tools(); } }, '↶ Undo')),
        h('div', { class: 'colorrow' }, own, h('span', null, 'Any color you want')),
        swatches(texColor, c => { texColor = c; if (texTool === 'rub' || texTool === 'pick') texTool = 'pen'; tools(); }),
        h('div', { class: 'texsub' }, 'Patterns'),
        h('div', { class: 'chips' }, PIC.PATTERNS.map(p => h('button', { class: 'chip', title: p[1], 'aria-label': p[1], onclick: () => pattern(p[2]) }, p[0]))),
        h('div', { class: 'texsub' }, 'Pixels'),
        h('div', { class: 'chips' }, [8, 16, 32].map(m => h('button', { class: 'chip' + (m === n ? ' on' : ''), 'aria-pressed': String(m === n), onclick: () => { if (m === n) return; change(() => { px = PIC.resize(px, n, m); n = m; mask = sideMask(o, side, n); }); tools(); } }, m + ' × ' + m))),
        h('div', { class: 'modalrow', style: 'margin-top:9px' },
          h('button', { class: 'btn small', onclick: () => file.click() }, '📂 Picture from a file'), file,
          h('button', { class: 'btn small', onclick: () => {
            const src = px.slice(), m = n; keep(); apply();
            Object.keys(SIDES).forEach(k => { if (k === side) return; const mk = sideMask(o, k, m); faces[k] = { n: m, px: src.map((c, i) => mk && !mk[i] ? null : c), z: depths(mk) }; if (!faces[k].px.some(Boolean)) faces[k] = null; });
            apply(); beep('magic');
          } }, '🎁 On all sides'),
          h('button', { class: 'btn small danger', onclick: () => change(() => { px = Array(n * n).fill(null); }) }, '🗑 Clear')));
    }
    function draw() {
      onClose = null;
      openModal(h('h2', null, '🖼️ Paint the sides'), sideBox, h('div', { class: 'texrow' }, h('div', { class: 'texleft' }, cv, look), toolBox),
        o.kind === 'block' ? null : h('p', { class: 'note' }, 'This shape is not flat. The paint follows it in small steps, and only where the shape is.'),
        h('div', { class: 'modalrow' }, h('button', { class: 'btn go', onclick: closeModal }, '👍 Done')));
      $('modalBox').classList.add('wide'); sides(); tools(); showLook();
      onClose = () => { $('modalBox').classList.remove('wide'); commit(); };
    }
    open(SIDES[side] ? side : 'front');
  }
  const sidesSec = o => h('div', { class: 'sec' }, h('h3', null, '🖼️ Sides'), h('div', { class: 'texsides' },
    Object.keys(SIDES).map(k => h('button', { class: 'texside', title: 'Paint this side', onclick: () => texDialog(o.id, k) }, sidePic(o, k), h('span', null, SIDES[k].label)))),
    o.faces ? h('button', { class: 'btn small', style: 'margin-top:8px', onclick: () => { delete o.faces; rebuild(o); commit(); } }, '🚫 Remove all pictures')
      : h('p', { class: 'note', style: 'margin:6px 0 0' }, 'Click a side to paint it: colors, patterns, pixels or your own picture.'));

  /* ---------------- the Roblox catalogue ---------------- */
  const CATS = [['', '🌟 All'], ['hat', '🎩 Hats'], ['hair', '💇 Hair'], ['face', '😎 Face'], ['neck', '📿 Neck'], ['shoulder', '🦜 Shoulder'], ['chest', '👕 Chest'], ['back', '🎒 Back'], ['waist', '👖 Waist']];
  let catGroup = '', catWord = '';
  const raw = s => document.createTextNode(s);   // names of items are not translated
  function catalogueDialog() {
    const grid = h('div', { class: 'catgrid' }), count = h('p', { class: 'note', 'aria-live': 'polite' }), chips = h('div', { class: 'chips' });
    const find = h('input', { type: 'text', class: 'namein', maxlength: 40, value: catWord, placeholder: T('Search, for example: crown'), 'aria-label': 'Search', oninput: () => { catWord = find.value; list(); } });
    function list() {
      const w = catWord.trim().toLowerCase().split(/\s+/).filter(Boolean), hits = RBX.ITEMS.filter(i => (!catGroup || i.group === catGroup) && w.every(x => i.name.toLowerCase().includes(x)));
      chips.replaceChildren(...CATS.filter(c => !c[0] || RBX.ITEMS.some(i => i.group === c[0])).map(c => h('button', { class: 'chip' + (c[0] === catGroup ? ' on' : ''), 'aria-pressed': String(c[0] === catGroup), onclick: () => { catGroup = c[0]; list(); } }, c[1])));
      grid.replaceChildren(...hits.map(i => {
        const img = h('img', { src: RBX.url(i.asset), alt: '', loading: 'lazy', onerror: () => img.replaceWith(h('span', { class: 'nopic' }, '🎁')) });
        const b = h('button', { class: 'tile', onclick: () => addRoblox(i) }, img, h('span', { class: 'pname' }, raw(i.name))); b.title = i.name; return b;
      }));
      count.textContent = hits.length ? T(hits.length + ' items') : T('Nothing found. Try another word (the names are in English).');
    }
    const flat = h('p', { class: 'flatnote', style: 'display:none' }, '💡 Here in the browser you see these items as a flat picture. In Roblox Studio they are real 3D. To see 3D here too, open Item Maker with “Start Item Maker” (Windows) or use the Android app.');
    openModal(h('h2', null, '🛍️ Roblox catalogue'), h('p', { class: 'note' }, 'Items made by Roblox. Click one, then change its color, size, sides and effects.'), flat, find, chips, count, grid,
      h('p', { class: 'note' }, 'The items belong to Roblox. Use them in your own Roblox games, but do not sell them as your own. Pictures and shapes are loaded from Roblox.'));
    $('modalBox').classList.add('wide'); onClose = () => $('modalBox').classList.remove('wide');
    RBX.ready.then(ok => { flat.style.display = ok ? 'none' : ''; }); list();
  }
  function addRoblox(i) {
    if (!state.objects.length) { state.attach = i.place; refreshRig(); }
    const A = ATTACH[i.place].pos, o = normObj({ kind: 'rbx', name: i.name.slice(0, 30), asset: i.asset, scale: i.size, rot: i.rot, pos: i.pos.map((v, k) => r3(v + A[k])) });
    if (state.name === 'My Item') state.name = i.name.slice(0, 30);
    state.objects.push(o); rebuild(o); closeModal(); select(o.id); commit(); renderAttach(); lookAtItem(); focusSel();
    toast('It is on! Change its color, size and effects.'); beep('add'); star('rbx');
  }
  const catalogueButton = () => h('button', { class: 'btn blue catbtn', onclick: catalogueDialog }, '🛍️ Roblox catalogue');
  RBX.onload = () => {
    if (tc.dragging || faceDrag) { setTimeout(RBX.onload, 300); return; }
    state.objects.forEach(o => { if (o.kind === 'rbx') rebuild(o); });
    const o = getObj(sel); if (o && o.kind === 'rbx' && !$('props').contains(document.activeElement)) renderProps();
  };

  /* ---------------- left panel ---------------- */
  let tab = 'shapes';
  function renderTab() {
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    const body = $('tabBody'); body.replaceChildren();
    if (tab === 'shapes') {
      body.append(catalogueButton(), h('p', { class: 'tip' }, 'Click a shape to add it to your item.'));
      KIND_GROUPS.forEach(grp => body.append(h('h4', { class: 'cat' }, grp.name),
        h('div', { class: 'tiles' }, grp.kinds.filter(k => KINDS[k]).map(k => h('button', { class: 'tile', title: 'Add a ' + KINDS[k].name, onclick: () => addShape(k) }, h('img', { src: kindThumb[k], alt: '' }), KINDS[k].name)))));
    } else if (tab === 'ready') {
      const list = pieces(), pfile = h('input', { type: 'file', accept: '.json', style: 'display:none', onchange: () => {
        const f = pfile.files[0]; if (!f) return;
        f.text().then(t => { try { addPiece(pieceFromState(t)); } catch (e) { toast('That file does not look like an Item Maker item.'); } });
      } });
      body.append(catalogueButton(), h('h4', { class: 'cat', style: 'margin-top:2px' }, 'My pieces'),
        h('p', { class: 'tip' }, list.length ? 'Your own saved creations. Click one to add it to this build.' : 'Save your own creations here, then add them to any new build with one click.'),
        h('div', { class: 'tiles two' },
          list.map(p => h('div', { class: 'piece' },
            h('button', { class: 'tile', title: 'Add ' + p.name + ' to this build', onclick: () => addPiece(p) }, h('img', { src: p.thumb, alt: '' }), h('span', { class: 'pname' }, p.name)),
            h('button', { class: 'pmore', title: 'Rename, save as file or delete', 'aria-label': 'Options for ' + p.name, onclick: () => pieceDialog(p) }, '⋯'))),
          h('button', { class: 'tile addpiece', title: 'Save what you built as a piece', onclick: savePieceDialog }, h('span', { class: 'plus' }, '＋'), 'Save a piece')),
        h('div', { class: 'modalrow', style: 'margin:8px 0 0' }, h('button', { class: 'btn small', title: 'Add a piece or item that was saved as a file', onclick: () => pfile.click() }, '📂 Add from a file'), pfile),
        h('h4', { class: 'cat' }, 'Ready-made items'),
        h('p', { class: 'tip' }, 'Start from a finished item, then change the colors and effects.'),
        h('div', { class: 'tiles two' }, TEMPLATES.map(t => h('button', { class: 'tile', title: 'Add ' + t.name, onclick: () => { addTemplate(t, false); toast(t.name + ' added!'); beep('add'); star('add'); } }, h('img', { src: tplThumb[t.id], alt: '' }), t.name))));
    } else renderParts();
  }
  function renderParts() {
    if (tab !== 'parts') return;
    const body = $('tabBody'); body.replaceChildren();
    if (!state.objects.length) { body.append(h('p', { class: 'tip' }, 'Your item has no parts yet. Open Shapes or Ready-made to add some.')); return; }
    body.append(h('p', { class: 'tip' }, 'All the parts of your item. Click one to change it. Hold Shift to pick several.'));
    const row = (o, child) => h('div', { class: 'partrow' + (child ? ' child' : '') + (sel === o.id || (multi && multi.includes(o.id)) ? ' on' : ''), onclick: e => { if (joinMode || e.shiftKey || e.ctrlKey) clickPart(o.id, true); else select(o.id); } },
      h('span', { class: 'dot', style: 'background:' + o.color }), h('img', { class: 'pico', src: partPic(o), alt: '' }), h('span', { class: 'nm' }, o.name),
      h('button', { title: 'Copy', onclick: e => { e.stopPropagation(); duplicate([o], false); } }, '⧉'),
      h('button', { title: 'Delete', onclick: e => { e.stopPropagation(); removeMany([o.id]); } }, '🗑'));
    state.groups.forEach(gr => {
      body.append(h('div', { class: 'partrow grouprow' + (selGroup === gr.id ? ' on' : ''), onclick: () => selectGroup(gr.id) },
        h('span', { class: 'gico' }, '🔗'), h('span', { class: 'nm' }, gr.name),
        h('button', { title: 'Unstick these parts', onclick: e => { e.stopPropagation(); ungroup(gr.id); } }, '✂')));
      members(gr.id).forEach(o => body.append(row(o, true)));
    });
    state.objects.filter(o => !o.group).forEach(o => body.append(row(o, false)));
  }

  /* ---------------- right panel ---------------- */
  // little pictures in front of the words, so you do not have to read to know what a thing does
  const ICO = {
    Speed: '🐇', 'How far': '↔️', 'How high': '⬆️', 'How much': '💪', 'How many': '🔢', 'How long': '⏱️', Size: '📏', Bigger: '🔍', Wide: '↔️', Tall: '↕️', Deep: '↗️',
    'See-through': '👓', Bright: '🔆', Reach: '📡', 'Last long': '⏳', 'Float / fall': '🎈', 'Spread °': '📐', 'Which way': '🧭',
    'In a ring': '⭕', 'In a row': '➡️', 'In a tower': '🗼', Sprinkled: '🎲',
  };
  const PICO = { sparkle: '✨', fire: '🔥', smoke: '💨', magic: '🧙', rainbow: '🌈', snow: '❄️', bubbles: '🛁', embers: '🎇', fireflies: '🌟', fountain: '⛲', confetti: '🎉', aura: '🔮',
    bluefire: '💙', darkfire: '💜', poison: '🧪', mist: '🌫️', lava: '🌋', rain: '🌧️', galaxy: '🌌', petals: '🌸', gold: '💰', electric: '⚡' };
  const lab = t => ICO[t] ? [h('i', { class: 'li' }, ICO[t]), t] : t;
  const matChip = (m, on, fn) => h('button', { class: 'chip mat' + (on ? ' on' : ''), title: MATS[m].label, onclick: fn }, h('img', { src: matThumb[m], alt: '' }), MATS[m].label);
  function slider(label, val, min, max, step, fn, fmt) {
    const out = h('output', null, (fmt || r3)(val));
    const inp = h('input', { type: 'range', min, max, step, value: val, 'aria-label': label, oninput: () => { const v = parseFloat(inp.value); out.textContent = (fmt || r3)(v); fn(v); }, onchange: commit });
    return h('div', { class: 'row' }, h('span', { title: label }, lab(label)), inp, out);
  }
  function nums(label, arr, step, fn) {
    return h('div', { class: 'nums' }, h('span', null, label), [0, 1, 2].map(i => {
      const inp = h('input', { type: 'number', step, value: arr[i], 'aria-label': label + ' ' + 'XYZ'[i], onchange: () => { const v = parseFloat(inp.value); if (!isNaN(v)) { fn(i, v); commit(); } } });
      return inp;
    }));
  }
  // target = a part or a group (anything with .fx); after() runs when it is switched on or off
  function fxCard(target, key, ico, label, body, after) {
    const on = target.fx[key];
    return h('div', { class: 'fx' + (on ? ' on' : '') },
      h('div', { class: 'fxhead', role: 'switch', 'aria-label': label, 'aria-checked': String(on), tabindex: 0, onclick: () => { target.fx[key] = !on; if (!on) { beep('pop'); star('fx'); } if (after) after(); commit(); }, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } },
        h('span', { class: 'ico' }, ico), h('span', { class: 'lbl' }, label), h('span', { class: 'tog' })),
      on ? h('div', { class: 'fxbody' }, body()) : null);
  }
  function colorRow(label, value, fn, clear, clearLabel) {
    const inp = h('input', { type: 'color', value: value || '#ffffff', 'aria-label': label, oninput: () => fn(inp.value), onchange: commit });
    return h('div', { class: 'colorrow' }, inp, h('span', null, label), clear ? h('button', { class: 'btn small', onclick: clear }, clearLabel || 'Reset') : null);
  }
  const axisRow = (fx, key, labels) => h('div', { class: 'row' }, h('span', null, lab('Which way')),
    h('div', { class: 'chips', style: 'grid-column:2/4' }, ['y', 'x', 'z'].map((a, i) => h('button', { class: 'chip' + (fx[key] === a ? ' on' : ''), onclick: () => { fx[key] = a; commit(); } }, labels[i]))));
  function motionCards(target, after, grouped, isGroup) {
    const fx = target.fx;
    return [
      fxCard(target, 'spin', '🌀', 'Spin', () => [
        axisRow(fx, 'spinAxis', ['Like a top', 'Roll', 'Wheel']),
        slider('Speed', fx.spinSpeed, -720, 720, 10, v => { fx.spinSpeed = v; }),
      ], after),
      fxCard(target, 'swing', '🔔', 'Swing', () => [
        axisRow(fx, 'swingAxis', ['Flap', 'Nod', 'Wiggle']),
        slider('How far', fx.swingAngle, -90, 90, 1, v => { fx.swingAngle = v; }, v => v + '\u00b0'),
        slider('Speed', fx.swingSpeed, 0.1, 4, 0.1, v => { fx.swingSpeed = v; }),
      ], after),
      fxCard(target, 'orbit', '🪐', 'Fly in a circle', () => [
        slider('Speed', fx.orbitSpeed, -2, 2, 0.05, v => { fx.orbitSpeed = v; }),
        h('p', { class: 'note' }, grouped ? 'It circles around the middle of its group.' : 'It circles around the yellow dot. Move ' + (isGroup ? 'the group' : 'the part') + ' away from the dot for a bigger circle.'),
      ], after),
      fxCard(target, 'bob', '🎈', 'Float up and down', () => [
        slider('How far', fx.bobAmp, 0.02, 1.5, 0.02, v => { fx.bobAmp = v; }),
        slider('Speed', fx.bobSpeed, 0.1, 3, 0.1, v => { fx.bobSpeed = v; }),
      ], after),
      fxCard(target, 'hop', '🐸', 'Jump', () => [
        slider('How high', fx.hopAmp, 0.1, 3, 0.05, v => { fx.hopAmp = v; }),
        slider('Speed', fx.hopSpeed, 0.2, 4, 0.1, v => { fx.hopSpeed = v; }),
      ], after),
      fxCard(target, 'shake', '📳', 'Shake', () => [
        slider('How much', fx.shakeAmt, 0.01, 0.3, 0.01, v => { fx.shakeAmt = v; }),
        slider('Speed', fx.shakeSpeed, 0.2, 3, 0.1, v => { fx.shakeSpeed = v; }),
      ], after),
    ];
  }
  const fxGroup = (title, cards) => [h('h4', { class: 'fxcat' }, title), cards];
  function paintSecs(objs, word) {
    return [
      h('div', { class: 'sec' }, h('h3', null, '🎨 Paint ' + word), swatches(null, c => { objs.forEach(o => { o.color = c; }); commit(); })),
      h('div', { class: 'sec' }, h('h3', null, '🧱 Make ' + word + ' from'), h('div', { class: 'chips' }, Object.keys(MATS).map(m => matChip(m, false, () => { objs.forEach(o => { o.mat = m; }); rebuildAll(); commit(); })))),
    ];
  }
  function renderProps() {
    const box = $('props'); const keep = box.scrollTop; box.replaceChildren();
    if (multi && selGroup && getGroup(selGroup)) {
      const gr = getGroup(selGroup), objs = picked();
      const name = h('input', { type: 'text', value: T(gr.name), maxlength: 30, 'aria-label': 'Group name', onchange: () => { gr.name = name.value || 'Group'; commit(); } });
      box.append(h('div', { class: 'sec' }, h('h3', null, '🔗 Group of ' + objs.length + ' parts'), name,
        h('p', { class: 'note', style: 'margin:6px 0' }, 'These parts are stuck together. Click one of them again to change just that part.'),
        h('button', { class: 'btn small', onclick: () => ungroup(gr.id), title: 'Ctrl+Shift+G' }, '✂ Unstick the parts')),
        h('div', { class: 'sec' }, h('h3', null, '🏃 Move the whole group'), motionCards(gr, null, false, true)),
        ...paintSecs(objs, 'the group'), gradSec(objs), themeSec(objs, 'the group'), repeatSec(),
        h('div', { class: 'sec' }, h('h3', null, '🛠️ Do more'), h('div', { class: 'actions' },
          h('button', { class: 'btn', onclick: () => duplicate(objs, false, gr.id), title: 'Ctrl+D' }, '⧉ Copy'),
          h('button', { class: 'btn', onclick: () => duplicate(objs, true, gr.id), title: 'Make a mirrored twin on the other side' }, '⇋ Twin'),
          h('button', { class: 'btn', onclick: savePieceDialog, title: 'Keep it to use again in new builds' }, '⭐ Save as piece'),
          h('button', { class: 'btn danger', onclick: () => removeMany(multi.slice()), title: 'Delete key' }, '🗑 Delete'))));
      box.scrollTop = keep; return;
    }
    if (multi) {
      const objs = picked(), all = isAll();
      box.append(h('div', { class: 'empty', style: 'padding-bottom:12px' }, h('b', null, all ? 'Whole item picked' : objs.length + ' parts picked'),
        'Drag the arrows to move, turn or resize them together.',
        h('div', { style: 'margin-top:12px' }, h('button', { class: 'btn go', onclick: groupPicked, title: 'Ctrl+G' }, '🔗 Stick together')),
        h('p', { class: 'note' }, 'Stuck parts stay together as a group. A group can spin, swing or fly as one.')),
        ...paintSecs(objs, all ? 'everything' : 'them'), gradSec(objs), themeSec(objs, all ? 'everything' : 'them'), repeatSec(),
        h('div', { class: 'sec' }, h('h3', null, '🛠️ Do more'), h('div', { class: 'actions' },
          h('button', { class: 'btn', onclick: () => duplicate(objs, false) }, '⧉ Copy'),
          h('button', { class: 'btn', onclick: () => duplicate(objs, true) }, '⇋ Twin'),
          h('button', { class: 'btn', onclick: savePieceDialog, title: 'Keep it to use again in new builds' }, '⭐ Save as piece'),
          h('button', { class: 'btn danger', onclick: () => removeMany(multi.slice()) }, '🗑 Delete'))));
      box.scrollTop = keep; return;
    }
    const o = getObj(sel);
    if (!o) {
      box.append(h('div', { class: 'empty' }, h('span', { class: 'big' }, state.objects.length ? '👆' : '🧊'), h('b', null, state.objects.length ? 'Pick a part' : 'Let\u2019s make something!'),
        state.objects.length ? 'Click any part of your item to change its color, size and effects. Use Join to stick parts together.' : 'Pick a shape on the left, or grab a ready-made item and make it your own.'));
      box.append(h('div', { class: 'sec' }, h('h3', null, '💡 What to build?'), h('div', { class: 'actions' },
        h('button', { class: 'btn', onclick: ideaDialog }, '💡 Idea'), h('button', { class: 'btn', onclick: starsDialog }, '⭐ Missions'))));
      if (state.objects.length) box.append(themeSec(state.objects, 'your whole item'), h('div', { class: 'sec' }, h('h3', null, '⭐ Use it again'),
        h('button', { class: 'btn', onclick: savePieceDialog }, '⭐ Save my item as a piece'),
        h('p', { class: 'note' }, 'Saved pieces wait under Ready-made, ready to add to your next build.')));
      return;
    }
    const live = () => rebuild(o);
    const name = h('input', { type: 'text', value: T(o.name), maxlength: 30, 'aria-label': 'Part name', onchange: () => { o.name = name.value || KINDS[o.kind].name; commit(); } });
    const sec = h('div', { class: 'sec' }, h('h3', null, h('img', { class: 'pico', src: partPic(o), alt: '' }), 'Part'), name);
    if (o.kind === 'text') {
      const txt = h('input', { type: 'text', value: o.text, maxlength: 10, 'aria-label': 'Letters to show', style: 'margin-top:6px;text-transform:uppercase;letter-spacing:2px', onchange: () => {
        const before = textCells(o.text); o.text = cleanText(txt.value); const f = textCells(o.text) / before;
        o.scale[0] = r3(o.scale[0] * f); o.scale[1] = r3(o.scale[1] * f); if (/^Letters|^[A-Z0-9!?+\- ]+$/.test(o.name)) o.name = o.text;
        rebuild(o); commit();
      } });
      sec.append(txt, h('p', { class: 'note', style: 'margin:5px 0 0' }, 'Type up to 10 letters or numbers.'));
    }
    if (o.group && getGroup(o.group)) sec.append(h('div', { class: 'colorrow' }, h('span', null, '🔗 Part of \u201c' + getGroup(o.group).name + '\u201d'),
      h('button', { class: 'btn small', onclick: () => selectGroup(o.group) }, 'Pick group'),
      h('button', { class: 'btn small', onclick: () => { delete o.group; commit(); toast('This part left the group.'); } }, 'Leave')));
    box.append(sec);

    box.append(h('div', { class: 'sec' }, h('h3', null, '🎨 Color'), swatches(o.color, c => { o.color = c; live(); commit(); }),
      colorRow('Any color you want', o.color, c => { o.color = c; }, () => { let c; do c = COLORS[Math.floor(Math.random() * COLORS.length)]; while (c === o.color.toLowerCase()); o.color = c; live(); commit(); }, '🎲 Surprise')));

    if (o.kind === 'rbx') box.append(h('div', { class: 'sec' }, h('h3', null, '🛍️ Roblox item'),
      h('div', { class: 'chips' }, h('button', { class: 'chip' + (o.plain ? '' : ' on'), onclick: () => { delete o.plain; live(); commit(); } }, '🖼️ Original look'), h('button', { class: 'chip' + (o.plain ? ' on' : ''), onclick: () => { o.plain = true; live(); commit(); } }, '🎨 One color')),
      h('p', { class: 'note', style: 'margin:6px 0' }, 'White keeps the original colors. Every other color is mixed in.'),
      slider('See-through', o.alpha, 0, 0.95, 0.05, v => { o.alpha = v; live(); }, v => Math.round(v * 100) + '%')));
    else box.append(h('div', { class: 'sec' }, h('h3', null, '🧱 Made of'),
      h('div', { class: 'chips' }, Object.keys(MATS).map(m => matChip(m, o.mat === m, () => { o.mat = m; live(); commit(); }))),
      slider('See-through', o.alpha, 0, 0.95, 0.05, v => { o.alpha = v; live(); }, v => Math.round(v * 100) + '%')));

    box.append(sidesSec(o));

    const avg = (o.scale[0] + o.scale[1] + o.scale[2]) / 3;
    const size = h('div', { class: 'sec' }, h('h3', null, '📏 Size'),
      slider('Bigger', avg, 0.1, 8, 0.05, v => { const cur = (o.scale[0] + o.scale[1] + o.scale[2]) / 3, f = v / cur; o.scale = o.scale.map(s => Math.max(0.03, r3(s * f))); live(); }),
      slider('Wide', o.scale[0], 0.05, 10, 0.05, v => { o.scale[0] = v; live(); }),
      slider('Tall', o.scale[1], 0.05, 10, 0.05, v => { o.scale[1] = v; live(); }),
      slider('Deep', o.scale[2], 0.05, 10, 0.05, v => { o.scale[2] = v; live(); }));
    if (adv) size.append(
      nums('Position', o.pos, 0.05, (i, v) => { o.pos[i] = v; live(); }),
      nums('Turn °', o.rot, 5, (i, v) => { o.rot[i] = v; live(); }),
      nums('Size', o.scale, 0.05, (i, v) => { o.scale[i] = Math.max(0.03, v); live(); }),
      h('p', { class: 'note' }, 'Numbers are in studs, just like in Roblox Studio.'));
    // model: every side has its own − and + (the same thing the colored arrows of the Model tool do)
    const side = (ico, word, axis, sign) => h('div', { class: 'pair' }, h('b', { title: word + ' side' }, ico + ' ' + word), h('div', null,
      h('button', { title: 'Push the ' + word.toLowerCase() + ' side in', 'aria-label': word + ' side smaller', onclick: () => { pullSide(o, axis, sign, snap ? -0.25 : -0.1); commit(); } }, '−'),
      h('button', { title: 'Pull the ' + word.toLowerCase() + ' side out', 'aria-label': word + ' side bigger', onclick: () => { pullSide(o, axis, sign, snap ? 0.25 : 0.1); commit(); } }, '+')));
    size.append(h('h4', { class: 'fxcat' }, 'Model: pull one side'),
      h('div', { class: 'sidepad' }, side('⬆️', 'Top', 1, 1), side('⬅️', 'Left', 0, 1), side('🙂', 'Front', 2, -1), side('⬇️', 'Bottom', 1, -1), side('➡️', 'Right', 0, -1), side('🔙', 'Back', 2, 1)),
      tool === 'model' ? h('p', { class: 'note', style: 'margin:7px 0 0' }, 'Or drag the colored arrows on the part.')
        : h('button', { class: 'btn small', style: 'margin-top:8px', title: 'Show an arrow on every side of the part (4)', onclick: () => setTool('model') }, '🧲 Drag the sides with arrows'));
    box.append(size);

    const fx = o.fx;
    box.append(h('div', { class: 'sec' }, h('h3', null, '✨ Effects'),
      h('div', { class: 'modalrow', style: 'margin:0 0 4px' },
        h('button', { class: 'btn small', title: 'Try a lucky mix of effects', onclick: () => { luckyFx(o); live(); commit(); beep('magic'); star('fx'); } }, '🎲 Surprise effects'),
        h('button', { class: 'btn small', title: 'Switch all effects off', onclick: () => { o.fx = Object.assign({}, FX0); live(); commit(); } }, '🚫 None')),
      fxGroup('Sparkle and shine', [
        fxCard(o, 'parts', '✨', 'Particles', () => [
          h('div', { class: 'chips', style: 'margin-top:5px' }, Object.keys(PRESETS).map(p => h('button', { class: 'chip' + (fx.pPreset === p ? ' on' : ''), onclick: () => { fx.pPreset = p; fx.pColor = ''; commit(); } }, PICO[p] + ' ' + PRESETS[p].label))),
          colorRow('Particle color', fx.pColor || PRESETS[fx.pPreset].c1, c => { fx.pColor = c; }, fx.pColor ? () => { fx.pColor = ''; commit(); } : null),
          slider('How many', fx.pAmount, 0.2, 3, 0.1, v => { fx.pAmount = v; }),
          slider('Size', fx.pSize, 0.3, 3, 0.1, v => { fx.pSize = v; }),
          slider('Speed', fx.pSpeed, 0.2, 3, 0.1, v => { fx.pSpeed = v; }),
          adv ? slider('Last long', fx.pLife, 0.3, 3, 0.1, v => { fx.pLife = v; }) : null,
          adv ? slider('Float / fall', fx.pGrav, -10, 10, 0.5, v => { fx.pGrav = v; }) : null,
          adv ? slider('Spread °', fx.pSpread < 0 ? PRESETS[fx.pPreset].spread : fx.pSpread, 0, 180, 5, v => { fx.pSpread = v; }) : null,
        ], live),
        fxCard(o, 'glow', '💡', 'Light', () => [
          colorRow('Light color', fx.glowColor, c => { fx.glowColor = c; }),
          slider('Bright', fx.glowBright, 0.5, 6, 0.1, v => { fx.glowBright = v; }),
          slider('Reach', fx.glowRange, 2, 30, 1, v => { fx.glowRange = v; live(); }),
          h('p', { class: 'note' }, 'Tip: pick \u201cNeon glow\u201d above to make the part itself shine.'),
        ], live),
        fxCard(o, 'trail', '☄️', 'Trail', () => [
          colorRow('Trail color', fx.trailColor, c => { fx.trailColor = c; }),
          slider('How long', fx.trailLife, 0.2, 3, 0.1, v => { fx.trailLife = v; }),
          h('p', { class: 'note' }, 'A glowing tail that follows the part when it moves. In your game it shows when you run and jump.'),
        ], live),
        fxCard(o, 'outline', '🖍️', 'Outline', () => [colorRow('Outline color', fx.outlineColor, c => { fx.outlineColor = c; live(); }),
          h('p', { class: 'note' }, 'Roblox can show about 30 outlines at one time, so save them for your favorite parts.')], live),
      ]),
      fxGroup('Move', motionCards(o, live, !!o.group, false).concat([
        fxCard(o, 'pulse', '💗', 'Grow and shrink', () => [
          slider('How much', fx.pulseAmt, 0.05, 0.6, 0.05, v => { fx.pulseAmt = v; }),
          slider('Speed', fx.pulseSpeed, 0.1, 3, 0.1, v => { fx.pulseSpeed = v; }),
        ], live),
      ])),
      fxGroup('Change color', [
        fxCard(o, 'rainbow', '🌈', 'Rainbow colors', () => [slider('Speed', fx.rainbowSpeed, 0.05, 2, 0.05, v => { fx.rainbowSpeed = v; })], live),
        fxCard(o, 'disco', '🕺', 'Disco colors', () => [slider('Speed', fx.discoSpeed, 0.5, 10, 0.5, v => { fx.discoSpeed = v; })], live),
        fxCard(o, 'fade', '🎨', 'Fade to a color', () => [
          colorRow('Second color', fx.fadeColor, c => { fx.fadeColor = c; }),
          slider('Speed', fx.fadeSpeed, 0.1, 3, 0.1, v => { fx.fadeSpeed = v; }),
        ], live),
        fxCard(o, 'flash', '👻', 'Blink', () => [slider('Speed', fx.flashSpeed, 0.2, 5, 0.1, v => { fx.flashSpeed = v; })], live),
      ])));

    box.append(repeatSec());
    box.append(h('div', { class: 'sec' }, h('h3', null, '🛠️ Do more'), h('div', { class: 'actions' },
      h('button', { class: 'btn', onclick: () => duplicate([o], false), title: 'Ctrl+D' }, '⧉ Copy'),
      h('button', { class: 'btn', onclick: () => duplicate([o], true), title: 'Make a mirrored twin on the other side' }, '⇋ Twin'),
      h('button', { class: 'btn', disabled: o.kind === 'rbx', onclick: () => { o.flip = !o.flip; if (o.faces) o.faces = PIC.mirrorFaces(o.faces); rebuild(o); commit(); }, title: 'Turn it into its mirror picture' }, '🔃 Flip'),
      h('button', { class: 'btn', onclick: () => setBrush(brush ? null : o), title: 'Give other parts the same color, material and effects' }, '🖌️ Copy look'),
      h('button', { class: 'btn', onclick: () => { o.rot = [0, 0, 0]; rebuild(o); commit(); } }, '⟲ Straighten'),
      h('button', { class: 'btn', onclick: () => { o.pos[0] = ATTACH[state.attach].pos[0]; rebuild(o); commit(); }, title: 'Put it exactly in the middle, left to right' }, '⊹ Center'),
      h('button', { class: 'btn', onclick: () => { o.pos = attachPos().add(V(...ATTACH[state.attach].spawn)).toArray().map(r3); rebuild(o); commit(); }, title: 'Bring it back to the yellow dot' }, '⌂ Bring back'),
      h('button', { class: 'btn', onclick: savePieceDialog, title: 'Keep it to use again in new builds' }, '⭐ Save as piece'),
      h('button', { class: 'btn danger', onclick: () => removeMany([o.id]), title: 'Delete key' }, '🗑 Delete'))));
    box.scrollTop = keep;
  }
  function swatches(current, fn) {
    return h('div', { class: 'swatches' }, COLORS.map(c => h('button', { class: 'sw' + (current && current.toLowerCase() === c ? ' on' : ''), style: 'background:' + c, title: c, 'aria-label': 'Color ' + c, onclick: () => { star('paint'); fn(c); } })));
  }

  /* ---------------- top bar + overlays ---------------- */
  function syncTop() {
    if (document.activeElement !== $('itemName')) $('itemName').value = T(state.name);
    syncMeter();
    $('btnUndo').disabled = !undoStack.length; $('btnRedo').disabled = !redoStack.length;
    document.querySelectorAll('#rigSeg button').forEach(b => b.classList.toggle('on', b.dataset.rig === state.rig));
    const at = ATTACH[state.attach];
    $('hint').textContent = T(at.tool ? 'This will be a tool you hold in your hand.' : at.prop ? 'This will be a prop you can place in your game.' : 'The yellow dot is where the item sticks to your avatar.');
  }
  function renderAttach() {
    $('attachChips').replaceChildren(...Object.keys(ATTACH).map(id => h('button', { class: 'chip' + (state.attach === id ? ' on' : ''), onclick: () => setAttach(id) }, ATTACH[id].label)));
    syncTop();
  }
  function renderAll() { renderTab(); renderProps(); renderAttach(); syncTop(); $('btnAll').classList.toggle('on', isAll()); }
  let toastT = 0;
  function toast(msg) { const t = $('toast'), bar = $('viewopts'); t.textContent = T(msg); t.style.setProperty('--under', bar.offsetTop + bar.offsetHeight + 8 + 'px'); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }

  function setTool(t) {
    tool = t; document.querySelectorAll('#tools [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
    faceHot = null; if (!brush) canvas.style.cursor = '';
    attachGizmo(); renderProps();
    if (t === 'model') toast(getObj(sel) ? 'Pull an arrow to move just that side of the part.' : 'Click one part. Then pull the arrows on its sides.');
  }
  $('btnBrush').onclick = () => { if (brush) return setBrush(null); const o = getObj(sel); if (!o) return toast('Click the part with the look you like first.'); setBrush(o); };
  $('btnFocus').onclick = focusSel;
  $('btnMirror').onclick = () => setMirror(!mirror);
  $('btnTex').onclick = () => setTexMode(!texMode);
  $('btnAct').onclick = nextAct;
  $('btnStars').onclick = starsDialog; syncStars();
  $('btnSkin').onclick = () => { if (state.rig === 'none' || ATTACH[state.attach].prop) return toast('The dummy is hidden right now.'); skinI = (skinI + 1) % SKINS.length; store('itemmaker_skin', skinI); refreshRig(); beep('pop'); };
  const syncSound = () => { $('btnSound').textContent = muted ? '🔇' : '🔊'; };
  $('btnSound').onclick = () => { muted = !muted; store('itemmaker_mute', muted ? '1' : '0'); syncSound(); beep('pop'); }; syncSound();
  document.querySelectorAll('#tools [data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
  $('btnSnap').onclick = () => { snap = !snap; $('btnSnap').classList.toggle('on', snap); attachGizmo(); };
  $('btnAll').onclick = () => { if (!state.objects.length) return toast('Add a shape first!'); if (isAll()) select(null); else selectMulti(state.objects.map(o => o.id), null); };
  $('btnJoin').onclick = () => { if (state.objects.length < 2) return toast('You need two parts or more to stick together.'); setJoin(!joinMode); };
  document.querySelectorAll('#rigSeg button').forEach(b => b.addEventListener('click', () => { stopAct(); state.rig = b.dataset.rig; refreshRig(); commit(); }));
  $('btnPlay').onclick = () => { playing = !playing; $('btnPlay').classList.toggle('on', playing); $('btnPlay').textContent = T(playing ? '▶ Effects' : '⏸ Effects'); };
  function setBg(i) { night = i % BG.length; scene.background = BG[night].tex; $('btnNight').textContent = T(BG[night].label); }
  $('btnNight').onclick = () => { setBg(night + 1); store('itemmaker_bg', night); };
  function lookFrom(side) {
    const t = attachPos().add(V(0, 0.3, 0)), d = Math.max(4, camera.position.distanceTo(orbit.target));
    const dir = { front: V(0, 0.12, -1), side: V(1, 0.12, 0), back: V(0, 0.12, 1), top: V(0, 1, -0.02) }[side].normalize();
    orbit.target.copy(t); camera.position.copy(t).addScaledVector(dir, d); orbit.update();
  }
  document.querySelectorAll('#camSeg button').forEach(b => b.addEventListener('click', () => lookFrom(b.dataset.cam)));
  $('btnSpinView').onclick = () => { orbit.autoRotate = !orbit.autoRotate; orbit.autoRotateSpeed = 3; $('btnSpinView').classList.toggle('on', orbit.autoRotate); };
  /* ---------------- show it: picture, trading card, building film ---------------- */
  // the 3D view as it is right now, without arrows and helpers
  function snapshot() {
    const keep = [tc.visible, marker.visible]; tc.visible = false; selBox.visible = false; marker.visible = false; faceRoot.visible = false;
    renderFrame(); const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    c.getContext('2d').drawImage(canvas, 0, 0);
    tc.visible = keep[0]; marker.visible = keep[1];
    return c;
  }
  function savePng(c, name) {
    const url = c.toDataURL('image/png');
    if (HOST) HOST.save(name + '.png', url.split(',')[1], 'image/png', false);
    else { const a = h('a', { href: url, download: name + '.png' }); document.body.append(a); a.click(); a.remove(); }
    toast('Picture saved to your Downloads!'); beep('pop');
  }
  $('btnPhoto').onclick = () => {
    if (!state.objects.length) return toast('Add a shape first!');
    openModal(h('h2', null, '📷 Show your item'), h('div', { class: 'showgrid' },
      h('button', { class: 'tile', onclick: () => { closeModal(); savePng(snapshot(), fileName()); star('photo'); } }, h('span', { class: 'big' }, '📷'), 'Picture'),
      h('button', { class: 'tile', onclick: cardDialog }, h('span', { class: 'big' }, '🃏'), 'Trading card'),
      h('button', { class: 'tile', onclick: () => { closeModal(); playFilm(); } }, h('span', { class: 'big' }, '🎬'), 'Building film')));
  };
  const RARITY = [['Common', '#8fa3b8', '#4f6072'], ['Rare', '#4aa8ff', '#1b3a9c'], ['Epic', '#c06bff', '#5b2bd9'], ['Legendary', '#ffd257', '#d9581e']];
  const TOGGLES = Object.keys(FX0).filter(k => FX0[k] === false);
  function cardDialog() {
    const parts = state.objects.reduce((a, o) => a + bake(o).length, 0), colors = new Set(state.objects.map(o => o.color.toLowerCase())).size;
    const fxs = state.objects.concat(state.groups).reduce((a, o) => a + TOGGLES.filter(k => o.fx[k]).length, 0);
    const score = state.objects.length + colors * 2 + fxs * 3, lvl = score < 10 ? 0 : score < 22 ? 1 : score < 40 ? 2 : 3, R = RARITY[lvl];
    const c = document.createElement('canvas'); c.width = 640; c.height = 900;
    const g = c.getContext('2d'), F = getComputedStyle(document.body).fontFamily;
    const box = (x, y, w, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const text = (s, x, y, size, color, max) => { g.fillStyle = color; g.textAlign = 'center'; do { g.font = '700 ' + size + 'px ' + F; size -= 2; } while (max && size > 14 && g.measureText(s).width > max); g.fillText(s, x, y); };
    const gr = g.createLinearGradient(0, 0, 640, 900); gr.addColorStop(0, R[1]); gr.addColorStop(0.5, R[2]); gr.addColorStop(1, R[1]);
    box(4, 4, 632, 892, 44); g.fillStyle = gr; g.fill(); g.lineWidth = 8; g.strokeStyle = '#12162f'; g.stroke();
    box(34, 30, 572, 78, 24); g.fillStyle = '#fffdf8'; g.fill(); text(T(state.name), 320, 84, 42, '#12162f', 530);
    const shot = snapshot(), s = Math.min(shot.width, shot.height) * 0.8;
    g.save(); box(34, 126, 572, 572, 28); g.clip(); g.drawImage(shot, (shot.width - s) / 2, (shot.height - s) / 2, s, s, 34, 126, 572, 572); g.restore();
    box(34, 126, 572, 572, 28); g.lineWidth = 6; g.stroke();
    text('★'.repeat(lvl + 1) + '☆'.repeat(3 - lvl) + '  ' + T(R[0]), 320, 756, 40, '#ffffff', 560);
    [['🧱', parts], ['✨', fxs], ['🎨', colors]].forEach((v, i) => { box(34 + i * 196, 780, 180, 66, 20); g.fillStyle = '#fffdf8'; g.fill(); text(v[0] + ' ' + v[1], 124 + i * 196, 826, 34, '#12162f', 164); });
    text('Item Maker', 320, 878, 20, '#ffffff');
    openModal(h('h2', null, '🃏 Trading card'), h('img', { class: 'cardimg', src: c.toDataURL('image/png'), alt: '' }),
      h('p', { class: 'note' }, 'More parts, colors and effects make your card rarer. Turn the 3D view first to get another picture.'),
      h('div', { class: 'modalrow' }, h('button', { class: 'btn go', onclick: () => { savePng(c, fileName() + '_card'); star('card'); } }, '💾 Save card'), h('button', { class: 'btn', onclick: closeModal }, 'Close')));
    beep(lvl === 3 ? 'win' : 'magic'); if (lvl === 3) confetti();
  }
  // plays every step since the app was opened, from the first part to the finished item
  let film = null;
  function playFilm() {
    const steps = undoStack.concat(last).filter(Boolean);
    if (steps.length < 4) return toast('Build a few steps first, then watch your film.');
    const final = last, wasTurn = orbit.autoRotate, wait = Math.min(500, Math.max(110, 10000 / steps.length)); let i = 0;
    stopAct(); sel = null; multi = null; selGroup = null; afterSelect(); lookAtItem(); orbit.autoRotate = true; orbit.autoRotateSpeed = 6;
    const bar = h('i', null), cover = h('div', { id: 'film', onclick: () => film && film() }, h('div', null, h('b', null, '🎬 Your building film'), h('span', { class: 'filmbar' }, bar), h('button', { class: 'btn small' }, '⏹ Stop')));
    document.body.append(cover);
    film = finished => {
      clearInterval(timer); film = null; cover.remove(); orbit.autoRotate = wasTurn; orbit.autoRotateSpeed = 3; loadState(final, true);
      if (finished === true) { beep('win'); confetti(); }
    };
    const timer = setInterval(() => {
      if (i >= steps.length) return film(true);
      state = readState(steps[i++]); bar.style.width = i / steps.length * 100 + '%'; refreshRig(); rebuildAll();
    }, wait);
  }
  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; renderTab(); }));
  $('itemName').addEventListener('change', () => { state.name = $('itemName').value.trim() || 'My Item'; commit(); });
  $('btnUndo').onclick = undo; $('btnRedo').onclick = redo; $('btnSurprise').onclick = surprise;
  $('btnNew').onclick = () => { state.objects = []; state.groups = []; state.name = 'My Item'; sel = null; multi = null; selGroup = null; rebuildAll(); commit(); renderAll(); toast('Fresh start! (Undo brings the old item back)'); };

  window.addEventListener('keydown', e => {
    if (film) { if (e.key === 'Escape') film(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase(), o = getObj(sel), cmd = e.ctrlKey || e.metaKey;
    if (cmd && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (cmd && k === 'y') { e.preventDefault(); redo(); }
    else if (cmd && k === 'd') { e.preventDefault(); if (o) duplicate([o], false); else if (multi) duplicate(picked(), false, selGroup); }
    else if (cmd && k === 'g') { e.preventDefault(); if (e.shiftKey) { if (selGroup) ungroup(selGroup); } else if (multi && !selGroup) groupPicked(); }
    else if (k === 'delete' || k === 'backspace') { if (o) removeMany([o.id]); else if (multi) removeMany(multi.slice()); }
    else if (k === '1') setTool('translate'); else if (k === '2') setTool('rotate'); else if (k === '3') setTool('scale'); else if (k === '4') setTool('model');
    else if (k === 'f') focusSel(); else if (k === 'm') setMirror(!mirror);
    else if (k.startsWith('arrow')) {   // tiny steps with the arrow keys
      const objs = pickedNow(); if (!objs.length) return;
      e.preventDefault(); const st = snap ? 0.25 : 0.05; let d;
      if (k === 'arrowup' || k === 'arrowdown') d = V(0, k === 'arrowup' ? st : -st, 0);
      else {
        const rt = V(1, 0, 0).applyQuaternion(camera.quaternion);
        d = (Math.abs(rt.x) >= Math.abs(rt.z) ? V(Math.sign(rt.x), 0, 0) : V(0, 0, Math.sign(rt.z))).multiplyScalar(k === 'arrowright' ? st : -st);
      }
      objs.forEach(o => { o.pos = [o.pos[0] + d.x, o.pos[1] + d.y, o.pos[2] + d.z].map(r3); });
      rebuildAll(); commit();
    }
    else if (k === 'escape') { if (!$('modal').classList.contains('hidden')) closeModal(); else if (brush) setBrush(null); else { setJoin(false); select(null); } }
  });

  /* ---------------- dialogs ---------------- */
  let onClose = null;   // runs when the open dialog goes away
  const leave = () => { const f = onClose; onClose = null; if (f) f(); };
  function openModal(...kids) {
    leave();
    $('modalBox').replaceChildren(h('button', { class: 'btn small x', onclick: closeModal, 'aria-label': 'Close' }, '✕'), ...kids.filter(Boolean));
    $('modal').classList.remove('hidden');
  }
  function closeModal() { $('modal').classList.add('hidden'); leave(); }
  $('modal').addEventListener('click', e => { if (e.target === $('modal')) closeModal(); });
  // inside the Android app, files go to the Downloads folder (and can be shared from there)
  const HOST = window.AndroidHost || null;
  const b64 = text => { const u = new TextEncoder().encode(text); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  function download(name, text, type, share) {
    if (HOST) { HOST.save(name, b64(text), 'application/octet-stream', !!share); return; }
    const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })), download: name });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const fileName = () => T(state.name || 'My Item').replace(/[^\p{L}\p{N}_\- ]/gu, '').trim().replace(/\s+/g, '_') || 'My_Item';

  const named = () => Object.assign({}, state, { name: T(state.name) });
  function exportDialog() {
    if (!state.objects.length) return toast('Add a shape first, then send it to Roblox!');
    const at = ATTACH[state.attach];
    const kind = at.tool ? 'Tool (you hold it)' : at.prop ? 'Prop (you place it)' : 'Accessory (you wear it)';
    const where = at.tool ? ['In the Explorer list, drag your item into ', h('b', null, 'StarterPack'), '. Now every player gets it in their backpack.']
      : at.prop ? ['Your prop is now in the ', h('b', null, 'Workspace'), '. Move it where you want it in your game.']
        : ['In the Explorer list, drag your item into ', h('b', null, 'StarterPlayer \u2192 StarterCharacterScripts'), '. Now every player wears it.'];
    const parts = state.objects.reduce((n, o) => n + bake(o).length, 0);
    openModal(h('h2', null, 'Send \u201c' + state.name + '\u201d to Roblox'),
      h('p', null, h('span', { class: 'badge' }, kind), ' \u00a0Works with R6 and R15 avatars.'),
      h('ol', { class: 'steps' },
        h('li', null, h('div', null, h('button', { class: 'btn go', onclick: () => { download(fileName() + '.rbxmx', exportRbxmx(named()), 'application/xml'); toast('Saved ' + fileName() + '.rbxmx to your Downloads'); beep('win'); confetti(); star('send'); } }, '⬇ Download my item'), HOST ? h('button', { class: 'btn blue', style: 'margin-left:8px', onclick: () => download(fileName() + '.rbxmx', exportRbxmx(named()), 'application/xml', true) }, '📤 Send it to my computer') : null,
          h('div', { class: 'note', style: 'margin-top:6px' }, 'You get a file called ' + fileName() + '.rbxmx' + (HOST ? '. Roblox Studio runs on a computer, so send the file there (mail, Drive, cable).' : '')))),
        h('li', null, h('div', null, 'Open ', h('b', null, 'Roblox Studio'), ' and open your game (or make a new Baseplate).')),
        h('li', null, h('div', null, 'Drag the file from your Downloads folder into the 3D world in Studio. (Or right-click Workspace and pick ', h('b', null, 'Insert From File'), '.)')),
        h('li', null, h('div', null, where)),
        h('li', null, h('div', null, 'Press ', h('b', null, 'Play'), ' and see your item in the game!'))),
      h('p', { class: 'note' }, 'Your item uses ' + parts + ' Roblox parts. Moving and color-changing effects come with a small script that is already inside the file. This is for games you build in Roblox Studio; selling items in the Marketplace needs extra steps from Roblox.'),
      adv ? h('div', { class: 'modalrow' }, h('button', { class: 'btn small', onclick: () => download(fileName() + '.obj', exportObj(state)) }, 'Download .obj mesh'),
        h('span', { class: 'note' }, 'For Blender and other 3D tools (shape only).')) : null);
  }
  $('btnExport').onclick = exportDialog;

  const gallery = () => { try { return JSON.parse(localStorage.getItem('itemmaker_gallery') || '[]'); } catch (e) { return []; } };
  function itemsDialog() {
    const list = gallery(), file = h('input', { type: 'file', accept: '.json,.itemmaker', style: 'display:none', onchange: () => {
      const f = file.files[0]; if (!f) return;
      f.text().then(t => { try { undoStack.push(last); loadState(t, true); lookAtItem(); closeModal(); toast('Opened ' + state.name); } catch (e) { toast('That file does not look like an Item Maker item.'); } });
    } });
    openModal(h('h2', null, 'My items'),
      h('p', null, 'Your work saves by itself while you build. Put finished items on the shelf to keep them. “Open” swaps to that item, “Add” puts it into what you are building now.'),
      h('div', { class: 'modalrow' },
        h('button', { class: 'btn go', onclick: () => {
          if (!state.objects.length) return toast('Nothing to save yet!');
          const l = gallery().filter(g => g.name !== state.name);
          l.unshift({ name: state.name, thumb: makeThumb(state.objects), data: last });
          try { localStorage.setItem('itemmaker_gallery', JSON.stringify(l.slice(0, 40))); toast('Saved to your shelf!'); } catch (e) { toast('The shelf is full. Delete an old item first.'); }
          itemsDialog();
        } }, '💾 Put this item on the shelf'),
        h('button', { class: 'btn', onclick: () => download(fileName() + '.itemmaker.json', last, 'application/json') }, 'Save as file'),
        h('button', { class: 'btn', onclick: () => file.click() }, 'Open a file'), file),
      list.length ? h('div', { class: 'gallery' }, list.map(g => h('div', { class: 'gitem' }, h('img', { src: g.thumb, alt: '' }), h('b', null, g.name),
        h('div', { class: 'modalrow' },
          h('button', { class: 'btn small blue', onclick: () => { undoStack.push(last); loadState(g.data, true); lookAtItem(); closeModal(); } }, 'Open'),
          h('button', { class: 'btn small', title: 'Add it to what you are building now', onclick: () => { try { addPiece(pieceFromState(g.data)); closeModal(); } catch (e) { toast('This item could not be added.'); } } }, '＋ Add'),
          h('button', { class: 'btn small danger', 'aria-label': 'Delete ' + g.name, onclick: () => { localStorage.setItem('itemmaker_gallery', JSON.stringify(gallery().filter(x => x.name !== g.name))); itemsDialog(); } }, '🗑')))))
        : h('p', { class: 'note' }, 'Your shelf is empty.'));
  }
  $('btnItems').onclick = itemsDialog;

  /* ---------------- my pieces: saved creations to use again in new builds ---------------- */
  const pieces = () => { try { return JSON.parse(localStorage.getItem('itemmaker_pieces') || '[]'); } catch (e) { return []; } };
  function storePieces(list) {
    try { localStorage.setItem('itemmaker_pieces', JSON.stringify(list)); return true; } catch (e) { toast('No room left. Delete an old piece first.'); return false; }
  }
  const usable = o => o && KINDS[o.kind] && Array.isArray(o.pos);
  // parts are stored by how far they are from the yellow dot, so a piece lands in the same spot in any build
  function makePiece(name, objs, groupList, A) {
    const objects = objs.map(o => { const c = JSON.parse(JSON.stringify(o)); c.pos = [o.pos[0] - A[0], o.pos[1] - A[1], o.pos[2] - A[2]].map(r3); return c; });
    const used = {}; objects.forEach(o => { if (o.group) used[o.group] = (used[o.group] || 0) + 1; });
    return { piece: true, id: uid(), name, objects, groups: JSON.parse(JSON.stringify((groupList || []).filter(g => used[g.id] >= 2))) };
  }
  // turns a saved item (from the shelf or a file) into a piece
  function pieceFromState(json) {
    const s = typeof json === 'string' ? JSON.parse(json) : json;
    if (!s || !Array.isArray(s.objects) || !s.objects.some(usable)) throw new Error('not an item');
    if (s.piece) return s;
    return makePiece(s.name || 'Piece', s.objects.filter(usable), s.groups, (ATTACH[s.attach] || ATTACH.hat).pos);
  }
  function addPiece(p) {
    const A = attachPos(), gmap = {}, src = (p.objects || []).filter(usable), count = {};
    if (!src.length) return toast('This piece is empty.');
    src.forEach(o => { if (o.group) count[o.group] = (count[o.group] || 0) + 1; });
    const made = src.map(o => {
      const n = normObj(o); n.id = uid(); delete n.group; delete n.twin;
      n.pos = [A.x + o.pos[0], A.y + o.pos[1], A.z + o.pos[2]].map(r3);
      if (o.group && count[o.group] >= 2) {
        if (!gmap[o.group]) { const g = (p.groups || []).find(x => x.id === o.group) || {}; gmap[o.group] = normGroup({ name: g.name, fx: g.fx }); state.groups.push(gmap[o.group]); }
        n.group = gmap[o.group].id;
      }
      return n;
    });
    if (!state.objects.length && state.name === 'My Item') state.name = p.name;
    state.objects.push(...made);
    const gs = Object.values(gmap); let whole = null;
    if (!gs.length && made.length > 1) { whole = normGroup({ name: p.name }); state.groups.push(whole); made.forEach(o => { o.group = whole.id; }); }
    else if (gs.length === 1 && made.every(o => o.group === gs[0].id)) whole = gs[0];
    rebuildAll(); if (whole) selectGroup(whole.id); else selectMulti(made.map(o => o.id), null); commit();
    toast(p.name + ' added! Drag the arrows to put it in place.');
  }
  const pickedNow = () => multi ? picked() : getObj(sel) ? [getObj(sel)] : [];
  const pickName = () => selGroup && getGroup(selGroup) ? getGroup(selGroup).name : getObj(sel) ? getObj(sel).name : 'My piece';
  function savePieceDialog() {
    if (!state.objects.length) return toast('Build something first, then save it as a piece!');
    const pick = pickedNow(), canPick = pick.length > 0 && pick.length < state.objects.length, suggested = pickName();
    let scope = canPick ? 'pick' : 'all';
    const draw = () => {
      const list = scope === 'pick' ? pick : state.objects, thumb = makeThumb(list, state.attach === 'back' || state.attach === 'tail');
      const name = h('input', { type: 'text', class: 'namein', maxlength: 30, value: T(scope === 'pick' ? suggested : state.name), 'aria-label': 'Name of the piece' });
      const doSave = () => {
        const nm = name.value.trim() || 'My piece', p = makePiece(nm, list, state.groups, attachPos().toArray()); p.thumb = thumb;
        const l = pieces().filter(x => x.name !== nm); l.unshift(p);
        if (!storePieces(l.slice(0, 60))) return;
        closeModal(); tab = 'ready'; renderTab(); $('tabBody').scrollTop = 0; beep('star'); star('piece');
        toast('Saved! Find \u201c' + nm + '\u201d under My pieces.');
      };
      name.addEventListener('keydown', e => { if (e.key === 'Enter') doSave(); });
      openModal(h('h2', null, 'Save as a piece'),
        h('p', null, 'A piece is kept on this computer. You can add it to any new build with one click.'),
        canPick ? h('div', { class: 'chips' },
          h('button', { class: 'chip' + (scope === 'pick' ? ' on' : ''), onclick: () => { scope = 'pick'; draw(); } }, pick.length === 1 ? 'Just the part I picked' : 'Just the ' + pick.length + ' parts I picked'),
          h('button', { class: 'chip' + (scope === 'all' ? ' on' : ''), onclick: () => { scope = 'all'; draw(); } }, 'My whole item')) : null,
        h('img', { class: 'piecethumb', src: thumb, alt: '' }), name,
        h('div', { class: 'modalrow' }, h('button', { class: 'btn go', onclick: doSave }, '⭐ Save piece'), h('button', { class: 'btn', onclick: closeModal }, 'Cancel')));
      name.focus(); name.select();
    };
    draw();
  }
  function pieceDialog(p) {
    const name = h('input', { type: 'text', class: 'namein', maxlength: 30, value: T(p.name), 'aria-label': 'Name of the piece', onchange: () => {
      const nm = name.value.trim() || p.name, l = pieces(), it = l.find(x => x.id === p.id);
      if (it) { it.name = p.name = nm; storePieces(l); renderTab(); }
    } });
    const del = h('button', { class: 'btn danger', onclick: () => {
      if (del.dataset.sure) { storePieces(pieces().filter(x => x.id !== p.id)); closeModal(); renderTab(); toast('Piece deleted.'); }
      else { del.dataset.sure = '1'; del.textContent = T('Really delete it?'); }
    } }, '🗑 Delete');
    const count = p.objects.length;
    openModal(h('h2', null, 'My piece'), h('img', { class: 'piecethumb', src: p.thumb, alt: '' }), name,
      h('p', { class: 'note' }, count + (count === 1 ? ' part' : ' parts')),
      h('div', { class: 'modalrow' },
        h('button', { class: 'btn go', onclick: () => { closeModal(); addPiece(p); } }, '＋ Add to this build'),
        h('button', { class: 'btn blue', onclick: () => { closeModal(); state.objects = []; state.groups = []; state.name = p.name; sel = null; multi = null; selGroup = null; addPiece(p); renderAll(); } }, 'Start a new build with it')),
      h('div', { class: 'modalrow' },
        h('button', { class: 'btn', title: 'Save it as a file to keep it safe or give it to a friend', onclick: () => download((T(p.name).replace(/[^\p{L}\p{N}_\- ]/gu, '').trim().replace(/\s+/g, '_') || 'piece') + '.piece.json', JSON.stringify(p), 'application/json') }, 'Save as file'), del));
  }

  function helpDialog(first) {
    openModal(h('h2', null, first ? 'Welcome to Item Maker!' : 'How it works'),
      h('p', null, 'Build hats, wings, swords, pets and more for your own Roblox games.'),
      h('ol', { class: 'steps' },
        h('li', null, h('div', null, h('b', null, '🧊 Add shapes. '), 'Click shapes on the left, or start with a ready-made item.')),
        h('li', null, h('div', null, h('b', null, '✥ Put them in place. '), 'Drag the colored arrows. Use Move, Turn and Size on the left. Drag the empty space to look around, scroll to zoom.')),
        h('li', null, h('div', null, h('b', null, '🧲 Model them. '), 'Press Model and pull the arrow on any side of a part. Only that side moves, so you can make a part longer, flatter or fatter exactly where you want.')),
        h('li', null, h('div', null, h('b', null, '✨ Make it awesome. '), 'Pick colors, Neon glow, particles, trails, spinning and more on the right. Use Look to copy a look onto other parts.')),
        h('li', null, h('div', null, h('b', null, '🔗 Stick parts together. '), 'Press Join, click the parts, then press \u201cStick together\u201d. Now they move as one.')),
        h('li', null, h('div', null, h('b', null, '⭐ Use it again. '), 'Press “Save as piece” to keep a creation. It waits under Ready-made for your next build.')),
        h('li', null, h('div', null, h('b', null, '🚀 Send to Roblox. '), 'Press the green button and follow the steps.'))),
      h('p', { class: 'note' }, 'Handy keys: ', h('kbd', null, '1'), ' ', h('kbd', null, '2'), ' ', h('kbd', null, '3'), ' ', h('kbd', null, '4'), ' tools \u00b7 ', h('kbd', null, '\u2190'), h('kbd', null, '\u2191'), h('kbd', null, '\u2192'), h('kbd', null, '\u2193'), ' tiny steps \u00b7 ', h('kbd', null, 'F'), ' find \u00b7 ', h('kbd', null, 'M'), ' mirror \u00b7 ', h('kbd', null, 'Ctrl'), '+', h('kbd', null, 'Z'), ' undo \u00b7 ', h('kbd', null, 'Ctrl'), '+', h('kbd', null, 'D'), ' copy \u00b7 ', h('kbd', null, 'Shift'), '+click pick more \u00b7 ', h('kbd', null, 'Ctrl'), '+', h('kbd', null, 'G'), ' stick together \u00b7 ', h('kbd', null, 'Delete'), ' remove'),
      h('div', { class: 'modalrow' }, h('button', { class: 'btn go', onclick: closeModal }, first ? 'Let\u2019s build!' : 'Got it'),
        first ? h('button', { class: 'btn pink', onclick: () => { closeModal(); surprise(); } }, '🎲 Surprise me') : null));
  }
  $('btnHelp').onclick = () => helpDialog(false);

  /* ---------------- how the app looks: themes, light and dark ---------------- */
  // A theme is five colors plus a 3D background. Panels, lines and texts are mixed from the panel color,
  // so every theme works in light and in dark, and texts always stay readable.
  const APP_THEMES = [
    { id: 'classic', name: '🧰 Classic', blue: '#2f6bff', sun: '#ffc928', go: '#12b76a', pink: '#ff4f8b', base: '#6a5fd0', bg: 0 },
    { id: 'ocean', name: '🌊 Ocean', blue: '#0284c7', sun: '#5eead4', go: '#0d9488', pink: '#f97362', base: '#0891b2', bg: 1 },
    { id: 'jungle', name: '🌿 Jungle', blue: '#2f7d32', sun: '#d9e021', go: '#e07b00', pink: '#b5651d', base: '#4d9a3a', bg: 1 },
    { id: 'lava', name: '🌋 Lava', blue: '#d9381e', sun: '#ffb020', go: '#7a1f4b', pink: '#ff7a1a', base: '#d2502a', bg: 2 },
    { id: 'candy', name: '🍭 Candy', blue: '#d6409f', sun: '#ffe066', go: '#14a7a0', pink: '#8b5cf6', base: '#ff6fb5', bg: 4 },
    { id: 'space', name: '🚀 Space', blue: '#6d4aff', sun: '#7df9ff', go: '#1f9d8a', pink: '#e0459b', base: '#4338ca', bg: 3 },
    { id: 'gold', name: '👑 Gold', blue: '#a16207', sun: '#fde047', go: '#3f6212', pink: '#9f1239', base: '#ca8a04', bg: 2 },
    { id: 'lavender', name: '💜 Lavender', blue: '#7c5cbf', sun: '#f5c2e7', go: '#4c9a7a', pink: '#d16d9e', base: '#a78bda', bg: 0 },
  ];
  const HEX = /^#[0-9a-f]{6}$/i, TKEYS = ['blue', 'sun', 'go', 'pink', 'base'];
  const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const q = rgb(b); return '#' + rgb(a).map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const lum = x => { const v = rgb(x).map(n => { n /= 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const textOn = x => lum(x) > 0.36 ? '#12162f' : '#ffffff';
  const okTheme = t => t && typeof t.id === 'string' && typeof t.name === 'string' && TKEYS.every(k => HEX.test(t[k]));
  const myThemes = () => { try { return (JSON.parse(stored('itemmaker_themes')) || []).filter(okTheme); } catch (e) { return []; } };
  const findTheme = id => APP_THEMES.concat(myThemes()).find(t => t.id === id) || APP_THEMES[0];
  let mode = ['light', 'dark'].includes(stored('itemmaker_mode')) ? stored('itemmaker_mode') : 'auto', themeId = stored('itemmaker_theme') || 'classic';
  const sysDark = window.matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => mode === 'dark' || (mode === 'auto' && sysDark.matches);
  function themeVars(t, dark) {
    const b = t.base, v = dark
      ? { panel: mix('#14161f', b, 0.1), 'panel-2': mix('#1d2030', b, 0.16), card: mix('#212536', b, 0.12), hover: mix('#2b3047', b, 0.25), line: mix('#363b52', b, 0.2), edge: mix('#565d7c', b, 0.25), ink: mix('#f2f4ff', b, 0.06), 'ink-soft': mix('#b3b9d3', b, 0.12) }
      : { panel: mix('#fffefb', b, 0.02), 'panel-2': mix('#ffffff', b, 0.1), card: '#ffffff', hover: mix('#ffffff', b, 0.14), line: mix('#ffffff', b, 0.25), edge: mix('#151a3a', b, 0.12), ink: mix('#151a3a', b, 0.1), 'ink-soft': mix('#4f5674', b, 0.15) };
    ['blue', 'sun', 'go', 'pink'].forEach(k => { v[k] = t[k]; v['on-' + k] = textOn(t[k]); });
    return v;
  }
  function showTheme(t) {
    const dark = isDark(), v = themeVars(t, dark), root = document.documentElement;
    for (const k in v) root.style.setProperty('--' + k, v[k]);
    root.style.colorScheme = root.dataset.mode = dark ? 'dark' : 'light';
  }
  function pickTheme(t) {
    themeId = t.id; store('itemmaker_theme', t.id); showTheme(t);
    setBg(t.bg || 0); store('itemmaker_bg', night);
  }
  function setMode(m) { mode = m; store('itemmaker_mode', m); showTheme(findTheme(themeId)); }
  sysDark.addEventListener('change', () => { if (mode === 'auto') showTheme(findTheme(themeId)); });

  const modeSeg = redraw => h('div', { class: 'seg modes' }, [['light', '☀️ Bright mode'], ['dark', '🌙 Dark mode'], ['auto', '📱 Like my device']].map(m =>
    h('button', { class: mode === m[0] ? 'on' : '', 'aria-pressed': String(mode === m[0]), onclick: () => { setMode(m[0]); redraw(); } }, m[1])));
  function themesDialog() {
    const card = (t, own) => {
      const v = themeVars(t, isDark()), menu = [];
      if (own) {
        const del = h('button', { title: 'Delete ' + t.name, 'aria-label': 'Delete ' + t.name, onclick: () => {
          if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = T('Really delete it?'); return; }
          store('itemmaker_themes', JSON.stringify(myThemes().filter(x => x.id !== t.id)));
          if (themeId === t.id) pickTheme(APP_THEMES[0]);
          toast('Theme deleted.'); themesDialog();
        } }, '🗑');
        menu.push(h('button', { title: 'Edit ' + t.name, 'aria-label': 'Edit ' + t.name, onclick: () => themeEditor(t) }, '✏️'), del);
      } else menu.push(h('button', { title: 'Make a copy to change', 'aria-label': 'Make a copy to change', onclick: () => themeEditor(Object.assign({}, t, { id: '', name: 'My theme' })) }, '✏️'));
      return h('div', { class: 'theme' + (themeId === t.id ? ' on' : '') },
        h('button', { class: 'pickit', 'aria-pressed': String(themeId === t.id), onclick: () => { pickTheme(t); beep('pop'); themesDialog(); } },
          h('span', { class: 'mini', style: 'background:' + v['panel-2'] }, ['blue', 'sun', 'go', 'pink'].map(k => h('i', { style: 'background:' + t[k] })), h('u', { style: 'background:' + v.ink })),
          h('span', null, t.name)),
        h('div', { class: 'tmenu' }, menu));
    };
    openModal(h('h2', null, '🎨 Themes'), h('p', { class: 'note' }, 'Themes change how Item Maker looks. Your item keeps its colors.'), modeSeg(themesDialog),
      h('div', { class: 'themes', style: 'margin-top:12px' }, APP_THEMES.map(t => card(t, false))),
      h('h4', { class: 'cat' }, 'My themes'),
      h('div', { class: 'themes' }, myThemes().map(t => card(t, true)),
        h('button', { class: 'theme addtheme', onclick: () => themeEditor(Object.assign({}, findTheme(themeId), { id: '', name: 'My theme' })) }, h('span', { class: 'plus' }, '＋'), 'New theme')),
      h('div', { class: 'modalrow' }, h('button', { class: 'btn', onclick: settingsDialog }, '⚙️ Back to settings')));
  }
  function themeEditor(from) {
    const t = Object.assign({}, from, { name: T(from.name) }), wasBg = night;
    const name = h('input', { type: 'text', class: 'namein', maxlength: 24, value: t.name, 'aria-label': 'Name of the theme', oninput: () => { t.name = name.value; } });
    const undoLook = () => { showTheme(findTheme(themeId)); setBg(wasBg); };   // leaving without saving
    function draw() {
      onClose = null;
      const color = (k, label) => { const i = h('input', { type: 'color', value: t[k], 'aria-label': label, oninput: () => { t[k] = i.value; showTheme(t); } }); return h('label', { class: 'colorrow' }, i, h('span', null, label)); };
      openModal(h('h2', null, '✏️ Theme editor'), h('p', { class: 'note' }, 'Everything changes right away, so you can see how it looks.'), name,
        h('div', { class: 'tedit' }, color('blue', '🔘 Buttons'), color('sun', '⭐ Highlights'), color('go', '🚀 Send button'), color('pink', '🎲 Surprise button'), color('base', '🖼️ Panels')),
        h('h4', { class: 'cat' }, '3D background'),
        h('div', { class: 'chips' }, BG.map((b, i) => h('button', { class: 'chip' + ((t.bg || 0) === i ? ' on' : ''), onclick: () => { t.bg = i; draw(); } }, b.label))),
        h('div', { style: 'margin-top:12px' }, modeSeg(draw)),
        h('div', { class: 'modalrow' },
          h('button', { class: 'btn go', onclick: save }, '💾 Save theme'),
          h('button', { class: 'btn', onclick: () => {
            const hue = Math.random(), c = new THREE.Color(), hx = (dh, s, l) => '#' + c.setHSL((hue + dh) % 1, s, l, SRGB).getHexString(SRGB);
            Object.assign(t, { blue: hx(0, 0.7, 0.45), sun: hx(0.45, 0.9, 0.65), go: hx(0.33, 0.6, 0.38), pink: hx(0.66, 0.7, 0.55), base: hx(0.05, 0.6, 0.5) }); draw(); beep('magic');
          } }, '🎲 Random colors'),
          h('button', { class: 'btn', onclick: () => { closeModal(); themesDialog(); } }, 'Cancel')));
      showTheme(t); setBg(t.bg || 0); onClose = undoLook;
    }
    function save() {
      const n = { id: t.id || 'my-' + uid(), name: t.name.trim() || T('My theme'), bg: t.bg || 0 }; TKEYS.forEach(k => { n[k] = t[k]; });
      const l = myThemes(), i = l.findIndex(x => x.id === n.id); if (i >= 0) l[i] = n; else l.push(n);
      if (l.length > 30) return toast('The theme list is full. Delete an old theme first.');
      store('itemmaker_themes', JSON.stringify(l)); onClose = null; pickTheme(n); toast('Theme saved!'); beep('star'); themesDialog();
    }
    draw();
  }

  /* ---------------- settings and updates ---------------- */
  const VERSION = window.RIM_VERSION;
  const newer = (a, b) => { const p = a.split('.').map(Number), q = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((p[i] || 0) !== (q[i] || 0)) return (p[i] || 0) > (q[i] || 0); return false; };
  function openLink(url) { if (HOST && HOST.open) HOST.open(url); else window.open(url, '_blank', 'noopener'); }
  // asks GitHub for the newest release; only when the button is pressed, and nothing about the user is sent
  async function checkUpdate(box, btn) {
    const say = (...k) => box.replaceChildren(h('div', null, ...k));
    box.style.display = ''; btn.disabled = true; say('Looking for a new version…');
    try {
      const r = await fetch('https://api.github.com/repos/' + VERSION.repo + '/releases/latest', { cache: 'no-store' });
      if (r.status === 404) { say('There is no published version yet.'); return; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const rel = await r.json(), v = String(rel.tag_name || '').replace(/^v/, '');
      if (!/^\d+(\.\d+)*$/.test(v)) throw new Error('bad version');
      if (!newer(v, VERSION.version)) { say('✅ You have the newest version!'); return; }
      const home = 'https://github.com/' + VERSION.repo + '/', want = HOST ? '.apk' : '.zip';
      const file = (rel.assets || []).map(a => String(a.browser_download_url)).find(u => u.startsWith(home) && u.endsWith(want));
      say(h('b', null, '🎁 ', 'Version ' + v + ' is here!'), h('div', { class: 'note' }, document.createTextNode(String(rel.body || '').slice(0, 600))),
        h('div', { class: 'modalrow' }, h('button', { class: 'btn go', onclick: () => openLink(file || home + 'releases/latest') }, '⬇ Download the update')),
        h('p', { class: 'note' }, HOST ? 'Your browser downloads the new app. Open the file and press Install. Your items stay.' : 'Unzip the file over your old Item Maker folder, then open index.html again. Your items stay.'));
    } catch (e) { say('📡 Could not reach GitHub. Are you connected to the internet?'); } finally { btn.disabled = false; }
  }
  // the texts that are written straight into index.html
  const fixed = [];
  (function collect(n) {
    if (n.nodeType === 3) { if (n.nodeValue.trim()) fixed.push([n, 'nodeValue', n.nodeValue]); return; }
    if (n.nodeType !== 1 || ['tabBody', 'props', 'attachChips', 'meter', 'btnStars'].includes(n.id)) return;
    ['title', 'aria-label'].forEach(a => { if (n.hasAttribute(a)) fixed.push([n, a, n.getAttribute(a)]); });
    n.childNodes.forEach(collect);
  })($('app'));
  function useLang(l) {
    setLang(l);
    fixed.forEach(([n, k, v]) => { if (k === 'nodeValue') n.nodeValue = T(v); else n.setAttribute(k, T(v)); });
    $('btnStars').title = T('Your missions and stars'); $('btnPlay').textContent = T(playing ? '▶ Effects' : '⏸ Effects');
    $('btnAct').textContent = T(act ? ACTS.find(a => a[0] === act)[1] : '🏃 Try it');
  }
  function switchLang(l) { store('itemmaker_lang', l); useLang(l); setBg(night); renderAll(); settingsDialog(); }
  function settingsDialog() {
    const onoff = (on, fn, label) => h('button', { class: 'bigtog' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(on), 'aria-label': label, onclick: () => { fn(); settingsDialog(); } });
    const box = h('div', { class: 'updbox', style: 'display:none', 'aria-live': 'polite' }), btn = h('button', { class: 'btn blue', onclick: () => checkUpdate(box, btn) }, '🔄 Check for updates');
    openModal(h('h2', null, '⚙️ Settings'),
      h('div', { class: 'setrow' }, h('b', null, '🌍 Language'), h('div', { class: 'seg' }, [['de', 'Deutsch'], ['en', 'English']].map(l =>
        h('button', { class: getLang() === l[0] ? 'on' : '', lang: l[0], 'aria-pressed': String(getLang() === l[0]), onclick: () => switchLang(l[0]) }, document.createTextNode(l[1]))))),
      h('div', { class: 'setrow' }, h('b', null, '🌗 Light and dark'), modeSeg(settingsDialog)),
      h('div', { class: 'setrow' }, h('b', null, '🎨 Themes'), h('button', { class: 'btn', onclick: themesDialog }, 'Choose a theme')),
      h('div', { class: 'setrow' }, h('b', null, '🔊 Sounds'), onoff(!muted, () => $('btnSound').click(), 'Sounds')),
      h('div', { class: 'setrow' }, h('b', null, '🎓 Pro mode'), onoff(adv, () => { adv = !adv; store('itemmaker_pro', adv ? '1' : '0'); renderProps(); }, 'Pro mode'), h('p', { class: 'note' }, 'Show extra controls for experts')),
      h('div', { class: 'setrow' }, h('b', null, '🎁 Updates'), btn, h('p', { class: 'note' }, 'This is version ' + VERSION.version), box),
      h('div', { class: 'setrow' }, h('b', null, '💡 More'), h('button', { class: 'btn', onclick: () => helpDialog(false) }, '❓ Help'), h('button', { class: 'btn', onclick: starsDialog }, '⭐ Missions')));
  }
  $('btnSettings').onclick = settingsDialog;

  /* ---------------- start ---------------- */
  adv = stored('itemmaker_pro') === '1';
  useLang(stored('itemmaker_lang') || (/^de/i.test(navigator.language || '') ? 'de' : 'en'));
  showTheme(findTheme(themeId));
  const tint = ['#ff4f8b', '#33c3ff', '#ffc61a', '#2ecc71', '#8b5cf6', '#ff8a1e'];
  KIND_ORDER.forEach((k, i) => { kindThumb[k] = makeThumb([{ kind: k, scale: KINDS[k].def, color: tint[i % tint.length], text: 'AB' }]); });
  TEMPLATES.forEach(t => { tplThumb[t.id] = makeThumb(t.make(), t.at === 'back' || t.at === 'tail'); });
  Object.keys(MATS).forEach(m => { matThumb[m] = makeThumb([{ kind: 'ball', scale: [1.5, 1.5, 1.5], color: '#33c3ff', mat: m }]); });

  setBg(parseInt(stored('itemmaker_bg'), 10) || 0); resize();
  let saved = null; try { saved = localStorage.getItem('itemmaker_current'); } catch (e) { /* no storage */ }
  let firstVisit = !saved;
  if (saved) { try { loadState(saved); } catch (e) { saved = null; } }
  if (!saved) {
    last = JSON.stringify(state); refreshRig();
    addTemplate(TEMPLATES.find(t => t.id === 'wizard'), true);
    undoStack = []; select(null); renderAll();
  }
  lookAtItem(); tick();
  if (firstVisit) helpDialog(true);
  if (small()) setSheet('left');
  window.ItemMaker = {
    get state() { return state; }, exportRbxmx: () => exportRbxmx(state),
    // the Android back button: close what is open; false = nothing left to close
    back() { if (film) { film(); return true; } if (!$('modal').classList.contains('hidden')) { closeModal(); return true; } if (document.body.className.includes('sheet-')) { setSheet(''); return true; } return false; },
  };
})();
