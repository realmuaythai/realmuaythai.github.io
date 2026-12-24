/* Arcade training scene: one pixel-art fighter works the bag, on black.
   Impact timings (hitstop, squared-trauma shake, springs) follow the numbers published in
   github.com/ch3aly-jpg/juice (MIT). No code was copied. */
window.RealTraining = (() => {
  // Scene units are 2x2 canvas pixels (HUD, sparks); the fighter and the bag use single canvas pixels.
  const BOX = 128, SKY = 26, H = 141 + SKY, FLOOR = 131, BAG_X = 105, BAG_TOP = -7, BAG_END = 121, LIFE = 100;
  const INK = [20, 11, 16];
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const blend = (a, b, t = .5) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const tones = r => { r.hi = blend(r[0], r[1]); r.lo = blend(r[1], r[2]); return r; };
  const ramp = (...c) => tones(c.map(hex));     // light, base, shade, deep (plus two in-between tones)
  const CLOTH = {
    red: ramp('#ff6a5c', '#dc2430', '#9c1428', '#5e0c1e'),
    white: ramp('#ffffff', '#dfe3ea', '#a6adbd', '#6d7488'),
    black: ramp('#5b5f70', '#30323e', '#1f2029', '#14141b'),
    gold: ramp('#fff0a0', '#f2bd3d', '#b87b22', '#754a18')
  };
  // Sprite sheet: 8 poses of CELL_W x CELL_H, feet on the bottom row. `tip` is what touches the bag, `foot`
  // the middle of the standing foot; both in cell pixels.
  const CELL_W = 216, CELL_H = 228, GUARD = 0, CHAMBER = 4, CHAMBER_FOOT = 57;
  const STRIKES = [
    { name: 'JAB!', power: .5, frame: 1, tip: [207, 55] },
    { name: 'DIRETO!', power: .75, frame: 2, tip: [214, 58] },
    { name: 'COTOVELADA!', power: .85, frame: 3, tip: [147, 60] },
    { name: 'JOELHADA!', power: .95, frame: 4, tip: [123, 64] },
    { name: 'TEEP!', power: .9, frame: 5, tip: [211, 66], foot: 47 },
    { name: 'CHUTE ALTO!', power: 1.1, frame: 6, tip: [201, 16], foot: 69 },
    { name: 'VOADORA!', power: 1.4, frame: 7, tip: [134, 84], jump: 34 }
  ];
  const ease = { out: t => 1 - (1 - t) ** 3, in: t => t * t, inOut: t => t * t * (3 - 2 * t) };

  // 5x7 bitmap letters, one number per row.
  const FONT = { F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 14], K: [17, 18, 20, 24, 20, 18, 17], N: [17, 25, 25, 21, 19, 19, 17], S: [15, 16, 16, 14, 1, 1, 30], W: [17, 17, 17, 21, 21, 27, 17], Z: [31, 1, 2, 4, 8, 16, 31], 'Ã': [13, 22, 14, 17, 31, 17, 17], '.': [0, 0, 0, 0, 0, 12, 12], A: [14, 17, 17, 31, 17, 17, 17], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], B: [30, 17, 17, 30, 17, 17, 30], L: [16, 16, 16, 16, 16, 16, 31], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], M: [17, 27, 21, 21, 17, 17, 17], X: [17, 17, 10, 4, 10, 17, 17], '!': [4, 4, 4, 4, 4, 0, 4], 0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 6, 8, 16, 31], 3: [30, 1, 1, 14, 1, 1, 30], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [14, 16, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 1, 14] };

  function create(canvas, sheetUrl) {
    const out = canvas.getContext('2d');
    const small = document.createElement('canvas'), sctx = small.getContext('2d');
    let W, OX, image, px;
    function resize() {
      const w = Math.max(BOX, Math.min(192, Math.floor((canvas.parentElement?.clientWidth || 384) / 2)));
      if (w === W) return;
      W = w; OX = Math.round((W - BOX) / 2) - 2;
      canvas.width = W * 2; canvas.height = H * 2; small.width = W * 2; small.height = H * 2;
      image = sctx.createImageData(W * 2, H * 2); px = image.data;
    }
    const sheet = new Image();
    sheet.onload = () => draw();
    sheet.src = sheetUrl;

    // ---- Pixel primitives ----
    let shx = 0, shy = 0, ox = 0, oy = 0;             // shake, and the origin of whatever is being drawn
    function plot(x, y, c, a) {                       // one canvas pixel
      if (x < 0 || y < 0 || x >= W * 2 || y >= H * 2) return;
      const i = (y * W * 2 + x) * 4;
      if (a >= 1 || px[i + 3] === 0) { px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = a * 255; }
      else for (let k = 0; k < 3; k++) px[i + k] += (c[k] - px[i + k]) * a;
    }
    function dot(x, y, c, a = 1) {                    // one scene unit
      x = (Math.round(x) + ox) * 2 + shx; y = (Math.round(y) + oy) * 2 + shy;
      plot(x, y, c, a); plot(x + 1, y, c, a); plot(x, y + 1, c, a); plot(x + 1, y + 1, c, a);
    }
    const fine = (x, y, c, a = 1) => plot(Math.round((x + ox) * 2) + shx, Math.round((y + oy) * 2) + shy, c, a);
    const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c); };
    const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) dot(cx + x, cy + y, c); };
    const width = (str, z = 1) => (str.length * 6 - 1) * z;
    function text(str, x, y, tones, z = 1) {
      for (const outline of [true, false]) [...str].forEach((ch, n) => (FONT[ch] || []).forEach((row, j) => {
        for (let i = 0; i < 5; i++) if (row >> (4 - i) & 1) {
          const gx = x + (n * 6 + i) * z, gy = y + j * z;
          if (outline) rect(gx - 1, gy - 1, z + 2, z + 2, INK); else rect(gx, gy, z, z, tones[j < 3 ? 0 : j < 6 ? 1 : 2]);
        }
      }));
    }
    // ---- Scene pieces ----
    const bag = { angle: 0, speed: 0, flash: 0, squash: 0 };
    function drawBag() {
      const chain = ramp('#b9bccb', '#7d8094', '#4b4d5e', '#2d2e3a');
      const s = Math.sin(bag.angle), c = Math.cos(bag.angle), R = 12.5;
      const leather = CLOTH.black, red = CLOTH.red, letters = 'REAL';
      for (let y = -SKY; y < BAG_END + 4; y += .5) for (let x = 78; x < BOX + 12; x += .5) {
        const dx = x - BAG_X, dy = y - BAG_TOP;
        let u = dx * c - dy * s; const v = dx * s + dy * c;       // bag space: u across, v along
        if (v < 0) { if (Math.abs(u) < (Math.floor(v / 2) % 2 ? 1.2 : 2.2)) fine(x, y, chain[u > .4 ? 0 : 1]); continue; }
        if (v < 30) {                                             // chain, then four straps opening to the rim
          const spread = v < 14 ? 0 : (v - 14) * .68;
          if (v < 14 ? Math.abs(u) < (Math.floor(v / 2) % 2 ? 1.2 : 2.2) : Math.abs(Math.abs(u) - spread) < 1.1 || Math.abs(u) < .8) fine(x, y, chain[u > .4 ? 0 : v % 4 < 2 ? 1 : 2]);
          if (v < 27.5) continue;
        }
        if (v > 118) continue;
        if (bag.squash > 0 && u < 0) u -= bag.squash * 5 * Math.exp(-((v - bag.at) ** 2) / 90);
        const cap = v < 32 ? Math.sqrt(Math.max(0, 1 - ((32 - v) / 4.5) ** 2)) : v > 114 ? Math.sqrt(Math.max(0, 1 - ((v - 114) / 4) ** 2)) : 1;
        const n = u / (R * cap || 1);
        if (Math.abs(n) > 1.08) continue;
        if (Math.abs(n) > .95 || v < 28.6 || v > 117) { fine(x, y, INK); continue; }
        const tone = n > .72 ? 2 : n > .28 ? 1 : n > -.02 ? 0 : n > -.6 ? 1 : n > -.82 ? 2 : 3;
        const stripe = (v > 36 && v < 43) || (v > 103 && v < 110);
        let col = (stripe ? red : leather)[stripe ? tone : Math.min(3, tone + (tone === 0 ? 1 : 1))];
        if (!stripe && n < -.62 && n > -.8) col = leather[0];     // rim light
        if ((v > 35 && v <= 36) || (v >= 43 && v < 44) || (v > 102 && v <= 103) || (v >= 110 && v < 111)) col = CLOTH.gold[tone];
        const li = Math.floor((v - 51) / 11.5), lj = Math.floor(((v - 51) % 11.5) / 1.3), lu = Math.floor((u + 4.2) / 1.7);
        if (v >= 51 && li < 4 && lj < 7 && lu >= 0 && lu < 5 && FONT[letters[li]][lj] >> (4 - lu) & 1) col = CLOTH.gold[lj < 3 ? 0 : 1];
        if (bag.flash > 0 && Math.hypot(u + 12, v - bag.at) < 13) col = [255, 244, 210];
        fine(x, y, col);
      }
    }
    function drawShadows() {
      const shade = (cx, w) => { for (let y = -3; y <= 3; y += .5) for (let x = -w; x <= w; x += .5) if ((x / w) ** 2 + (y / 3) ** 2 < 1) fine(cx + x, FLOOR + 1 + y, [34, 32, 40]); };
      const mid = pose.frame === GUARD || pose.frame < 4 ? 74 : pose.frame === 5 ? 60 : 66;
      shade((pose.x + mid) / 2 - OX, (pose.frame < 4 ? 40 : 24) - pose.y * .2); shade(BAG_X + Math.sin(bag.angle) * 118, 13);
    }
    // The upper body sinks one or two pixels into the shorts, which reads as breathing.
    function drawSprite(p, alpha, jx, jy) {
      const x = Math.round(p.x) + jx, y = (SKY + FLOOR) * 2 + 4 - CELL_H - Math.round(p.y) + jy, cut = 126, sink = p.sink || 0;
      out.globalAlpha = alpha;
      out.drawImage(sheet, p.frame * CELL_W, cut, CELL_W, CELL_H - cut, x, y + cut, CELL_W, CELL_H - cut);
      out.drawImage(sheet, p.frame * CELL_W, 0, CELL_W, cut, x + (p.lean || 0), y + sink, CELL_W, cut);
      out.globalAlpha = 1;
    }

    // ---- Animation state ----
    let running = false, raf = 0, last = 0, clock = 0;
    let pose = { frame: GUARD, x: 0, y: 0 }, move = null, next = 0, freeze = 0, trauma = 0, combo = 0, comboLeft = 0, label = null, queued = false;
    let life = LIFE, shown = LIFE, round = 1, ko = 0, intro = 0;
    let sparks = [], trail = [], burst = null;
    const edge = () => (OX + BAG_X - 12) * 2 + 5;             // where a strike meets the leather
    const home = () => Math.max(2, edge() - 222);
    function idlePose(t) {
      const beat = Math.sin(t * 5.2);
      return { frame: GUARD, x: home() + Math.round(Math.sin(t * 2.6) * 2), y: 0, sink: beat > .4 ? 2 : beat > -.4 ? 1 : 0 };
    }
    const contact = s => [BAG_X - 11.5, (s.tip[1] - CELL_H + 4 + (s.jump || 0) * -1) / 2 + FLOOR];
    function impact(s) {
      const [x, y] = contact(s);
      freeze = .045 + s.power * .055; trauma = Math.min(1, .3 + s.power * .38);
      bag.speed += s.power * 1.5; bag.flash = .08; bag.squash = 1; bag.at = y - BAG_TOP;
      combo = comboLeft > 0 ? combo + 1 : 1; comboLeft = 1.6;
      burst = { x, y, t: 0, size: 7 + s.power * 9 };
      const n = Math.round(8 + s.power * 12);
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (.55 + Math.random() * .9), v = 40 + Math.random() * 120 * s.power;
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (Math.random() < .5 ? -1 : 1) - 15, life: .25 + Math.random() * .35, max: .6, c: CLOTH.gold });
      }
      life = Math.max(0, life - s.power * 9);
      if (!life) { ko = 2; trauma = 1; freeze = .22; bag.speed += 1.4; burst.size = 34; queued = false; }
      if (sparks.length > 90) sparks.splice(0, sparks.length - 90);
    }
    function dust(x) { x = x / 2 - OX; for (let i = 0; i < 7; i++) sparks.push({ x: x + i - 3, y: FLOOR - 1, vx: (i - 3) * 9, vy: -8 - Math.random() * 14, life: .3, max: .3, c: ramp('#8d7a6c', '#6b5a50', '#4a3d38', '#33292a') }); }

    function step(real) {
      const dt = ko > 1 ? real * .3 : real;                        // the final blow plays in slow motion
      clock += dt; intro = Math.max(0, intro - real);
      shown += (life - shown) * Math.min(1, real * (shown > life ? 3 : 6));
      if (ko && (ko -= real) <= 0) { ko = 0; life = LIFE; round++; intro = 1.5; combo = 0; }
      trauma = Math.max(0, trauma - dt * 2.4); bag.flash -= dt; bag.squash = Math.max(0, bag.squash - dt * 6);
      if (burst && (burst.t += dt) > .2) burst = null;
      if (label && !move && (label.t += dt) > .35) label = null;
      if ((comboLeft -= dt) <= 0) combo = 0;
      if (freeze > 0) { freeze -= dt; return; }                    // hitstop: the body holds, sparks and shake go on
      if (move) {
        move.t += dt;
        const stage = move.stages[move.i], k = Math.min(1, move.t / stage.time), e = stage.ease(k);
        pose = { frame: stage.frame, x: move.from.x + (stage.x - move.from.x) * e, y: move.from.y + ((stage.y || 0) - move.from.y) * e, lean: stage.lean, sink: stage.sink };
        if (stage.trail) { trail.unshift({ ...pose }); trail.length = Math.min(trail.length, 4); }
        if (k === 1) {
          if (stage.impact) impact(move.strike);
          if (stage.land) dust(pose.x + 74);
          move.from = pose; move.t = 0;
          if (++move.i === move.stages.length) move = null;
          else if (queued && move.i > move.hitAt) strike();
        }
      } else pose = idlePose(clock);
      if (!move || !move.stages[move.i].trail) trail.pop();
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
        if (k < .4) disc(burst.x, burst.y, 4, [255, 252, 232]);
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
      if (combo < 2) text('REAL', 3, 15, CLOTH.white); text('SACO', W - 3 - width('SACO'), 15, CLOTH.white);
      if (label) text(label.text, Math.round(OX + 40 - width(label.text) / 2), label.t > .2 ? 32 : 34, CLOTH.gold);
      if (combo > 1) { const n = String(Math.min(combo, 99)), hy = 15; text(n, 4, hy, combo > 6 ? CLOTH.red : CLOTH.gold, 2); text('HITS', 7 + width(n, 2), hy + 7, CLOTH.white); }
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
      if (!px) return;
      const shake = running ? trauma * trauma * 6 : 0;
      const jx = Math.round(Math.sin(clock * 91) * shake), jy = Math.round(Math.sin(clock * 73 + 1) * shake * .7);
      const scene = () => { px.fill(0); shx = jx; shy = jy; ox = OX; oy = SKY; };
      const flush = () => { sctx.putImageData(image, 0, 0); out.drawImage(small, 0, 0); };
      out.imageSmoothingEnabled = false; out.fillStyle = '#000'; out.fillRect(0, 0, W * 2, H * 2);
      scene(); drawShadows(); drawBag(); flush();
      if (sheet.complete && sheet.naturalWidth) {
        for (let i = trail.length - 1; i > 0; i--) drawSprite(trail[i], .34 - i * .07, jx, jy);
        drawSprite(pose, 1, jx, jy);
      }
      scene(); drawEffects(); shx = shy = ox = oy = 0; drawHud(); flush();
    }

    function tick(now) {
      raf = 0;
      const dt = Math.min(.05, (now - last) / 1000);
      if (dt >= .015) { last = now; step(dt); draw(); }
      if (running) raf = requestAnimationFrame(tick);
    }
    let holdTimer = 0;
    const hitX = s => edge() - s.tip[0];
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
      const from = move ? pose : { frame: GUARD, x: home(), y: 0 }, reach = hitX(s), kick = s.foot !== undefined, far = reach - home() > 40;
      const stages = [{ frame: GUARD, x: home() - (far ? 4 : 8), sink: 3, lean: -2, time: .07 + s.power * .035, ease: ease.out }];
      const chamber = { frame: CHAMBER, x: reach + (s.foot || 0) - CHAMBER_FOOT, y: 0 };
      if (kick) stages.push({ ...chamber, x: chamber.x - 6, time: .085, ease: ease.out, trail: true });
      else if (s.jump) stages.push({ frame: GUARD, x: home() + 22, sink: 4, time: .07, ease: ease.in, trail: true }, { frame: s.frame, x: reach - 34, y: s.jump + 10, time: .11, ease: ease.out, trail: true });
      else if (far) stages.push({ frame: GUARD, x: reach - 34, y: 3, time: .08, ease: ease.in, trail: true });
      stages.push({ frame: s.frame, x: reach, y: s.jump || 0, time: kick ? .04 : .05, ease: ease.in, trail: true, impact: true });
      const hitAt = stages.length;
      stages.push({ frame: s.frame, x: reach - 3, y: (s.jump || 0) * .8, time: .1 + s.power * .03, ease: ease.out });
      if (kick) stages.push({ ...chamber, x: chamber.x - 8, time: .09, ease: ease.inOut });
      if (s.jump) stages.push({ frame: s.frame, x: reach - 30, y: 0, time: .1, ease: ease.in, land: true }, { frame: GUARD, x: home() + 14, sink: 4, time: .08, ease: ease.out });
      stages.push({ frame: GUARD, x: home(), sink: 1, time: far ? .16 : .1, ease: ease.inOut });
      freeze = 0; trail = [];
      move = { strike: s, index, stages, hitAt, i: 0, t: 0, from };
    }
    function rest() { move = null; ko = 0; life = shown = LIFE; queued = false; label = null; combo = 0; burst = null; sparks = []; trail = []; freeze = trauma = 0; bag.angle = bag.speed = bag.flash = bag.squash = 0; pose = { frame: GUARD, x: home(), y: 0 }; draw(); }
    function still(index) {
      const s = STRIKES[index];
      rest(); pose = { frame: s.frame, x: hitX(s), y: s.jump || 0 }; label = { text: s.name, t: 0 }; move = { strike: s, index, hitAt: 0, i: 0, stages: [] };
      burst = { x: contact(s)[0], y: contact(s)[1], t: .05, size: 7 + s.power * 9 }; draw();
    }
    resize(); rest();
    return {
      strike, still, rest,
      resize() { resize(); if (!move) pose = { frame: GUARD, x: home(), y: 0 }; draw(); },
      setRunning(on) {
        if (on === running) return;
        running = on;
        if (on) { clearTimeout(holdTimer); if (life === LIFE && round === 1) intro = 1.5; if (!move || !move.stages.length) rest(); last = performance.now(); raf = requestAnimationFrame(tick); }
        else { cancelAnimationFrame(raf); rest(); }
      }
    };
  }
  return { create, strikes: STRIKES.length };
})();
