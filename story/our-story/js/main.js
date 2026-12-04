/* Ayaan & Aisha — the story.
   One continuous timeline scrubbed by the scroll position, like a video: scroll slowly and it plays slowly,
   fling it and it plays fast, scroll back and it rewinds. Positions are in "screens" (1 = one screen of scrolling).
   The paintings are 1536 × 2752 (shipped at 1080 × 1935); positions inside a painting are fractions of its frame.

    0.0  the lane in golden light · names          5.3  her room · the envelope opens · the card
    0.4  golden → sunset → dusk → night            6.7  the card is inked; its picture opens onto a river
    2.2  Aisha steps out onto her balcony          7.5  we fly into the picture → the river · the boat glides
    3.2  the families, written on clouds (a pause)  10.8 the ghat at night · their boat comes in, they arrive
    3.2  one push in: lane → her balcony → her      12.9 the pavilion · they walk to the swing, stand, then sit
    5.5  through the doorway behind her            16.2  the page turns to the celebrations, the last section
   These are story times. The families' clouds are a pause of BLN screens inserted at BL0: the scroll keeps going while
   the story holds still, so on the scroll track everything after 3.2 sits BLN screens later.
   (room, card, river start 0.7 later than listed)
   It starts by itself as soon as the first picture is ready; touching hands control to the guest and it resumes 1.5 s after
   they let go. Phones only allow sound after a tap, so the music starts on the guest's first tap ("Tap for sound"). */
(() => {
'use strict';
const el = id => document.getElementById(id);
const SETTLE = location.hash.startsWith('#settle');
const OG = /og/.test(location.hash); if (OG) document.documentElement.classList.add('og');
const FORCE = (location.hash.match(/dp=([\d.]+)/) || [])[1];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const rand = (a, b) => a + Math.random() * (b - a);
const IW = 1536, IH = 2752, BL0 = 3.2, BLN = 3.0, END = 17.4 + BLN;
// a refresh always starts the story from the beginning (browsers otherwise restore the old scroll position)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0); addEventListener('pageshow', () => scrollTo(0, 0));

/* ---------- music: an instrumental file in audio/theme.mp3 if present, else a soft santoor-like tune ---------- */
const SC = [62, 64, 66, 68, 69, 71, 73, 74, 76, 78, 81, 83];
const MEL = { 0: 9, 2: 8, 3: 7, 4: 8, 6: 6, 8: 7, 12: 5, 16: 4, 18: 5, 19: 6, 20: 7, 22: 6, 24: 5, 28: 4, 32: 9, 34: 10, 36: 9, 38: 8, 40: 7, 42: 8, 44: 6, 48: 5, 50: 4, 51: 3, 52: 4, 54: 2, 56: 0 };
const music = withTrack('audio/kesariya.mp3', createMusic({ spb: .27, reverb: .6, volume: .56, fadeIn: 3, play(step, t, tone, noise, pluck) {
  if (step % 4 === 0) pluck([57, 62, 62, 50][(step >> 2) % 4], t, { vol: .07, buzz: .5, bright: .4, dur: 2.6 });
  const k = step % 6;
  if (k === 0) tone(45, t, { dur: .5, vol: .1, slide: 4 });
  if (k === 3) tone(50, t, { dur: .4, vol: .06, slide: 3 });
  const m = MEL[step % 64];
  if (m != null) { pluck(SC[m], t, { vol: .11, bright: .85, dur: 1.6 }); pluck(SC[m], t + .07, { vol: .05, bright: .8, dur: 1.2 }); }
  if (step % 16 === 0) tone(SC[[0, 4, 5, 2][(step >> 4) % 4]] - 12, t, { type: 'triangle', dur: 4, vol: .014, attack: 1, sustain: true, cutoff: 800 });
}}));
const musicBtn = el('music');
let userPaused = false;
const musicUI = () => {
  const ask = !music.playing && music.blocked && !userPaused;
  musicBtn.textContent = music.playing ? 'Pause music' : ask ? '♪  Tap for sound' : 'Play music';
  musicBtn.classList.toggle('ask', ask);
};
music.onchange = musicUI;
musicBtn.addEventListener('click', () => { music.toggle(); userPaused = !music.playing; musicUI(); });
// the first tap anywhere (a tap, not a scroll: that is what phones count) turns the music on
const unlock = e => { if (opened && !music.playing && !userPaused && !(e.target.closest && e.target.closest('#music'))) { music.start(); musicUI(); } };
addEventListener('touchend', unlock, { passive: true }); addEventListener('click', unlock); addEventListener('keydown', unlock);
const rustle = () => music.sfx((t, tone, noise) => { for (let i = 0; i < 12; i++) noise(t + i * .045, { dur: .12, vol: .02, freq: 2400 + i * 180, type: 'bandpass', q: 1 }); });

/* "Save the date": iPhones and iPads get a calendar file (opens Apple's "Add to Calendar"); everyone else, and iPhones
   inside the Instagram / Facebook browsers (which can't open calendar files), keep the Google Calendar link */
(() => {
  const ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios || /FBAN|FBAV|Instagram|Line\//.test(ua)) return;
  document.querySelectorAll('a[data-ics]').forEach(a => { a.href = a.dataset.ics; a.removeAttribute('target'); });
})();

/* ---------- loading: the first scene up front, the rest in story order ---------- */
const lazy = [...document.querySelectorAll('img[data-src]')], lazyUrls = new Set(lazy.map(i => i.dataset.src));
const arrived = new Set();                          // pictures that have finished downloading (or failed: nothing to wait for)
const load = img => new Promise(r => {
  const url = img.dataset.src, done = () => { arrived.add(url); if (img.decode) img.decode().catch(() => {}); r(); };
  img.onload = img.onerror = done; setTimeout(r, 3000); img.src = url; img.removeAttribute('data-src');
});
/* the moment each picture first appears; the autoplay waits just before it until the picture has arrived (at most 8 s),
   so a slow connection never shows a blank or half-drawn scene */
const NEED = [[.35, 'a2'], [3.2, 'clouds'], [.95, 'a3'], [1.55, 'a4'], [2.2, 'a5'], [3.93, 'a5b'], [4.7, 'a6'], [6.0, 'b1'], [6.6, 'b2'], [7.0, 'b3'],
  [7.65, 'c1'], [7.65, 'boat'], [10.8, 'd1'], [11.6, 'd2'], [12.9, 'g1'], [12.9, 'couple'], [14.95, 'g1b'], [15.45, 'g2'],
  [16.2, 'cover'], [16.2, 'garland']].map(([at, n]) => ({ at: at <= BL0 ? at : at + BLN, url: `img/${n}.webp`, since: 0 })).filter(n => lazyUrls.has(n.url));
(async () => { for (let i = 0; i < lazy.length; i += 2) await Promise.all(lazy.slice(i, i + 2).map(load)); })();

/* ---------- the scroll track ---------- */
const track = el('track');
const sizeTrack = () => { track.style.height = (END + 1) * innerHeight + 'px'; };
let opened = false;
const target = () => FORCE != null ? +FORCE : opened ? clamp(scrollY / innerHeight, 0, END) : 0;
const scrollToT = u => scrollTo({ top: u * innerHeight, behavior: reduce ? 'auto' : 'smooth' });
document.querySelectorAll('[data-to]').forEach(b => b.addEventListener('click', () => scrollToT(+b.dataset.to)));
/* ---------- auto-play: the story plays itself like a video ----------
   It starts after "Open the invitation". Touching, scrolling or a key press hands control to the guest at once
   (they can scrub back and forth); 1.5 s after they let go it carries on from wherever they are. It stops at the end. */
let autoOn = true, autoPos = 0, held = false, lastTouch = -1e9;
const PACE = u => u < .3 ? .25 : u > BL0 && u < BL0 + BLN ? .2 : (u > 7.2 + BLN && u < 8.2 + BLN) ? .22 : u > 16.1 + BLN ? .4 : .33;   // screens per second (scroll positions), slower where words appear
const grab = () => { held = true; lastTouch = performance.now(); };
const letGo = () => { held = false; lastTouch = performance.now(); };
addEventListener('touchstart', e => { if (!e.target.closest('a, button')) grab(); }, { passive: true });
addEventListener('touchend', letGo, { passive: true }); addEventListener('touchcancel', letGo, { passive: true });
addEventListener('wheel', () => { lastTouch = performance.now(); }, { passive: true });
addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) lastTouch = performance.now(); });
const setAuto = on => { autoOn = on; if (on) lastTouch = -1e9; };
let autoLast = 0;
function autoStep(now) {
  const dt = Math.min((now - autoLast) / 1000, .25); autoLast = now;    // real elapsed time, so slow phones still play at the right pace
  if (!opened || !autoOn || FORCE != null) return false;
  if (held || now - lastTouch < 1500 || now - openedAt < 1400) { autoPos = scrollY / innerHeight; return false; }
  if (autoPos >= END - .002) { setAuto(false); return false; }
  const cur = Math.max(autoPos, scrollY / innerHeight - .02);
  let stop = END;
  for (const n of NEED) if (!arrived.has(n.url) && n.at - .12 > cur - .3) {   // pictures the guest already scrolled past are not waited for
    if (n.at - .12 > cur + 1.5) break;                              // far ahead: not worth waiting for yet
    if (cur >= n.at - .12) { n.since = n.since || now; if (now - n.since > 8000) { arrived.add(n.url); continue; } }
    stop = n.at - .12; break;
  }
  if (cur >= stop) { autoPos = cur; return false; }                // hold here until the next picture has arrived
  autoPos = Math.min(stop, cur + PACE(cur) * dt);
  scrollTo(0, autoPos * innerHeight);
  return true;
}
let openedAt = 0;
const openNow = () => {
  if (opened || OG) return; opened = true;
  document.body.classList.remove('locked'); music.start(); musicBtn.hidden = false; musicUI(); openedAt = performance.now(); setAuto(autoOn);
};
// watch again: back to the start in one cut (no fast rewind through every scene) and play from the top
el('again').addEventListener('click', () => {
  scrollTo(0, 0); dp = 0; autoPos = 0; rustled = false; openedAt = performance.now() - 600; setAuto(true);
});
if (SETTLE) { document.body.classList.add('settle'); addEventListener('error', e => { const d = document.createElement('pre'); d.style.cssText = 'position:fixed;z-index:99;top:40%;left:0;right:0;background:#fff;color:red;white-space:pre-wrap;font:12px monospace'; d.textContent = e.message + ' @' + e.lineno; document.body.appendChild(d); }); }
if (SETTLE && FORCE != null) { opened = true; document.body.classList.remove('locked'); }   // test hook: jump straight to a moment
const first = document.querySelector('#s-lane img');
Promise.race([first.decode ? first.decode().catch(() => {}) : 0, new Promise(r => setTimeout(r, SETTLE ? 0 : 4000))])
  .then(openNow);                                   // no button: the story starts as soon as its first picture is ready

/* ---------- 2D projective helpers (homographies) for the card in perspective ---------- */
const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
function inv(m) {
  const [a, b, c] = m[0], [d, e, f] = m[1], [g, h, i] = m[2];
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
}
function sq2q(q) {   // unit square → quad [tl, tr, br, bl]
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  return [[x1 - x0 + g * x1, x3 - x0 + h * x3, x0], [y1 - y0 + g * y1, y3 - y0 + h * y3, y0], [g, h, 1]];
}
const rect2sq = (x, y, w, h) => [[1 / w, 0, -x / w], [0, 1 / h, -y / h], [0, 0, 1]];
const ap = (M, [x, y]) => { const w = M[2][0] * x + M[2][1] * y + M[2][2]; return [(M[0][0] * x + M[0][1] * y + M[0][2]) / w, (M[1][0] * x + M[1][1] * y + M[1][2]) / w]; };
const css3 = M => { const n = M[2][2]; return `matrix3d(${M[0][0] / n},${M[1][0] / n},0,${M[2][0] / n},${M[0][1] / n},${M[1][1] / n},0,${M[2][1] / n},0,0,1,0,${M[0][2] / n},${M[1][2] / n},0,1)`; };
const lerpQ = (A, B, t) => A.map((p, i) => [lerp(p[0], B[i][0], t), lerp(p[1], B[i][1], t)]);
const cover = M => {                       // never let a painting's edge come inside the screen
  const k = M[0][0], e = M[0][2], f = M[1][2];
  M[0][2] = clamp(e, Wd - k * (OX + IW * S), -k * OX); M[1][2] = clamp(f, Hd - k * (OY + IH * S), -k * OY); return M; };
const push = (s, from, to) => [[s, 0, to[0] - s * from[0]], [0, s, to[1] - s * from[1]], [0, 0, 1]];   // scale by s, moving point `from` to `to`
const scaleAt = (s, x, y) => [[s, 0, x * (1 - s)], [0, s, y * (1 - s)], [0, 0, 1]];

/* ---------- geometry ---------- */
let Wd, Hd, S, OX, OY;
const PX = f => OX + f * IW * S, PY = f => OY + f * IH * S, P = ([x, y]) => [PX(x), PY(y)];
const CARDQ = [[.622, .334], [.815, .367], [.723, .518], [.525, .481]];   // the blank card in her hand (B3)
const PIC = [[40 / 600, 330 / 800], [560 / 600, 330 / 800], [560 / 600, 752 / 800], [40 / 600, 752 / 800]];
const THUMB = [[.6800, .5300], [.6809, .5140], [.6872, .5020], [.6926, .4920], [.6980, .4830], [.7034, .4780], [.7097, .4740], [.7160, .4736], [.7218, .4758], [.7247, .4800], [.7250, .4850], [.7232, .4920], [.7200, .4980], [.7151, .5060], [.7124, .5140], [.7124, .5300]];
// the middle of the winding river in C1 (painting y → x), so the boat keeps to the water and turns with the bends
const RIV = [[-.3, .53], [0, .53], [.1, .55], [.2, .47], [.3, .39], [.4, .38], [.5, .47], [.6, .54], [.7, .51], [.8, .51], [.9, .52], [1.0, .51], [1.3, .51], [1.6, .51]];
const rivX = y => { let i = 1; while (i < RIV.length - 3 && RIV[i + 1][0] < y) i++;   // i + 2 must stay inside the list
  const [p0, p1, p2, p3] = [RIV[i - 1], RIV[i], RIV[i + 1], RIV[i + 2]], u = clamp((y - p1[0]) / (p2[0] - p1[0]), 0, 1);   // Catmull-Rom
  return .5 * (2 * p1[1] + (p2[1] - p0[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u * u + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * u * u * u); };
const boat = el('boat'), walkers = el('walkers');
const fx = el('fx'), g = fx.getContext('2d'), FXR = Math.min(devicePixelRatio || 1, 1.5);
const thumb = el('s-thumb'), stage = el('stage');
function layout() {
  Wd = stage.clientWidth || innerWidth; Hd = innerHeight; S = Math.max(Wd / IW, Hd / IH); OX = (Wd - IW * S) / 2; OY = (Hd - IH * S) / 2;
  fx.width = Math.round(Wd * FXR); fx.height = Math.round(Hd * FXR); sizeTrack();
  // the lane and her close-up carry the whole painting (not just the on-screen crop), so pans and zooms never run out of picture
  document.querySelectorAll('#s-lane img, #s-a5b img, #s-a6 img').forEach(i => Object.assign(i.style, { left: OX + 'px', top: OY + 'px', width: IW * S + 'px', height: IH * S + 'px' }));
  thumb.style.clipPath = `polygon(${THUMB.map(p => P(p).map(v => v.toFixed(1) + 'px').join(' ')).join(',')})`;
}
layout(); addEventListener('resize', layout);
function sprite(img, fxp, fyp, hf, rot = 0) {
  if (!img.naturalWidth) return;
  const h = hf * IH * S, w = h * img.naturalWidth / img.naturalHeight;
  img.style.width = w + 'px'; img.style.height = h + 'px';
  img.style.transformOrigin = `${w / 2}px ${h / 2}px`;
  img.style.transform = `translate(${PX(fxp) - w / 2}px, ${PY(fyp) - h / 2}px) rotate(${rot}deg)`;
}

/* ---------- light effects ---------- */
const mk = (n, f) => Array.from({ length: n }, f);
const STARS = mk(40, () => ({ x: rand(.3, .75), y: rand(.02, .3), r: rand(.6, 1.5), ph: rand(0, 6.3), sp: rand(1, 2.5) }));
const FIRE = mk(22, () => ({ x: rand(.05, .95), y: rand(.35, .95), ph: rand(0, 6.3), sp: rand(.2, .5), r: rand(1.5, 3) }));
const GLIT = mk(60, () => ({ x: .5 + (Math.random() - .5) * rand(.12, .5), y: rand(0, 1), ph: rand(0, 6.3), sp: rand(1.5, 3.5), s: rand(3, 7) }));
const DUST = mk(30, () => ({ x: rand(.2, .9), y: rand(0, .6), ph: rand(0, 6.3), vy: rand(.004, .012), r: rand(.8, 1.8) }));
const PET = mk(24, () => ({ x: rand(0, 1), y: rand(-1, 1), vy: rand(.035, .07), sw: rand(.01, .03), ph: rand(0, 6.3), rot: rand(0, 6.3), vr: rand(-1.5, 1.5), s: rand(5, 9), c: ['#f2d3cf', '#e7b3b6', '#fff3e6', '#e8c99c'][Math.floor(rand(0, 4))] }));
const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,228,150,1)'); gr.addColorStop(1, 'rgba(255,190,80,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return c; })();
let fxDirty = true;
function drawFx(t, dt, w) {
  const any = w.stars > .01 || w.fire > .01 || w.glit > .01 || w.dust > .01 || w.pet > .01;
  if (!any && !fxDirty) return;                     // nothing to draw and already clear: skip the canvas work
  fxDirty = any;
  g.setTransform(FXR, 0, 0, FXR, 0, 0); g.clearRect(0, 0, Wd, Hd);
  if (w.stars > .01) { const M = w.laneM; g.fillStyle = '#fffbe8';
    STARS.forEach(s => { g.globalAlpha = w.stars * (.35 + .65 * Math.max(0, Math.sin(t * s.sp + s.ph)));
      const [x, y] = ap(M, P([s.x, s.y])); g.beginPath(); g.arc(x, y, s.r, 0, 6.283); g.fill(); }); }
  if (w.fire > .01) {
    FIRE.forEach(f => { f.y -= f.sp * dt * .02; if (f.y < .3) f.y = .98;
      const x = (f.x + Math.sin(t * .6 + f.ph) * .02) * Wd, y = f.y * Hd + w.fireY, r = f.r * 5;
      g.globalAlpha = w.fire * (.4 + .6 * Math.max(0, Math.sin(t * 1.7 + f.ph))); g.drawImage(glow, x - r, y - r, r * 2, r * 2); }); }
  if (w.glit > .01) { g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 1;
    GLIT.forEach(p => { p.y += dt * (.015 + Math.min(w.flow, 1) * .08); if (p.y > 1.02) p.y = -.02;
      const a = w.glit * Math.pow(Math.max(0, Math.sin(t * p.sp + p.ph)), 3); if (a < .02) return;
      const x = p.x * Wd, y = p.y * Hd, s = p.s * (.5 + a);
      g.globalAlpha = a; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s); g.stroke(); }); }
  if (w.dust > .01) { g.fillStyle = '#ffe9bf';
    DUST.forEach(d => { d.y -= d.vy * dt; if (d.y < -.02) d.y = .62;
      g.globalAlpha = w.dust * (.3 + .5 * Math.max(0, Math.sin(t + d.ph)));
      g.beginPath(); g.arc((d.x + Math.sin(t * .3 + d.ph) * .02) * Wd, d.y * Hd, d.r, 0, 6.283); g.fill(); }); }
  if (w.pet > .01) {
    PET.forEach(p => { p.y += p.vy * dt; p.rot += p.vr * dt; if (p.y > 1.05) { p.y = -.05; p.x = rand(0, 1); }
      g.globalAlpha = Math.min(1, w.pet) * .9; g.fillStyle = p.c; g.save();
      g.translate((p.x + Math.sin(t * .9 + p.ph) * p.sw) * Wd, p.y * Hd); g.rotate(p.rot); g.scale(1, .55 + .45 * Math.sin(t * 2 + p.ph));
      g.beginPath(); g.ellipse(0, 0, p.s, p.s * .62, 0, 0, 6.283); g.fill(); g.restore(); }); }
  g.globalAlpha = 1;
}

/* ---------- per-frame composition ---------- */
const sc = {}; ['lane', 'clouds', 'a5b', 'a6', 'room', 'river', 'thumb', 'ghat', 'pav', 'events'].forEach(k => sc[k] = el('s-' + k));
const kbOf = s => s.querySelector('.kb');
const breathe = (s, t, i) => { const k = kbOf(s); if (k && !reduce) k.style.transform = `scale(${(1.025 + .015 * Math.sin(t * .11 + i * 1.7)).toFixed(4)}) translate(${(Math.sin(t * .07 + i) * .4).toFixed(2)}%, ${(Math.cos(t * .09 + i) * .3).toFixed(2)}%)`; };
const show = (e, op, tf = '') => { const on = op > .001; e.style.display = on ? 'block' : 'none'; if (!on) return; e.style.opacity = op; e.style.transform = tf; };
const copy = (e, op, ty = 0) => { e.style.opacity = op; e.style.visibility = op > .01 ? 'visible' : 'hidden'; e.style.transform = `translate(-50%, ${ty}px)`; };
const fade = (id, op) => { el(id).style.opacity = op; };
const gate = el('gate'), keep = el('keep'), card = el('cardFace'), evs = [...document.querySelectorAll('.ev')];
let dp = 0, last = performance.now(), lastMove = performance.now(), rustled = false;
const M2css = M => `matrix(${M[0][0]},${M[1][0]},${M[0][1]},${M[1][1]},${M[0][2]},${M[1][2]})`;

function frame() {
  const now = performance.now(), dt = clamp((now - last) / 1000, 0, .05), t = now / 1000; last = now;
  autoStep(now);
  const tg = target(), prev = dp;
  dp = SETTLE || reduce ? tg : dp + (tg - dp) * (1 - Math.exp(-dt * 9));     // light smoothing; still follows your finger
  if (Math.abs(tg - dp) < .0005) dp = tg;
  if (Math.abs(dp - prev) > .0004) lastMove = now;
  gate.classList.toggle('gone', opened);

  /* story time: holds still at BL0 while the families' clouds play, then runs on BLN screens behind the scroll */
  const u = dp - BL0, sd = u < 0 ? dp : u < BLN ? BL0 : dp - BLN;

  /* ── the lane: golden → sunset → dusk → night; Aisha comes out ── */
  fade('a2', ss(.35, .95, sd)); fade('a3', ss(.95, 1.55, sd)); fade('a4', ss(1.55, 2.15, sd)); fade('a5', ss(2.2, 2.75, sd));
  const night = ss(1.5, 2.2, sd);
  /* ── one continuous camera push toward her: wide lane (A5) → her balcony (A5b) → her close-up (A6) ──
     each painting is scaled about a landmark and slid so that landmark lands where the next painting has it */
  const e1 = eio(ss(3.2, 4.1, sd)), e2 = eio(ss(4.1, 4.95, sd));
  const a = P([.827, .349]), b = P([.624, .446]), c = P([.473, .41]);           // her face in A5, A5b, A6
  const pan = OX * ss(2.0, 2.9, sd);                              // narrow phones: drift right so her balcony is in frame
  const laneM = cover(push(lerp(1 + .05 * ss(.2, 3.2, sd), 1.86, e1), a, [lerp(a[0] + pan, b[0], e1), lerp(a[1], b[1], e1)]));
  show(sc.lane, 1 - ss(4.09, 4.11, sd), M2css(laneM));             // stays solid under the next painting as it fades in on top
  const bM = cover(push(lerp(1, 2.32, e2), b, [lerp(b[0], c[0], e2), lerp(b[1], c[1], e2)]));
  show(sc.a5b, ss(3.93, 4.1, sd) * (1 - ss(4.94, 4.96, sd)), M2css(bM));
  copy(el('c-names'), opened ? 1 - ss(.35, .75, sd) : 0);
  /* ── the families: clouds roll in over the night lane, the blessings are written on them, then we fly through ── */
  // after she has come out onto her balcony; u runs 0 → BLN through the pause. The lines arrive one after another, are
  // left up to be read, then the clouds part onto her again
  const cIn = ss(0, .4, u), cOut = ss(2.6, 3.0, u), cloudOp = cIn * (1 - cOut);
  show(sc.clouds, cloudOp, `scale(${(1.12 - .12 * cIn + .5 * cOut * cOut).toFixed(4)})`);
  const fam = el('c-family'), fOut = ss(2.35, 2.65, u);
  copy(fam, u > 0 && fOut < 1 ? 1 - fOut : 0, -fOut * 30);
  [...fam.children].forEach((e, i) => { const k = ss(.25 + i * .2, .55 + i * .2, u); e.style.opacity = k; e.style.transform = `translateY(${((1 - k) * 14).toFixed(1)}px)`; });

  /* ── her close-up, then through the lamp-lit doorway behind her ── */
  const dive = eio(ss(5.5, 6.3, sd));
  const a6M = cover(scaleAt(1 + .04 * (1 - ss(4.95, 5.5, sd)) + 2.2 * dive * dive, PX(.66), PY(.2)));
  show(sc.a6, ss(4.7, 4.95, sd) * (1 - ss(6.29, 6.31, sd)), M2css(a6M));

  /* ── her room: the envelope opens, the card is inked, its picture opens, we fly in ── */
  fade('b2', ss(6.6, 7.0, sd)); fade('b3', ss(7.0, 7.4, sd));
  if (sd > 6.7 && sd < 7.3 && !rustled && opened) { rustled = true; rustle(); } if (sd < 6.5) rustled = false;
  const zoom = eio(ss(8.2, 9.2, sd));
  const cq = CARDQ.map(P), Hc = sq2q(cq);
  const picQ = PIC.map(p => ap(Hc, p));
  const scr = [[0, 0], [Wd, 0], [Wd, Hd], [0, Hd]];
  const Qz = lerpQ(picQ, scr, zoom);
  const Hz = mul(sq2q(Qz), inv(sq2q(picQ)));                     // the whole room travels with the picture
  const HR = mul(Hz, scaleAt(1 + .12 * (1 - eio(ss(6.0, 6.7, sd))), PX(.7), PY(.5)));
  const roomOp = ss(6.0, 6.3, sd) * (1 - ss(9.15, 9.25, sd));
  show(sc.room, roomOp, css3(HR));
  const cardOp = ss(7.3, 7.45, sd) * (1 - ss(9.15, 9.25, sd));
  card.style.display = cardOp > .001 ? 'block' : 'none';
  if (cardOp > .001) {
    card.style.opacity = cardOp;
    card.style.setProperty('--inkA', ss(7.4, 7.75, sd).toFixed(3));
    card.style.transform = css3(mul(sq2q(cq.map(p => ap(HR, p))), rect2sq(0, 0, 600, 800)));
  }
  show(sc.thumb, cardOp, css3(HR));
  const rv = ss(7.7, 8.1, sd); card.style.setProperty('--picA', (1 - rv).toFixed(3));

  /* ── the river lives inside the card's picture, then fills the screen (it stays sharp all the way) ── */
  const picAspect = Math.hypot(picQ[1][0] - picQ[0][0], picQ[1][1] - picQ[0][1]) / Math.hypot(picQ[3][0] - picQ[0][0], picQ[3][1] - picQ[0][1]);
  const r0h = Wd / picAspect, R0y = Hd * .5 - r0h / 2;
  const Rz = [0, lerp(R0y, 0, zoom), Wd, lerp(r0h, Hd, zoom)];
  const mapped = zoom < .999;
  const riverOp = sd > 7.65 ? (zoom > 0 ? 1 : cardOp * rv) * (1 - ss(11.19, 11.21, sd)) : 0;
  show(sc.river, riverOp, mapped ? css3(mul(sq2q(Qz), rect2sq(...Rz))) : '');
  sc.river.style.clipPath = mapped ? `inset(${Rz[1]}px 0 ${Hd - Rz[1] - Rz[3]}px 0)` : 'none';
  const flow = ss(9.0, 11.0, sd);
  if (riverOp > 0) {
    el('riverKb').style.transform = `translateY(${(5 - flow * 10).toFixed(2)}%) scale(1.12)`;   // the banks slide up past the boat
    const by = .36 + .84 * Math.pow(flow, 1.35), head = Math.atan2((rivX(by + .07) - rivX(by - .07)) * IW, .14 * IH) * 180 / Math.PI;
    sprite(boat, rivX(by) + Math.sin(t * .5) * .004, by + Math.sin(t * 1.3) * .003, .34, -head * .8 + Math.sin(t * .8) * 1.2);   // glides downstream along the channel, the way they face
  }

  /* ── the ghat: their boat comes in, then they arrive ── */
  const ghIn = ss(10.8, 11.2, sd), p1 = eio(ss(12.9, 13.9, sd));
  fade('d2', ss(11.6, 12.2, sd));
  show(sc.ghat, ghIn * (p1 < 1 ? 1 : 0), `translateY(${-p1 * Hd}px) scale(${1.08 - .08 * ghIn})`);

  /* ── the pavilion: they walk in hand in hand and sit together on the swing ──
     A simple perspective walk: they move at a steady pace across the floor, so on screen they slow and shrink as
     they go deeper; feet stay on the floor line, steps come from the distance walked, with a soft shadow beneath. */
  const p2 = eio(ss(16.2, 17.2, sd));
  const pOn = p1 > 0 && p2 < 1;
  // they end exactly where the "standing before the swing" painting (G1b) has them: feet at .83, .365 of the frame tall;
  // HOR is the sea horizon, the vanishing height of the floor
  const wk = ss(13.6, 15.2, sd), Z0 = .6, z = lerp(Z0, 1, wk), HOR = .562;
  const hgt = .365 / z, feet = HOR + (.83 - HOR) / z, walking = wk > 0 && wk < 1;
  const stride = (z - Z0) * 90, bob = walking ? Math.abs(Math.sin(stride)) * .012 * hgt : 0;
  show(sc.pav, pOn ? 1 : 0, `translateY(${(1 - p1) * Hd - p2 * Hd}px)`);
  const wOp = 1 - ss(14.95, 15.3, sd);
  if (pOn) {
    sprite(walkers, .555 + (walking ? Math.sin(stride) * .003 : 0), feet - hgt / 2 - bob, hgt, walking ? Math.sin(stride) * .5 : 0);
    const sw = hgt * IH * S * .75, sh = sw * .16, ws = el('walkShadow');
    ws.style.width = sw + 'px'; ws.style.height = sh + 'px'; ws.style.opacity = wOp;
    ws.style.transform = `translate(${PX(.555) - sw / 2}px, ${PY(feet) - sh * .55}px)`;
  }
  walkers.style.opacity = wOp;
  // with the "standing before the swing" frame (G1b) they arrive, stand, then sit; without it they dissolve straight to sitting
  const g1b = el('g1b'), stand = g1b.naturalWidth > 0;
  g1b.style.opacity = stand ? ss(14.95, 15.3, sd) : 0;
  fade('g2', stand ? ss(15.45, 15.95, sd) : ss(14.95, 15.45, sd));

  /* ── the page turns to the celebrations: the last section ── */
  show(sc.events, p2 > 0 ? 1 : 0, `translateY(${(1 - p2) * Hd}px)`);
  copy(el('c-events'), p2 > 0 ? 1 : 0, (1 - p2) * Hd);
  el('again').style.opacity = ss(17.2, 17.4, sd);
  evs.forEach((e, i) => { const a = ss(16.75 + i * .16, 17.05 + i * .16, sd); e.style.opacity = a; e.style.transform = `translateY(${((1 - a) * 26).toFixed(1)}px)`; });

  ['ghat', 'pav', 'events'].forEach((k, i) => { if (sc[k].style.display === 'block') breathe(sc[k], t, i); });

  drawFx(t, dt, {
    stars: (1 - ss(3.93, 4.1, sd)) * night * (1 - cloudOp), laneM,
    dust: roomOp * (1 - zoom), glit: riverOp * ss(.95, 1, zoom), flow: Math.abs(dp - prev) / Math.max(dt, .001) * .3,
    fire: ghIn * (1 - p1), fireY: -p1 * Hd,
    pet: pOn ? p1 * (1 - p2) * .8 : 0,
  });

  keep.classList.toggle('on', opened && !autoOn && dp < END - .2 && now - lastMove > 1600);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__state = () => JSON.stringify({ dp: +dp.toFixed(3), opened });

})();
