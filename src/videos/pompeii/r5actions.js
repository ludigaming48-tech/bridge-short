'use strict';
// r5actions.js — aksi tambahan R5 untuk character_kit.js (P31–P33).
// Mendaftarkan aksi yang dipakai beat R5 tapi TIDAK ADA di kit:
//   carry (deliberate, hold) — membawa beban di dada (S2 Titus + pelanggan)
//   pull  (loop)             — menarik benda berat (S1 Titus menarik peel)
//   trace (loop)             — menelusur garis dengan jari (S13/S14 arkeolog)
//   brush (loop)             — menyikat cetakan (S14/S16 arkeolog)
//   shield (deliberate, hold) — menahan perisai / melindungi mata (S3/S4/S12)
//   + duck / bowDeep / pushHeavy (dari r5actions_examples.js — kit L __1).
// Pemetaan aksi lama -> kit baru (laporan migrasi):
//   carry      -> carry (BARU, deliberate+hold; dulu keyframe statis)
//   cower      -> coverHead (kit; lean .22-.30 + crouch .45-.55, lengan di atas kepala)
//   sad (aksi) -> slump (kit) + emote('sad'/'grief') (sad kini EMOSI, bukan aksi)
//   shake      -> shakeHead (kit; tidak dipakai di beat R4, tersedia)
//   beat       -> nod (kit; gestur ketuk kecil — beat lama = filler Aturan 27,
//                di kit baru lapisan idle sudah menjaga maxDead ~0)
//   walk/run loop -> walkTo(x, {speed, mode}) + gait ground-locked (kit)
//   pull (loop lama) -> pull (loop BARU di sini, tarikan berulang)
//   trace/brush/shield (r4actions.js) -> trace/brush (loop) + shield (deliberate, hold)
//   lift/point/wave/flinch/shock/lookThrough/pour/dig/write/row/fall/getUp/
//   think/celebrate/nod/stumble/throwObj -> SUDAH ADA di kit (nama sama).
// Semua aksi baru di bawah lolos lintAction (dicek bila file dijalankan langsung).
const { defineAction, K, lintAction, LOOPS } = require('./character_kit');
require('./r5actions_examples'); // side effect: daftarkan duck, bowDeep, pushHeavy

// carry: mengangkat beban ke dada lalu MENAHAN (hold:true — pose bertahan
// sampai aksi berikut; tanpa hold, _restBody menjatuhkan lengan setelah dur).
// Wind-up lean +.10 (berlawanan dengan lean -.12 saat menahan) = antisipasi linter.
defineAction({ name: 'carry', kind: 'deliberate', dur: 3.0, hold: true, keys: [
  K(0.00, {}),
  K(0.25, { lean: .10, crouch: .08, shL: .4, elL: .6, shR: .4, elR: .6, head: .05 }),
  K(0.60, { lean: -.12, crouch: .05, shL: 1.2, elL: 1.4, shR: 1.15, elR: 1.35, head: -.05 }),
  K(3.00, { lean: -.12, crouch: .05, shL: 1.2, elL: 1.4, shR: 1.15, elR: 1.35, head: -.05 }) ] });

// pull: tarikan berulang ke arah badan (loop; amplitudo lengan ±.2 rad).
LOOPS.pull = (t) => ({ lean: .15 + .1 * Math.sin(t * 3), crouch: .15,
  shL: 1.2 + .2 * Math.sin(t * 3), elL: .6,
  shR: 1.2 + .2 * Math.sin(t * 3 + .5), elR: .6, head: .05 });

// trace: telunjuk menyapu garis perlahan (loop; sapuan ±.15 rad).
LOOPS.trace = (t) => ({ shR: 1.2 + .15 * Math.sin(t * 1.2), elR: .15, lean: .15,
  head: .1, shL: .3, elL: .5, nod: .05 * Math.sin(t * 1.2) });

// brush: sikat kecil-cepat di atas permukaan (loop; sapuan ±.2 rad @5 Hz).
LOOPS.brush = (t) => ({ shR: 1.0 + .2 * Math.sin(t * 5), elR: 1.0 + .1 * Math.sin(t * 5 + 1),
  lean: .2, head: .25, shL: .4, elL: .8 });

// shield: lengan naik menahan perisai / melindungi mata, lalu TAHAN (hold:true).
// Wind-up lean -.06 (berlawanan dengan lean +.08 saat menahan) = antisipasi linter.
defineAction({ name: 'shield', kind: 'deliberate', dur: 1.5, hold: true, keys: [
  K(0.00, {}),
  K(0.20, { lean: -.06, shL: .5, elL: 1.0, shR: .5, elR: 1.0, head: -.05 }),
  K(0.50, { lean: .08, shL: 2.2, elL: .3, shR: 2.0, elR: .5, head: .1 }),
  K(1.50, { lean: .08, shL: 2.2, elL: .3, shR: 2.0, elR: .5, head: .1 }) ] });

if (require.main === module) {
  const { ACTIONS } = require('./character_kit');
  const names = ['carry', 'pull', 'trace', 'brush', 'shield', 'duck', 'bowDeep', 'pushHeavy'];
  let fail = 0;
  for (const n of names) {
    const r = lintAction(n);
    console.log((r.ok ? 'LOLOS  ' : 'GAGAL  ') + n, r.errors.join(' | '), r.warnings.join(' | '));
    if (!r.ok) fail++;
  }
  console.log('aksi terdaftar:', Object.keys(ACTIONS).length, 'loop:', Object.keys(LOOPS).length);
  console.log(fail ? fail + ' GAGAL' : 'SEMUA LOLOS');
  process.exit(fail ? 1 : 0);
}
module.exports = {};
