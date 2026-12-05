/* r4_new_actions.js - aksi baru R4 Pompeii (via defineAction/registerAction).
   Workflow wajib (L 14:38): defineAction -> validateAction -> preview (poses.json)
   -> registerAction -> selftest.js (gerbang regresi). File ini di-require oleh
   selftest.js (setelah new_actions_examples.js) + disalin ke src/videos/pompeii/
   sebagai r4actions.js untuk dipakai driver R4. */
'use strict';
const { defineAction, registerAction } = require('./action_authoring.js');
const { absv, addv } = require('./character_actions.js');

/* 1) shield: melindungi mata + mendongak ke gunung (S3 Titus + S11c Pliny).
   Tangan kanan ke dahi (armR.sh 2.5, siku tekuk 2.0), kepala ke belakang
   (head.rot -0.35 = mendongak), badan sedikit condong ke belakang. */
defineAction('shield', {
  anticipation: { amount: .25, dur: .12 },
  poses: [
    { t: 0, 'armR.sh': 2.5, 'armR.el': 2.0, 'armL.sh': 0.3, 'armL.el': 0.4,
      'head.rot': -0.35, 'torso.rot': -0.08, 'face.brow': 0.5, 'face.eye': 1.0,
      'face.mouth': 0.3, 'face.lookY': 0.5, k: 420, c: 20 },
    { t: .5, 'armR.sh': 2.45, 'armR.el': 2.05, 'head.rot': -0.3, 'torso.rot': -0.06, 'face.mouth': 0.2 },
  ],
  hold: .6,
}, { tags: ['menatap', 'gunung'], description: 'melindungi mata, mendongak ke gunung' });

/* 2) brush: menyikat dinding/cetakan (LOOP) — sapuan melingkar lebar (S14/S16).
   Lengan kanan ke depan (sh 1.1, siku 1.2), sapuan bahu +-0.25 rad (~15%H
   peak-to-peak) + pergelangan melingkar; kepala mengikuti. */
registerAction('brush', () => ({
  keys: [{ t: 0, 'armR.sh': 1.1, 'armR.el': 1.2, 'armL.sh': 0.5, 'armL.el': 0.6,
    'torso.rot': 0.2, 'head.rot': 0.25, 'face.lookY': -0.5, 'face.brow': -0.2 }],
  loop: { for: 3, fn: (lt, add, ch, f) => {
    const w = lt * 2 * Math.PI * 1.2;   // 1,2 Hz sapuan melingkar
    absv(add, ch, 'armR.sh', 1.1 + 0.25 * Math.sin(w), f);
    absv(add, ch, 'armR.el', 1.2 + 0.15 * Math.cos(w), f);
    addv(add, 'armR.wr', 0.5 * Math.sin(w + Math.PI / 2), f);
    absv(add, ch, 'head.rot', 0.25 + 0.05 * Math.sin(lt * 2 * Math.PI * 0.6), f);
    absv(add, ch, 'torso.rot', 0.2 + 0.02 * Math.sin(w), f);
  } },
}), { tags: ['loop', 'halus'], description: 'menyikat dinding, sapuan melingkar' });

/* 3) trace: menelusuri strata (LOOP) — lengan lurus menyapu horizontal (S13).
   Lengan kanan lurus ke depan (sh 1.3, siku 0.3), sapuan bahu +-0.25 rad
   (0,8 Hz, lambat + teliti); kepala + tatapan mengikuti tangan. */
registerAction('trace', () => ({
  keys: [{ t: 0, 'armR.sh': 1.3, 'armR.el': 0.3, 'armL.sh': 0.4, 'armL.el': 0.3,
    'torso.rot': 0.15, 'head.rot': 0.1, 'face.lookX': 0.5, 'face.brow': -0.2 }],
  loop: { for: 3, fn: (lt, add, ch, f) => {
    const w = lt * 2 * Math.PI * 0.8;   // 0,8 Hz sapuan lambat sepanjang dinding
    absv(add, ch, 'armR.sh', 1.3 + 0.25 * Math.sin(w), f);
    absv(add, ch, 'armR.el', 0.3 + 0.1 * Math.cos(w), f);
    absv(add, ch, 'head.rot', 0.1 + 0.08 * Math.sin(w), f);
    absv(add, ch, 'face.lookX', 0.5 + 0.2 * Math.sin(w), f);
    absv(add, ch, 'torso.rot', 0.15 + 0.03 * Math.sin(w), f);
  } },
}), { tags: ['loop', 'teliti'], description: 'menelusuri lapisan, sapuan horizontal' });

/* 4) pull: menarik benda berat ke arah badan (LOOP) — kebalikan pushHeavy (S1 Titus menarik peel).
   Lengan mulai terentang (1.4) lalu menarik ke badan (0.6-1.4), badan condong ke
   belakang, langkah kecil mundur (worldX -= 0.15 m/dtk). */
registerAction('pull', () => ({
  keys: [{ t: 0, 'armL.sh': 1.4, 'armR.sh': 1.45, 'armL.el': 0.1, 'armR.el': 0.05, 'torso.rot': -0.3, 'head.rot': -0.05, 'face.brow': -0.4, 'face.mouth': 0.3 }],
  loop: { for: 3, fn: (lt, add, ch, f, h, st) => {
    st.p = (st.p || 0) + h / 1.1;                                  // 1 siklus = 1,1 dtk (tarikan berat)
    const u = st.p % 1, s = Math.sin(2 * Math.PI * u);
    absv(add, ch, 'armL.sh', 1.0 + 0.4 * s, f); absv(add, ch, 'armR.sh', 1.05 + 0.4 * s, f);
    absv(add, ch, 'armL.el', 0.3 + 0.3 * Math.max(0, Math.cos(2 * Math.PI * u)), f); absv(add, ch, 'armR.el', 0.3 + 0.3 * Math.max(0, -Math.cos(2 * Math.PI * u)), f);
    absv(add, ch, 'legL.hip', 0.25 * s, f); absv(add, ch, 'legR.hip', -0.25 * s, f);
    absv(add, ch, 'legL.knee', 0.2 * Math.max(0, Math.cos(2 * Math.PI * u)), f); absv(add, ch, 'legR.knee', 0.2 * Math.max(0, -Math.cos(2 * Math.PI * u)), f);
    addv(add, 'torso.rot', -0.3 + 0.04 * Math.sin(4 * Math.PI * u), f);
    ch.lockGround = true; ch.worldX -= 0.15 * h * f;               // mundur pelan sambil menarik
  } },
}), { tags: ['loop', 'tenaga'], description: 'menarik benda berat, langkah mundur, badan condong ke belakang' });
