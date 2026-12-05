/* new_actions_examples.js - CONTOH aksi baru yang ditulis agent lewat defineAction.
   Pakai file ini sebagai TEMPLATE. Tiap aksi baru: deskripsi singkat, pose utama
   (siluet jelas), anticipation, hold, events bila perlu. Lalu jalankan selftest.js. */
'use strict';
const { defineAction, registerAction } = require('./action_authoring.js');
const { absv, addv, ease } = require('./character_actions.js');

/* 1) flinch: terpental ke belakang kena hembusan ledakan, tangan melindungi wajah */
// P5v4 R5: antisipasi .45->.20, dur .14->.10; t=0 torso.rot -.35->-.22,
// face.eye .15->.50, face.mouth .7->.45; t=.35 torso.rot -.12->-.08.
// (Dari cower 28,6° ini ayunan ~48° dalam ~4 frame + grimace = terbaca ketawa.)
defineAction('flinch', {
  anticipation: { amount: .2, dur: .1 },                      // condong ke depan dulu sebelum terhempas
  poses: [
    { t: 0,  'torso.rot': -.22, 'head.rot': .3, 'armL.sh': 2.5, 'armR.sh': 2.7, 'armL.el': 2.3, 'armR.el': 2.1,
      'legL.hip': .3, 'legR.hip': -.25, 'root.x': -.15, 'face.eye': .5, 'face.mouth': .45, 'face.brow': .6, k: 420, c: 20 },
    { t: .35, 'torso.rot': -.08, 'root.x': -.05, 'armL.sh': 2.0, 'armR.sh': 2.2, 'face.eye': .5, 'face.mouth': .3 },
  ],
  hold: .5,
  events: [{ t: 0, type: 'impact', power: .4 }],   // (waktu event ikut digeser oleh antisipasi)
}, { tags: ['ledakan', 'bahaya'], description: 'terhempas ledakan, lengan melindungi wajah' });

/* 2) stagger: terhuyung (kehilangan keseimbangan tapi tidak jatuh) */
// P5v4 R5: t=0 -.3->-.18, t=.3 +.25->+.15, t=.6 -.1->-.06; mouth .8->.5; hold .4->.3.
defineAction('stagger', {
  anticipation: { amount: .2, dur: .1 },
  poses: [
    { t: 0,  'torso.rot': -.18, 'armL.sh': 1.0, 'armR.sh': 1.7, 'armL.el': .3, 'armR.el': .2, 'legL.hip': .35, 'legR.hip': -.1, 'face.mouth': .5, 'face.brow': .7, k: 300, c: 18 },
    { t: .3, 'torso.rot': .15, 'armL.sh': .3, 'armR.sh': .6, 'legL.hip': -.3, 'legR.hip': .3, 'root.x': .05, 'head.rot': .2 },
    { t: .6, 'torso.rot': -.06, 'armL.sh': .8, 'armR.sh': .4, 'legL.hip': .1, 'legR.hip': -.1, 'face.mouth': .3 },
  ],
  hold: .3,
}, { tags: ['keseimbangan'], description: 'terhuyung lalu pulih' });

/* 3) pushHeavy: mendorong benda berat (LOOP) - langkah kecil, badan condong, lengan lurus */
registerAction('pushHeavy', () => ({
  keys: [{ t: 0, 'armL.sh': 1.4, 'armR.sh': 1.45, 'armL.el': 0, 'armR.el': .05, 'torso.rot': .5, 'head.rot': .1, 'face.brow': -.5, 'face.mouth': .35, 'face.smile': -.3 }],
  loop: { for: 3, fn: (lt, add, ch, f, h, st) => {
    st.p = (st.p || 0) + h / .9;                                  // 1 siklus = 0,9 dtk (langkah berat & lambat)
    const u = st.p % 1, s = Math.sin(2 * Math.PI * u);
    absv(add, ch, 'legL.hip', .28 * s, f); absv(add, ch, 'legR.hip', -.28 * s, f);
    absv(add, ch, 'legL.knee', .25 * Math.max(0, Math.cos(2 * Math.PI * u)), f); absv(add, ch, 'legR.knee', .25 * Math.max(0, -Math.cos(2 * Math.PI * u)), f);
    addv(add, 'torso.rot', .04 * Math.sin(4 * Math.PI * u), f);   // badan bergoyang karena beban
    addv(add, 'armL.sh', .06 * Math.sin(4 * Math.PI * u), f);
    ch.lockGround = true; ch.worldX += .18 * h * f;               // maju sangat pelan
  } },
}), { tags: ['loop', 'tenaga'], description: 'mendorong benda berat, langkah kecil, badan condong' });
