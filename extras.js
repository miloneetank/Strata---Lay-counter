/* Two small scenes on lines and dots: the sound pulse, the board at the centre.
   Each one is drawn from a time in seconds, so the website and the Behance films share them. */
(() => {
const PI = Math.PI, W = '#f7f7f5', R = '#e63946', G = 'rgba(255,255,255,.34)', ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const fit = (c, k) => { const w = Math.round(c.clientWidth * k), h = Math.round(c.clientHeight * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h } const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); return g };
const line = (g, a, b, c, d, col, w = 1.2) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke() }, dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill() };
const text = (g, s, x, y, f, col, al = 'left') => { g.font = f; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y) };

/* the gap: a pill (the sensor), a dot (the fabric) and the line between them. One loop is 10 s */
const GAP = 10;
function gap(c, t, k = 2) { const g = fit(c, k), w = c.clientWidth, h = c.clientHeight, u = (t / GAP) % 1, sm = w < 640, cx = sm ? w * .5 : w * .64, top = h * (sm ? .36 : .17), bot = h * (sm ? .9 : .88), cm = (bot - top) / 10.6;
  const rise = ease(clamp((u - .1) / .6)), back = ease(clamp((u - .9) / .1)), lay = 6.35 * rise * (1 - back), hot = u > .7 && u < .9, y = bot - lay * cm, col = hot ? R : W, half = Math.min(w * .3, 300);
  for (let i = 0; i < 44; i++) { const yy = bot - i / 44 * 6.35 * cm; if (yy < y - .5) break; line(g, cx - half, yy, cx + half, yy, i % 5 ? 'rgba(255,255,255,.3)' : 'rgba(230,57,70,.95)', 1.1) }
  /* dashed echo circles on both ends */
  g.setLineDash([1, 7]); g.lineCap = 'round'; for (const [x, yy, s] of [[cx + 78, top + 4, 1], [cx - 78, y, -1]]) for (const r of [78, 98]) { g.strokeStyle = G; g.lineWidth = 1.4; g.beginPath(); const a = t * .35 * s; g.arc(x, yy, r, a, a + PI * 1.25); g.stroke() } g.setLineDash([]); g.lineCap = 'butt';
  line(g, cx, top, cx, y, col, 1.4); const v = (t * 1.1) % 1, py = v < .5 ? lerp(top + 14, y, v * 2) : lerp(y, top + 14, v * 2 - 1); dot(g, cx, py, 4, R);
  g.fillStyle = col; g.beginPath(); g.roundRect(cx - 27, top - 17, 54, 34, 17); g.fill(); dot(g, cx, y, 5.5, col); g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, y, 12 + (v > .5 ? (v - .5) * 26 : 0), 0, 7); g.globalAlpha = v > .5 ? 2 - v * 2 : 1; g.stroke(); g.globalAlpha = 1;
  const F = `400 ${sm ? 12.5 : 15}px Roboto`; text(g, 'sensor', cx + 44, top + 6, F, W); text(g, (10.6 - lay).toFixed(1) + ' cm gap', cx + 24, (top + y) / 2 + 6, F, col); if (lay > .5) text(g, (lay / 2.54).toFixed(2) + ' in lay', cx + half + 12 > w - 90 ? cx + half : cx + half + 14, cx + half + 12 > w - 90 ? y - 10 : (y + bot) / 2 + 6, F, col, cx + half + 12 > w - 90 ? 'right' : 'left');
  return u < .36 ? 0 : u < .7 ? 1 : u < .92 ? 2 : 0 }
const GAPT = ['Know the <em>gap.</em>', 'Know the <em>height.</em>', 'Know when to <em>stop.</em>'];

/* the board in the middle of a field of dots. One loop is 10 s */
const NET = 10, NODES = [[-4, -2, 'Ultrasonic sensor', 'echo time'], [-5, 0, 'Push button', 'start, stop'], [-4, 2, 'USB lead', '5 V'], [4, 2, 'Buzzer', 'at 2.5 in'], [5, 0, 'LCD, over I2C', 'height, layers'], [4, -2, 'ThingSpeak', 'over Wi-Fi']], MN = [[-2, -4, 'Sensor', 'echo time', 0], [-3, 0, 'Button', 'start, stop', 0], [-2, 4, 'USB lead', '5 V', 0], [2, 4, 'Buzzer', 'at 2.5 in', 0], [3, 0, 'LCD', 'layers', 0], [2, -4, 'ThingSpeak', 'over Wi-Fi', 0]];
function net(c, t, k = 2) { const g = fit(c, k), w = c.clientWidth, h = c.clientHeight, sm = w < 640, N = sm ? MN : NODES, nx = sm ? 4 : 8, ny = sm ? 5 : 4, st = Math.min(w / (nx * 2 + (sm ? .6 : 1.4)), h / (sm ? 11.4 : 8)), cx = w / 2, cy = h / 2, u = (t / NET) % 1, out = 1 - ease(clamp((u - .93) / .07));
  for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) { if (!i && !j) continue; const d = Math.hypot(i, j), f = Math.exp(-((d - (t * 2.2) % 11) ** 2) * .9); dot(g, cx + i * st, cy + j * st, clamp(4.6 - d * .55, 1, 5) + f * 2.4, `rgba(255,255,255,${clamp(.95 - d * .1, .16, 1)})`) }
  N.forEach(([i, j, a, b], n) => { const q = ease(clamp((u - .06 - n * .07) / .1)) * out; if (q <= 0) return; const x = cx + i * st, y = cy + j * st, X = lerp(cx, x, q), Y = lerp(cy, y, q); line(g, cx, cy, X, Y, 'rgba(255,255,255,.85)', 1.3); dot(g, X, Y, 6, W);
    if (q >= 1) { const inn = n < 2 || n === 2, s = (t * .55 + n * .17) % 1, e = inn ? 1 - s : s; dot(g, lerp(cx, x, e), lerp(cy, y, e), 4.5, R) }
    g.globalAlpha = clamp((q - .75) * 4); const al = sm ? (i < 0 ? 'left' : 'right') : i < 0 ? 'right' : 'left', dx = sm ? (i < 0 ? 12 : w - 12) : x + (i < 0 ? -18 : 18), F = sm ? 14 : 20, yy = sm ? y + (j < 0 ? -32 : j > 0 ? 28 : -32) : y; const m1 = g.font = `600 ${F}px Roboto`, wd = Math.max(g.measureText(a).width, (g.font = `400 ${F * .8}px Roboto`, g.measureText(b).width)) + 16; g.fillStyle = '#101820'; g.fillRect(al === 'right' ? dx - wd + 8 : dx - 8, yy - F * 1.1, wd, F * 2.5); text(g, a, dx, yy - 1, m1, W, al); text(g, b, dx, yy + F * 1.05, `400 ${F * .8}px Roboto`, 'rgba(255,255,255,.72)', al); g.globalAlpha = 1 });
  dot(g, cx, cy, 15 + Math.sin(t * 2 * PI / 2.5) * 1.5, W); const F = sm ? 15 : 20; g.font = `600 ${F}px Roboto`; const tw = g.measureText('ESP32').width + 14; g.fillStyle = '#101820'; g.fillRect(cx - tw / 2, cy + 24, tw, F * 1.4); text(g, 'ESP32', cx, cy + 24 + F, `600 ${F}px Roboto`, W, 'center') }

window.Extras = { gap, net, GAPT, GAP, NET };
})();
