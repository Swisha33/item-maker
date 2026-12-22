/* Item Maker - turns the item into a Roblox Studio model file (.rbxmx) and an .obj mesh */
(function () {
  'use strict';
  const { bake, MATS, PRESETS, TEX_URL, ATTACH, DEG, SIDES, PIC } = window.RIM;

  const n = v => { const r = Math.round(v * 100000) / 100000; return Object.is(r, -0) ? 0 : r; };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const hexRgb = hex => { const v = parseInt(hex.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };

  function particleCfg(fx) {
    const p = PRESETS[fx.pPreset] || PRESETS.sparkle, own = !!fx.pColor;
    return {
      tex: p.tex, c1: own ? fx.pColor : p.c1, c2: own ? fx.pColor : p.c2, rainbow: !!p.rainbow && !own,
      rate: p.rate * fx.pAmount, life: [p.life[0] * fx.pLife, p.life[1] * fx.pLife],
      speed: [p.speed[0] * fx.pSpeed, p.speed[1] * fx.pSpeed], size: [p.size[0] * fx.pSize, p.size[1] * fx.pSize],
      spread: fx.pSpread < 0 ? p.spread : fx.pSpread, acc: p.acc + fx.pGrav, glow: p.glow,
    };
  }

  function objMatrix(o) {
    return new THREE.Matrix4().compose(new THREE.Vector3(...o.pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rot[0] * DEG, o.rot[1] * DEG, o.rot[2] * DEG)), new THREE.Vector3(1, 1, 1));
  }
  function cf(name, m) {
    const e = m.elements;
    return `<CoordinateFrame name="${name}"><X>${n(e[12])}</X><Y>${n(e[13])}</Y><Z>${n(e[14])}</Z>` +
      `<R00>${n(e[0])}</R00><R01>${n(e[4])}</R01><R02>${n(e[8])}</R02>` +
      `<R10>${n(e[1])}</R10><R11>${n(e[5])}</R11><R12>${n(e[9])}</R12>` +
      `<R20>${n(e[2])}</R20><R21>${n(e[6])}</R21><R22>${n(e[10])}</R22></CoordinateFrame>`;
  }
  const v3 = (name, x, y, z) => `<Vector3 name="${name}"><X>${n(x)}</X><Y>${n(y)}</Y><Z>${n(z)}</Z></Vector3>`;
  const c3 = (name, hex) => { const [r, g, b] = hexRgb(hex); return `<Color3 name="${name}"><R>${n(r / 255)}</R><G>${n(g / 255)}</G><B>${n(b / 255)}</B></Color3>`; };

  function exportRbxmx(state) {
    let ref = 0; const R = () => 'RBX' + (++ref);
    const at = ATTACH[state.attach], A = new THREE.Vector3(...at.pos);
    const type = at.tool ? 'Tool' : at.prop ? 'Model' : 'Accessory';
    const handleM = new THREE.Matrix4().makeTranslation(A.x, A.y, A.z), handleInv = handleM.clone().invert();
    const I = new THREE.Matrix4();
    const rootRef = R(), handleRef = R();
    const anims = [];
    let inner = '';

    function partXml(refId, name, p, M, o, extra) {
      const [r, g, b] = hexRgb(o.color);
      let cls = 'Part', shape = 1, mesh = '';
      const s = p.size, near = (a, b) => Math.abs(a - b) <= 0.01 * Math.max(a, b);
      if (p.shape === 'Wedge') cls = 'WedgePart';
      else if (p.shape === 'CornerWedge') cls = 'CornerWedgePart';
      else if (p.shape === 'Ball') { if (near(s.x, s.y) && near(s.y, s.z)) shape = 0; else mesh = 3; }
      else if (p.shape === 'Cylinder') { if (near(s.y, s.z)) shape = 2; else mesh = 4; }
      if (p.shape === 'Mesh') {   // an item from Roblox: its shape and picture are named by number, Studio loads them
        const a = o.asset, k = [s.x / a.bs[0], s.y / a.bs[1], s.z / a.bs[2]], skin = a.tex && !o.plain;
        mesh = `<Item class="SpecialMesh" referent="${R()}"><Properties><string name="Name">Mesh</string><token name="MeshType">5</token>` +
          `<Content name="MeshId"><url>rbxassetid://${a.mesh}</url></Content>` + (skin ? `<Content name="TextureId"><url>rbxassetid://${a.tex}</url></Content>` : '') +
          v3('Scale', ...k) + v3('Offset', ...k.map((v, i) => -v * a.bc[i])) + (skin ? v3('VertexColor', r / 255, g / 255, b / 255) : v3('VertexColor', 1, 1, 1)) + `</Properties></Item>`;
      } else if (mesh !== '') mesh = `<Item class="SpecialMesh" referent="${R()}"><Properties><string name="Name">Mesh</string><token name="MeshType">${mesh}</token></Properties></Item>`;
      return `<Item class="${cls}" referent="${refId}"><Properties>` +
        `<string name="Name">${esc(name)}</string><bool name="Anchored">false</bool>` +
        `<bool name="CanCollide">false</bool><bool name="Massless">true</bool>` + cf('CFrame', M) +
        `<Color3uint8 name="Color3uint8">${(0xFF000000 + (r << 16) + (g << 8) + b)}</Color3uint8>` +
        `<token name="Material">${(o.kind !== 'rbx' && MATS[o.mat] || MATS.Plastic).id}</token>` +
        `<float name="Transparency">${n(o.alpha)}</float><float name="Reflectance">0</float>` +
        (cls === 'Part' ? `<token name="shape">${shape}</token>` : '') +
        `<token name="TopSurface">0</token><token name="BottomSurface">0</token>` +
        v3('size', Math.max(s.x, 0.001), Math.max(s.y, 0.001), Math.max(s.z, 0.001)) +
        `</Properties>${mesh}${extra || ''}</Item>`;
    }
    const weld = (name, p0, p1, c0, c1) => `<Item class="Weld" referent="${R()}"><Properties><string name="Name">${name}</string>` +
      `<Ref name="Part0">${p0}</Ref><Ref name="Part1">${p1}</Ref>${cf('C0', c0)}${cf('C1', c1)}</Properties></Item>`;

    // A picture on a side: a thin see-through part in front of it carries the pixels as colored frames, so nothing has to be uploaded.
    function pictureXml(o, key, OM, root, rootInv, f, deep) {
      const s = SIDES[key], at = PIC.sideFrame(o, key, 0.012 - 0.025, deep), ref = R(), cell = 512 / f.n;
      const M = OM.clone().multiply(new THREE.Matrix4().makeBasis(s.r.clone().negate(), s.up, s.d.clone().negate()).setPosition(at.pos));
      const ud = (name, x, y) => `<UDim2 name="${name}"><XS>0</XS><XO>${x}</XO><YS>0</YS><YO>${y}</YO></UDim2>`;
      const frames = PIC.rects(f).map(q => `<Item class="Frame" referent="${R()}"><Properties><string name="Name">P</string><int name="BorderSizePixel">0</int>` +
        `${c3('BackgroundColor3', q.c)}${ud('Position', q.x * cell, q.y * cell)}${ud('Size', q.w * cell, q.h * cell)}</Properties></Item>`).join('');
      return `<Item class="Part" referent="${ref}"><Properties><string name="Name">Picture ${s.label}</string><bool name="Anchored">false</bool><bool name="CanCollide">false</bool><bool name="Massless">true</bool>` +
        cf('CFrame', M) + `<float name="Transparency">1</float><token name="shape">1</token>` + v3('size', Math.max(at.w, 0.05), Math.max(at.h, 0.05), 0.05) + `</Properties>` +
        `<Item class="SurfaceGui" referent="${R()}"><Properties><string name="Name">Picture</string><token name="Face">5</token><token name="SizingMode">0</token>` +
        `<Vector2 name="CanvasSize"><X>512</X><Y>512</Y></Vector2><float name="LightInfluence">${o.mat === 'Neon' ? 0 : 1}</float></Properties>${frames}</Item></Item>` +
        weld('PartWeld', root, ref, rootInv.clone().multiply(M), I);
    }

    let joints = '', groupXml = '';
    const ax = (axis, v) => `Vector3.new(${axis === 'x' ? n(v) : 0}, ${axis === 'y' ? n(v) : 0}, ${axis === 'z' ? n(v) : 0})`;
    function motionFields(fx) {
      const f = [];
      if (fx.spin) f.push(`spin = ${ax(fx.spinAxis, fx.spinSpeed)}`);
      if (fx.swing) f.push(`swing = ${ax(fx.swingAxis, fx.swingAngle)}`, `swingSpeed = ${n(fx.swingSpeed)}`);
      if (fx.orbit) f.push(`orbit = ${n(fx.orbitSpeed)}`);
      if (fx.bob) f.push(`bobHeight = ${n(fx.bobAmp)}`, `bobSpeed = ${n(fx.bobSpeed)}`);
      if (fx.hop) f.push(`hop = ${n(fx.hopAmp)}`, `hopSpeed = ${n(fx.hopSpeed)}`);
      if (fx.shake) f.push(`shake = ${n(fx.shakeAmt)}`, `shakeSpeed = ${n(fx.shakeSpeed)}`);
      return f;
    }
    // parts that are stuck together hang on one hidden middle part, so the whole group can move as one
    const groupsX = {};
    (state.groups || []).forEach((g, gi) => {
      const mem = state.objects.filter(o => o.group === g.id); if (!mem.length) return;
      const P = new THREE.Vector3(); mem.forEach(o => P.add(new THREE.Vector3(...o.pos))); P.multiplyScalar(1 / mem.length);
      const M = new THREE.Matrix4().makeTranslation(P.x, P.y, P.z), gref = R(), jn = 'GroupJoint' + (gi + 1);
      groupsX[g.id] = { ref: gref, inv: M.clone().invert() };
      groupXml += `<Item class="Part" referent="${gref}"><Properties><string name="Name">${esc((g.name || 'Group').replace(/[^\p{L}\p{N}_ ]/gu, '') || 'Group')}</string>` +
        `<bool name="Anchored">false</bool><bool name="CanCollide">false</bool><bool name="Massless">true</bool>` + cf('CFrame', M) +
        `<float name="Transparency">1</float><token name="shape">1</token>` + v3('size', 0.2, 0.2, 0.2) + `</Properties></Item>`;
      joints += weld(jn, handleRef, gref, handleInv.clone().multiply(M), I);
      const f = motionFields(g.fx || {});
      if (f.length) anims.push('\t{ joint = "' + jn + '", ' + f.join(', ') + ' },');
    });
    state.objects.forEach((o, idx) => {
      const OM = objMatrix(o), prims = bake(o), fx = o.fx;
      const mats = prims.map(p => OM.clone().multiply(new THREE.Matrix4().compose(p.pos, p.q, new THREE.Vector3(1, 1, 1))));
      const refs = prims.map(R), rootInv = mats[0].clone().invert();
      const base = (o.name || o.kind).replace(/[^\p{L}\p{N}_ ]/gu, '') || 'Part';
      let extra = '', emitter = '';
      const emitAt = prims.length >> 1;
      if (fx.parts) emitter = emitterXml(fx);
      if (fx.trail) emitter += trailXml(mats[emitAt].clone().invert().multiply(OM));
      for (let i = 1; i < prims.length; i++) {
        extra += partXml(refs[i], base + i, prims[i], mats[i], o, i === emitAt ? emitter : '');
        extra += weld('PartWeld', refs[0], refs[i], rootInv.clone().multiply(mats[i]), I);
      }
      if (o.faces) Object.keys(o.faces).forEach(k => { PIC.layers(o.faces[k]).forEach(l => { extra += pictureXml(o, k, OM, refs[0], rootInv, l[1], l[0]); }); });
      if (fx.glow) {
        extra += `<Item class="PointLight" referent="${R()}"><Properties><string name="Name">Glow</string>` +
          `<float name="Brightness">${n(fx.glowBright)}</float><float name="Range">${n(fx.glowRange)}</float>${c3('Color', fx.glowColor)}<bool name="Shadows">false</bool></Properties></Item>`;
      }
      if (emitAt === 0) extra += emitter;
      if (fx.outline) {
        extra += `<Item class="Highlight" referent="${R()}"><Properties><string name="Name">Outline</string><token name="DepthMode">1</token><bool name="Enabled">true</bool>` +
          `${c3('FillColor', fx.outlineColor)}<float name="FillTransparency">1</float>${c3('OutlineColor', fx.outlineColor)}<float name="OutlineTransparency">0</float></Properties></Item>`;
      }
      function trailXml(toPart) {   // the trail is as wide as the whole shape is tall
        const a = R(), b = R(), col = hexRgb(fx.trailColor).map(v => n(v / 255)).join(' ');
        const att = (ref, name, y) => `<Item class="Attachment" referent="${ref}"><Properties><string name="Name">${name}</string>${cf('CFrame', toPart.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0)))}</Properties></Item>`;
        return att(a, 'TrailTop', o.scale[1] / 2) + att(b, 'TrailBottom', -o.scale[1] / 2) +
          `<Item class="Trail" referent="${R()}"><Properties><string name="Name">Trail</string><Ref name="Attachment0">${a}</Ref><Ref name="Attachment1">${b}</Ref>` +
          `<ColorSequence name="Color">0 ${col} 0 1 ${col} 0 </ColorSequence><NumberSequence name="Transparency">0 0 0 1 1 0 </NumberSequence>` +
          `<float name="Lifetime">${n(fx.trailLife)}</float><float name="LightEmission">1</float><bool name="FaceCamera">true</bool></Properties></Item>`;
      }
      function emitterXml() {
        const c = particleCfg(fx);
        let colors;
        if (c.rainbow) {
          colors = [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => { const k = new THREE.Color().setHSL(t * 0.85, 1, 0.6, THREE.SRGBColorSpace).getHexString(THREE.SRGBColorSpace); const [r, g, b] = hexRgb('#' + k); return `${t} ${n(r / 255)} ${n(g / 255)} ${n(b / 255)} 0`; }).join(' ');
        } else {
          const a = hexRgb(c.c1), b = hexRgb(c.c2);
          colors = `0 ${n(a[0] / 255)} ${n(a[1] / 255)} ${n(a[2] / 255)} 0 1 ${n(b[0] / 255)} ${n(b[1] / 255)} ${n(b[2] / 255)} 0`;
        }
        const t0 = c.tex === 'smoke' ? 0.45 : 0;
        return `<Item class="ParticleEmitter" referent="${R()}"><Properties><string name="Name">Particles</string>` +
          `<ColorSequence name="Color">${colors} </ColorSequence>` +
          `<NumberSequence name="Size">0 ${n(c.size[0])} 0 1 ${n(c.size[1])} 0 </NumberSequence>` +
          `<NumberSequence name="Transparency">0 ${t0} 0 0.7 ${n(t0 + (1 - t0) * 0.3)} 0 1 1 0 </NumberSequence>` +
          `<NumberRange name="Lifetime">${n(c.life[0])} ${n(c.life[1])} </NumberRange>` +
          `<NumberRange name="Speed">${n(c.speed[0])} ${n(c.speed[1])} </NumberRange>` +
          `<NumberRange name="Rotation">0 360 </NumberRange><NumberRange name="RotSpeed">-60 60 </NumberRange>` +
          `<float name="Rate">${n(c.rate)}</float><float name="LightEmission">${n(c.glow)}</float>` +
          `<Vector2 name="SpreadAngle"><X>${n(c.spread)}</X><Y>${n(c.spread)}</Y></Vector2>` +
          v3('Acceleration', 0, c.acc, 0) + `<token name="EmissionDirection">1</token>` +
          `<Content name="Texture"><url>${TEX_URL[c.tex]}</url></Content></Properties></Item>`;
      }
      inner += partXml(refs[0], base, prims[0], mats[0], o, extra);
      const jn = 'Joint' + (idx + 1);
      const gx = o.group && groupsX[o.group];
      joints += weld(jn, gx ? gx.ref : handleRef, refs[0], (gx ? gx.inv : handleInv).clone().multiply(OM), rootInv.clone().multiply(OM));
      if (fx.spin || fx.bob || fx.rainbow || fx.flash || fx.swing || fx.orbit || fx.shake || fx.pulse || fx.fade || fx.hop || fx.disco) {
        const f = [`joint = "${jn}"`].concat(motionFields(fx));
        if (fx.pulse) f.push(`pulse = ${n(fx.pulseAmt)}`, `pulseSpeed = ${n(fx.pulseSpeed)}`);
        if (fx.rainbow) f.push(`rainbow = ${n(fx.rainbowSpeed)}`);
        if (fx.disco) f.push(`disco = ${n(fx.discoSpeed)}`);
        if (fx.fade) f.push(`fade = Color3.fromRGB(${hexRgb(fx.fadeColor).join(', ')})`, `fadeSpeed = ${n(fx.fadeSpeed)}`);
        if (fx.flash) f.push(`blink = ${n(fx.flashSpeed)}`);
        anims.push('\t{ ' + f.join(', ') + ' },');
      }
    });

    const handle = `<Item class="Part" referent="${handleRef}"><Properties><string name="Name">Handle</string>` +
      `<bool name="Anchored">${type === 'Model'}</bool><bool name="CanCollide">false</bool><bool name="Massless">true</bool>` +
      cf('CFrame', handleM) + `<float name="Transparency">1</float><token name="shape">1</token>` +
      `<token name="TopSurface">0</token><token name="BottomSurface">0</token>` + v3('size', 0.4, 0.4, 0.4) + `</Properties>` +
      (type === 'Accessory' ? `<Item class="Attachment" referent="${R()}"><Properties><string name="Name">${at.att}</string>${cf('CFrame', I)}</Properties></Item>` : '') +
      joints + groupXml + inner + `</Item>`;

    let script = '';
    if (anims.length) {
      const src = `-- Made with Item Maker. This script plays the moving and color-changing effects.
local RunService = game:GetService("RunService")
local item = script.Parent
local handle = item:WaitForChild("Handle")
local TAU = math.pi * 2

local effects = {
${anims.join('\n')}
}

-- items from the Roblox catalogue keep their color and size in a mesh
local function fileMesh(p)
	local m = p:FindFirstChildOfClass("SpecialMesh")
	return m and m.MeshType == Enum.MeshType.FileMesh and m or nil
end
local function getColor(p)
	local m = fileMesh(p)
	if m and m.TextureId ~= "" then return Color3.new(m.VertexColor.X, m.VertexColor.Y, m.VertexColor.Z) end
	return p.Color
end
local function setColor(p, c)
	local m = fileMesh(p)
	if m and m.TextureId ~= "" then m.VertexColor = Vector3.new(c.R, c.G, c.B) else p.Color = c end
end

local list = {}
for _, fx in ipairs(effects) do
	local joint = handle:WaitForChild(fx.joint, 10)
	local root = joint and joint.Part1
	if root then
		local e = { fx = fx, joint = joint, c0 = joint.C0, c1 = joint.C1, parts = { root }, lights = {}, welds = {} }
		for _, d in ipairs(root:GetDescendants()) do
			if d:IsA("BasePart") then
				table.insert(e.parts, d)
			elseif d:IsA("PointLight") then
				table.insert(e.lights, d)
			elseif d:IsA("Weld") and d.Name == "PartWeld" then
				table.insert(e.welds, { weld = d, c0 = d.C0 })
			end
		end
		e.see, e.sizes, e.colors, e.bright, e.meshes = {}, {}, {}, {}, {}
		for i, p in ipairs(e.parts) do
			e.see[i] = p.Transparency
			e.sizes[i] = p.Size
			e.colors[i] = getColor(p)
			local m = fileMesh(p)
			if m then table.insert(e.meshes, { mesh = m, scale = m.Scale, offset = m.Offset }) end
		end
		for i, l in ipairs(e.lights) do e.bright[i] = l.Brightness end
		table.insert(list, e)
	end
end

local t = 0
RunService.Heartbeat:Connect(function(dt)
	t += dt
	for _, e in ipairs(list) do
		local fx = e.fx
		if fx.spin or fx.swing or fx.orbit or fx.bobHeight or fx.shake or fx.hop then
			local c = e.c0
			if fx.spin then
				c = c * CFrame.Angles(math.rad(fx.spin.X * t), math.rad(fx.spin.Y * t), math.rad(fx.spin.Z * t))
			end
			if fx.swing then
				local w = math.sin(t * fx.swingSpeed * TAU)
				c = c * CFrame.Angles(math.rad(fx.swing.X * w), math.rad(fx.swing.Y * w), math.rad(fx.swing.Z * w))
			end
			if fx.orbit then
				c = CFrame.Angles(0, t * fx.orbit * TAU, 0) * c
			end
			local off = Vector3.new(0, 0, 0)
			if fx.bobHeight then
				off += Vector3.new(0, math.sin(t * fx.bobSpeed * TAU) * fx.bobHeight, 0)
			end
			if fx.hop then
				off += Vector3.new(0, math.abs(math.sin(t * fx.hopSpeed * math.pi)) * fx.hop, 0)
			end
			if fx.shake then
				local s = t * fx.shakeSpeed
				off += Vector3.new(math.sin(s * 37), math.sin(s * 41 + 1), math.sin(s * 29 + 2)) * fx.shake
			end
			e.joint.C0 = CFrame.new(off) * c
		end
		if fx.pulse then
			local k = 1 + math.sin(t * fx.pulseSpeed * TAU) * fx.pulse
			for i, p in ipairs(e.parts) do p.Size = e.sizes[i] * k end
			for _, m in ipairs(e.meshes) do m.mesh.Scale = m.scale * k; m.mesh.Offset = m.offset * k end
			for _, w in ipairs(e.welds) do w.weld.C0 = CFrame.new(w.c0.Position * k) * w.c0.Rotation end
			e.joint.C1 = CFrame.new(e.c1.Position * k) * e.c1.Rotation
		end
		if fx.rainbow then
			local color = Color3.fromHSV((t * fx.rainbow) % 1, 0.85, 1)
			for _, p in ipairs(e.parts) do setColor(p, color) end
			for _, l in ipairs(e.lights) do l.Color = color end
		elseif fx.disco then
			local color = Color3.fromHSV((math.floor(t * fx.disco) * 0.381966) % 1, 0.85, 1)
			for _, p in ipairs(e.parts) do setColor(p, color) end
			for _, l in ipairs(e.lights) do l.Color = color end
		elseif fx.fade then
			local k = (math.sin(t * fx.fadeSpeed * TAU) + 1) / 2
			for i, p in ipairs(e.parts) do setColor(p, e.colors[i]:Lerp(fx.fade, k)) end
		end
		if fx.blink then
			local k = (math.sin(t * fx.blink * TAU) + 1) / 2
			for i, p in ipairs(e.parts) do p.Transparency = e.see[i] + (1 - e.see[i]) * k * 0.85 end
			for i, l in ipairs(e.lights) do l.Brightness = e.bright[i] * (1 - k * 0.85) end
		end
	end
end)
`;
      script = `<Item class="Script" referent="${R()}"><Properties><string name="Name">ItemEffects</string><token name="RunContext">2</token>` +
        `<ProtectedString name="Source"><![CDATA[${src}]]></ProtectedString></Properties></Item>`;
    }

    let props = `<string name="Name">${esc(state.name || 'My Item')}</string>`;
    if (type === 'Tool') props += cf('Grip', I) + `<bool name="RequiresHandle">true</bool><bool name="CanBeDropped">true</bool><string name="ToolTip">${esc(state.name || '')}</string>`;
    if (type === 'Model') props += `<Ref name="PrimaryPart">${handleRef}</Ref>`;
    return `<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">\n` +
      `<Item class="${type}" referent="${rootRef}"><Properties>${props}</Properties>${handle}${script}</Item>\n</roblox>\n`;
  }

  // Plain .obj mesh of everything (for advanced makers who want to use Blender etc.)
  function exportObj(state) {
    let out = '# Made with Item Maker\n', base = 1;
    state.objects.forEach((o, idx) => {
      if (o.kind === 'rbx') return;   // shapes that belong to Roblox are not handed out as files
      const OM = objMatrix(o);
      out += `o ${(o.name || o.kind).replace(/\s+/g, '_')}_${idx + 1}\n`;
      bake(o).forEach(p => {
        const M = OM.clone().multiply(new THREE.Matrix4().compose(p.pos, p.q, p.size));
        let g = window.RIM.GEO[p.shape]; if (g.index) g = g.toNonIndexed();
        const pos = g.getAttribute('position'), v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(M); out += `v ${n(v.x)} ${n(v.y)} ${n(v.z)}\n`; }
        for (let i = 0; i < pos.count; i += 3) out += `f ${base + i} ${base + i + 1} ${base + i + 2}\n`;
        base += pos.count;
      });
    });
    return out;
  }

  Object.assign(window.RIM, { exportRbxmx, exportObj, particleCfg, objMatrix });
})();
