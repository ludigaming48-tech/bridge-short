// beatSchedule.js — jadwal beat->aksi Pompeii R4 (DATA shot, L 14:36/14:37/14:30).
// SHOT[id] = { start: frame awal, chars: { whoI: [ {at, name, opt} ] } }.
// `at` = detik dari awal shot. opt.for = durasi loop (detik). opt.speed = m/dtk (walk/run).
// opt.hold = durasi tahan (cower). who.i: 11 Titus, 12-17 warga, 21 Pliny, 22 Elder,
//   31 arkeolog/Fiorelli, 41 visitor, 42 kid. (Driver: r4driver.ts; QA: r4_qa.js.)
// Aturan 27: tiap karakter punya aksi/gestur baru sebelum pose apa pun diam 0,5 dtk —
//   loop (walk/run/write/dig/brush/trace/pull/pushHeavy) menutup shot penuh
//   (maxHold 0,03-0,33); aksi keyframe dilapisi nod/beat tiap ~0,5-0,8 dtk.
'use strict';
const SHOT = {
  1: { start: 0, chars: {
    11: [{ at: 0, name: 'pull', opt: { for: 2.53 } }],
    16: [{ at: 0, name: 'walk', opt: { speed: 1.0, for: 2.53 } }],
    17: [{ at: 0, name: 'walk', opt: { speed: 1.0, for: 2.53 } }],
  } },
  2: { start: 76, chars: {
    11: [{ at: 0, name: 'lift', opt: {} }, { at: 1.0, name: 'carry', opt: { for: 2.0 } }, { at: 2.2, name: 'nod', opt: {} }],
    12: [{ at: 0.5, name: 'carry', opt: { for: 2.5 } }, { at: 1.8, name: 'nod', opt: {} }, { at: 2.4, name: 'beat', opt: {} }],
    14: [{ at: 0, name: 'walk', opt: { speed: 0.66, for: 3.03 } }],
  } },
  3: { start: 167, chars: {
    11: [{ at: 0, name: 'shield', opt: {} }, { at: 1.5, name: 'nod', opt: {} }, { at: 2.2, name: 'beat', opt: {} }, { at: 2.77, name: 'point', opt: {} }],
    12: [{ at: 0.4, name: 'shield', opt: {} }, { at: 1.9, name: 'nod', opt: {} }, { at: 2.6, name: 'beat', opt: {} }],
    13: [{ at: 0.7, name: 'shield', opt: {} }, { at: 2.0, name: 'nod', opt: {} }, { at: 2.8, name: 'beat', opt: {} }],
  } },
  4: { start: 273, chars: {
    11: [{ at: 0, name: 'shield', opt: {} }, { at: 1.5, name: 'nod', opt: {} }, { at: 2.2, name: 'beat', opt: {} }, { at: 3.0, name: 'shield', opt: {} }, { at: 4.0, name: 'nod', opt: {} }],
    15: [{ at: 0, name: 'shock', opt: {} }, { at: 0.9, name: 'run', opt: { speed: 3.6, for: 3.33 } }],
  } },
  5: { start: 415, chars: {
    11: [{ at: 0, name: 'cower', opt: { hold: 2.0 } }, { at: 1.0, name: 'nod', opt: {} }, { at: 2.0, name: 'flinch', opt: {} }, { at: 2.7, name: 'nod', opt: {} }],
    12: [{ at: 0.5, name: 'cower', opt: { hold: 2.0 } }, { at: 1.4, name: 'nod', opt: {} }, { at: 2.3, name: 'flinch', opt: {} }],
    13: [{ at: 0.3, name: 'cower', opt: { hold: 2.0 } }, { at: 1.2, name: 'nod', opt: {} }, { at: 2.2, name: 'flinch', opt: {} }],
  } },
  6: { start: 514, chars: {
    11: [{ at: 0, name: 'cower', opt: { hold: 2.0 } }, { at: 2.2, name: 'run', opt: { speed: 2.25, for: 1.37 } }],
    12: [{ at: 0.5, name: 'cower', opt: { hold: 2.0 } }, { at: 2.5, name: 'flinch', opt: {} }],
    13: [{ at: 0.3, name: 'cower', opt: { hold: 2.0 } }, { at: 2.6, name: 'flinch', opt: {} }],
  } },
  7: { start: 621, chars: {
    11: [{ at: 0, name: 'stagger', opt: {} }, { at: 1.0, name: 'nod', opt: {} }, { at: 2.07, name: 'run', opt: { speed: 1.8, for: 0.9 } }],
  } },
  8: { start: 710, chars: {
    11: [{ at: 0, name: 'run', opt: { speed: 1.8, for: 1.17 } }, { at: 1.17, name: 'lift', opt: {} }, { at: 2.5, name: 'nod', opt: {} }],
    12: [{ at: 0, name: 'sad', opt: {} }, { at: 1.2, name: 'nod', opt: {} }, { at: 1.8, name: 'beat', opt: {} }, { at: 2.4, name: 'getUp', opt: {} }],
  } },
  9: { start: 806, chars: {
    21: [{ at: 0, name: 'point', opt: {} }, { at: 1.5, name: 'nod', opt: {} }, { at: 2.2, name: 'beat', opt: {} }],
  } },
  10: { start: 894, chars: {
    21: [{ at: 0, name: 'wave', opt: { for: 2.17 } }, { at: 1.0, name: 'nod', opt: {} }],
  } },
  11: { start: 959, chars: {
    21: [{ at: 0, name: 'write', opt: { for: 3.67 } }, { at: 1.8, name: 'nod', opt: {} }],
    22: [{ at: 0, name: 'sad', opt: {} }, { at: 0.7, name: 'point', opt: {} }, { at: 1.4, name: 'nod', opt: {} }, { at: 2.0, name: 'lookThrough', opt: {} }, { at: 2.7, name: 'beat', opt: {} }, { at: 3.2, name: 'nod', opt: {} }],
  } },
  12: { start: 1069, chars: {
    21: [{ at: 0, name: 'write', opt: { for: 1.03 } }, { at: 1.03, name: 'shield', opt: {} }, { at: 2.2, name: 'nod', opt: {} }],
    22: [{ at: 0, name: 'sad', opt: {} }, { at: 0.7, name: 'point', opt: {} }, { at: 1.4, name: 'nod', opt: {} }, { at: 2.0, name: 'lookThrough', opt: {} }, { at: 2.7, name: 'beat', opt: {} }],
  } },
  13: { start: 1167, chars: {
    31: [{ at: 0, name: 'trace', opt: { for: 3.43 } }, { at: 1.5, name: 'nod', opt: {} }, { at: 2.5, name: 'beat', opt: {} }],
  } },
  14: { start: 1270, chars: {
    31: [{ at: 0, name: 'brush', opt: { for: 2.67 } }, { at: 1.2, name: 'nod', opt: {} }, { at: 2.0, name: 'beat', opt: {} }],
  } },
  15: { start: 1350, chars: {
    31: [{ at: 0, name: 'walk', opt: { speed: 0.47, for: 2.57 } }, { at: 0, name: 'dig', opt: { for: 2.57 } }],
  } },
  16: { start: 1427, chars: {
    31: [{ at: 0, name: 'dig', opt: { for: 1.77 } }, { at: 0.8, name: 'nod', opt: {} }, { at: 1.77, name: 'brush', opt: { for: 2.53 } }, { at: 3.0, name: 'nod', opt: {} }],
  } },
  17: { start: 1556, chars: {
    31: [{ at: 0, name: 'pour', opt: {} }, { at: 1.2, name: 'nod', opt: {} }, { at: 2.0, name: 'beat', opt: {} }, { at: 2.6, name: 'pour', opt: {} }, { at: 3.8, name: 'nod', opt: {} }],
  } },
  18: { start: 1693, chars: {
    31: [{ at: 0, name: 'lift', opt: {} }, { at: 1.5, name: 'shock', opt: {} }, { at: 2.5, name: 'nod', opt: {} }],
  } },
  19: { start: 1792, chars: {
    41: [{ at: 0, name: 'point', opt: {} }, { at: 1.5, name: 'nod', opt: {} }, { at: 1.93, name: 'lift', opt: {} }, { at: 2.8, name: 'nod', opt: {} }],
    42: [{ at: 0.27, name: 'wave', opt: { for: 1.67 } }, { at: 1.93, name: 'point', opt: {} }, { at: 2.8, name: 'nod', opt: {} }],
  } },
  20: { start: 1892, chars: {
    41: [{ at: 0, name: 'walk', opt: { speed: 0.83, for: 3.6 } }, { at: 3.6, name: 'wave', opt: { for: 0.83 } }],
    42: [{ at: 0, name: 'walk', opt: { speed: 0.83, for: 3.6 } }, { at: 3.6, name: 'wave', opt: { for: 0.83 } }],
  } },
};
module.exports = { SHOT };
