/* Pixel-art training scene: every athlete is an articulated figure drawn pixel by pixel, frame by frame.
   Impact timings (hitstop, squared-trauma shake, springs) follow the numbers published in
   github.com/ch3aly-jpg/juice (MIT); drawing characters from shapes instead of sprite sheets
   was inspired by github.com/pablofdezr/pixel-mascot (MIT). No code was copied from either. */
window.RealTraining = (() => {
  // The figures live in a 128x141 box; the stage around it adds room for the HUD and widens with the page.
  const BOX = 128, SKY = 26, H = 141 + SKY, FLOOR = 131, BAG_X = 105, BAG_TOP = 6, LIFE = 100;
  const INK = [20, 11, 16];
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const blend = (a, b, t = .5) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const tones = r => { r.hi = blend(r[0], r[1]); r.lo = blend(r[1], r[2]); return r; };
  const ramp = (...c) => tones(c.map(hex));     // light, base, shade, deep (plus two in-between tones)
  const dimmed = new Map();
  const dim = r => { if (!dimmed.has(r)) dimmed.set(r, tones(r.map(c => blend(c, [22, 12, 34], .3)))); return dimmed.get(r); };

  const SKIN = {
    light: ramp('#f3c197', '#d99a6c', '#ad6b47', '#7a432f'),
    tan: ramp('#e3a877', '#c08050', '#935636', '#643624'),
    brown: ramp('#cc8d5e', '#a4663f', '#79452b', '#50291c'),
    dark: ramp('#b0744c', '#865234', '#613722', '#3f2118')
  };
  const CLOTH = {
    red: ramp('#ff6a5c', '#dc2430', '#9c1428', '#5e0c1e'),
    white: ramp('#ffffff', '#dfe3ea', '#a6adbd', '#6d7488'),
    black: ramp('#5b5f70', '#30323e', '#1f2029', '#14141b'),
    sky: ramp('#c5ecfb', '#8accea', '#5797c2', '#386a94'),
    navy: ramp('#4a68ac', '#2a4080', '#1b2a59', '#111a3a'),
    blue: ramp('#6fa2ff', '#2f63d6', '#1f4199', '#142a66'),
    green: ramp('#4fae7c', '#23744f', '#164c37', '#0e3126'),
    gold: ramp('#fff0a0', '#f2bd3d', '#b87b22', '#754a18'),
    pink: ramp('#ff9ccb', '#ec4c94', '#a82c68', '#6b1c45')
  };
  const HAIR = {
    black: ramp('#4a4048', '#2a222a', '#1a151b', '#100d12'),
    blond: ramp('#f6d98a', '#cf9d4a', '#94672e', '#5f3f1f'),
    sand: ramp('#e0bd86', '#a87d4c', '#5d4230', '#35261f')
  };
  // One entry per athlete, in roster order; colors and details come from their photos.
  const LOOKS = [
    { skin: 'tan', hair: 'cornrow', hairColor: 'sand', smile: 1, top: 'sleeveless', topColor: 'sky', gloves: 'red', shorts: 'black', trim: 'gold' },
    { skin: 'brown', hair: 'afro', gloves: 'white', shorts: 'green', trim: 'gold', band: 'blue' },
    { skin: 'light', hair: 'short', mongkon: 'navy', gloves: 'red', shorts: 'black', trim: 'red', band: 'blue' },
    { skin: 'tan', hair: 'braid', top: 'tee', topColor: 'black', gloves: 'white', shorts: 'black', trim: 'pink', build: .88, lash: 1 },
    { skin: 'brown', hair: 'curly', hairColor: 'blond', mongkon: 'black', tail: 1, gloves: 'red', shorts: 'white', trim: 'red', band: 'red' },
    { skin: 'light', hair: 'buzz', beard: 'full', gloves: 'navy', wraps: 1, shorts: 'black', trim: 'red', build: 1.16 },
    { skin: 'brown', hair: 'short', mongkon: 'white', beard: 'moustache', gloves: 'black', shorts: 'black', trim: 'white', band: 'white' },
    { skin: 'tan', hair: 'short', mongkon: 'blue', top: 'tee', topColor: 'black', gloves: 'blue', shorts: 'black', trim: 'white' },
    { skin: 'dark', hair: 'buzz', beard: 'chin', smile: 1, top: 'sleeveless', topColor: 'navy', gloves: 'black', shorts: 'blue', trim: 'white', build: 1.05 },
    { skin: 'tan', hair: 'curly', top: 'tee', topColor: 'black', gloves: 'black', shorts: 'black', trim: 'white', build: .93 },
    { skin: 'tan', hair: 'short', beard: 'goatee', gloves: 'black', shorts: 'red', trim: 'gold', build: 1.14 }
  ];

  // ---- Poses. L = lead (far) side, R = rear (near) side; feet are ankles, angles in radians. ----
  const GUARD = { hx: 34, hy: 88, nx: 5, ny: -29, tw: 0, lhx: 63, lhy: 57, rhx: 53, rhy: 66, rb: -1, lfx: 47, lfy: 126, la: 0, rfx: 19, rfy: 125, ra: .25, up: 0 };
  const pose = p => ({ ...GUARD, ...p });
  const STRIKES = [
    { name: 'JAB!', power: .5, limb: 'lh', at: [92, 58],
      wind: pose({ hx: 32, nx: 3, lhx: 54, lhy: 59 }),
      hit: pose({ hx: 46, hy: 89, nx: 10, ny: -28, tw: -.35, lhx: 87, lhy: 58, rhx: 61, rhy: 60, lfx: 62, rfx: 27, rfy: 124, ra: .5 }) },
    { name: 'DIRETO!', power: .75, limb: 'rh', at: [92, 57],
      wind: pose({ hx: 31, hy: 89, nx: 2, tw: -.3, rhx: 42, rhy: 62 }),
      hit: pose({ hx: 48, hy: 89, nx: 12, ny: -27, tw: 1, rhx: 87, rhy: 57, lhx: 66, lhy: 60, lfx: 63, rfx: 31, rfy: 122, ra: .8 }) },
    { name: 'COTOVELADA!', power: .85, limb: 're', at: [92, 64],
      wind: pose({ hx: 36, hy: 90, nx: 3, tw: -.4, rhx: 40, rhy: 58 }),
      hit: pose({ hx: 55, hy: 87, nx: 11, ny: -29, tw: 1, rhx: 73, rhy: 71, rb: 1, lhx: 77, lhy: 50, lfx: 70, rfx: 38, rfy: 122, ra: .8 }) },
    { name: 'JOELHADA!', power: .95, limb: 'rk', at: [93, 78],
      wind: pose({ hx: 40, hy: 91, nx: 7, lhx: 72, lhy: 50, rhx: 66, rhy: 54, rfx: 22, rfy: 122, ra: .8 }),
      hit: pose({ hx: 65, hy: 82, nx: -4, ny: -30, tw: .5, lhx: 88, lhy: 45, rhx: 85, rhy: 53, lfx: 62, lfy: 125, la: .2, rfx: 72, rfy: 98, ra: 1.1 }) },
    { name: 'TEEP!', power: .9, limb: 'rf', at: [92, 76],
      wind: pose({ hx: 37, hy: 85, nx: 1, rfx: 52, rfy: 88, ra: -.2, lfx: 42 }),
      hit: pose({ hx: 47, hy: 83, nx: -9, ny: -28, tw: .6, rfx: 88, rfy: 77, ra: -1.4, lhx: 56, lhy: 56, rhx: 30, rhy: 76, lfx: 46, la: .1 }) },
    { name: 'CHUTE ALTO!', power: 1.1, limb: 'rf', at: [93, 47],
      wind: pose({ hx: 38, hy: 89, nx: 4, tw: -.4, lfx: 48, rfx: 18, rfy: 121, ra: .7, rhx: 45, rhy: 56 }),
      via: pose({ hx: 50, hy: 83, nx: -8, ny: -28, tw: .5, lfx: 54, rfx: 66, rfy: 84, ra: .2, rhx: 36, rhy: 74 }),
      hit: pose({ hx: 58, hy: 81, nx: -17, ny: -24, tw: .9, lfx: 55, lfy: 124, la: .35, rfx: 87, rfy: 46, ra: -.95, rhx: 25, rhy: 82, lhx: 54, lhy: 54 }) },
    { name: 'VOADORA!', power: 1.4, limb: 'rk', at: [93, 65],
      wind: pose({ hx: 32, hy: 98, nx: 9, ny: -27, lhx: 52, lhy: 72, rhx: 44, rhy: 76 }),
      via: pose({ hx: 46, hy: 78, nx: 6, ny: -29, lfx: 38, lfy: 112, la: .9, rfx: 40, rfy: 104, ra: .9, lhx: 66, lhy: 44, rhx: 60, rhy: 48, up: 1 }),
      hit: pose({ hx: 65, hy: 71, nx: -2, ny: -29, tw: .5, lhx: 87, lhy: 38, rhx: 82, rhy: 45, lfx: 50, lfy: 107, la: 1.2, rfx: 71, rfy: 86, ra: 1.1, up: 1 }) }
  ];
  const mix = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
  const ease = { out: t => 1 - (1 - t) ** 3, in: t => t * t, inOut: t => t * t * (3 - 2 * t) };

  // 5x7 bitmap letters, one number per row.
  const FONT = { F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 14], K: [17, 18, 20, 24, 20, 18, 17], N: [17, 25, 25, 21, 19, 19, 17], S: [15, 16, 16, 14, 1, 1, 30], W: [17, 17, 17, 21, 21, 27, 17], Z: [31, 1, 2, 4, 8, 16, 31], 'Ã': [13, 22, 14, 17, 31, 17, 17], '.': [0, 0, 0, 0, 0, 12, 12], A: [14, 17, 17, 31, 17, 17, 17], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], B: [30, 17, 17, 30, 17, 17, 30], L: [16, 16, 16, 16, 16, 16, 31], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], M: [17, 27, 21, 21, 17, 17, 17], X: [17, 17, 10, 4, 10, 17, 17], '!': [4, 4, 4, 4, 4, 0, 4], 0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 6, 8, 16, 31], 3: [30, 1, 1, 14, 1, 1, 30], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [14, 16, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 1, 14] };

  function create(canvas, mascotUrl) {
    const out = canvas.getContext('2d');
    const small = document.createElement('canvas'), sctx = small.getContext('2d');
    let W, OX, image, px, backdrop;
    function resize() {
      const w = Math.max(BOX, Math.min(192, Math.floor((canvas.parentElement?.clientWidth || 384) / 2)));
      if (w === W) return;
      W = w; OX = Math.round((W - BOX) / 2) - 2;
      canvas.width = W * 2; canvas.height = H * 2; small.width = W; small.height = H;
      image = sctx.createImageData(W, H); px = image.data;
      paintBackdrop();
    }
    const mascot = new Image();
    let mascotSheet = null;
    mascot.onload = () => { mascotSheet = solidSheet(mascot); draw(); };
    // The mascot art was drawn for a dark page: its black areas are see-through. Fill everything enclosed by
    // the figure, add an outline like the athletes', and drop the painted floor line.
    function solidSheet(img) {
      const w = img.naturalWidth, h = img.naturalHeight, sheet = document.createElement('canvas'); sheet.width = w; sheet.height = h;
      const c = sheet.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0); c.clearRect(0, 269, w, h - 269);
      let data; try { data = c.getImageData(0, 0, w, h); } catch { return sheet; }
      const d = data.data, grow = new Uint8Array(w * h), R = 3;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 90)
        for (let j = Math.max(0, y - R); j <= Math.min(h - 1, y + R); j++) grow.fill(1, j * w + Math.max(0, x - R), j * w + Math.min(w, x + R + 1));
      const stack = [];
      for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
      while (stack.length) {                                       // 2 = outside, reached from the borders
        const i = stack.pop(); if (grow[i]) continue; grow[i] = 2;
        const x = i % w; if (x) stack.push(i - 1); if (x < w - 1) stack.push(i + 1); if (i >= w) stack.push(i - w); if (i < w * (h - 1)) stack.push(i + w);
      }
      for (let i = 0; i < grow.length; i++) if (grow[i] !== 2) {
        const a = d[i * 4 + 3] / 255; for (let k = 0; k < 3; k++) d[i * 4 + k] = d[i * 4 + k] * a + INK[k] * (1 - a); d[i * 4 + 3] = 255;
      }
      c.putImageData(data, 0, 0); return sheet;
    }

    // ---- Pixel primitives ----
    let shx = 0, shy = 0, ox = 0, oy = 0;             // shake, and the origin of whatever is being drawn
    function dot(x, y, c, a = 1) {
      x = Math.round(x) + shx + ox; y = Math.round(y) + shy + oy;
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const i = (y * W + x) * 4;
      if (a >= 1 || px[i + 3] === 0) { px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = Math.max(px[i + 3], a * 255); }
      else for (let k = 0; k < 3; k++) px[i + k] += (c[k] - px[i + k]) * a;
    }
    const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c); };
    // Tapered capsule lit from the upper right; `flat` paints it in a single color (outlines, trails).
    function limb(x1, y1, r1, x2, y2, r2, tones, flat, alpha = 1) {
      const m = Math.max(r1, r2) + 1, dx = x2 - x1, dy = y2 - y1, len = dx * dx + dy * dy || 1;
      for (let y = Math.floor(Math.min(y1, y2) - m); y <= Math.max(y1, y2) + m; y++)
        for (let x = Math.floor(Math.min(x1, x2) - m); x <= Math.max(x1, x2) + m; x++) {
          const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len));
          const r = r1 + (r2 - r1) * t, ox = x - x1 - dx * t, oy = y - y1 - dy * t;
          if (ox * ox + oy * oy > r * r) continue;
          if (flat) { dot(x, y, flat, alpha); continue; }
          const lit = (ox * .5 - oy * .8) / r;
          dot(x, y, lit > .66 ? tones[0] : lit > .42 ? tones.hi || tones[0] : lit > -.2 ? tones[1] : lit > -.48 ? tones.lo || tones[2] : lit > -.78 ? tones[2] : tones[3]);
        }
    }
    // Outlines first, fills after: joints stay clean where parts overlap.
    function group(parts) {
      parts.forEach(p => limb(p[0], p[1], p[2] + 1, p[3], p[4], p[5] + 1, null, INK));
      parts.forEach(p => limb(...p));
    }
    const width = (str, z = 1) => (str.length * 6 - 1) * z;
    function text(str, x, y, tones, z = 1) {
      for (const outline of [true, false]) [...str].forEach((ch, n) => (FONT[ch] || []).forEach((row, j) => {
        for (let i = 0; i < 5; i++) if (row >> (4 - i) & 1) {
          const gx = x + (n * 6 + i) * z, gy = y + j * z;
          if (outline) rect(gx - 1, gy - 1, z + 2, z + 2, INK); else rect(gx, gy, z, z, tones[j < 3 ? 0 : j < 6 ? 1 : 2]);
        }
      }));
    }
    function joint(ax, ay, bx, by, l1, l2, bend) {
      let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
      const max = l1 + l2 - .3;
      if (d > max) { bx = ax + dx / d * max; by = ay + dy / d * max; dx = bx - ax; dy = by - ay; d = max; }
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      return { mx: ax + (dx * a + dy * h * bend) / d, my: ay + (dy * a - dx * h * bend) / d, x: bx, y: by };
    }

    // Flat band wrapped around a limb: centered at x,y, following the direction dx,dy.
    function cuff(x, y, dx, dy, half, thick, tones) {
      const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      for (let t = 0; t <= thick; t += .5) for (let k = -half; k <= half; k += .5) {
        const lit = (uy * -k * -.5 + ux * -k * .8) / half;
        dot(x + ux * t - uy * k, y + uy * t + ux * k, tones[Math.abs(k) > half - .6 ? 3 : lit > .4 ? 0 : lit > -.3 ? 1 : 2]);
      }
    }

    // ---- Scene pieces ----
    const bag = { angle: 0, speed: 0, flash: 0, squash: 0 };
    const bagPoint = (x, y) => { const s = Math.sin(bag.angle), c = Math.cos(bag.angle), dx = x - BAG_X, dy = y - BAG_TOP; return [BAG_X + dx * c + dy * s, BAG_TOP - dx * s + dy * c]; };
    function drawBag() {
      const chain = ramp('#b9bccb', '#7d8094', '#4b4d5e', '#2d2e3a');
      
      const s = Math.sin(bag.angle), c = Math.cos(bag.angle), R = 12.5;
      const leather = CLOTH.black, red = CLOTH.red, letters = 'REAL';
      for (let y = 4; y < 124; y++) for (let x = 78; x < BOX + 12; x++) {
        const dx = x - BAG_X, dy = y - BAG_TOP;
        let u = dx * c - dy * s; const v = dx * s + dy * c;       // bag space: u across, v along
        if (v < 0) continue;
        if (v < 30) {                                             // chain, then four straps opening to the rim
          const spread = v < 14 ? 0 : (v - 14) * .68;
          if (v < 14 ? Math.abs(u) < (Math.floor(v / 2) % 2 ? 1.2 : 2.2) : Math.abs(Math.abs(u) - spread) < 1.1 || Math.abs(u) < .8) dot(x, y, chain[u > .4 ? 0 : v % 4 < 2 ? 1 : 2]);
          if (v < 27.5) continue;
        }
        if (v > 112) continue;
        if (bag.squash > 0 && u < 0) u -= bag.squash * 5 * Math.exp(-((v - bag.at) ** 2) / 90);
        const cap = v < 32 ? Math.sqrt(Math.max(0, 1 - ((32 - v) / 4.5) ** 2)) : v > 108 ? Math.sqrt(Math.max(0, 1 - ((v - 108) / 4) ** 2)) : 1;
        const n = u / (R * cap || 1);
        if (Math.abs(n) > 1.08) continue;
        if (Math.abs(n) > .95 || v < 28.6 || v > 111) { dot(x, y, INK); continue; }
        const tone = n > .72 ? 2 : n > .28 ? 1 : n > -.02 ? 0 : n > -.6 ? 1 : n > -.82 ? 2 : 3;
        const stripe = (v > 36 && v < 43) || (v > 97 && v < 104);
        let col = (stripe ? red : leather)[stripe ? tone : Math.min(3, tone + (tone === 0 ? 1 : 1))];
        if (!stripe && n < -.62 && n > -.8) col = leather[0];     // rim light
        if ((v > 35 && v <= 36) || (v >= 43 && v < 44) || (v > 96 && v <= 97) || (v >= 104 && v < 105)) col = CLOTH.gold[tone];
        const li = Math.floor((v - 49) / 11.5), lj = Math.floor(((v - 49) % 11.5) / 1.3), lu = Math.floor((u + 4.2) / 1.7);
        if (v >= 49 && li < 4 && lj < 7 && lu >= 0 && lu < 5 && FONT[letters[li]][lj] >> (4 - lu) & 1) col = CLOTH.gold[lj < 3 ? 0 : 1];
        if (bag.flash > 0 && Math.hypot(u + 12, v - bag.at) < 13) col = [255, 244, 210];
        dot(x, y, col);
      }
    }
    function drawShadows(p) {
      const shade = (cx, w) => { for (let y = -2; y <= 2; y++) for (let x = -w; x <= w; x++) if ((x / w) ** 2 + (y / 2.6) ** 2 < 1) dot(cx + x, FLOOR + y, [26, 10, 20], .55); };
      shade(p.hx, 27 - p.up * 11); shade(BAG_X + Math.sin(bag.angle) * 110, 13);
    }

    // Stage: Thai sunset, temples, a cheering crowd and the ring. Painted once per size.
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const HORIZON = SKY + 92, MAT = SKY + 113;
    function paintBackdrop() {
      px.fill(0); ox = oy = shx = shy = 0;
      const sky = ['#1c1038', '#341550', '#5e1c5a', '#93284f', '#c9433f', '#ee7a35', '#ffb347'].map(hex);
      for (let y = 0; y < HORIZON; y++) for (let x = 0; x < W; x++) {
        const v = y / HORIZON * (sky.length - 1), i = Math.floor(v);
        dot(x, y, sky[Math.min(sky.length - 1, i + (v - i > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 ? 1 : 0))]);
      }
      const sx = Math.round(W * .47), sy = SKY + 58;
      for (let y = -21; y <= 21; y++) for (let x = -21; x <= 21; x++) if (x * x + y * y < 440 && !(y > 3 && y % 5 === 0)) dot(sx + x, sy + y, y < -6 ? [255, 232, 150] : y < 8 ? [255, 205, 100] : [255, 160, 78]);
      const temple = (cx, base, h, w, dark, light) => {             // bell-shaped chedi with stacked roofs
        for (let v = 0; v < h; v++) {
          const t = v / h, half = t < .3 ? .6 + t * 3 : t < .62 ? 1.5 + (t - .3) ** 1.6 * w * 2.6 : w * (.52 + Math.floor((t - .62) * 13) * .1);
          for (let x = -Math.floor(half); x <= half; x++) dot(cx + x, base - h + v, x > half * .35 ? light : dark);
          if (t > .62 && Math.floor((t - .62) * 13) !== Math.floor((t - .62 - 1 / h) * 13)) for (let x = -half - 1; x <= half + 1; x++) dot(cx + x, base - h + v, light);
        }
      };
      const far = hex('#7d2850'), farLit = hex('#a83a50'), near = hex('#3d1640'), nearLit = hex('#6d2349');
      temple(W * .3, HORIZON, 52, 13, far, farLit); temple(W * .66, HORIZON, 60, 15, far, farLit);
      temple(W * .1, HORIZON, 74, 18, near, nearLit); temple(W * .93, HORIZON, 70, 17, near, nearLit);
      for (let x = 0; x < W; x++) { const top = 8 + Math.sin(x * .21) * 2 + Math.sin(x * .57) * 1.6; for (let y = 0; y < top; y++) dot(x, HORIZON - y, near); }
      rect(0, HORIZON, W, MAT - HORIZON, hex('#1a0b1d'));
      for (let y = MAT; y < H; y++) for (let x = 0; x < W; x++) {   // canvas mat with perspective seams
        const d = (y - MAT + 4) / (H - MAT + 4), lane = (x - W / 2) / (.55 + d) / 17;
        const seam = Math.abs(lane - Math.round(lane)) < .035 / (.4 + d) || y === MAT + 7 || y === MAT + 18;
        const c = y < MAT + 2 ? '#f2bd3d' : y < MAT + 3 ? '#8a5a1e' : seam ? '#7a1f2c' : (BAYER[(y & 3) * 4 + (x & 3)] / 16 > d * 1.3 ? '#8f2632' : '#b23440');
        dot(x, y, hex(c));
      }
      backdrop = px.slice();
    }
    function drawCrowd() {
      ox = oy = 0;
      const shirts = [CLOTH.red, CLOTH.blue, CLOTH.gold, CLOTH.white, CLOTH.green, CLOTH.navy], faces = Object.values(SKIN);
      const cheer = Math.max(hype, ko ? 1 : 0), night = c => blend(c, [40, 14, 48], .5);
      for (let k = 0, x = 4; x < W + 6; x += 10, k++) {
        const jump = Math.round(Math.max(0, Math.sin(clock * (cheer > .1 ? 13 : 3) + k * 1.9)) * (1 + cheer * 4)), y = HORIZON - 5 - (k * 5 % 3) - jump;
        const f = night(faces[k * 7 % 4][1]), t = night(shirts[k * 5 % 6][1]);
        rect(x - 4, y + 4, 9, 24, INK); rect(x - 3, y + 5, 7, 23, t);
        if (cheer > .1 && k % 3 !== 1) { rect(x - 5, y - 5, 2, 11, f); rect(x + 4, y - 4, 2, 10, f); }
        rect(x - 2, y - 3, 6, 7, INK); rect(x - 1, y - 1, 4, 5, f); rect(x - 1, y - 2, 4, 2, night(HAIR.black[k % 3]));
      }
      [[MAT - 21, CLOTH.red], [MAT - 12, CLOTH.white], [MAT - 4, CLOTH.blue]].forEach(([y, c]) => { for (let x = 0; x < W; x++) { dot(x, y, c[0]); dot(x, y + 1, c[1]); dot(x, y + 2, INK); } });
      [3, W - 8].forEach(x => { rect(x - 1, MAT - 27, 7, 30, INK); rect(x, MAT - 26, 5, 28, CLOTH.gold[1]); rect(x, MAT - 26, 1, 28, CLOTH.gold[2]); rect(x + 3, MAT - 26, 1, 28, CLOTH.gold[0]); });
    }

    function drawHead(cx, cy, L, hurt) {
      cx = Math.round(cx); cy = Math.round(cy);
      const skin = SKIN[L.skin], hair = HAIR[L.hairColor || 'black'];
      const at = (u, v, c, a) => dot(cx + u, cy + v, c, a);
      if (L.hair === 'braid') {                                    // braids swing behind the head
        const sway = Math.round(headLag * 1.4);
        group([[cx - 7, cy + 1, 2.6, cx - 10 - sway, cy + 11, 2.2, hair], [cx - 10 - sway, cy + 11, 2.2, cx - 10 - sway * 2, cy + 20, 1.5, hair]]);
        for (let k = 0; k < 6; k++) at(-8 - (k > 1 ? 2 + sway : 1), 3 + k * 3, CLOTH.red[1]);
      }
      if (L.tail) {
        const sway = Math.round(headLag * 1.6);
        group([[cx - 8, cy - 4, 1.6, cx - 14 - sway, cy + 1, 1.3, HAIR.black], [cx - 14 - sway, cy + 1, 1.3, cx - 16 - sway * 2, cy + 10, 1, CLOTH.gold]]);
      }
      const big = L.hair === 'afro' ? 3.4 : L.hair === 'curly' ? 2.6 : 0;
      if (big) {                                                   // curls: overlapping tufts around the skull
        const tufts = [];
        for (let k = 0; k < 11; k++) { const a = Math.PI * (.93 + k * .098); tufts.push([cx - 1 + Math.cos(a) * 8.2, cy - 3 + Math.sin(a) * 7.4, big + (k % 2) * .7]); }
        tufts.forEach(t => limb(t[0], t[1], t[2] + 1, t[0], t[1], t[2] + 1, null, INK));
        tufts.forEach(t => limb(t[0], t[1], t[2], t[0], t[1], t[2], hair));
      }
      const inside = (u, v, g) => ((u + .5) / (8.6 + g)) ** 2 + ((v + 2) / (9.2 + g)) ** 2 <= 1 || ((u - 2) / (6.2 + g)) ** 2 + ((v - 4.2) / (6.4 + g)) ** 2 <= 1 || (v >= -1 && v <= 6 && u > -6 - g && u < 7.8 + g);
      for (let v = -13; v <= 13; v++) for (let u = -12; u <= 12; u++) if (inside(u, v, 1.05)) at(u, v, INK);
      const beard = { full: (u, v) => v > 3 && u > -4 && !(v < 6 && u > 1 && u < 8) || (v === 4 && u > 2), chin: (u, v) => v > 7.5 && u > -3, goatee: (u, v) => (v > 7.5 && u > 1) || (v === 4 && u > 2 && u < 8) || ((u === 2 || u === 8) && v > 4) }[L.beard];
      for (let v = -13; v <= 13; v++) for (let u = -12; u <= 12; u++) {
        if (!inside(u, v, 0)) continue;
        const lit = (u + .5) * .055 - (v + 1) * .07;
        let c = skin[lit > .52 ? 0 : lit > -.42 ? 1 : 2];
        if (u < -4 && v > 1) c = skin[2];
        if (v > 9) c = skin[2];
        const line = u > 5 ? -6 : u > 0 ? -5 : u > -3 ? -3 : 3;     // hairline: high on the forehead, down to the nape
        if (v < line || (u < -5 && v < 5)) {
          const n = (u * 7 + v * 13) & 7;
          if (L.hair === 'buzz') c = [0, 1, 2].map(k => Math.round(skin[2][k] * .28 + hair[1][k] * .72 + (n === 0 ? 10 : 0)));
          else if (L.hair === 'cornrow') { const row = ((v + 12) * 2 + (u > 0 ? u >> 1 : 0)) % 5; c = v > -4 ? hair[2] : row < 2 ? hair[3] : hair[row === 2 ? 0 : 1]; }
          else if (L.hair === 'braid') c = hair[(u - v + 40) % 4 === 0 ? 0 : lit > .4 ? 1 : 2];
          else c = hair[lit > .62 && n < 5 ? 0 : lit > .2 || n < 3 ? 1 : 2];
        }
        if (beard && beard(u, v)) c = hair[(u + v) % 3 ? 1 : 2];
        at(u, v, c);
      }
      if (L.hair === 'short' && !L.mongkon) [[-4, -12], [-1, -12], [2, -12], [5, -11], [7, -9]].forEach(([u, v]) => { at(u, v, hair[1]); at(u + 1, v, hair[1]); });
      if (big) for (let u = -5; u <= 7; u++) { at(u, -6 + (u & 1), hair[1]); if (u % 3 === 0) { at(u, -7, hair[0]); at(u + 1, -4, hair[2]); } }
      // Ear, brows, eyes, nose and mouth (three-quarter view).
      at(-4, 0, skin[1]); at(-5, 0, skin[1]); at(-5, 1, skin[1]); at(-4, 1, skin[3]); at(-4, 2, skin[1]); at(-5, 2, skin[2]); at(-6, 0, INK); at(-6, 1, INK); at(-5, 3, INK);
      const brow = hair[L.hairColor ? 2 : 1], eyeY = 0;
      at(1, -3, brow); at(2, -3, brow); at(3, -2, brow); at(4, -2, brow); at(6, -2, brow); at(7, -3, brow);
      if (hurt) { at(1, eyeY, INK); at(2, eyeY, INK); at(3, eyeY, INK); at(6, eyeY, INK); at(7, eyeY, INK); }
      else {
        at(1, eyeY, [250, 246, 238]); at(2, eyeY, [34, 20, 18]); at(3, eyeY, [34, 20, 18]); at(2, eyeY + 1, [34, 20, 18]); at(1, eyeY + 1, [235, 222, 210]); at(3, eyeY + 1, skin[2]);
        at(6, eyeY, [34, 20, 18]); at(7, eyeY, [250, 246, 238]); at(6, eyeY + 1, [34, 20, 18]);
        if (L.lash) { at(0, eyeY - 1, INK); at(1, eyeY - 1, INK); at(2, eyeY - 1, INK); at(3, eyeY - 1, INK); at(6, eyeY - 1, INK); at(7, eyeY - 1, INK); at(8, eyeY - 1, INK); }
      }
      at(5, 1, skin[0]); at(5, 2, skin[0]); at(6, 3, skin[0]); at(5, 4, skin[3]); at(4, 3, skin[2]); at(6, 4, skin[3]);
      if (L.beard === 'moustache') for (let u = 3; u < 8; u++) at(u, 5, hair[1]);
      if (hurt) { rect(cx + 3, cy + 6, 4, 1, [250, 246, 238]); rect(cx + 3, cy + 7, 4, 1, [96, 26, 34]); }
      else if (L.smile) { for (let u = 2; u < 8; u++) at(u, 6, [250, 246, 238]); at(1, 5, skin[3]); for (let u = 3; u < 7; u++) at(u, 7, skin[3]); }
      else { for (let u = 3; u < 7; u++) at(u, 7, skin[3]); at(4, 8, skin[0]); at(5, 8, skin[0]); }
      if (L.mongkon) {
        const m = CLOTH[L.mongkon];
        for (let u = -9; u <= 8; u++) { const y = -7 + Math.round((8 - u) * .16); at(u, y - 1, INK); at(u, y, m[(u + 20) % 4 < 2 ? 0 : 1]); at(u, y + 1, m[(u + 21) % 4 < 2 ? 1 : 2]); at(u, y + 2, INK); }
        [[4, -7], [5, -7], [4, -6], [5, -6], [4, -5]].forEach(([u, v]) => at(u, v, CLOTH.gold[v < -6 ? 0 : 1]));
      }
    }

    let headLag = 0;
    function solve(p, L) {
      const b = L.build || 1, nx = p.hx + p.nx, ny = p.hy + p.ny;
      const ls = [nx + (6 - 7 * Math.max(0, p.tw)) * b, ny + 6], rs = [nx + (-6 + 11 * p.tw) * b, ny + 6.5];
      return { b, nx, ny, ls, rs,
        lh: joint(...ls, p.lhx, p.lhy, 15, 14.5, -1), rh: joint(...rs, p.rhx, p.rhy, 15, 14.5, p.rb),
        lf: joint(p.hx + 2.5, p.hy, p.lfx, p.lfy, 22, 23, 1), rf: joint(p.hx - 2.5, p.hy, p.rfx, p.rfy, 22, 23, 1) };
    }
    function drawLeg(p, k, hipX, ang, L, far) {
      const tone = r => far ? dim(r) : r, skin = tone(SKIN[L.skin]), cloth = tone(CLOTH[L.shorts]), trim = tone(CLOTH[L.trim]), b = L.build || 1;
      const ca = Math.cos(ang), sa = Math.sin(ang), hx = hipX, hy = p.hy;
      const cx = k.mx + (k.x - k.mx) * .35 - (k.y - k.my) * .06, cy = k.my + (k.y - k.my) * .35 + (k.x - k.mx) * .06;
      group([
        [k.x - ca, k.y + 1.5 - sa, 2.8, k.x + ca * 7 - sa * -1, k.y + 2.2 + sa * 7, 1.9, skin],
        [k.mx, k.my, 4.6 * b, cx, cy, 5.3 * b, skin], [cx, cy, 5.3 * b, k.x, k.y, 2.9, skin],
        [hx, hy, 7.4 * b, k.mx, k.my, 5.1 * b, skin]
      ]);
      dot(k.mx + 1, k.my - 1, skin[0]); dot(k.mx + 2, k.my, skin[0]); dot(k.mx, k.my + 3, skin[2]); dot(k.mx + 1, k.my + 3, skin[2]);
      if (L.band) cuff(k.mx + (k.x - k.mx) * .82, k.my + (k.y - k.my) * .82, k.x - k.mx, k.y - k.my, 3.8, 3, tone(CLOTH[L.band]));
      const e = .66, ex = hx + (k.mx - hx) * e, ey = hy + (k.my - hy) * e;
      group([[hx, hy, 7.8 * b, ex, ey, 8.6 * b, cloth]]);
      const tx = (k.mx - hx) / 22, ty = (k.my - hy) / 22;           // trim across the hem, stripe down the side
      for (let s = -8.8 * b; s <= 8.8 * b; s += .5) for (let d = 0; d < 2; d += .5) {
        const bow = Math.sqrt(Math.max(0, 1 - (s / (8.8 * b)) ** 2)) * 5.6;
        dot(ex + tx * (bow + 1 + d) - ty * s, ey + ty * (bow + 1 + d) + tx * s, trim[d < 1 ? 1 : 2]);
      }
      if (!far) for (let d = 2; d < 16; d += .5) for (let s = 0; s < 2.5; s += .5) dot(hx + tx * d + ty * (-1 + s), hy + ty * d - tx * (-1 + s), trim[s < 1 ? 2 : 1]);
    }
    function drawArm(s, k, L, far) {
      const tone = r => far ? dim(r) : r, skin = tone(SKIN[L.skin]), b = L.build || 1, g = tone(CLOTH[L.gloves]);
      const dx = k.x - k.mx, dy = k.y - k.my, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      const bx = s[0] + (k.mx - s[0]) * .55, by = s[1] + (k.my - s[1]) * .55, fx = k.mx + dx * .3, fy = k.my + dy * .3;
      group([[k.mx, k.my, 4.1 * b, fx, fy, 4.7 * b, skin], [fx, fy, 4.7 * b, k.x - ux * 3, k.y - uy * 3, 3.1 * b, skin], [bx, by, 5.2 * b, k.mx, k.my, 3.9 * b, skin], [s[0], s[1], 6.3 * b, bx, by, 5.2 * b, skin]]);
      if (L.top !== 'tee') { dot(bx, by + 2, skin[2]); dot(bx + 1, by + 2, skin[2]); dot(s[0] + 1, s[1] - 3, skin[0]); dot(s[0] + 2, s[1] - 3, skin[0]); }
      if (L.top === 'tee') group([[s[0], s[1], 6.6 * b, s[0] + (k.mx - s[0]) * .5, s[1] + (k.my - s[1]) * .5, 6.1 * b, tone(CLOTH[L.topColor])]]);
      else if (L.band) cuff(s[0] + (k.mx - s[0]) * .5, s[1] + (k.my - s[1]) * .5, k.mx - s[0], k.my - s[1], 5.6 * b, 2, tone(CLOTH[L.band]));
      if (L.wraps) {
        group([[k.x - ux * 6, k.y - uy * 6, 3.4, k.x + ux, k.y + uy, 4.2, g]]);
        dot(k.x + ux * 3, k.y - 2, g[0]); dot(k.x + 1, k.y + 1, g[3]); dot(k.x + 2, k.y + 1, g[3]);
      } else {
        group([[k.x - ux * 6, k.y - uy * 6, 3.6, k.x - ux * 4, k.y - uy * 4, 3.7, tone(CLOTH[L.gloves === 'white' ? 'red' : 'white'])], [k.x - ux * 1.5, k.y - uy * 1.5, 5.6, k.x + ux * 1.5, k.y + uy * 1.5, 6.1, g]]);
        limb(k.x - uy * -1 - 1, k.y + 1, 1.6, k.x + ux * 2 - 1, k.y + uy * 2 + 1.5, 1.7, [g[1], g[2], g[3], g[3]]);   // thumb
        dot(k.x + 2, k.y - 3, far ? g[0] : [255, 255, 255]); dot(k.x + 1, k.y - 4, g[0]); dot(k.x + 3, k.y - 2, g[0]);
      }
    }
    function drawFighter(p, L, effort) {
      const q = solve(p, L), b = q.b, skin = SKIN[L.skin], top = L.top ? CLOTH[L.topColor] : skin, trim = CLOTH[L.trim];
      const raised = p.rfy < 112;
      drawArm(q.ls, q.lh, L, true);
      drawLeg(p, q.lf, p.hx + 2.5, p.la, L, true);
      if (!raised) drawLeg(p, q.rf, p.hx - 2.5, p.ra, L, false);
      const cx = q.nx, cy = q.ny + 9, wx = p.hx, wy = p.hy - 7;
      group([[q.nx, q.ny + 3, 5 * b, q.nx + 1.5, q.ny - 4, 4.1 * b, skin]]);
      group([[cx - 4.2 * b, cy - 1, 7.4 * b, cx + 4.2 * b, cy - 1, 7.4 * b, top], [cx, cy + 1, 9.6 * b, wx, wy, 6.9 * b, top]]);
      const ax = wx - cx, ay = wy - cy, al = Math.hypot(ax, ay) || 1, ux = ax / al, uy = ay / al;
      const on = (s, d, c) => dot(cx + 1.5 + ux * d + uy * s, cy + uy * d - ux * s, c);     // s across, d down the torso
      if (!L.top) {
        for (let s = -6; s <= 6; s++) on(s, 4 - Math.abs(Math.abs(s) - 3) * .5, skin[2]);
        for (let d = -1; d < 4; d++) on(0, d, skin[2]);
        for (let d = 7; d < 16; d++) on(0, d, skin[2]);
        [8, 11, 14].forEach(d => [-3, -2, 2, 3].forEach(s => on(s, d, skin[2])));
        [-3, 3].forEach(s => { on(s, 0, skin[0]); on(s + 1, 0, skin[0]); on(s, 9, skin[0]); on(s, 12, skin[0]); });
      } else {
        for (let d = 6; d < 15; d += 3) { on(-5, d, top[2]); on(-4, d + 1, top[2]); on(5, d + 1, top[2]); }
        limb(q.nx + 1, q.ny + 3, 3, q.nx + 2, q.ny + 3.5, 3, null, skin[2]);
        if (L.top === 'tee') for (let s = -3; s <= 3; s++) on(s, 2, CLOTH.gold[1]);
      }
      // Shorts wrap the hips, then the waistband sits on top.
      const cloth = CLOTH[L.shorts];
      if (!raised) limb(wx - 1, p.hy - 1, 6.6 * b, wx + 1, p.hy - 1, 6.6 * b, cloth);
      const band = () => cuff(wx - ux * 1.5, wy - uy * 1.5 + 1, ux, uy, 7.4 * b, 3.5, trim);
      if (!raised) band();
      else { group([[wx - 1, p.hy - 1, 7 * b, wx + 1, p.hy - 1, 7 * b, cloth]]); band(); drawLeg(p, q.rf, p.hx - 2.5, p.ra, L, false); }
      drawHead(q.nx + 3.5, q.ny - 11, L, effort);
      drawArm(q.rs, q.rh, L, false);
    }

    // ---- Animation state ----
    let look = LOOKS[0], useMascot = false, running = false, raf = 0, last = 0, clock = 0;
    let current = { ...GUARD }, move = null, next = 0, freeze = 0, trauma = 0, combo = 0, comboLeft = 0, label = null, queued = false;
    let life = LIFE, shown = LIFE, round = 1, ko = 0, intro = 0, hype = 0, fighterName = '';
    let sparks = [], trail = [], burst = null;
    const tip = (p, limbName) => { const q = solve(p, look); return { lh: [q.lh.x, q.lh.y, 5], rh: [q.rh.x, q.rh.y, 5], re: [q.rh.mx, q.rh.my, 4], rk: [q.rf.mx, q.rf.my, 5], rf: [q.rf.x + 3, q.rf.y, 4] }[limbName]; };
    function idlePose(t) {
      const beat = Math.sin(t * 5.2), p = { ...GUARD };
      p.hy += beat * 1.2; p.hx += Math.sin(t * 2.6) * 1.5;
      p.lhy += Math.sin(t * 5.2 - .7) * 1.5; p.rhy += Math.sin(t * 5.2 - .9) * 1.4; p.lhx += Math.sin(t * 2.6 + .5) * 1.5;
      return p;
    }
    function impact(s) {
      const [x, y] = s.at;
      freeze = .045 + s.power * .055; trauma = Math.min(1, .3 + s.power * .38);
      bag.speed += s.power * 1.5; bag.flash = .08; bag.squash = 1; bag.at = y - BAG_TOP;
      combo = comboLeft > 0 ? combo + 1 : 1; comboLeft = 1.6;
      burst = { x, y, t: 0, size: 7 + s.power * 9 };
      const n = Math.round(8 + s.power * 12);
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (.55 + Math.random() * .9), v = 40 + Math.random() * 120 * s.power;
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (Math.random() < .5 ? -1 : 1) - 15, life: .25 + Math.random() * .35, max: .6, c: CLOTH.gold });
      }
      life = Math.max(0, life - s.power * 9); hype = Math.min(1, hype + .25 + (combo > 3 ? .3 : 0));
      if (!life) { ko = 2; trauma = 1; freeze = .22; bag.speed += 1.4; burst.size = 34; queued = false; }
      if (sparks.length > 90) sparks.splice(0, sparks.length - 90);
    }
    function dust(x) { for (let i = 0; i < 7; i++) sparks.push({ x: x + i - 3, y: FLOOR - 1, vx: (i - 3) * 9, vy: -8 - Math.random() * 14, life: .3, max: .3, c: ramp('#8d7a6c', '#6b5a50', '#4a3d38', '#33292a') }); }

    function step(real) {
      const dt = ko > 1 ? real * .3 : real;                        // the final blow plays in slow motion
      clock += dt; hype = Math.max(0, hype - real * .5); intro = Math.max(0, intro - real);
      shown += (life - shown) * Math.min(1, real * (shown > life ? 3 : 6));
      if (ko && (ko -= real) <= 0) { ko = 0; life = LIFE; round++; intro = 1.5; combo = 0; }
      trauma = Math.max(0, trauma - dt * 2.4); bag.flash -= dt; bag.squash = Math.max(0, bag.squash - dt * 6);
      if (burst && (burst.t += dt) > .2) burst = null;
      if (label && !move && (label.t += dt) > .35) label = null;
      if ((comboLeft -= dt) <= 0) combo = 0;
      if (freeze > 0) { freeze -= dt; return; }                    // hitstop: the body holds, sparks and shake go on
      const before = current.hx + current.nx;
      if (move) {
        move.t += dt;
        const stage = move.stages[move.i], k = Math.min(1, move.t / stage.time);
        current = mix(move.from, stage.to, stage.ease(k));
        if (stage.trail) { trail.unshift(tip(current, move.strike.limb)); trail.length = Math.min(trail.length, 7); }
        if (k === 1) {
          if (stage.impact) impact(move.strike);
          if (stage.land) dust(current.hx + 6);
          move.from = current; move.t = 0;
          if (++move.i === move.stages.length) move = null;
          else if (queued && move.i > move.hitAt) strike();
        }
      } else current = mix(current, idlePose(clock), 1 - Math.exp(-14 * dt));
      if (!move || !move.stages[move.i].trail) trail.pop();
      headLag += ((current.hx + current.nx - before) / Math.max(dt, .001) * .03 - headLag) * Math.min(1, dt * 12);
      headLag = Math.max(-2.5, Math.min(2.5, headLag));
      bag.speed += (-bag.angle * 34 - bag.speed * 2.6) * dt; bag.angle = Math.max(-.12, Math.min(ko ? .3 : .16, bag.angle + bag.speed * dt * .55));
      sparks = sparks.filter(s => (s.life -= dt) > 0);
      sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 190 * dt; if (s.y > FLOOR) { s.y = FLOOR; s.vy *= -.35; s.vx *= .6; } });
    }
    function drawEffects() {
      if (burst) {
        const k = burst.t / .2, r0 = burst.size * k * .8, r1 = burst.size * (.45 + k * .8);
        for (let i = 0; i < 14; i++) {
          const a = i * Math.PI / 7 + .3, long = i % 2 ? .7 : 1;
          for (let r = r0; r < r1 * long; r += .5) dot(burst.x + Math.cos(a) * r, burst.y + Math.sin(a) * r, k < .35 ? [255, 255, 255] : k < .6 ? [150, 226, 255] : CLOTH.gold[0]);
        }
        if (k < .4) limb(burst.x, burst.y, 4.5, burst.x, burst.y, 4.5, null, [255, 252, 232]);
      }
      sparks.forEach(s => { const c = s.c[Math.min(3, Math.floor((1 - s.life / s.max) * 4))]; dot(s.x, s.y, c); if (s.life > .2) dot(s.x - Math.sign(s.vx), s.y, c); });
    }
    function drawHud() {
      const w = Math.floor((W - 24) / 2), mid = Math.round(W / 2), y = 4;
      const bar = (x, amount, ghost, flip) => {
        rect(x - 2, y - 2, w + 4, 10, INK); rect(x - 1, y - 1, w + 2, 8, CLOTH.white[1]); rect(x, y, w, 6, hex('#7a1420'));
        const paint = (n, c) => { for (let i = 0; i < Math.round(w * n); i++) for (let j = 0; j < 6; j++) dot(flip ? x + i : x + w - 1 - i, y + j, c[j < 1 ? 0 : j < 4 ? 1 : 2]); };
        paint(ghost, CLOTH.red);
        paint(amount, amount < .3 ? ramp('#ffb27a', '#f06a28', '#b8431a', '#702510') : ramp('#fff6a8', '#ffd21f', '#e09a12', '#8a5a10'));
      };
      bar(3, 1, 1, false); bar(W - 3 - w, life / LIFE, shown / LIFE, true);
      rect(mid - 9, 1, 18, 12, INK); text('KO', mid - 5, 4, Math.floor(clock * 3) % 2 && life < 30 ? CLOTH.gold : CLOTH.red);
      const name = useMascot ? 'ELEFANTE' : fighterName;
      text(name, 3, 15, CLOTH.white); text('SACO', W - 3 - width('SACO'), 15, CLOTH.white);
      if (label && !useMascot) text(label.text, Math.round(OX + 48 - width(label.text) / 2), label.t > .2 ? 26 : 28, CLOTH.gold);
      if (combo > 1) { const n = String(Math.min(combo, 99)), hy = useMascot ? 50 : 38; text(n, 4, hy, combo > 6 ? CLOTH.red : CLOTH.gold, 2); text('HITS', 7 + width(n, 2), hy + 7, CLOTH.white); }
      const banner = (str, c, z, at) => {
        for (let j = at - 7; j < at + z * 7 + 7; j++) for (let x = 0; x < W; x++) dot(x, j, INK, j < at - 5 || j > at + z * 7 + 4 ? .45 : .82);
        rect(0, at - 5, W, 1, CLOTH.gold[1]); rect(0, at + z * 7 + 4, W, 1, CLOTH.gold[1]);
        text(str, Math.round(mid - width(str, z) / 2), at, c, z);
      };
      if (ko) { if (ko > 1.9) { for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) px[i + k] += (255 - px[i + k]) * .7; } banner('K.O.', CLOTH.red, 4, 72); }
      else if (intro > .55) banner(`ROUND ${round}`, CLOTH.gold, 2, 80);
      else if (intro > 0) banner('LUTE!', CLOTH.red, 3, 76);
    }
    function draw() {
      if (!backdrop) resize();
      const shake = running ? trauma * trauma * 3.2 : 0;
      const flush = () => { sctx.putImageData(image, 0, 0); out.drawImage(small, 0, 0, W * 2, H * 2); };
      out.imageSmoothingEnabled = false;
      px.set(backdrop); shx = shy = 0; drawCrowd();
      const jx = Math.round(Math.sin(clock * 91) * shake), jy = Math.round(Math.sin(clock * 73 + 1) * shake * .7);
      const scene = () => { shx = jx; shy = jy; ox = OX; oy = SKY; }, screen = () => { shx = shy = ox = oy = 0; };
      scene();
      for (let y = -SKY; y < 8; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) < (Math.floor(y / 2) % 2 ? 1.2 : 2.2)) dot(BAG_X + x, y, CLOTH.white[x > 0 ? 1 : 2]);
      if (useMascot) {
        flush();
        if (mascotSheet) out.drawImage(mascotSheet, mascotFrame() * 256, 0, 256, 282, (OX + jx) * 2, (SKY + jy) * 2, 256, 282);
        px.fill(0); scene();
      } else {
        drawShadows(current); drawBag();
        trail.forEach((t, i) => { const n = trail[i + 1]; if (n) limb(t[0], t[1], Math.max(.8, t[2] - i * .7), n[0], n[1], Math.max(.6, n[2] - (i + 1) * .7), null, i < 1 ? [255, 246, 205] : i < 3 ? CLOTH.gold[0] : CLOTH.gold[1], .85 - i * .1); });
        drawFighter(current, look, !!move && move.i >= move.hitAt);
      }
      drawEffects(); screen(); drawHud(); flush();
    }
    // Left alone, the elephant keeps working the bag with a light jab.
    const mascotFrame = () => move ? (move.i >= move.hitAt ? move.index + 1 : 0) : running && clock % 2.8 > 2.58 ? 1 : 0;

    function tick(now) {
      raf = 0;
      const dt = Math.min(.05, (now - last) / 1000);
      if (dt >= .015) { last = now; step(dt); draw(); }
      if (running) raf = requestAnimationFrame(tick);
    }
    let holdTimer = 0;
    function strike() {
      if (ko) return;
      intro = 0;
      // A click during the wind-up is kept and thrown right after this strike lands.
      if (running && move && move.i < move.hitAt) { queued = true; return; }
      queued = false;
      const index = next, s = STRIKES[index]; next = (next + 1) % STRIKES.length;
      clearTimeout(holdTimer); label = { text: s.name, t: 0 };
      if (!running) {                                              // animations off: show the strike as a still
        still(index); holdTimer = setTimeout(rest, 700); return;
      }
      const shift = bagPoint(...s.at)[0] - s.at[0], hit = { ...s.hit };
      hit.hx += shift * .5; hit[s.limb[0] + (s.limb[1] === 'h' ? 'hx' : 'fx')] += shift;
      const stages = [{ to: s.wind, time: .075 + s.power * .035, ease: ease.out }];
      if (s.via) stages.push({ to: s.via, time: .075, ease: ease.inOut, trail: true });
      stages.push({ to: hit, time: .06, ease: ease.in, trail: true, impact: true });
      const hitAt = stages.length;
      stages.push({ to: mix(hit, GUARD, .1), time: .1, ease: ease.out }, { to: { ...GUARD }, time: .2 + s.power * .07, ease: ease.inOut, land: s.power > 1.2 });
      freeze = 0; trail = [];
      move = { strike: s, index, stages, hitAt, i: 0, t: 0, from: current };
    }
    function rest() { move = null; ko = 0; life = shown = LIFE; hype = 0; queued = false; label = null; combo = 0; burst = null; sparks = []; trail = []; freeze = trauma = 0; bag.angle = bag.speed = bag.flash = bag.squash = 0; current = { ...GUARD }; draw(); }
    function still(index) {
      const s = STRIKES[index];
      rest(); current = { ...s.hit }; label = { text: s.name, t: 0 }; move = { strike: s, index, hitAt: 0, i: 0, stages: [] };
      burst = { x: s.at[0], y: s.at[1], t: .05, size: 7 + s.power * 9 }; draw();
    }
    return {
      strike, still, rest,
      resize() { resize(); draw(); },
      setFighter(i, name = '') { look = LOOKS[i] || LOOKS[0]; fighterName = name.toUpperCase(); next = 0; round = 1; intro = running ? 1.5 : 0; rest(); },
      setMascot(on) { useMascot = on; if (on && !mascot.src) mascot.src = mascotUrl; next = 0; round = 1; intro = running ? 1.5 : 0; rest(); },
      setRunning(on) {
        if (on === running) return;
        running = on;
        if (on) { clearTimeout(holdTimer); if (life === LIFE && round === 1) intro = 1.5; if (!move || !move.stages.length) rest(); last = performance.now(); raf = requestAnimationFrame(tick); }
        else { cancelAnimationFrame(raf); rest(); }
      }
    };
  }
  return { create, strikes: STRIKES.length, fighters: LOOKS.length };
})();
