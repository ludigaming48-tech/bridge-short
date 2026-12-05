'use strict';
// p6_lint.js — jalankan lintBeats kit atas SELURUH beat P6SHOT, PER (shot, karakter).
// lintBeats kit menerima array FLAT SATU karakter; P6SHOT berbentuk nested
// (shot -> chars -> beats). Ratakan per (shot, who) — JANGAN satu list untuk
// semua karakter (peringatan "emosi berganti < 0,5 dtk" antar-karakter adalah
// artefak flattening yang salah, bukan temuan nyata).
// Flattener mengisi default: tone = tone shot (bila beat tidak punya tone
// sendiri), opp = opp shot. Hasil: errors HARUS 0; warnings dilaporkan (bukan gagal).
// Jalankan: node p6_lint.js
require('./p6actions.js'); // daftarkan aksi p6 ke ACTIONS/LOOPS kit
const { lintBeats } = require('./character_kit.js');
const { P6SHOT } = require('./p6beats.js');

let nBeats = 0, errs = [], warns = [];
for (const [sid, shot] of Object.entries(P6SHOT)) {
  for (const [who, beats] of Object.entries(shot.chars)) {
    const flat = beats.map(b => ({ ...b, tone: b.tone || shot.tone, opp: b.opp || shot.opp }));
    nBeats += flat.length;
    const res = lintBeats(flat);
    res.errors.forEach(e => errs.push(`S${sid}w${who}: ${e}`));
    res.warnings.forEach(w => warns.push(`S${sid}w${who}: ${w}`));
  }
}
console.log('beats total:', nBeats);
console.log('errors:', errs.length);
errs.forEach(e => console.log('ERROR', e));
console.log('warnings:', warns.length);
warns.forEach(w => console.log('WARN', w));
console.log(errs.length === 0 ? 'LINTBEATS LOLOS' : 'LINTBEATS GAGAL');
process.exit(errs.length === 0 ? 0 : 1);
