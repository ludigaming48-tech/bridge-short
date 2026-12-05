/* =====================================================================
   action_authoring.js - KERANGKA agar AI agent bisa MEMBUAT & MEMVERIFIKASI
   aksi karakter baru sendiri (bergantung pada character_actions.js).

   Alur agent:  tulis aksi (defineAction)  ->  validateAction  ->  lihat preview
                ->  perbaiki sampai lolos  ->  daftarkan (registerAction)

   Isi:
   - defineAction(name, spec)   : tulis aksi cukup dengan daftar POSE UTAMA.
                                  Antisipasi, overshoot (spring) & settle ditangani otomatis.
   - registerAction(name, fn)   : daftarkan aksi gaya bebas (fungsi penuh).
   - registerVfx(kind, preset)  : tambah preset partikel baru.
   - validateAction(name, opt)  : periksa kualitas (NaN, batas sendi, overshoot,
                                  antisipasi, pose diam, kembali ke rest, simetri).
   ===================================================================== */
'use strict';
const lib = require('./character_actions.js');
const { Character, ACTIONS, REST, CH, PRESET, LIMITS, limitOf, analyzeTrack, rest } = lib;

/* ---------- 1. BATAS SENDI: LIMITS ada di character_actions.js (pose() otomatis menjepit) ---------- */

/* ---------- 2. DAFTAR & REGISTRI ---------- */
const META = {};                       // nama -> {tags, description}
function registerAction(name, fn, meta = {}) {
  if (typeof fn !== 'function') throw new Error('registerAction: fn harus fungsi (o)=>({keys,events,loop})');
  ACTIONS[name] = fn; META[name] = Object.assign({ tags: [], description: '' }, meta); return fn;
}
function registerVfx(kind, preset) {
  for (const f of ['n', 'life', 'speed', 'up', 'g', 'size', 'grow'])
    if (preset[f] === undefined) throw new Error('registerVfx: field hilang: ' + f);
  PRESET[kind] = preset; return preset;
}
function listActions() { return Object.keys(ACTIONS).map(n => Object.assign({ name: n }, META[n] || {})); }

/* ---------- 3. defineAction: tulis aksi dari POSE UTAMA ----------
   spec = {
     poses: [ { t, 'armR.sh': 2.0, ..., k?, c? }, ... ]   // t = detik; nilai bisa angka atau (i,o)=>angka
     anticipation: { amount: .18, dur: .12 }              // opsional; gerak kecil berlawanan sebelum aksi
     hold: .6,                                            // lama setelah pose terakhir sebelum kembali ke rest
     returns: true,                                       // kembali ke rest di akhir (default true)
     scale: true,                                         // intensitas i menskalakan selisih dari REST (default true)
     events: [ { t, type, ... } ],                        // event (impact/fire/grab/release/pour/kustom)
     loop: { for, fn }                                    // opsional: lapisan gerak berulang
   }
   Spring di Character otomatis memberi overshoot + pengendapan. Cukup beri pose
   dengan 'k' besar (kaku/cepat) untuk sentakan, 'k' kecil (lunak) untuk lemas. */
function defineAction(name, spec, meta = {}) {
  const fn = (o = {}) => {
    const i = o.i == null ? 1 : o.i, scale = spec.scale !== false;
    const val = (ch, v) => {
      const x = typeof v === 'function' ? v(i, o) : v;
      if (!scale || ch.startsWith('face.') || ch.startsWith('root.')) return x;
      return REST[ch] + (x - REST[ch]) * i;
    };
    let keys = (spec.poses || []).map(p => {
      const k = { t: p.t };
      for (const ch of Object.keys(p)) { if (ch === 't' || ch === 'k' || ch === 'c') continue; k[ch] = val(ch, p[ch]); }
      if (p.k != null) k.k = p.k; if (p.c != null) k.c = p.c;
      return k;
    });
    let events = (spec.events || []).map(e => Object.assign({}, e));
    if (spec.anticipation && keys.length) {                       // sisipkan antisipasi otomatis
      const { amount = .18, dur = .12 } = spec.anticipation, first = keys[0], anti = { t: 0, k: 320, c: 22 };
      for (const ch of Object.keys(first)) {
        if (ch === 't' || ch === 'k' || ch === 'c' || ch.startsWith('face.') || ch.startsWith('root.')) continue;
        const d = first[ch] - REST[ch];
        if (Math.abs(d) > .15) { const L = limitOf(ch), v = REST[ch] - d * amount; anti[ch] = L ? Math.max(L[0], Math.min(L[1], v)) : v; }   // arah berlawanan, kecil, dalam batas sendi
      }
      keys.forEach(k => { k.t += dur; }); events.forEach(e => { e.t += dur; });
      keys.unshift(anti);
    }
    if (spec.returns !== false && keys.length) {
      const lastT = keys[keys.length - 1].t;
      keys.push(Object.assign({ t: lastT + (spec.hold == null ? .6 : spec.hold) }, rest()));
    }
    const out = { keys, events };
    if (spec.loop) out.loop = spec.loop;
    return out;
  };
  return registerAction(name, fn, meta);
}

/* ---------- 4. VALIDATOR ---------- */
function simulate(name, opt = {}, fps = 30) {
  const c = new Character({ seed: 3 }); for (let i = 0; i < fps; i++) c.update(1 / fps);   // pemanasan idle
  const r = ACTIONS[name](Object.assign({ i: 1 }, opt));
  const lastKey = (r.keys || []).reduce((m, k) => Math.max(m, k.t), 0);
  const dur = r.loop ? (opt.for != null ? opt.for : (r.loop.for || 2)) + .5 : lastKey + 1.2;
  c.play(name, opt);
  const frames = []; const raw = [];
  for (let i = 0; i < Math.round(dur * fps); i++) { c.update(1 / fps); frames.push(c.pose()); raw.push(c.pose(true)); }
  return { frames, raw, dur, r, fps };
}

function validateAction(name, opt = {}, cfg = {}) {
  const errors = [], warnings = [];
  if (!ACTIONS[name]) return { ok: false, errors: ['aksi tidak terdaftar: ' + name], warnings, stats: {} };
  let sim; try { sim = simulate(name, opt); } catch (e) { return { ok: false, errors: ['exception: ' + e.message], warnings, stats: {} }; }
  const { frames, raw, dur, r, fps } = sim, isLoop = !!r.loop;
  const stats = { dur: +dur.toFixed(2), frames: frames.length };

  // a) NaN
  if (frames.some(p => Object.values(p).some(v => !Number.isFinite(v)))) errors.push('ada NaN/Infinity pada pose');

  // b) batas sendi: ERROR bila nilai TARGET keyframe melewati batas; WARNING bila overshoot spring melewati > 0,3
  const allow = new Set(cfg.allow || []);
  for (const kf of (r.keys || [])) for (const ch of CH) {
    const L = limitOf(ch); if (!L || allow.has(ch) || kf[ch] === undefined) continue;
    if (kf[ch] < L[0] - .05 || kf[ch] > L[1] + .05) errors.push(`target ${ch}=${(+kf[ch]).toFixed(2)} pada t=${kf.t.toFixed(2)} keluar batas [${L[0]}, ${L[1]}]`);
  }
  for (const ch of CH) {
    const L = limitOf(ch); if (!L || allow.has(ch)) continue;
    const vals = raw.map(p => p[ch]), mn = Math.min(...vals), mx = Math.max(...vals);
    if (mn < L[0] - .3 || mx > L[1] + .3) warnings.push(`${ch} overshoot jauh melewati batas (${mn.toFixed(2)}..${mx.toFixed(2)}); kurangi k/amplitudo (tetap dijepit saat render)`);
  }

  // c) pose diam
  const a = analyzeTrack(frames, fps); stats.maxHoldSec = +a.maxHoldSec.toFixed(2);
  if (a.maxHoldSec > 1.0) warnings.push(`pose nyaris diam ${a.maxHoldSec.toFixed(2)} dtk (> 1,0). Tambah gerak/gestur.`);

  // d) overshoot & antisipasi (hanya aksi keyframe)
  if (!isLoop && (r.keys || []).length > 1) {
    const idx = t => Math.max(0, Math.min(frames.length - 1, Math.round(t * fps) - 1));
    let maxOver = 0, hadBigMove = false, prev = Object.assign({}, REST);
    for (let ki = 0; ki < r.keys.length; ki++) {
      const kf = r.keys[ki], nextT = ki + 1 < r.keys.length ? r.keys[ki + 1].t : Infinity;
      for (const ch of CH) {
        if (kf[ch] === undefined || ch.startsWith('face.') || ch.startsWith('root.x')) continue;
        const delta = kf[ch] - prev[ch];
        if (Math.abs(delta) > .3 && nextT - kf.t >= .25) {   // hanya gerak yang sempat mengendap
          hadBigMove = true; const s = Math.sign(delta); let ov = 0;
          const end = Math.min(frames.length, idx(kf.t) + Math.round(.5 * fps), nextT === Infinity ? frames.length : idx(nextT));
          for (let i = idx(kf.t); i < end; i++) ov = Math.max(ov, (frames[i][ch] - kf[ch]) * s);
          maxOver = Math.max(maxOver, ov / Math.abs(delta));
        }
        prev[ch] = kf[ch];
      }
    }
    stats.overshootPct = +(maxOver * 100).toFixed(1);
    if (hadBigMove && maxOver < .03) warnings.push('tidak ada overshoot pada gerak besar -> terasa kaku. Naikkan k atau turunkan c pada pose sentakan.');

    // antisipasi: minimal satu kanal bergerak berlawanan (>= 12% dari simpangannya) sebelum mencapai puncaknya
    let maxExt = 0, bestRatio = 0;
    for (const ch of CH) {
      if (ch.startsWith('face.') || ch === 'root.x') continue;
      const x0 = frames[0][ch]; let ext = 0, ei = 0;
      frames.forEach((p, i) => { const d = Math.abs(p[ch] - x0); if (d > ext) { ext = d; ei = i; } });
      maxExt = Math.max(maxExt, ext); if (ext < .12) continue;
      const sgn = Math.sign(frames[ei][ch] - x0); let minOpp = 0;
      for (let i = 0; i <= ei; i++) minOpp = Math.min(minOpp, (frames[i][ch] - x0) * sgn);
      bestRatio = Math.max(bestRatio, Math.abs(minOpp) / ext);
    }
    stats.anticipationPct = +(bestRatio * 100).toFixed(1);
    if (maxExt > .5 && bestRatio < .12) warnings.push('tidak ada antisipasi (gerak kecil berlawanan sebelum aksi). Tambah "anticipation" di defineAction atau pose awal berlawanan.');
  }

  // e) kembali ke rest
  if (!isLoop && !cfg.endsHeld) {
    const last = frames[frames.length - 1]; let d = 0, n = 0;
    for (const ch of CH) { if (ch.startsWith('face.') || ch === 'root.x') continue; d += Math.abs(last[ch] - REST[ch]); n++; }
    stats.restErr = +(d / n).toFixed(3);
    if (d / n > .1) warnings.push('akhir aksi tidak kembali ke rest (set cfg.endsHeld bila disengaja, mis. pose jatuh).');
  }

  // f) terlalu simetris
  let sym = 0, mvmt = 0;
  for (const p of frames) { if (Math.abs(p['armL.sh'] - p['armR.sh']) < .03 && Math.abs(p['armL.el'] - p['armR.el']) < .03) sym++; mvmt = Math.max(mvmt, p['armL.sh'], p['armR.sh']); }
  if (mvmt > 1 && sym / frames.length > .6) warnings.push('kedua lengan terlalu simetris (>60% frame). Beri selisih kecil/ penundaan agar natural.');

  // g) durasi wajar
  if (!isLoop && (dur < .3 || dur > 6)) warnings.push(`durasi ${dur.toFixed(2)} dtk di luar rentang wajar (0,3-6)`);

  return { ok: errors.length === 0, errors, warnings, stats };
}

module.exports = { defineAction, registerAction, registerVfx, listActions, validateAction, simulate, LIMITS, META };
