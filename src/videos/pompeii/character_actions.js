/* =====================================================================
   character_actions.js  -  PUSTAKA AKSI KARAKTER (JS murni, tanpa dependensi)
   Tujuan: membuat gerak karakter luwes (bukan kaku) seperti video referensi.

   Cara kerja singkat
   - Karakter = kumpulan "channel" (sendi). Tiap channel dikejar oleh SPRING,
     sehingga otomatis ada overshoot + pengendapan (tidak linear/kaku).
   - Aksi = keyframe target (antisipasi -> aksi -> overshoot -> settle).
   - Loop = gerak berulang (jalan, lari, dayung, tulis, tawa, dll).
   - Layer IDLE selalu aktif (napas, goyang, kedip) -> tidak pernah diam.
   - Mulut mengikuti amplitudo suara.
   - Event (impact, fire, grab...) memicu partikel + guncangan kamera.

   Konvensi sudut (radian), karakter menghadap +x, y ke atas:
   - arm.sh : 0 = menggantung, 1.57 = lurus ke depan, 3.14 = lurus ke atas
   - arm.el : tekukan siku (0 = lurus)
   - leg.hip: 0 = lurus ke bawah, + = ke depan ; leg.knee: tekukan ke belakang
   - torso.rot: + = condong ke depan ; head.rot: + = menunduk/condong ke depan
   - face.mouth 0..1 (buka) ; face.smile -1..1 ; face.brow -1 (marah) .. +1 (kaget)
   Renderer Anda cukup membaca char.pose() lalu memetakan ke rig 2D/3D.
   ===================================================================== */
'use strict';

/* ---------- 1. UTIL ---------- */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  inOut: t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
};
function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function noise1(t, seed = 0) {            // noise halus -1..1
  const h = n => { const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u) * 2 - 1;
}

/* ---------- 2. CHANNEL & POSE DASAR ---------- */
const CH = ['root.x', 'root.y', 'torso.rot', 'torso.sx', 'torso.sy', 'head.rot', 'head.dy',
  'armL.sh', 'armL.el', 'armL.wr', 'armR.sh', 'armR.el', 'armR.wr',
  'legL.hip', 'legL.knee', 'legR.hip', 'legR.knee',
  'face.mouth', 'face.smile', 'face.brow', 'face.eye', 'face.lookX', 'face.lookY'];
const REST = {
  'root.x': 0, 'root.y': 0, 'torso.rot': 0, 'torso.sx': 1, 'torso.sy': 1, 'head.rot': 0, 'head.dy': 0,
  'armL.sh': 0.12, 'armL.el': 0.2, 'armL.wr': 0, 'armR.sh': 0.12, 'armR.el': 0.2, 'armR.wr': 0,
  'legL.hip': 0, 'legL.knee': 0, 'legR.hip': 0, 'legR.knee': 0,
  'face.mouth': 0, 'face.smile': 0.1, 'face.brow': 0, 'face.eye': 1, 'face.lookX': 0, 'face.lookY': 0,
};
// kekakuan spring default per channel (wajah & kaki lebih ketat)
function springDef(ch) {
  if (ch.startsWith('face.')) return { k: 420, c: 32 };
  if (ch.startsWith('leg')) return { k: 450, c: 30 };
  return { k: 150, c: 17 };
}
const rest = (o = {}) => { const r = Object.assign({}, REST, o); delete r['root.x']; return r; };

/* ---------- 2b. BATAS SENDI (ditambahkan AL 2026-12-05, perintah L 14:39 "tambah kekurangan sendiri") ----------
   action_authoring.js memakai LIMITS/limitOf dan pose() yang menjepit, tapi pustaka ini belum memilikinya
   (selftest.js crash: "limitOf is not a function"). Batas di bawah diturunkan dari nilai keyframe/loop
   yang dipakai semua aksi bawaan + 3 aksi contoh, dengan margin — jadi tidak ada aksi bawaan yang
   berubah perilakunya (pose() hanya menjepit overshoot spring yang melewati batas). */
const LIMITS = {
  'root.x': [-0.3, 0.3], 'root.y': [-0.5, 0.35],
  'torso.rot': [-1.6, 0.7], 'torso.sx': [0.7, 1.3], 'torso.sy': [0.7, 1.3],
  'head.rot': [-0.6, 0.7], 'head.dy': [-0.15, 0.15],
  'armL.sh': [-1.2, 3.2], 'armR.sh': [-1.2, 3.2],
  'armL.el': [0, 2.7], 'armR.el': [0, 2.7],
  'armL.wr': [-1.0, 2.1], 'armR.wr': [-1.0, 2.1],
  'legL.hip': [-1.0, 1.6], 'legR.hip': [-1.0, 1.6],
  'legL.knee': [0, 1.9], 'legR.knee': [0, 1.9],
  'face.mouth': [0, 1], 'face.smile': [-1, 1], 'face.brow': [-1, 1],
  'face.eye': [0, 1.3], 'face.lookX': [-1.2, 1.2], 'face.lookY': [-1, 1],
};
function limitOf(ch) { return LIMITS[ch] || null; }

/* ---------- 3. KARAKTER ---------- */
class Character {
  constructor({ seed = 1, legLen = 0.45 } = {}) {
    this.seed = seed; this.legLen = legLen; this.t = 0; this.worldX = 0;
    this.s = {}; this.base = Object.assign({}, REST);
    for (const k of CH) this.s[k] = Object.assign({ x: REST[k], v: 0 }, springDef(k));
    this.keys = []; this.loops = []; this.events = [];
    this.nextBlink = 1.2; this.blinkT = -9; this.speech = null; this._r = rng(seed);
    this.onEvent = null; this.lastBeat = -9; this._dir = {}; this.lockGround = false;
  }

  /* Jadwalkan aksi. o: {at, speed, i (intensitas), for (durasi loop), ...param aksi} */
  play(name, o = {}) {
    const f = ACTIONS[name]; if (!f) throw new Error('aksi tidak dikenal: ' + name);
    const at = this.t + (o.at || 0), sp = o.speed || 1;
    const r = f(Object.assign({ i: 1 }, o));
    for (const kf of (r.keys || [])) this.keys.push(Object.assign({}, kf, { t: at + kf.t / sp }));
    for (const e of (r.events || [])) this.events.push(Object.assign({}, e, { t: at + e.t / sp }));
    if (r.loop) this.loops.push({ fn: r.loop.fn, start: at, end: at + (o.for != null ? o.for : (r.loop.for || 2)), st: {}, i: o.i == null ? 1 : o.i });
    this.keys.sort((a, b) => a.t - b.t); this.events.sort((a, b) => a.t - b.t);
    return this;
  }
  stopLoops() { this.loops = []; return this; }

  /* Suara: env = array amplitudo 0..1 per frame (fps), mulai t0 */
  speak(env, fps = 30, t0 = this.t) { this.speech = { env, fps, t0 }; return this; }

  update(dt) { const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n; for (let i = 0; i < n; i++) this._step(h); return this; }

  _step(h) {
    this.t += h;
    // 1) keyframe & event yang waktunya tiba
    while (this.keys.length && this.keys[0].t <= this.t) {
      const kf = this.keys.shift();
      for (const k of CH) {
        if (kf[k] === undefined) continue;
        this.base[k] = kf[k];
        const d = springDef(k); this.s[k].k = kf.k != null ? kf.k : d.k; this.s[k].c = kf.c != null ? kf.c : d.c;
      }
    }
    while (this.events.length && this.events[0].t <= this.t) { const e = this.events.shift(); if (this.onEvent) this.onEvent(e, this); }
    // 2) layer tambahan: idle + loop
    const add = {}; this._dir = {}; this.lockGround = false; this._idle(add, h);
    for (const L of this.loops) {
      if (this.t < L.start || this.t > L.end) continue;
      const lt = this.t - L.start, fade = Math.min(1, lt / 0.2, (L.end - this.t) / 0.2);
      L.fn(lt, add, this, clamp(fade, 0, 1), h, L.st, L.i);
    }
    this.loops = this.loops.filter(L => this.t < L.end + 0.05);
    // 3) spring mengejar target
    for (const k of CH) {
      const s = this.s[k], tgt = this.base[k] + (add[k] || 0);
      s.v += (s.k * (tgt - s.x) - s.c * s.v) * h; s.x += s.v * h;
    }
  }

  _idle(add, h) {
    const t = this.t, sd = this.seed, A = (k, v) => { add[k] = (add[k] || 0) + v; };
    A('torso.sy', Math.sin(t * 2 * Math.PI * 0.27) * 0.012);            // napas
    A('torso.rot', noise1(t * 0.6, sd) * 0.035);                         // goyang halus
    A('head.rot', noise1(t * 0.85, sd + 3) * 0.07);
    A('root.x', noise1(t * 0.35, sd + 9) * 0.012);                        // geser berat badan
    A('armL.sh', noise1(t * 0.8, sd + 11) * 0.09); A('armR.sh', noise1(t * 0.8, sd + 13) * 0.09);
    A('armL.el', noise1(t * 0.7, sd + 17) * 0.06); A('armR.el', noise1(t * 0.7, sd + 19) * 0.06);
    A('face.lookX', noise1(t * 0.8, sd + 7) * 0.2);
    if (t >= this.nextBlink) { this.blinkT = t; this.nextBlink = t + 2 + this._r() * 2.5; }  // kedip
    const bt = t - this.blinkT; if (bt >= 0 && bt < 0.14) A('face.eye', -Math.sin(bt / 0.14 * Math.PI) * 0.95);
    if (this.speech) {                                                    // mulut ikut suara
      const sp = this.speech, idx = Math.floor((t - sp.t0) * sp.fps), e = sp.env[idx];
      if (e !== undefined) {
        A('face.mouth', clamp(e * 1.35, 0, 1) - this.base['face.mouth']);
        if (e > 0.72) A('face.brow', 0.5);
        if (e > 0.8 && t - this.lastBeat > 0.9) { this.lastBeat = t; this.play('beat', { i: 0.6 }); }
      }
    }
  }

  d(k, v, f = 1) { this._dir[k] = (this._dir[k] || 0) + v * f; }   // offset langsung (tanpa filter spring), untuk getar/tawa cepat

  /* posisi kaki (FK sederhana) -> dipakai ground lock */
  _footY(p, side) {
    const up = this.legLen * .511, lo = this.legLen * .489, a1 = p['leg' + side + '.hip'], a2 = a1 - p['leg' + side + '.knee'];
    return this.legLen + p['root.y'] - up * Math.cos(a1) - lo * Math.cos(a2);
  }

  pose(raw = false) {
    const p = { worldX: this.worldX };
    for (const k of CH) p[k] = this.s[k].x + (this._dir[k] || 0);
    if (this.lockGround) p['root.y'] -= Math.min(this._footY(p, 'L'), this._footY(p, 'R'));   // kaki terendah selalu menapak
    if (!raw) for (const k of CH) { const L = LIMITS[k]; if (L) p[k] = clamp(p[k], L[0], L[1]); }   // jepit ke batas sendi (raw=true = tanpa jepit, untuk validator)
    return p;
  }
}

/* ---------- 4. HELPER LOOP ---------- */
const addv = (add, k, v, f) => { add[k] = (add[k] || 0) + v * f; };                    // tambah relatif
const absv = (add, ch, k, v, f) => { add[k] = (add[k] || 0) + (v - ch.base[k]) * f; }; // target absolut

/* ---------- 5. AKSI KEYFRAME (sekali putar) ---------- */
const ACTIONS = {
  /* kaget: menciut dulu (antisipasi) -> meregang + mulut menganga -> mengendap bergetar */
  shock: ({ i }) => ({ keys: [
    { t: 0, 'torso.sy': .9, 'torso.sx': 1.08, 'torso.rot': -.1 * i, 'head.dy': -.02, 'armL.sh': .3, 'armR.sh': .3, k: 380, c: 28 },
    { t: .10, 'torso.sy': 1.12, 'torso.sx': .92, 'torso.rot': -.28 * i, 'head.rot': -.18 * i, 'root.y': .07 * i,
      'armL.sh': .2 + 1.5 * i, 'armR.sh': .2 + 2.0 * i, 'armL.el': .5, 'armR.el': .3, 'legL.hip': -.15, 'legR.hip': .2,
      'face.mouth': 1, 'face.brow': 1, 'face.eye': 1.25, 'face.smile': 0, k: 420, c: 20 },
    { t: .45, 'torso.sy': 1, 'torso.sx': 1, 'root.y': 0, 'torso.rot': -.12 * i, 'armL.sh': .1 + .9 * i, 'armR.sh': .1 + 1.2 * i,
      'head.rot': -.08, 'face.mouth': .6, 'legL.hip': -.1, 'legR.hip': .12 },
    Object.assign({ t: 1.5 }, rest()) ] }),

  /* menunjuk: tarik lengan (antisipasi) -> sentak lurus + overshoot -> tahan -> turun */
  point: ({ i, elev = .35, hold = 1.2 }) => ({ keys: [
    { t: 0, 'armR.sh': -.25, 'armR.el': .9, 'torso.rot': -.06, 'head.rot': .05, k: 200, c: 20 },
    { t: .14, 'armR.sh': 1.57 + elev, 'armR.el': 0, 'torso.rot': .1 * i, 'head.rot': .12, 'face.lookX': .8, 'face.brow': .4, k: 420, c: 19 },
    { t: .5, 'armR.sh': 1.5 + elev, 'armR.el': .05, 'face.mouth': .5 },
    Object.assign({ t: .14 + hold }, rest()) ] }),

  /* melambai / memanggil (loop halus, bukan pose beku) */
  // P5v4 R5: smile diparameterisasi (default .6 — S19/S20); S10 pakai -0.65
  // (lambai khidmat, override "sad" driver menyala; P33c).
  wave: ({ i, smile = .6 }) => ({ keys: [
    { t: 0, 'armR.sh': 2.7, 'armR.el': .5, 'torso.rot': -.05, 'face.smile': smile, 'face.mouth': .35, 'face.brow': .5 } ],
    loop: { for: 2, fn: (lt, add, ch, f, h, st, ii) => { addv(add, 'armR.sh', .45 * ii * Math.sin(lt * 2 * Math.PI * 3), f); addv(add, 'armR.el', .35 * Math.sin(lt * 2 * Math.PI * 3 + 1), f); } } }),

  /* mengangkat benda berat: jongkok -> genggam (event) -> bangkit, badan condong ke belakang */
  lift: ({ i, prop = 'prop' }) => ({ keys: [
    { t: 0, 'root.y': -.14, 'legL.hip': .75, 'legR.hip': .65, 'legL.knee': 1.4, 'legR.knee': 1.3, 'torso.rot': .5, 'head.rot': .15,
      'armL.sh': .55, 'armR.sh': .5, 'armL.el': .2, 'armR.el': .2, 'face.brow': -.4, k: 200, c: 20 },
    { t: .55, 'face.mouth': .3, 'torso.rot': .52 },
    { t: .7, 'root.y': 0, 'legL.hip': .05, 'legR.hip': .02, 'legL.knee': .1, 'legR.knee': .1, 'torso.rot': -.14 * i, 'head.rot': -.05,
      'armL.sh': 1.25, 'armR.sh': 1.2, 'armL.el': 1.35, 'armR.el': 1.3, 'face.mouth': .45, 'face.brow': -.3, k: 170, c: 15 } ],
    events: [{ t: .55, type: 'grab', prop }] }),

  /* membawa benda di dada (badan condong ke belakang menyeimbangkan) */
  carry: ({ i }) => ({ keys: [
    { t: 0, 'armL.sh': 1.2, 'armR.sh': 1.15, 'armL.el': 1.4, 'armR.el': 1.35, 'torso.rot': -.12 * i, 'face.brow': -.2, 'face.mouth': .25 } ] }),

  /* melempar: ancang-ancang -> lecut -> follow-through */
  throw: ({ i, prop = 'prop' }) => ({ keys: [
    { t: 0, 'armR.sh': -.9, 'armR.el': .7, 'torso.rot': -.35 * i, 'head.rot': -.05, 'legL.hip': .35, 'legR.hip': -.3, 'face.brow': -.3, k: 220, c: 20 },
    { t: .22, 'armR.sh': 2.3, 'armR.el': 0, 'torso.rot': .45 * i, 'head.rot': .15, 'legL.hip': .5, 'legR.hip': -.15, 'root.x': .04, 'face.mouth': .8, k: 520, c: 22 },
    { t: .5, 'armR.sh': 1.2, 'armR.el': .2, 'torso.rot': .3, 'face.mouth': .4 },
    Object.assign({ t: 1.2 }, rest()) ],
    events: [{ t: .22, type: 'release', prop }] }),

  /* jatuh: kehilangan keseimbangan -> tangan berkibar -> menghantam tanah (event impact) */
  fall: ({ i }) => ({ keys: [
    { t: 0, 'torso.rot': -.25, 'armL.sh': 2.6, 'armR.sh': 2.4, 'armL.el': .4, 'armR.el': .5, 'face.mouth': 1, 'face.brow': 1, 'face.eye': 1.2, 'legL.hip': .3, k: 240, c: 18 },
    { t: .2, 'torso.rot': -.9, 'root.y': -.1, 'legL.hip': .6, 'legR.hip': -.2 },
    { t: .45, 'root.y': -.38, 'torso.rot': -1.45, 'armL.sh': 1.2, 'armR.sh': 1.4, 'legL.hip': .4, 'legR.hip': .1,
      'torso.sy': .82, 'torso.sx': 1.12, k: 420, c: 24 },
    { t: .9, 'torso.sy': 1, 'torso.sx': 1, 'face.mouth': .2, 'face.eye': .55, 'face.brow': .3 } ],
    events: [{ t: .45, type: 'impact', power: i }] }),

  /* bangkit dari jatuh */
  getUp: () => ({ keys: [
    { t: 0, 'root.y': -.3, 'torso.rot': -.9, 'armR.sh': 1.0, 'armR.el': .5, k: 160, c: 18 },
    { t: .35, 'root.y': -.12, 'torso.rot': .3, 'legL.hip': .6, 'legL.knee': 1.2, 'legR.hip': .4, 'legR.knee': 1.0, 'head.rot': .2 },
    Object.assign({ t: .8 }, rest({ 'face.eye': .8 })) ] }),

  /* berlindung/menunduk: jongkok, tangan di atas kepala, wajah mengernyit */
  // P5v4 R5: torso.rot .5->.2 (~11°, bukan domino 28-31° f420/f540);
  // head.rot .4->.3; root.y -.2->-.1; lutut 1.6/1.5->1.05/.95; k 330,c 24 ->
  // k 260,c 30 (zeta ~0.93, overshoot ~0%); wobble .03->.015; lockGround;
  // face.eye .3->.6 (tidak menyipit), mouth .4->.25, smile -.5->-.65
  // (smile < -0.5 = override "sad" driver menyala).
  cower: ({ i, hold = 1.5 }) => ({ keys: [
    { t: 0, 'root.y': -.1, 'legL.hip': .55, 'legR.hip': .5, 'legL.knee': 1.05, 'legR.knee': .95, 'torso.rot': .2 * i, 'head.rot': .3,
      'armL.sh': 2.6, 'armR.sh': 2.5, 'armL.el': 2.0, 'armR.el': 2.1, 'face.eye': .6, 'face.brow': -.3, 'face.mouth': .25, 'face.smile': -.65, k: 260, c: 30 },
    Object.assign({ t: hold }, rest()) ],
    loop: { for: hold, fn: (lt, add, ch, f) => { ch.d('torso.rot', .015 * Math.sin(lt * 70), f); ch.d('root.x', .008 * Math.sin(lt * 63), f); ch.lockGround = true; } } }),

  /* mengintip lewat teleskop */
  lookThrough: () => ({ keys: [
    { t: 0, 'armR.sh': 2.2, 'armR.el': 2.4, 'armL.sh': 1.5, 'armL.el': 1.0, 'head.rot': .15, 'torso.rot': .12, 'face.eye': .6, 'face.lookX': .6, 'face.brow': -.2 } ],
    events: [{ t: 0, type: 'grab', prop: 'telescope' }] }),

  /* meraba dagu / berpikir */
  think: () => ({ keys: [
    { t: 0, 'armR.sh': 2.0, 'armR.el': 2.45, 'head.rot': .12, 'face.lookY': .5, 'face.lookX': -.4, 'face.brow': .3, 'face.mouth': 0, 'face.smile': 0 } ] }),

  /* melompat gembira: jongkok -> lompat -> mendarat dengan squash */
  celebrate: () => ({ keys: [
    { t: 0, 'root.y': -.1, 'legL.hip': .5, 'legR.hip': .45, 'legL.knee': 1.1, 'legR.knee': 1.0, 'torso.rot': .2, 'armL.sh': -.3, 'armR.sh': -.3, 'torso.sy': .92, k: 300, c: 22 },
    { t: .18, 'root.y': .28, 'legL.hip': .2, 'legR.hip': -.1, 'legL.knee': .6, 'legR.knee': .7, 'torso.rot': -.1, 'torso.sy': 1.1, 'torso.sx': .94,
      'armL.sh': 2.85, 'armR.sh': 2.7, 'armL.el': .1, 'armR.el': .2, 'face.mouth': 1, 'face.smile': 1, 'face.brow': .7, k: 380, c: 16 },
    { t: .55, 'root.y': -.06, 'torso.sy': .88, 'torso.sx': 1.1, 'legL.hip': .3, 'legL.knee': .9, 'legR.hip': .25, 'legR.knee': .8, k: 420, c: 24 },
    { t: .8, 'root.y': 0, 'torso.sy': 1, 'torso.sx': 1, 'torso.rot': 0, 'legL.hip': 0, 'legR.hip': 0, 'legL.knee': 0, 'legR.knee': 0, 'armL.sh': 2.6, 'armR.sh': 2.5 } ],
    events: [{ t: .55, type: 'impact', power: .35 }] }),

  /* sedih: merosot, kepala tunduk */
  sad: () => ({ keys: [
    { t: 0, 'torso.rot': .22, 'head.rot': .38, 'armL.sh': .05, 'armR.sh': .08, 'armL.el': .1, 'armR.el': .1, 'face.smile': -.8, 'face.eye': .55, 'face.brow': -.5, 'face.lookY': -.6, k: 90, c: 16 } ] }),

  /* menuang: miringkan wadah di tangan (wrist) */
  pour: () => ({ keys: [
    { t: 0, 'armR.sh': 1.5, 'armR.el': .8, 'armR.wr': 0, 'torso.rot': .15, 'head.rot': .25, 'face.lookY': -.5 },
    { t: .5, 'armR.wr': 1.9, 'torso.rot': .25, k: 120, c: 18 } ],
    events: [{ t: .5, type: 'pour' }] }),

  /* menarik tali meriam: bidik -> tembak (event fire) -> hentakan mundur + tutup telinga */
  fireCannon: () => ({ keys: [
    { t: 0, 'armR.sh': 1.4, 'armR.el': .1, 'torso.rot': .2, 'face.brow': -.6, 'face.eye': .65, 'face.mouth': 0, 'face.smile': -.2, k: 200, c: 20 },
    { t: .35, 'root.x': -.12, 'torso.rot': -.3, 'armL.sh': 2.6, 'armR.sh': 2.6, 'armL.el': 2.4, 'armR.el': 2.4, 'face.mouth': 1, 'face.eye': .1, 'face.brow': .5,
      'torso.sx': .93, 'torso.sy': 1.07, 'head.rot': -.2, k: 520, c: 22 },
    { t: .9, 'root.x': -.03, 'torso.rot': -.05, 'torso.sx': 1, 'torso.sy': 1, 'face.eye': .9, 'face.mouth': .1, 'face.smile': .6, 'armL.sh': 2.2, 'armR.sh': 2.2 },
    Object.assign({ t: 1.8 }, rest({ 'face.smile': .5 })) ],
    events: [{ t: .35, type: 'fire', power: 1 }] }),

  /* anggukan / gelengan */
  nod: () => ({ keys: [{ t: 0, 'head.rot': .3, k: 300, c: 20 }, { t: .18, 'head.rot': -.1 }, { t: .34, 'head.rot': .22 }, { t: .5, 'head.rot': 0 }] }),
  shake: () => ({ keys: [{ t: 0, 'face.lookX': -1, 'head.rot': .05, k: 300, c: 20 }, { t: .16, 'face.lookX': 1 }, { t: .32, 'face.lookX': -.8 }, { t: .5, 'face.lookX': 0 }] }),

  /* gestur penekanan kecil saat berbicara (dipanggil otomatis oleh speak) */
  beat: ({ i }) => ({ keys: [
    { t: 0, 'armR.sh': .5 + .5 * i, 'armR.el': .7, 'head.rot': .1 * i, k: 260, c: 20 },
    Object.assign({ t: .28 }, { 'armR.sh': .12, 'armR.el': .2, 'head.rot': 0 }) ] }),

  /* ---- LOOP ---- */
  /* jalan/lari yang MENAPAK: saat stance, sudut pinggul turun linear sehingga kaki diam terhadap tanah
     (tidak meluncur); swing dipercepat. Jalan memakai ground lock (badan naik-turun alami). */
  walk: ({ speed = 1.1, run = false }) => ({ loop: { for: 3, fn: (lt, add, ch, f, h, st, ii) => {
    const A = run ? .85 : .55, beta = run ? .35 : .62;                 // beta = porsi stance dalam satu siklus
    const T = 2 * ch.legLen * A / (beta * speed);                      // periode siklus agar kaki stance = kecepatan badan
    st.p = (st.p || 0) + h / T;
    const hip = u => (u < beta ? A * (1 - 2 * u / beta) : -A + 2 * A * ease.inOut((u - beta) / (1 - beta)));
    const swing = u => (u < beta ? .1 * Math.sin(Math.PI * u / beta) : Math.sin(Math.PI * (u - beta) / (1 - beta)));
    const uL = st.p % 1, uR = (st.p + .5) % 1, hL = hip(uL), hR = hip(uR), K = run ? 1.6 : .7;
    absv(add, ch, 'legL.hip', hL, f); absv(add, ch, 'legR.hip', hR, f);
    absv(add, ch, 'legL.knee', K * swing(uL) + (run ? .2 : 0), f); absv(add, ch, 'legR.knee', K * swing(uR) + (run ? .2 : 0), f);
    const am = run ? 1.05 : .55;
    addv(add, 'armL.sh', -am * hL / A, f); addv(add, 'armR.sh', -am * hR / A, f);   // lengan berlawanan dengan kaki
    if (run) { addv(add, 'armL.el', .9, f); addv(add, 'armR.el', .9, f); }
    addv(add, 'torso.rot', run ? .26 : .05, f);
    addv(add, 'head.rot', -.03 * Math.cos(4 * Math.PI * st.p), f);
    if (run) addv(add, 'root.y', .07 * Math.cos(4 * Math.PI * (st.p - beta / 2)), f); else ch.lockGround = true;
    ch.worldX += speed * h * f;
  } } }),

  run: o => ACTIONS.walk(Object.assign({ speed: 2.6, run: true }, o)),

  /* mendayung: duduk, tarik-dorong dengan badan ikut mengayun */
  row: () => ({ keys: [
    { t: 0, 'root.y': -.32, 'legL.hip': 1.45, 'legR.hip': 1.45, 'legL.knee': 1.5, 'legR.knee': 1.5, k: 120, c: 18 } ],
    loop: { for: 3, fn: (lt, add, ch, f, h, st) => {
      st.p = (st.p || 0) + 4.2 * h; const q = Math.sin(st.p);          // q>0: menjangkau, q<0: menarik
      absv(add, ch, 'armL.sh', 1.25 + .45 * q, f); absv(add, ch, 'armR.sh', 1.25 + .45 * q, f);
      absv(add, ch, 'armL.el', .6 - .6 * q, f); absv(add, ch, 'armR.el', .6 - .6 * q, f);
      absv(add, ch, 'torso.rot', .22 * q, f); absv(add, ch, 'head.rot', -.06 * q, f);
      absv(add, ch, 'face.brow', -.3, f);
    } } }),

  /* menulis: kepala menunduk, lengan kecil bergerak, kepala mengangguk */
  write: () => ({ loop: { for: 3, fn: (lt, add, ch, f) => {
    absv(add, ch, 'torso.rot', .14, f); absv(add, ch, 'head.rot', .28 + .03 * Math.sin(lt * 3.1), f);
    absv(add, ch, 'armR.sh', .95 + .05 * Math.sin(lt * 8.5), f); absv(add, ch, 'armR.el', 1.65 + .14 * Math.cos(lt * 8.5), f);
    absv(add, ch, 'armL.sh', .8, f); absv(add, ch, 'armL.el', 1.0, f); absv(add, ch, 'face.lookY', -.6, f);
  } } }),

  /* menggali/memukul: angkat pelan -> hentakan cepat (squash di akhir) */
  dig: () => ({ loop: { for: 3, fn: (lt, add, ch, f, h, st) => {
    st.p = (st.p || 0) + 5 * h; const u = (st.p / (2 * Math.PI)) % 1;
    const r = u < .7 ? ease.inOut(u / .7) : 1 - ease.in((u - .7) / .3);   // 1=terangkat, 0=menghantam
    absv(add, ch, 'armL.sh', lerp(.9, 2.55, r), f); absv(add, ch, 'armR.sh', lerp(.95, 2.45, r), f);
    absv(add, ch, 'armL.el', lerp(.2, .8, r), f); absv(add, ch, 'armR.el', lerp(.2, .8, r), f);
    absv(add, ch, 'torso.rot', lerp(.42, -.12, r), f); absv(add, ch, 'root.y', lerp(-.06, .02, r), f);
    absv(add, ch, 'face.brow', -.35, f); absv(add, ch, 'face.mouth', r < .15 ? .7 : .2, f);
  } } }),

  /* tertawa: badan memantul, kepala ke belakang, mata menyipit */
  laugh: () => ({ loop: { for: 2, fn: (lt, add, ch, f) => {
    const b = Math.sin(lt * 2 * Math.PI * 6.5);
    absv(add, ch, 'face.mouth', .85 + .15 * b, f); absv(add, ch, 'face.smile', 1, f); absv(add, ch, 'face.eye', .12, f); absv(add, ch, 'face.brow', .4, f);
    absv(add, ch, 'head.rot', -.18 + .05 * b, f); absv(add, ch, 'torso.rot', -.07 + .03 * b, f);
    ch.d('torso.sy', .05 * b, f); ch.d('root.y', .015 * Math.abs(b), f);
    absv(add, ch, 'armR.sh', .55, f); absv(add, ch, 'armR.el', 1.7, f);
  } } }),

  /* menggigil / gemetar ketakutan */
  shiver: () => ({ loop: { for: 2, fn: (lt, add, ch, f) => {
    ch.d('torso.rot', .035 * Math.sin(lt * 70), f); ch.d('root.x', .01 * Math.sin(lt * 63), f); ch.d('head.rot', .03 * Math.sin(lt * 80), f);
    absv(add, ch, 'face.smile', -.5, f); absv(add, ch, 'face.eye', .8, f);
  } } }),
};

/* ---------- 6. PARTIKEL (renderer-agnostik: keluarkan daftar partikel per frame) ---------- */
const PRESET = {
  dust:   { n: 10, life: [.5, .9], speed: [.3, .9], up: .5, g: -.2, size: [.06, .12], grow: 1.8 },
  smoke:  { n: 14, life: [1, 1.8], speed: [.2, .7], up: .9, g: -.35, size: [.1, .2], grow: 2.2 },
  debris: { n: 18, life: [.8, 1.4], speed: [1.5, 3.5], up: 1.5, g: 9, size: [.02, .06], grow: 0 },
  sparks: { n: 24, life: [.2, .5], speed: [2, 5], up: 1, g: 6, size: [.01, .03], grow: 0 },
  splash: { n: 20, life: [.5, .9], speed: [1, 3], up: 2, g: 9, size: [.02, .05], grow: 0 },
  ring:   { n: 1, life: [.5, .5], speed: [0, 0], up: 0, g: 0, size: [.1, .1], grow: 18 },
};
class Particles {
  constructor(seed = 7) { this.p = []; this.r = rng(seed); }
  emit(kind, x, y, i = 1) {
    const P = PRESET[kind], R = () => this.r(), rg = a => lerp(a[0], a[1], R());
    for (let n = 0; n < Math.round(P.n * i); n++) {
      const ang = Math.PI * (.1 + .8 * R()), sp = rg(P.speed);
      this.p.push({ kind, x, y, vx: Math.cos(ang) * sp * (R() < .5 ? -1 : 1), vy: Math.sin(ang) * sp * P.up + (kind === 'ring' ? 0 : 0.2),
        age: 0, life: rg(P.life), size: rg(P.size), grow: P.grow, g: P.g });
    }
  }
  update(dt) {
    for (const q of this.p) { q.age += dt; q.vy -= q.g * dt; q.vx *= (1 - 1.2 * dt); q.x += q.vx * dt; q.y += q.vy * dt; q.size += q.grow * dt * .1; if (q.y < 0 && q.kind !== 'smoke' && q.kind !== 'dust') { q.y = 0; q.vy *= -.35; } }
    this.p = this.p.filter(q => q.age < q.life);
  }
  list() { return this.p.map(q => ({ kind: q.kind, x: q.x, y: q.y, size: q.size, alpha: 1 - q.age / q.life })); }
}

/* ---------- 7. KAMERA (guncangan, punch-in, whip) ---------- */
class CameraRig {
  constructor() { this.trauma = 0; this.t = 0; this.zoom = 1; this.zv = 0; this.whip = 0; }
  shake(a = .6) { this.trauma = clamp(this.trauma + a, 0, 1); }
  punchIn(z = 1.15) { this.zv += (z - 1) * 22; }
  whipPan() { this.whip = 1; }
  update(dt) {
    this.t += dt; this.trauma = Math.max(0, this.trauma - dt * 1.6); this.whip = Math.max(0, this.whip - dt * 4);
    this.zv += (120 * (1 - this.zoom) - 14 * this.zv) * dt; this.zoom += this.zv * dt;
  }
  offset() {
    const s = this.trauma * this.trauma, w = this.whip * this.whip;
    return { x: noise1(this.t * 30, 1) * .08 * s + w * .6, y: noise1(this.t * 30, 2) * .08 * s, roll: noise1(this.t * 30, 3) * .03 * s, zoom: this.zoom, blur: w };
  }
}

/* ---------- 8. RANGKAIAN EVENT -> EFEK (pasang sekali) ---------- */
function wire(char, particles, camera, hooks = {}) {
  char.onEvent = (e, c) => {
    const x = c.worldX + c.pose()['root.x'];
    if (e.type === 'impact') { particles.emit('dust', x, 0, 1.2 * (e.power || 1)); camera.shake(.45 * (e.power || 1)); }
    if (e.type === 'fire') { particles.emit('sparks', x + .4, .55, 1); particles.emit('smoke', x + .5, .55, 1.4); particles.emit('ring', x + .4, .55, 1); camera.shake(.9); camera.punchIn(1.12); }
    if (e.type === 'release' && hooks.release) hooks.release(e);
    if (e.type === 'grab' && hooks.grab) hooks.grab(e);
    if (e.type === 'pour') particles.emit('splash', x + .5, .4, .8);
    if (hooks.event) hooks.event(e);
  };
}

/* ---------- 9. QA OTOMATIS ---------- */
/* track = array pose per frame. Mengembalikan:
   maxHoldSec  : durasi terpanjang saat SEMUA sendi nyaris tidak berubah (target <= 0.5)
   mouthShapes : jumlah level bukaan mulut berbeda (target >= 3 saat berbicara) */
function analyzeTrack(track, fps = 30, eps = 0.004) {
  let hold = 0, maxHold = 0; const mouth = new Set();
  for (let i = 1; i < track.length; i++) {
    let d = 0; for (const k of CH) if (k !== 'root.x') d = Math.max(d, Math.abs(track[i][k] - track[i - 1][k]));
    if (d < eps) { hold++; maxHold = Math.max(maxHold, hold); } else hold = 0;
    mouth.add(Math.round(track[i]['face.mouth'] * 4));
  }
  return { maxHoldSec: maxHold / fps, mouthShapes: mouth.size };
}

const API = { Character, ACTIONS, Particles, CameraRig, wire, analyzeTrack, CH, REST, ease, noise1, LIMITS, limitOf, absv, addv, rest, PRESET };
if (typeof module !== 'undefined') module.exports = API; else if (typeof window !== 'undefined') window.CharacterActions = API;
