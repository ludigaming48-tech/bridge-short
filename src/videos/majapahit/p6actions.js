'use strict';
// p6actions.js — aksi #6 Majapahit v2 untuk character_kit.js (hybrid, L 17:52).
// TIGA SUMBER:
//  (A) Salinan VERBATIM dari remotion-p5v4 r5actions.js / r5actions_examples.js
//      (sudah lolos lintAction + test reel + gate R5): handOver, receiveItem,
//      readScroll, kneel, carry, bowDeep.
//  (B) Port dari action_library.js (DERAJAT -> RADIAN; peta joint to->lean,
//      hn->head, ch->chest, hy->turn x0.5, sh/el sama, hp/kn dilipat ke crouch,
//      sq->sq, rx->rx; ry/rr dibuang kecuali perlu). Wind-up DITAMBAH bila
//      library tidak punya (syarat lintAction deliberate: antisipasi).
//      Gait (walk/walkSlow/walkTired/walkProud/march/run) TIDAK di-port sebagai
//      aksi — kit menanganinya lewat walkTo (speed + emosi): walkSlow 0.7,
//      walkTired 0.6 + emosi 'tired', walkProud 0.95 + 'determined',
//      march 1.1 + 'determined', run 2.1. (Alasan: loop kit diabaikan saat
//      berjalan — cabang loop hanya jalan bila speed<=0.06.)
//  (C) BARU via defineAction (otorisasi L 17:44): sumpah, carryLetter,
//      lightPoint, handToHilt, bowHead. waveSlow BUKAN aksi baru — wave
//      dengan play(name, {speed: 0.5}) (kit mendukung o.speed).
// Semua aksi di bawah lolos lintAction (cek bila file dijalankan langsung).
const { defineAction, K, lintAction, LOOPS } = require('./character_kit');

// ---- (A) VERBATIM R5 (jangan ubah angka — sudah terbukti di gate R5) ----

// handOver 1.2 dtk (library: sh 60->88, el 70->15, to 6, event release 0.6)
// -> S3 GM->utusan, S6 utusan->HW. Wind-up lean -0.08 (berlawanan +0.10).
defineAction({ name: 'handOver', kind: 'deliberate', dur: 1.2, events: [{ t: 0.6, ev: 'release' }], keys: [
  K(0.00, {}),
  K(0.20, { lean: -.08, shL: 1.0, elL: 1.2, shR: 1.0, elR: 1.2 }),
  K(0.50, { lean: .10, shL: 1.54, elL: .26, shR: 1.54, elR: .26, head: .05 }),
  K(0.70, { lean: .10, shL: 1.54, elL: .26, shR: 1.54, elR: .26 }),
  K(1.20, { lean: 0, shL: .17, elL: .17, shR: .17, elR: .17 }) ] });

// receiveItem 1.4 dtk hold (library: sh 80->75, el 40->80->100, hn 8->18,
// to 4, event grab 0.4) -> S3 utusan, S6 HW menerima surat.
defineAction({ name: 'receiveItem', kind: 'deliberate', dur: 1.4, hold: true, events: [{ t: 0.4, ev: 'grab' }], keys: [
  K(0.00, {}),
  K(0.20, { lean: -.06, shL: 1.40, elL: .70, shR: 1.40, elR: .70, head: .14 }),
  K(0.60, { lean: .12, shL: 1.31, elL: 1.40, shR: 1.31, elR: 1.40, head: .31 }),
  K(1.40, { lean: .12, shL: 1.05, elL: 1.75, shR: 1.05, elR: 1.75, head: .31 }) ] });

// readScroll 1.2 dtk hold (library: sh 75, el 70, hn 18, to 4) -> S5a buka lontar.
defineAction({ name: 'readScroll', kind: 'deliberate', dur: 1.2, hold: true, keys: [
  K(0.00, {}),
  K(0.20, { lean: -.06, shL: .4, elL: .5, shR: .4, elR: .5 }),
  K(0.40, { lean: .12, shL: 1.31, elL: 1.22, shR: 1.31, elR: 1.22, head: .31 }),
  K(1.20, { lean: .12, shL: 1.31, elL: 1.22, shR: 1.31, elR: 1.22, head: .31 }) ] });

// kneel 1.6 dtk hold (library: hpL 90, hpR 20, knL 140, knR 120, to 8,
// hn 16 -> crouch .85, lean .14, head .28) -> S5b juru tulis berlutut.
defineAction({ name: 'kneel', kind: 'deliberate', dur: 1.6, hold: true, keys: [
  K(0.00, {}),
  K(0.30, { lean: -.06 }),
  K(0.90, { crouch: .85, lean: .14, head: .28, shL: .26, shR: .26 }),
  K(1.60, { crouch: .85, lean: .14, head: .28 }) ] });

// kneelWrite 1.6 dtk hold (FIX8 #6, f1130): kneel VERBATIM R5 + tangan
// MENULIS (shR 1.0/elR 1.1 seperti write) — bukan kneel murni (tangan
// tersembunyi di balik meja, quill tak terlihat). Lengan kanan keluar CEPAT
// (K 0.45 penuh) supaya f1130 (0.37 dtk masuk) sudah di atas meja; tangan
// kiri menopang di tepi kertas (shL .5/elL .8). hold menjaga crouch .85
// untuk lightPoint berikutnya.
defineAction({ name: 'kneelWrite', kind: 'deliberate', dur: 1.6, hold: true, keys: [
  K(0.00, {}),
  K(0.20, { lean: -.06, crouch: .3 }),
  K(0.45, { crouch: .85, lean: .14, head: .28, shL: .5, elL: .8, shR: 1.0, elR: 1.1 }),
  K(1.60, { crouch: .85, lean: .14, head: .28, shL: .5, elL: .8, shR: 1.0, elR: 1.1 }) ] });

// carry: mengangkat beban ke dada lalu MENAHAN (hold:true) -> S4 pedagang-3
// memikul karung sambil jalan (dipakai bersama walkTo, pola walkPanic).
defineAction({ name: 'carry', kind: 'deliberate', dur: 3.0, hold: true, keys: [
  K(0.00, {}),
  K(0.25, { lean: .10, crouch: .08, shL: .4, elL: .6, shR: .4, elR: .6, head: .05 }),
  K(0.60, { lean: -.12, crouch: .05, shL: 1.2, elL: 1.4, shR: 1.15, elR: 1.35, head: -.05 }),
  K(3.00, { lean: -.12, crouch: .05, shL: 1.2, elL: 1.4, shR: 1.15, elR: 1.35, head: -.05 }) ] });

// bowDeep 2.0 dtk (r5actions_examples.js verbatim) -> S3/S6 hormat terima surat.
// Wind-up: menegak sedikit ke belakang (lean -.08) sebelum membungkuk dalam.
defineAction({ name: 'bowDeep', kind: 'deliberate', dur: 2.0, keys: [
  K(0.00, {}),
  K(0.25, { lean: -.08, head: -.1, shL: .2, shR: .2 }),
  K(0.80, { lean: .75, crouch: .1, head: .3, shL: -.1, shR: -.1, elL: .1, elR: .1 }),
  K(1.40, { lean: .72, head: .3 }),
  K(2.00, { lean: .03, head: 0, crouch: 0, shL: .08, shR: .08 }) ] });

// ---- (B) PORT DARI action_library.js (derajat -> radian) ----
// Peta: to->lean, hn->head, ch->chest, hy->turn (x0.5), sh/el sama (D2R),
// hp/kn->crouch ((hp+kn)/180), sq->sq, rx->rx. ry dibuang (lompat kecil).
// Wind-up ditambah bila library tidak punya (syarat lintAction deliberate).

// pullRope LOOP 1.0 dtk (library: to -22+5S, sh 80, el 40+25S, hp 30/-20,
// kn 20, hn 8) -> S4 pelaut menarik tali bergantian (fase beda per pelaut).
// S = sin(2*PI*t) (freq library 1.0).
LOOPS.pullRope = (t) => ({ lean: -.38 + .09 * Math.sin(t * 2 * Math.PI), crouch: .25,
  shL: 1.40, elL: .70 + .44 * Math.sin(t * 2 * Math.PI),
  shR: 1.40, elR: .70 + .44 * Math.sin(t * 2 * Math.PI), head: .14 });

// cheer LOOP 1.6 dtk (library: sh 160+-20, el 20, hn -10, hp 6, kn 20*(1-pos))
// -> S2 prajurit sorak setelah "mengusir", S4 pelaut-3. ry dibuang.
LOOPS.cheer = (t) => { const s = Math.sin(t * 2 * Math.PI * 1.6); return {
  shL: 2.79 + .35 * s, shR: 2.79 - .35 * s, elL: .35, elR: .35,
  head: -.17, crouch: .10, lean: -.05 }; };

// waveBig 1.8 dtk (library: sh 140, el 20->50->10->50, ry .04) -> S4 pedagang
// menjajakan (lengan naik penuh). Wind-up 0.10 (lengan sedikit ke belakang).
// Driver: kasus wave (waveK dari shR; shL ikut naik tapi toon wave satu lengan
// — lihat catatan driver).
defineAction({ name: 'waveBig', kind: 'deliberate', dur: 1.8, keys: [
  K(0.00, {}),
  K(0.10, { lean: -.05, shL: -.1, shR: -.1 }),
  K(0.20, { shL: 2.44, shR: 2.44, elL: .35, elR: .35 }),
  K(0.50, { elL: .87, elR: .87 }),
  K(0.80, { elL: .17, elR: .17 }),
  K(1.10, { elL: .87, elR: .87 }),
  K(1.80, { shL: .09, shR: .09, elL: .35, elR: .35 }) ] });

// pointFar 1.4 dtk hold (library: shR 70->110, elR 0, to -4->8, hn -4->-10,
// hy 1, rx .02) -> S2 Wijaya menunjuk kapal Mongol, S4 pelaut-3 ke cakrawala,
// S7 HW menuduh. Wind-up library (to -4) dipertahankan.
defineAction({ name: 'pointFar', kind: 'deliberate', dur: 1.4, hold: true, keys: [
  K(0.00, {}),
  K(0.15, { shR: 1.22, elR: 0, lean: -.07, head: -.07 }),
  K(0.40, { shR: 1.92, elR: 0, lean: .14, head: -.17, turn: .5, rx: .02 }),
  K(1.40, { shR: 1.92, elR: 0, lean: .14, head: -.17, turn: .5 }) ] });

// pointUp 1.2 dtk hold (library: shR 100->165, elR 0, hn -22, to -3->-5)
// -> menunjuk ke atas (cadangan; dipakai bila ada beat menunjuk langit).
// Wind-up 0.12 ditambah (library tanpa antisipasi: lean maju dulu).
defineAction({ name: 'pointUp', kind: 'deliberate', dur: 1.2, hold: true, keys: [
  K(0.00, {}),
  K(0.12, { lean: .06, shR: .3, elR: .5 }),
  K(0.15, { shR: 1.75, lean: -.05 }),
  K(0.40, { shR: 2.88, elR: 0, head: -.38, lean: -.09 }),
  K(1.20, { shR: 2.88, elR: 0, head: -.38, lean: -.09 }) ] });

// pointDown 1.2 dtk hold (library: shR 50->40, elR 0, hn 26, to -2->12)
// -> S2 Wijaya menunjuk tanah (1293), S9 petani menunjuk reruntuhan.
// Wind-up library (to -2) dipertahankan. Driver: kasus point (full 1.5) —
// pointK ~0.42 = lengan rendah, menunjuk ke depan-bawah.
defineAction({ name: 'pointDown', kind: 'deliberate', dur: 1.2, hold: true, keys: [
  K(0.00, {}),
  K(0.15, { shR: .87, lean: -.03 }),
  K(0.40, { shR: .70, elR: 0, head: .45, lean: .21 }),
  K(1.20, { shR: .70, elR: 0, head: .45, lean: .21 }) ] });

// presentExplain 2.4 dtk (library: sh 55/60->50/95->75/60->55/85, el 70/65->
// 60/30->40/70->60/40, ch 6->-6->4) -> S4 pedagang-0 menjajakan roti.
// Antisipasi dari osilasi chest (6 -> -6). Driver: kasus reach (full 1.66).
defineAction({ name: 'presentExplain', kind: 'deliberate', dur: 2.4, keys: [
  K(0.00, {}),
  K(0.20, { shL: .96, shR: 1.05, elL: 1.22, elR: 1.13 }),
  K(0.70, { shL: .87, shR: 1.66, elL: 1.05, elR: .52, chest: .10 }),
  K(1.30, { shL: 1.31, shR: 1.05, elL: .70, elR: 1.22, chest: -.10 }),
  K(1.90, { shL: .96, shR: 1.48, elL: 1.05, elR: .70, chest: .07 }),
  K(2.40, { shL: .17, shR: .17, elL: .17, elR: .17, chest: 0 }) ] });

// fistRaise 1.5 dtk hold (library: shR 90->172, elR 90->12, to -3->-6,
// hn -8) -> cadangan sumpah (kepalan, BUKAN telapak terbuka).
// Wind-up 0.10 ditambah (library tanpa antisipasi).
defineAction({ name: 'fistRaise', kind: 'deliberate', dur: 1.5, hold: true, keys: [
  K(0.00, {}),
  K(0.10, { lean: .10, shR: .3, elR: .5 }),
  K(0.20, { shR: 1.57, elR: 1.57, lean: -.05 }),
  K(0.50, { shR: 3.00, elR: .21, lean: -.10, head: -.14 }),
  K(1.50, { shR: 3.00, elR: .21, lean: -.10, head: -.14 }) ] });

// bow 2.2 dtk (library: to -4->42, hn 26, sh -8) -> S3/S7/S10 hormat/perpisahan.
// Wind-up library (to -4) dipertahankan. Driver: tanpa kasus K (tilt cap +
// crouch + headTilt, seperti bowDeep R5).
defineAction({ name: 'bow', kind: 'deliberate', dur: 2.2, keys: [
  K(0.00, {}),
  K(0.20, { lean: -.07 }),
  K(0.80, { lean: .73, head: .45, shL: -.14, shR: -.14 }),
  K(1.40, { lean: .73, head: .45 }),
  K(2.20, { lean: 0, head: 0, shL: 0, shR: 0 }) ] });

// gasp 1.5 dtk reflex (library: to 3->-8, hn -6, shR 100, elR 150, shL 20,
// elL 40, event gasp 0.25) -> S9 petani + F2 di "runtuh" (reaksi <=0,3 dtk).
// Wajah ditambah (eye/brow/mouth) — library tanpa wajah, linter reflex
// memperingatkan. Driver: kasus shock/cover (coverK dari maxArm).
defineAction({ name: 'gasp', kind: 'reflex', dur: 1.5, events: [{ t: 0.25, ev: 'gasp' }], keys: [
  K(0.00, {}),
  K(0.10, { lean: .05 }),
  K(0.25, { lean: -.14, head: -.10, shR: 1.75, elR: 2.62, shL: .35, elL: .70, eye: 1, brow: .8, mouth: .6 }),
  K(0.70, { lean: -.09, shR: 1.66, elR: 2.65 }),
  K(1.50, { lean: -.05, shR: 1.48, elR: 2.62 }) ] });

// noticeLook 1.4 dtk hold (library: hy 0.2->1, hn -10, to -2->-5) -> S1
// "Ke mana?", S5 HW, S8 pedagang (ke masjid), S9 petani. Wind-up 0.06
// ditambah (library tanpa antisipasi: menoleh sebaliknya dulu).
// Driver: kasus noticeLook (fo.look = 7 — pupil ke arah counterpart).
defineAction({ name: 'noticeLook', kind: 'deliberate', dur: 1.4, hold: true, keys: [
  K(0.00, {}),
  K(0.06, { lean: .05, turn: -.15 }),
  K(0.12, { turn: .1, lean: -.03 }),
  K(0.35, { turn: .5, head: -.17, lean: -.09 }),
  K(1.40, { turn: .5, head: -.17, lean: -.09 }) ] });

// shakeFist 1.8 dtk (library: shR 100->135->125->135, elR 100->90->100->90,
// to 4->10, hn 8) -> S7 Wijaya menantang (ganti grin). Wind-up 0.10 ditambah.
// Driver: kasus point (pointK dari shR — lengan terangkat; goyangan siku
// tidak terbaca di toon, lengan terangkat + wajah marah yang terbaca).
defineAction({ name: 'shakeFist', kind: 'deliberate', dur: 1.8, keys: [
  K(0.00, {}),
  K(0.10, { lean: -.06, shR: -.1 }),
  K(0.20, { shR: 1.75, elR: 1.75, lean: .07 }),
  K(0.45, { shR: 2.36, elR: 1.57, lean: .17, head: .14 }),
  K(0.70, { shR: 2.18, elR: 1.75 }),
  K(0.95, { shR: 2.36, elR: 1.57 }),
  K(1.80, { shR: .17, elR: .17, lean: 0, head: 0 }) ] });

// proudStance 1.5 dtk hold (library: to -3->-6, hn -8, sh 25, el 115,
// sq .03) -> S2 Wijaya dada tegak setelah kemenangan. Wind-up 0.30 diubah
// jadi lean MAJU (library to -3 searah dengan main — gagal linter).
// Driver: tanpa kasus K (tilt + headTilt + expr 'determined').
defineAction({ name: 'proudStance', kind: 'deliberate', dur: 1.5, hold: true, keys: [
  K(0.00, {}),
  K(0.30, { lean: .06, head: .05 }),
  K(0.80, { lean: -.10, head: -.14, shL: .44, shR: .44, elL: 2.01, elR: 2.01, sq: .03 }),
  K(1.50, { lean: -.10, head: -.14, shL: .44, shR: .44, elL: 2.01, elR: 2.01, sq: .03 }) ] });

// relaxExhale 1.8 dtk (library: to -4->8->4, hn -4->10->4, sq .03->-.04->0)
// -> S6 utusan lega setelah serah surat (ganti expr "relief" toon).
// Wind-up library (to -4 = tarik napas) dipertahankan.
defineAction({ name: 'relaxExhale', kind: 'deliberate', dur: 1.8, keys: [
  K(0.00, {}),
  K(0.30, { lean: -.07, head: -.07, sq: .03 }),
  K(1.00, { lean: .14, head: .17, sq: -.04, shL: 0, shR: 0 }),
  K(1.80, { lean: .07, head: .07, sq: 0 }) ] });

// pickUp 1.6 dtk (library: to 10->55, hp 25/20, kn 35/30, sh 80, el 20->60,
// hn 15, event grab 0.8) -> S10a tangan anak mengambil surat dari bata.
// Wind-up 0.10 ditambah. Driver: kasus reach (full 1.40); TILT_CAP tetap
// 12 (tekuk 55 dtk diwakili crouch + reach, bukan lean menyamping — R5fix2).
defineAction({ name: 'pickUp', kind: 'deliberate', dur: 1.6, events: [{ t: 0.8, ev: 'grab' }], keys: [
  K(0.00, {}),
  K(0.10, { lean: -.06, head: -.05 }),
  K(0.20, { lean: .17 }),
  K(0.60, { lean: .96, crouch: .33, shL: 1.40, shR: 1.40, elL: .35, elR: .35, head: .26 }),
  K(0.80, { elL: 1.05, elR: 1.05 }),
  K(1.60, { lean: .17, crouch: .03, shL: 1.05, shR: 1.05, elL: 1.40, elR: 1.40, head: .07 }) ] });

// shadeEyes 1.2 dtk hold (library: shR 110->140, elR 100->130, hn -3, hy 1,
// to 4) -> S9 petani melindungi mata (port flag `shield` cast.ts case 9).
// Wind-up 0.12 ditambah. Driver: kasus shield (shieldK dari maxArm).
defineAction({ name: 'shadeEyes', kind: 'deliberate', dur: 1.2, hold: true, keys: [
  K(0.00, {}),
  K(0.12, { lean: -.05, shR: .3 }),
  K(0.25, { shR: 1.92, elR: 1.75 }),
  K(0.50, { shR: 2.44, elR: 2.27, head: -.05, turn: .5, lean: .12 }),
  K(1.20, { shR: 2.44, elR: 2.27, head: -.05, turn: .5, lean: .12 }) ] });

// ---- (C) BARU via defineAction (otorisasi L 17:44) ----

// sumpah 1.7 dtk hold -> S3b Gajah Mada bersumpah Palapa (gong 20,23 dtk).
// BUKAN wave (melambai salah baca), BUKAN fistRaise (kepalan — sumpah =
// telapak terbuka, lengan lurus ke atas, dagu naik, tahan 1 dtk).
// Driver: kasus point (pointK dari shR 2.88 -> jenuh 1.0, lengan tegak).
defineAction({ name: 'sumpah', kind: 'deliberate', dur: 1.7, hold: true, keys: [
  K(0.00, {}),
  K(0.30, { lean: -.06, shR: .5, elR: 1.0, head: -.05 }),
  K(0.70, { lean: .10, shR: 2.88, elR: .05, head: -.20 }),
  K(1.70, { lean: .10, shR: 2.88, elR: .05, head: -.20 }) ] });

// carryLetter 2.0 dtk hold -> S1 utusan LARI sambil memegang surat di dada.
// Tangan kanan memegang surat (shR 1.2/elR 1.4, seperti carry); tangan kiri
// MEMOMPA seperti lari (pola walkPanic: shL +-0.79 bergantian — osilasi ini
// sekaligus antisipasi linter). Dipakai bersama walkTo(run) + diulang tiap
// 2 dtk selama lari (re-play beat). Driver: kasus carryLetter (liftK +
// prop "letter"). Di B1c lepas ke lift.
defineAction({ name: 'carryLetter', kind: 'deliberate', dur: 2.0, hold: true, keys: [
  K(0.00, { lean: .15, crouch: .05, shR: 1.2, elR: 1.4, shL: 0, elL: 1.05 }),
  K(0.50, { lean: .15, crouch: .05, shR: 1.2, elR: 1.4, shL: .79, elL: 1.05 }),
  K(1.00, { lean: .15, crouch: .05, shR: 1.2, elR: 1.4, shL: -.79, elL: 1.05 }),
  K(1.50, { lean: .15, crouch: .05, shR: 1.2, elR: 1.4, shL: .79, elL: 1.05 }),
  K(2.00, { lean: .15, crouch: .05, shR: 1.2, elR: 1.4, shL: 0, elL: 1.05 }) ] });

// lightPoint 1.2 dtk hold -> S5b juru tulis menyentuh titik peta dengan quill
// -> event 'ignite' (titik menyala, world.ts) -> quill pindah ke titik berikut.
// Dipakai berurutan 3x setelah kneel (hold menjaga crouch .85 tetap — tanpa
// hold, _restBody menegakkan karakter di antara sentuhan).
// Driver: kasus lightPoint (reachK + prop "quill" + touch).
defineAction({ name: 'lightPoint', kind: 'deliberate', dur: 1.2, hold: true, events: [{ t: 0.5, ev: 'ignite' }], keys: [
  K(0.00, {}),
  K(0.20, { lean: -.05, shR: .5, elR: 1.2 }),
  K(0.50, { lean: .25, shR: 1.31, elR: .5, head: .25 }),
  K(0.80, { lean: .25, shR: 1.31, elR: .5, head: .25 }),
  K(1.20, { lean: .10, shR: .8, elR: .8 }) ] });

// handToHilt 1.0 dtk hold -> S7b prajurit-2 tangan ke gagang senjata (ancaman,
// BUKAN menyerang — swingSword terlalu jauh). Wind-up bahu turun dulu.
// Driver: kasus handToHilt (liftK 0.2 TETAP — tangan di pinggang/gagang;
// toon tidak punya cabang pinggang; angka ini HARUS dibuktikan still Tahap 0.5).
defineAction({ name: 'handToHilt', kind: 'deliberate', dur: 1.0, hold: true, keys: [
  K(0.00, {}),
  K(0.15, { lean: -.05, shR: .3, elR: 1.0 }),
  K(0.40, { lean: .08, shR: .9, elR: 1.9, head: .15, turn: .4 }),
  K(1.00, { lean: .08, shR: .9, elR: 1.9, head: .15, turn: .4 }) ] });

// bowHead 1.2 dtk hold -> S7a pembesar menunduk duka, S9b petani close
// "lenyap dari peta". Kepala menunduk 25 dtk + bahu turun. BUKAN bow
// (membungkuk badan — terlalu besar) atau slump (lunglai — terlalu kolaps).
// Driver: tanpa kasus K (headTilt 25 dtk + lean, dalam cap 35/12).
// FIX8 #6 (f1966): DIPERDALAM head .44->.6 (34 dtk) + lean .10->.25 (14 dtk);
// TILT_CAP bowHead 12->30 (driver) supaya lean .25 tidak dijepit 12 dtk.
// Tanpa ini kepala tegak di ~20%H (f1966 LEMAH).
defineAction({ name: 'bowHead', kind: 'deliberate', dur: 1.2, hold: true, keys: [
  K(0.00, {}),
  K(0.20, { head: -.05 }),
  K(0.50, { head: .6, lean: .25 }),
  K(1.20, { head: .6, lean: .25 }) ] });

if (require.main === module) {
  const { ACTIONS } = require('./character_kit');
  const names = ['handOver', 'receiveItem', 'readScroll', 'kneel', 'kneelWrite', 'carry', 'bowDeep',
    'pullRope', 'cheer', 'waveBig', 'pointFar', 'pointUp', 'pointDown', 'presentExplain',
    'fistRaise', 'bow', 'gasp', 'noticeLook', 'shakeFist', 'proudStance', 'relaxExhale',
    'pickUp', 'shadeEyes', 'sumpah', 'carryLetter', 'lightPoint', 'handToHilt', 'bowHead'];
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
