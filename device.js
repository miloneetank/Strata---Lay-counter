/* Lay Counter: the prototype as a 3D model, built from the photos.
   Units are centimetres. y = 0 is the table, +z is the side the fabric is on.
   Every part exists twice: a rendered one and a line-drawn one, so the two can be shown side by side. */
(() => {
const T = THREE, RED = 0xe63946, INK = 0x101820;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ---------- textures ---------- */
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c };
const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(rep, rep); return t };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) };
function wood(seed, kind) { // pine: long grain or end grain
  const N = 512; return cv(N, N, (g) => { const im = g.createImageData(N, N), d = im.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * 10, v = y / N * 10; let r;
      if (kind === 'end') r = Math.hypot(u - 5 + noise(u * .5 + seed, v * .5) * .8, (v + 7) * 1.1) * 3.1;
      else r = v * 1.9 + noise(u * .16 + seed, v * .33 + seed) * 6.5 + noise(u * .5, v * 1.2 + seed) * .7;
      const s = r - Math.floor(r), ring = Math.pow(s, 2.6) * (s > .94 ? (1 - s) / .06 : 1);
      const fib = noise(u * 2.2 + seed, v * 34) * .5 + noise(u * 9, v * 70 + seed) * .5;
      const t = clamp(ring * .62 + fib * .2 + noise(u * .3, v * .3 + seed) * .16), k = (y * N + x) * 4;
      d[k] = lerp(216, 138, t); d[k + 1] = lerp(174, 90, t); d[k + 2] = lerp(118, 48, t); d[k + 3] = 255 }
    g.putImageData(im, 0, 0) }) }
const stripe = (w, h, base, red, n, duty, fuzz) => cv(w, h, g => { g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = red; g.fillRect((i + .3) * w / n, 0, w / n * duty, h) }
  if (fuzz) for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '90,80,95'},.07)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 1) } });
const layside = () => cv(512, 256, g => { g.fillStyle = '#f4f2f1'; g.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = 'rgba(70,60,75,.38)'; g.fillRect(0, y, 512, 2.6); g.fillStyle = 'rgba(70,60,75,.1)'; g.fillRect(0, y + 2.6, 512, 4);
    for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(200,26,32,${.6 + hash(i, y) * .4})`; g.fillRect((i + .3) * 64 + (hash(y, i) - .5) * 4, y + 2.6, 64 * .22, 12.5) } } });

/* ---------- fat lines, so drawings stay crisp at any size ---------- */
const RES = { value: new T.Vector2(1, 1) }, BIAS = { value: .0003 };
function fat(pairs, color, width, opts = {}) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const n = pairs.length / 6, ib = new T.InstancedInterleavedBuffer(new Float32Array(pairs), 6, 1);
  g.setAttribute('a', new T.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('b', new T.InterleavedBufferAttribute(ib, 3, 3)); g.instanceCount = n;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: opts.depth !== false, side: T.DoubleSide,
    uniforms: { c: { value: new T.Color(color) }, w: { value: width }, res: RES, o: { value: opts.o ?? 1 }, dash: { value: opts.dash || 0 }, k: { value: 1 }, bias: BIAS },
    vertexShader: `attribute vec3 a,b;uniform vec2 res;uniform float w,k,bias;varying float d;void main(){vec4 A=projectionMatrix*modelViewMatrix*vec4(a,1.),B=projectionMatrix*modelViewMatrix*vec4(mix(a,b,k),1.);
      vec2 p=A.xy/A.w*res,q=B.xy/B.w*res,t=q-p;float l=length(t);t=l>0.?t/l:vec2(1.,0.);vec2 n=vec2(-t.y,t.x);vec4 P=position.x<.5?A:B;d=position.x*l*.5;
      P.xy+=(n*position.y+t*(position.x*2.-1.)*.5)*w/res*P.w;P.z-=bias*P.w;gl_Position=P;}`,
    fragmentShader: `uniform vec3 c;uniform float o,dash;varying float d;void main(){if(dash>0.&&fract(d/dash)>.55)discard;gl_FragColor=vec4(c,o);
      #include <colorspace_fragment>
      }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; return o }
const edges = (geo, a = 28) => Array.from(new T.EdgesGeometry(geo, a).attributes.position.array);
const FAT = []; // every line material, so width can follow the canvas scale

/* ---------- model ---------- */
function build(mode, TX) {
  const line = mode === 'line', root = new T.Group(), parts = {};
  const paper = new T.MeshBasicMaterial({ color: 0xf7f7f5, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  const hull = new T.ShaderMaterial({ side: T.BackSide, uniforms: { res: RES, w: { value: 2 }, c: { value: new T.Color(INK) } },
    vertexShader: `uniform vec2 res;uniform float w;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec2 n=normalize((projectionMatrix*modelViewMatrix*vec4(normal,0.)).xy+1e-6);p.xy+=n*w/res*p.w;gl_Position=p;}`,
    fragmentShader: `uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` });
  FAT.push([hull, 1.5]);
  const M = (color, rough = .6, metal = 0, ex = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...ex });
  const part = (name, x, y, z, off, seat) => { const g = new T.Group(); g.home = new T.Vector3(x, y, z); g.off = new T.Vector3(...off); g.seat = seat; g.position.copy(g.home); root.add(g); parts[name] = g; return g };
  // put(parent, geometry, material, position, options)
  const put = (p, geo, mat, x = 0, y = 0, z = 0, o = {}) => { const m = new T.Mesh(geo, line ? (o.fill ? new T.MeshBasicMaterial({ color: o.fill, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }) : paper) : mat);
    m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (o.ry) m.rotation.y = o.ry; m.castShadow = m.receiveShadow = true;
    if (line) { if (!o.noedge) { const f = fat(edges(geo, o.a), o.c ?? INK, o.w ?? 1.5); FAT.push([f.material, o.w ?? 1.5]); m.add(f) } if (o.hull) m.add(new T.Mesh(geo, hull)) } p.add(m); return m };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (r, h, s = 48, r2) => new T.CylinderGeometry(r, r2 ?? r, h, s);

  /* wooden blocks: outline with cut-outs, pushed out to thickness, soft edges */
  const block = (pts, holes, depth) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); holes.forEach(h => s.holes.push(new T.Path(h.map(p => new T.Vector2(...p)))));
    const b = line ? 0 : .09, g = new T.ExtrudeGeometry(s, { depth: depth - 2 * b, bevelEnabled: !line, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 3 }); g.translate(0, 0, b); return g };
  const woodm = (i, rot) => { if (line) return null; const mk = (c, r) => { const t = tex(c, .1); t.rotation = r; r > 1 ? t.offset.set(.1, .5) : t.offset.set(.5, .1); return new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .6, roughness: .72 }) };
    return [mk(TX.w[i % 3], rot), mk(TX.end, i % 2 ? 1.57 : 0)] };
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], W = 4.9;

  let g = part('base', 0, 0, 0, [0, -3.2, 0]);
  put(g, block(rect(-5, 0, 5, 2), [], 7.2), woodm(0, 0), 0, 0, -4.6);
  g = part('lower', 0, 2, 0, [0, 0, 0], 'base');
  put(g, block(rect(-W, 0, W, 4.98), [rect(-2.5, 1.7, 2.5, 3.45)], 2.6), woodm(1, 1.57));
  g = part('upper', 0, 7, 0, [0, 3.2, 0], 'lower');
  put(g, block([[-W, 0], [-.65, 0], [-.65, 1.8], [-2.5, 1.8], [-2.5, 3.5], [2.5, 3.5], [2.5, 1.8], [.65, 1.8], [.65, 0], [W, 0], [W, 4.98], [-W, 4.98]], [], 2.6), woodm(2, 1.57));
  g = part('top', 0, 12, 0, [0, 7.6, 0], 'upper');
  put(g, block([[-5, 0], [-.9, 0], [-.9, 1.3], [-2.3, 1.3], [-2.3, 3], [2.3, 3], [2.3, 1.3], [.9, 1.3], [.9, 0], [5, 0], [5, 6.8], [-5, 6.8]], [], 2), woodm(3, 0), 0, 2, 0, { rx: Math.PI / 2 });

  /* ultrasonic sensor, looking down */
  g = part('sensor', 0, 11.9, 4.7, [0, 5, 0], 'top');
  put(g, box(4.5, .16, 2), M(0x1c5fb0, .45), 0, 0, 0);
  for (const s of [-1, 1]) { put(g, cyl(.8, 1.2), M(0xc9ccd0, .28, 1), s * 1.3, -.68, 0, { hull: 1 }); put(g, cyl(.66, .02), line ? null : M(0x24272b, .8, .3, { map: TX.mesh }), s * 1.3, -1.291, 0, { c: RED }) }
  put(g, box(.95, .3, .4), M(0xb9bcc2, .3, 1), 0, -.22, .55);
  for (let i = 0; i < 4; i++) put(g, box(.07, .07, .9), M(0xd9b25a, .35, 1), -.38 + i * .254, -.05, -1.2, { w: 1 });

  /* NFC tag */
  g = part('nfc', -2.9, 14, 4.7, [0, 10.4, 0], 'top');
  put(g, cyl(1.35, .05, 72), M(0xf7f6f3, .55), 0, .035, 0, { hull: 1 });
  { const p = []; for (let r = 1.12; r > .55; r -= .13) for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832, b = (i + 1) / 48 * 6.2832; p.push(r * Math.cos(a), .075, r * Math.sin(a), r * Math.cos(b), .075, r * Math.sin(b)) }
    const f = fat(p, line ? RED : 0xd9d6cf, line ? 1.2 : 1); FAT.push([f.material, line ? 1.2 : 1]); g.add(f) }

  /* push button */
  g = part('button', 3.5, 14, 1.1, [0, 9.6, 0], 'top');
  put(g, box(1.2, .42, 1.2), M(0x17181a, .5), 0, .3, 0); put(g, box(1.21, .05, 1.21), M(0xa8abb0, .3, 1), 0, .53, 0, { noedge: 1 });
  g.cap = put(g, cyl(.34, .5, 40), M(0xf3b21b, .42), 0, .78, 0, { hull: 1, c: RED }); for (const x of [-.65, .65]) for (const z of [-.3, .3]) put(g, box(.06, .32, .12), M(0xc0c3c7, .3, 1), x, .14, z, { w: 1 });

  /* ESP32 board, pins to the back */
  g = part('esp32', 0, 10.1, -.75, [0, 3.2, -5.4], 'upper');
  put(g, box(5.2, 2.8, .16), M(0x121315, .45), 0, 0, 0);
  if (!line) { const f = new T.Mesh(new T.PlaneGeometry(5.2, 2.8), M(0xffffff, .5, 0, { map: TX.pcb })); f.position.z = -.082; f.rotation.y = Math.PI; g.add(f) }
  put(g, box(1.6, 1.8, .32), M(0xc4c7cb, .25, 1), -1.25, 0, .24); put(g, box(.5, 1.8, .03), M(0x2a2c2f, .5), -2.3, 0, .1); put(g, box(.75, .78, .28), M(0xb7babf, .3, 1), 2.35, 0, .2); put(g, box(.6, .6, .12), M(0x1b1c1e, .4), .5, .2, .14);
  for (const s of [-1, 1]) { put(g, box(3.85, .25, .26), M(0x101113, .6), 0, s * 1.25, -.2, { w: 1.2 }); const n = 15, pin = box(.065, .065, .72), im = line ? null : new T.InstancedMesh(pin, M(0xdcb765, .3, 1), n), E = [];
    for (let i = 0; i < n; i++) { const x = -1.78 + i * .254; if (im) im.setMatrixAt(i, new T.Matrix4().setPosition(x, s * 1.25, -.66)); else E.push(x, s * 1.25, -.33, x, s * 1.25, -1.02) }
    if (im) { im.castShadow = true; g.add(im) } else { const f = fat(E, INK, 1.8); FAT.push([f.material, 1.8]); g.add(f) } }

  /* LCD and its I2C adapter */
  g = part('lcd', 0, 4.4, -.72, [0, 0, -5.4], 'lower');
  put(g, box(8, 3.6, .16), M(0x1c6b45, .5), 0, 0, 0); if (!line) { const f = new T.Mesh(new T.PlaneGeometry(8, 3.6), M(0xffffff, .5, 0, { map: TX.lcdpcb })); f.position.z = -.082; f.rotation.y = Math.PI; g.add(f) }
  put(g, box(7.1, 2.45, .62), M(0x151618, .4), 0, 0, .38);
  { const s = new T.Mesh(new T.PlaneGeometry(6.2, 1.55), new T.MeshBasicMaterial({ map: TX.lcd, toneMapped: false })); s.position.set(0, .05, .695); g.add(s) }
  g = part('i2c', -.3, 4.55, -1.15, [0, 0, -8.6], 'lcd');
  put(g, box(4.2, 1.9, .14), M(0x131416, .45), 0, 0, 0); put(g, box(.7, .7, .55), M(0x1f62d6, .4), -1, .1, -.34, { c: RED }); put(g, cyl(.17, .06, 24), M(0xdde1ea, .3, .8), -1, .1, -.64, { rx: Math.PI / 2, w: 1 });
  put(g, box(1.15, .72, .22), M(0x0d0e0f, .35), .75, -.1, -.18); for (let i = 0; i < 4; i++) put(g, box(.5, .07, .07), M(0xdcb765, .3, 1), -2.3, -.4 + i * .254, -.12, { w: 1 });

  /* breadboard rail and buzzer */
  g = part('breadboard', -.1, 2, -3.45, [0, -.9, 0], 'base');
  put(g, box(8.3, .85, 1), line ? null : [M(0xf5f4f0, .5), M(0xf5f4f0, .5), M(0xffffff, .5, 0, { map: TX.bb }), M(0xf5f4f0, .5), M(0xf5f4f0, .5), M(0xf5f4f0, .5)], 0, .425, 0); for (const x of [-2.8, 2.8]) put(g, box(.35, .4, .12), M(0xf5f4f0, .5), x, .25, -.55, { w: 1.2 });
  { const f = fat([-4, .86, -.36, 4, .86, -.36], RED, 1.8), h = fat([-4, .86, .36, 4, .86, .36], line ? INK : 0x3a62c4, 1.4); FAT.push([f.material, 1.8], [h.material, 1.4]); if (line) { g.add(f, h); const d = []; for (let r = -.14; r < .3; r += .28) for (let i = 0; i < 30; i++) { const x = -3.7 + i * .254; d.push(x, .86, r, x + .07, .86, r) } const e = fat(d, INK, 2); FAT.push([e.material, 2]); g.add(e) } }
  g = part('buzzer', 4.05, 2, -1.75, [5.4, -.9, 0], 'base');
  put(g, cyl(.6, .95), M(0x141517, .42), 0, .475, 0, { hull: 1 }); put(g, cyl(.13, .02, 24), M(0x000000, .9), 0, .955, 0, { c: RED });

  /* wires: colour, points */
  const wires = new T.Group(); root.add(wires);
  const V = (x, y, z) => new T.Vector3(x, y, z), bbx = i => -3.4 + i * .82;
  const wire = (color, pts, r = .075) => { const c = new T.CatmullRomCurve3(pts, false, 'catmullrom', .5); put(wires, new T.TubeGeometry(c, 80, r, 10), M(color, .42), 0, 0, 0, { noedge: 1, hull: 1 }) };
  const jack = (x, y, z, rx = 0) => put(wires, box(.24, 1.05, .24), M(0x141416, .55), x, y, z, { rx, w: 1 });
  const rowT = 11.35, rowB = 8.85, pz = -1.75;
  const J = [[0, 0xefeeea, rowB, -1.2], [1, 0x9a9a98, rowB, -.9], [2, 0x141416, rowB, .4], [4, 0xefeeea, rowB, 1.1], [5, 0x8c5a3a, rowT, .7]];
  J.forEach(([i, c, ry, x], k) => { jack(bbx(i), 3.35, -3.3); jack(x, ry, pz, Math.PI / 2); wire(c, [V(x, ry, -2.2), V(x + .1, ry - .5, -3.9 - k * .16), V(lerp(x, bbx(i), .5) + (k - 2) * .25, 6.8, -4.7 - k * .12), V(bbx(i), 5, -3.8), V(bbx(i), 3.85, -3.3)]) });
  // sensor, through the notch in the top block
  [0xe8a020, 0xe07b2a, 0x9a9a98, 0xf1f0ec].forEach((c, i) => { const x = -1.7 + i * .27; jack(x, rowT, pz, Math.PI / 2); wire(c, [V(-.38 + i * .254, 11.85, 3.4), V(-.35 + i * .22, 12.6, 2.2), V(-.35 + i * .2, 14.35, .9), V(-.6 + i * .2, 14.1, -1.6), V(-1.1 + i * .2, 12.6, -3.5 - i * .1), V(x, rowT + .1, -3.1), V(x, rowT, -2.2)]) });
  // LCD bus
  [0x8b8b89, 0x7a4a32, 0x12925a, 0xefeeea].forEach((c, i) => { const y = 4.3 + i * .254; wire(c, [V(-2.8, y, -1.3), V(-3.7, y + .1, -1.7), V(-3.6 + i * .2, 7, -2.7 - i * .18), V(-.6 + i * .27, 8.1, -3), V(-.4 + i * .254, rowB, -2.2)]); jack(-.4 + i * .254, rowB, pz, Math.PI / 2) });
  // button
  [0x2a5bb8, 0x138a55].forEach((c, i) => { wire(c, [V(3.6 + i * .3, 14.2, .45), V(3.8 + i * .25, 14.5, -.5), V(4 + i * .2, 12.5, -1.7), V(3.6 + i * .2, 9.6, -2.8), V(i ? bbx(7) : 1.6, i ? 6 : 8.5, -3.2), V(i ? bbx(7) : 1.35, i ? 3.85 : rowB, i ? -3.3 : -2.2)]); if (i) jack(bbx(7), 3.35, -3.3); else jack(1.35, rowB, pz, Math.PI / 2) });
  // buzzer
  wire(0xc22a3a, [V(3.9, 2.8, -1.4), V(4.1, 5.5, -1.7), V(4.3, 8, -2.4), V(3, 9.4, -3), V(1.62, rowB, -2.2)]); wire(0x7a4a32, [V(4.25, 2.8, -1.9), V(4.5, 4.6, -2.6), V(3.5, 5, -3.6), V(bbx(8), 3.85, -3.3)]); jack(bbx(8), 3.35, -3.3);
  // USB power
  put(wires, box(2, .75, .5), M(0xf4f3f0, .45), 3.75, 10.1, -.6); wire(0xf1f0ec, [V(4.7, 10.1, -.6), V(6.6, 9.8, -.9), V(8.4, 6.5, -2.2), V(8.4, 2, -4.6), V(9.5, .35, -7), V(15, .2, -10), V(24, .2, -11)], .19);
  // masking tape around the bundles
  const tape = (x, y, z, rx, rz, l = 1.3) => put(wires, cyl(.42, l, 14, .36), M(0xe9dfc3, .85), x, y, z, { rx, rz, hull: 1, a: 40 }); tape(-.45, 13.35, -2.7, -.95, .2); tape(3.95, 12.6, -1.7, .05, .1); tape(-1.6, 7.8, -2.95, .3, 1.1, 1.1);

  /* the small stuff, only seen when the device is apart: jumper wires, tape and the USB lead */
  const loose = new T.Group(); root.add(loose); const bit = (h, o, rz, ry = 0) => { const g = new T.Group(); g.home = h; g.out = o; g.rz = rz; g.rotation.y = ry; loose.add(g); return g };
  const lead = (g, c, L = 3.4, b = .55) => { const q = new T.CatmullRomCurve3([V(-L / 2, 0, 0), V(-L / 5, b, .2), V(L / 5, -b, -.2), V(L / 2, 0, 0)]); put(g, new T.TubeGeometry(q, 40, .09, 10), M(c, .42), 0, 0, 0, { noedge: 1, hull: 1 }); for (const e of [-1, 1]) put(g, box(.95, .26, .26), M(0x141416, .55), e * (L / 2 + .4), 0, 0, { w: 1 }) };
  [0xe8a020, 0xe07b2a, 0x9a9a98, 0xf1f0ec].forEach((c, i) => lead(bit([-.4, 12, 1], [-7.7 - i * .2, 17.4 - i * .85, 2], .12 - i * .03, .35), c, 3.6));
  [0x2a5bb8, 0x138a55].forEach((c, i) => lead(bit([3.8, 13, -1], [9.4, 20.2 - i * .95, 0], -.16, -.5), c, 3));
  [0x8b8b89, 0x7a4a32, 0x12925a, 0xefeeea].forEach((c, i) => lead(bit([-3, 7, -2.5], [-7.9 + (i % 2) * .4, 8.9 - i * .8, 1], -.1 + i * .04, .35), c, 3));
  [0xc22a3a, 0x141416, 0x7a4a32].forEach((c, i) => lead(bit([3, 6, -3], [8.8, -3 - i * .85, 0], .1, -.5), c, 2.8));
  [[-.45, 13.3, -2.7, 8.6, 10.6, 0], [3.9, 12.6, -1.7, 9.8, 11, 0], [-1.6, 7.8, -3, 9.3, 9.6, 0]].forEach(q => put(bit(q.slice(0, 3), q.slice(3), .5), cyl(.4, .9, 18, .36), M(0xe9dfc3, .85), 0, 0, 0, { hull: 1, a: 40 }));
  { const g = bit([4, 10, -1], [-8.2, -1.6, 0], .05, .4); put(g, box(1.6, .7, .45), M(0xf4f3f0, .45)); put(g, box(.5, .4, .2), M(0xc4c7cb, .3, 1), 1.05, 0, 0, { w: 1 }); const c = []; for (let i = 0; i <= 60; i++) { const k = i / 60, w = k * 5 * Math.PI, r = Math.min(1, k * 6) * 1.25; c.push(V(-.8 - 1.4 * Math.min(1, k * 4) + Math.sin(w) * r * .9, -.02 * i / 6 + (1 - Math.cos(w)) * r * .3, r * .8 * Math.cos(w) - r * .8)) } put(g, new T.TubeGeometry(new T.CatmullRomCurve3(c), 200, .15, 10), M(0xf1f0ec, .42), 0, 0, 0, { noedge: 1, hull: 1 }) }

  /* construction lines of the drawing */
  let guides = null;
  if (line) { const p = [], E = 1.1, X = [-5, 5], Y = [0, 14], Z = [-4.6, 6.8]; for (const y of Y) for (const z of Z) p.push(-5 - E, y, z, 5 + E, y, z); for (const x of X) for (const z of Z) p.push(x, -E * .4, z, x, 14 + E, z); for (const x of X) for (const y of Y) p.push(x, y, -4.6 - E, x, y, 6.8 + E);
    guides = fat(p, RED, .8, { o: .38 }); FAT.push([guides.material, .8]); root.add(guides) }
  return { root, parts, wires, loose, guides, line } }

/* where each label points, relative to the part */
const ANCHOR = { base: [4.4, 1.2, 1], lower: [4.6, 4.2, 1.2], upper: [4.6, 4.2, 1.2], top: [4.6, 1, 5.8], sensor: [1.3, -.7, .7], nfc: [-.6, .06, .2], button: [0, .9, 0], esp32: [1.6, .8, -.2], lcd: [3.2, 1.2, 0], i2c: [-1.4, .5, -.2], breadboard: [-2.6, .8, -.3], buzzer: [0, .9, 0] };

/* ---------- stage: one renderer, drawn onto any 2D canvas ---------- */
let shared; window.LayDevice = { get: () => shared || (shared = stage()), ease, clamp, lerp, stripeURL: null };
function stage() {
  const el = document.createElement('canvas'); let R; try { R = new T.WebGLRenderer({ canvas: el, antialias: true, alpha: true, preserveDrawingBuffer: true }) } catch (e) { return null }
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.setPixelRatio(1); R.autoClear = false;
  const lcdc = cv(620, 155, () => {}), lcdt = tex(lcdc); let lcdk = '';
  const lcd = (a, b, hot) => { const k = a + b + hot; if (k === lcdk) return; lcdk = k; const g = lcdc.getContext('2d'); g.fillStyle = hot ? '#d9261f' : '#2456e8'; g.fillRect(0, 0, 620, 155); const cw = 38;
    for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(8 + i * cw, 10 + r * 70, cw - 5, 62) }
    g.fillStyle = '#f4f8ff'; g.font = '500 54px "DM Mono",monospace'; g.textAlign = 'center'; [a, b].map(s => { s = String(s).slice(0, 16); return s.padStart(s.length + ((16 - s.length) >> 1)) }).forEach((s, r) => [...s].forEach((ch, i) => g.fillText(ch, 8 + i * cw + cw / 2 - 2, 59 + r * 70))); lcdt.needsUpdate = true };
  const label = (g, s, x, y, z = 20, c = '#e8e8e6') => { g.fillStyle = c; g.font = `500 ${z}px "DM Mono",monospace`; g.fillText(s, x, y) };
  const TX = { w: [wood(1.3), wood(7.7), wood(3.9)], end: wood(5, 'end'), lcd: lcdt,
    mesh: tex(cv(128, 128, g => { g.fillStyle = '#777b80'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#17191b'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) g.fillRect(i * 8 + 1.5, j * 8 + 1.5, 5, 5) })),
    bb: tex(cv(1024, 124, g => { g.fillStyle = '#f7f6f2'; g.fillRect(0, 0, 1024, 124); g.fillStyle = '#d42a2a'; g.fillRect(24, 100, 976, 4); g.fillStyle = '#3a62c4'; g.fillRect(24, 18, 976, 4); g.fillStyle = '#8b8a86'; for (let i = 0; i < 30; i++) for (const y of [44, 72]) g.fillRect(52 + i * 31.5, y, 11, 11) })),
    pcb: tex(cv(1040, 560, g => { g.fillStyle = '#131416'; g.fillRect(0, 0, 1040, 560); g.strokeStyle = '#26282b'; g.lineWidth = 5; for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(140 + i * 33, 70); g.lineTo(140 + i * 33 + (i % 5 - 2) * 30, 250 + (i % 3) * 40); g.lineTo(140 + i * 33, 490); g.stroke() } g.fillStyle = '#c9ccd1'; for (const x of [36, 1004]) for (const y of [36, 524]) { g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill() } label(g, 'ESP32 DEV KIT', 330, 290, 38) })),
    lcdpcb: tex(cv(1600, 720, g => { g.fillStyle = '#1b6843'; g.fillRect(0, 0, 1600, 720); g.strokeStyle = '#247a51'; g.lineWidth = 7; for (let i = 0; i < 34; i++) { g.beginPath(); g.moveTo(60 + i * 46, 90); g.lineTo(60 + i * 46 + 60, 330); g.lineTo(60 + i * 46, 640); g.stroke() } g.fillStyle = '#d5d9d4'; for (const x of [50, 1550]) for (const y of [50, 670]) { g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill() } g.fillStyle = '#c7b06a'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(180 + i * 50, 50, 14, 0, 7); g.fill() } label(g, 'LCD 1602', 1180, 640, 52) })) };
  const real = build('real', TX), line = build('line', TX), sR = new T.Scene(), sL = new T.Scene(); sR.add(real.root); sL.add(line.root);

  /* studio light */
  { const e = new T.Scene(); e.background = new T.Color(0xb9b7b3); const L = (x, y, z, w, h, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m) }; L(0, 9, 2, 12, 9, 3.4); L(-9, 3, 5, 5, 9, 3.6); L(9, 2, -4, 4, 9, 1.8); L(0, -8, 0, 20, 20, .55);
    sR.environment = new T.PMREMGenerator(R).fromScene(e, .04).texture }
  const sun = new T.DirectionalLight(0xfff4e6, 2.1); sun.position.set(-11, 34, 16); sun.target.position.set(0, 5, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 7; sR.add(sun, sun.target);
  const floor = new T.Mesh(new T.PlaneGeometry(300, 300), new T.ShadowMaterial({ opacity: .2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sR.add(floor);

  /* the lay: a stack of striped fabric, plus one sheet being spread */
  const LX = 34, LZ = 15, Z0 = 3.1; const mkLay = (sc, ln) => { const g = new T.Group(); sc.add(g); const st = ln ? null : tex(stripe(1024, 256, '#f3f2f4', '#a90c13', 16, .24, 1)), sd = ln ? null : tex(layside());
    const pap = new T.MeshBasicMaterial({ color: 0xf7f7f5, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: T.DoubleSide });
    const top = new T.MeshStandardMaterial({ map: st, roughness: .92, side: T.DoubleSide }), side = new T.MeshStandardMaterial({ map: sd, roughness: 1 });
    const body = new T.Mesh(new T.BoxGeometry(LX, 1, LZ), ln ? pap : [side, side, top, top, side, side]); body.geometry.translate(0, .5, LZ / 2); body.position.z = Z0; body.castShadow = body.receiveShadow = true; g.add(body);
    const sheet = new T.Mesh(new T.PlaneGeometry(LX, LZ, 90, 10).rotateX(-Math.PI / 2).translate(0, 0, LZ / 2), ln ? pap : top); sheet.position.z = Z0; sheet.castShadow = sheet.receiveShadow = true; sheet.base = sheet.geometry.attributes.position.array.slice(); g.add(sheet);
    let ld = null; if (ln) { const p = []; for (let i = 0; i < 26; i++) { const y = i / 25; p.push(-LX / 2, y, 0, LX / 2, y, 0, LX / 2, y, 0, LX / 2, y, LZ, -LX / 2, y, 0, -LX / 2, y, LZ, -LX / 2, y, LZ, LX / 2, y, LZ) } for (let i = 0; i < 16; i++) for (const k of [0, .24]) { const x = -LX / 2 + (i + .3 + k) * LX / 16; p.push(x, 1.001, 0, x, 1.001, LZ) } ld = fat(p, INK, .8, { o: .8 }); FAT.push([ld.material, .8]); ld.position.z = Z0; g.add(ld) }
    return { g, body, sheet, ld, sd } };
  const lays = [mkLay(sR, false), mkLay(sL, true)];
  /* limit line and sound rings, in both scenes */
  const extra = sc => { const g = new T.Group(); sc.add(g); const p = [], y = 6.35; for (const z of [Z0 - .02, Z0 + LZ]) p.push(-LX / 2, y, z, LX / 2, y, z); for (const x of [-LX / 2, LX / 2]) p.push(x, y, Z0, x, y, Z0 + LZ); const lim = fat(p, RED, 2.2, { depth: false }); FAT.push([lim.material, 2.2]); g.add(lim); const rings = []; for (let i = 0; i < 6; i++) { const q = []; for (let k = 0; k < 56; k++) { const a = k / 56 * 6.2832, b = (k + 1) / 56 * 6.2832; q.push(Math.cos(a), 0, Math.sin(a), Math.cos(b), 0, Math.sin(b)) } const r = fat(q, RED, 1.8); FAT.push([r.material, 1.8]); g.add(r); rings.push(r) }
    const ax = []; return { lim, rings, g, ax } };
  const ex = [extra(sR), extra(sL)];
  /* dashed lines between a part and the place it sits */
  const seats = [real, line].map((d, i) => { const o = {}; for (const n in d.parts) { const p = d.parts[n]; if (!p.seat) continue; const f = fat([0, 0, 0, 1, 1, 1], RED, 1.1, { dash: 7, o: .8 }); FAT.push([f.material, 1.1]); (i ? sL : sR).add(f); o[n] = f } return o });

  const cam = new T.PerspectiveCamera(20, 1, 1, 400), v = new T.Vector3(); let W = 0, H = 0, SC = 1;
  function pose(s) { const e = s.explode || 0;
    [real, line].forEach((d, k) => { let i = 0; for (const n in d.parts) { const p = d.parts[n], t = ease(clamp(e * 1.5 - (i++ % 4) * .16)); p.t = t; p.position.set(p.home.x + p.off.x * t, p.home.y + p.off.y * t, p.home.z + p.off.z * t); p.visible = !s.only || s.only.includes(n) }
      if (s.lcdUp) { d.parts.lcd.position.y += s.lcdUp } d.wires.visible = e < .02 && !s.only && s.wires !== false; d.loose.visible = e >= .02 && !s.only && s.loose !== false; if (d.loose.visible) d.loose.children.forEach((g, j) => { const t = ease(clamp(e * 1.6 - (j % 5) * .1)), h = g.home, a = s.az || 0, sg = Math.sin(a) < 0 ? -1 : 1, X = j < 4 && sg < 0 ? 9.6 + j * .1 : g.out[0], o = [sg * X * Math.cos(a) + g.out[2] * Math.sin(a), g.out[1] + (sg < 0 ? j < 4 ? 1.1 : j < 6 ? .5 : j > 9 && j < 13 ? -2.7 : 0 : 0), -sg * X * Math.sin(a) + g.out[2] * Math.cos(a)]; g.position.set(lerp(h[0], o[0], t), lerp(h[1], o[1], t), lerp(h[2], o[2], t)); g.rotation.y = a; g.rotation.z = g.rz * sg + (1 - t) * 1.2; g.scale.setScalar(.35 + .65 * t) }); if (d.guides) d.guides.visible = e < .02 && s.guides !== false && !s.only;
      d.parts.button.cap.position.y = .78 - (s.press || 0) * .2; d.root.position.y = s.lift || 0;
      for (const n in seats[k]) { const f = seats[k][n], p = d.parts[n], q = d.parts[p.seat]; f.visible = e > .05 && p.visible && s.seats !== false; const ib = f.geometry.attributes.a.data; let cx = p.position.x, cz = p.position.z; if (['lower', 'upper', 'top'].includes(n)) { cx = 0; cz = 1.3 } let y = p.position.y; const Q = [cx, y, cz, cx - p.off.x * p.t + q.off.x * q.t, y - p.off.y * p.t + q.off.y * q.t, cz - p.off.z * p.t + q.off.z * q.t]; ib.array.set(Q); ib.needsUpdate = true } });
    const h = s.lay ?? 0; lays.forEach((l, k) => { l.g.visible = h > 0; if (!l.g.visible) return; l.body.scale.y = Math.max(h, .01); if (l.sd) l.sd.repeat.set(2, h / 2.2); if (l.ld) { l.ld.scale.y = h; l.ld.geometry.instanceCount = 26 * 4 + 32 }
      const u = s.sheet; l.sheet.visible = u != null && u < 1; if (l.sheet.visible) { const a = l.sheet.geometry.attributes.position, b = l.sheet.base, C = 13; for (let i = 0; i < a.count; i++) { const x = b[i * 3], z = b[i * 3 + 2], sx = u * (LX + C) - (LX / 2 - x); let y = .06, X = x; if (sx < C) { const q = clamp((C - sx) / C, 0, 1.35); y += q * q * 6.2 + Math.sin(x * .55 + z * .3 + u * 14) * .28 * q; X = Math.max(x, LX / 2 - u * (LX + C) + C * .25 + (x - (LX / 2 - u * (LX + C))) * .55) } a.setXYZ(i, X, y, z) } a.needsUpdate = true; l.sheet.geometry.computeVertexNormals(); l.sheet.position.y = h } });
    ex.forEach(o => { o.lim.visible = !!s.limit; if (s.limit) { o.lim.material.uniforms.k.value = 1; o.lim.material.uniforms.o.value = s.limit } o.rings.forEach((r, i) => { r.visible = s.beam != null; if (!r.visible) return; const S = real.parts.sensor.position, k = ((s.beam + i / 6) % 1), lo = h > 0 ? h : 0; r.position.set(i % 2 ? 1.3 : -1.3, lerp(S.y - 1.35, lo + .05, k), S.z); r.scale.setScalar(.7 + k * .55); r.material.uniforms.o.value = Math.sin(k * 3.1416) * .95 }) });
    if (s.lcd) lcd(s.lcd[0], s.lcd[1], s.hot);
    floor.visible = s.shadow !== false && !s.lift; floor.position.y = Math.min(0, -ease(clamp(e * 1.5)) * 3.2) - .005; floor.material.opacity = .15 * (1 - clamp(e * 4));
    const az = s.az || 0, el2 = s.el ?? .3, D = s.dist || 60, t = s.at || [0, 6.8, .8]; cam.fov = s.fov || 20; cam.position.set(t[0] + D * Math.cos(el2) * Math.sin(az), t[1] + D * Math.sin(el2), t[2] + D * Math.cos(el2) * Math.cos(az)); cam.lookAt(...t);
    if (s.shift) cam.setViewOffset(W, H, -s.shift[0] * W, -s.shift[1] * H, W, H); else cam.clearViewOffset(); cam.near = Math.max(1, D - 48); cam.far = D + 90; BIAS.value = .07 * 2 * cam.far * cam.near / ((cam.far - cam.near) * D * D); cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld() }
  /* split: share of the picture, from the left, that is rendered. The rest is drawn. */
  function draw(target, s, scale) { const w = target.width, h = target.height; if (!w || !h) return; if (W !== w || H !== h) { W = w; H = h; R.setSize(w, h, false); RES.value.set(w, h) } SC = scale || 1; const lw = SC * (s.lw || 1); FAT.forEach(([m, k]) => { m.uniforms.w.value = k * lw * (m === FAT[0][0] ? 1 : 1); if (m.uniforms.dash && m.uniforms.dash.value) m.uniforms.dash.value = 7 * SC }); pose(s);
    const x = Math.round(w * clamp(s.split ?? 1)); R.setScissorTest(false); R.setClearColor(0, 0); R.clear(); R.setScissorTest(true);
    if (x > 0) { R.setScissor(0, 0, x, h); R.setViewport(0, 0, w, h); R.render(sR, cam) } if (x < w) { R.setScissor(x, 0, w - x, h); R.setViewport(0, 0, w, h); R.render(sL, cam) }
    const g = target.getContext('2d'); g.clearRect(0, 0, w, h); g.drawImage(el, 0, 0) }
  /* screen place of a part's label, 0..1 */
  const at = (n, a) => { const p = real.parts[n], o = a || ANCHOR[n]; v.set(p.position.x + o[0], p.position.y + o[1], p.position.z + o[2]); v.y += real.root.position.y; v.project(cam); return [(v.x + 1) / 2, (1 - v.y) / 2] };
  const pt = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2, (1 - v.y) / 2] };
  return { draw, at, pt, el } }
})();
