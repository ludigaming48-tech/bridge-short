'use strict';
// p6beats.js — jadwal beat #6 Majapahit v2 (kit baru character_kit.js).
// Format: P6SHOT[id] = { start, tone, opp, chars: { whoI: [beat] } }.
// beat = { t, action, emotion, tone?, opp?, event?, dir?, walk?, speed? }.
//   t: detik lokal dalam shot (lintBeats memakai `t` langsung).
//   action: nama aksi kit (ACTIONS/LOOPS p6actions.js) atau 'walk'/'run'
//     (-> walkTo). 'walk'/'run' + emosi = varian gait library:
//     walkSlow = walk 0.7 m/dtk; walkTired = walk 0.6-0.8 + emosi 'tired';
//     walkProud = walk 0.95 + 'determined'; march = walk 1.1 + 'determined';
//     run = run 2.1 (S1) — gait TIDAK di-port sebagai aksi (loop kit
//     diabaikan saat berjalan; walkTo + emosi yang membawa postur).
//   walk: {dist, speed, mode} — jarak (m) sepanjang arah hadap; driver
//     mengakumulasi kx. Beat dengan action + walk = aksi deliberate +
//     walkTo bersamaan (pola walkPanic R5, digeneralisasi driver).
//   speed: pengali kecepatan play() (wave speed 0.5 = waveSlow — BUKAN aksi baru).
//   tone: 'tragic' | 'neutral' (default = tone shot). opp: lawan main.
//   Kata (say) TIDAK di sini — TIDAK ADA pembicara di layar (VO narasi
//   off-screen); p6words.js = WORDS kosong.
// Sumber beat: p6v2-beat-plan.md §3 (tabel per shot) + addendum §11 (verifikasi
// master). Emosi memakai tabel EMOTIONS kit (TRAGIC_SAFE untuk tone tragic).
// CATATAN WAKTU (shot relatif, detik):
//   S1: lari 16 m KODE LAMA diganti rantai beat — lari 5.9 m (0-2.8 dtk) ->
//     walkSlow 1.9 m (2.8-5.5) -> STOP + noticeLook/lift (5.84+). Total 7.8 m,
//     BUKAN 16 m. Kamera S1a HARUS mengikuti worldX driver (Commit 5),
//     bukan runnerAt() linear lagi — kalau tidak, kamera lari mendahului tokoh.
//   S6: relaxExhale (beat plan B6b) DICABUT — shot hanya 5.83 dtk; handOver
//     3.0 + bowDeep 4.2-5.83 sudah penuh; lega dibawa settle bowDeep + lift HW.
//   S9b: bowHead t=4.0 butuh CUT kamera (Commit 5): aerial S9b dibatasi ~2 dtk,
//     lalu cut ke ground close petani untuk 2.2 dtk terakhir.
//   S2: GM (31) masuk di akhir S2 (jembatan ke S3) — cast.ts Commit 4 WAJIB
//     menambah put GM di S2 (S2b wide). S10a: anak (101) HARUS ada di S10a
//     (tangan masuk frame pickUp t=1.5) — cast.ts Commit 4.
//   S6 warga: whoI 65-69 (loop lama 60+i TABRAKAN dengan utusan 61 + HW 62 —
//     Commit 4 menomori ulang warga jadi 65+i).
const P6SHOT = {
  // S1 HOOK (f0-234; 0,00-7,802 dtk) — "Kerajaan terbesar... Ke mana hilangnya Majapahit?"
  1: { start: 0, tone: 'neutral', opp: 'jalan + surat', chars: {
    11: [{ t: 0, action: 'carryLetter', emotion: 'serious', opp: 'surat', walk: { dist: 5.9, speed: 2.1, mode: 'run' } }, // B1a: lari + surat di dada
      { t: 2.0, action: 'carryLetter', emotion: 'serious' }, // re-play: pompa lengan lanjut (dur 2.0)
      { t: 2.8, action: 'walk', emotion: 'sad', walk: { dist: 2.3, speed: 0.85, mode: 'walk' } }, // FIX9b: walkSlow 1.9m@0.7 -> 2.3m@0.85 (durasi TETAP 2,71 dtk; fase langkah di f120 bergeser ~0,11 siklus dari titik double-support ke puncak angkat — f120 firsthand: kedua kaki di tanah)
      { t: 4.2, action: 'bowHead', emotion: 'grief' }, // B1b: kepala menunduk di "reruntuhan"
      { t: 5.84, action: 'noticeLook', emotion: 'shocked', opp: 'surat' }, // B1c: STOP -> "Ke mana?"
      { t: 6.5, action: 'lift', emotion: 'curious', opp: 'surat' }], // B1c: surat diangkat, wajah serius
  } },
  // S2 1293 (f234-474; 7,802-15,796 dtk) — "Semuanya berawal 1293: Raden Wijaya..."
  2: { start: 234, tone: 'neutral', opp: 'kapal Mongol', chars: {
    21: [{ t: 0, action: 'lookUp', emotion: 'serious' }, { t: 1.5, action: 'pointDown', emotion: 'serious', opp: 'tanah' }, // B2a: "berawal 1293"
      { t: 3.32, action: 'pointFar', emotion: 'determined', opp: 'kapal Mongol' }, // B2b: menunjuk kapal
      { t: 5.51, action: 'proudStance', emotion: 'determined' }], // B2c: dada tegak setelah kemenangan
    22: [{ t: 5.51, action: 'cheer', emotion: 'happy' }], // B2c: prajurit sorak (setelah "mengusir")
    23: [{ t: 3.32, action: 'walk', emotion: 'determined', walk: { dist: 3.0, speed: 0.64, mode: 'walk' } }], // B2b: prajurit march maju
    24: [{ t: 0, action: 'walk', emotion: 'tired', walk: { dist: 2.8, speed: 1.25, mode: 'walk' } }], // FIX9a: diagonal 2,8 m ke sudut candi (dulu 10 m lurus utara dari DALAM tapak — tersembunyi)
    25: [{ t: 0.3, action: 'walk', emotion: 'tired', walk: { dist: 2.8, speed: 1.25, mode: 'walk' } }], // Mongol-2 (stagger 0.3 dtk)
    31: [{ t: 5.51, action: 'walk', emotion: 'determined', walk: { dist: 2.0, speed: 0.95, mode: 'walk' } }], // B2c: GM walkProud masuk (jembatan ke S3; cast Commit 4)
  } },
  // S3 SUMPAH (f474-728; 15,796-24,252 dtk) — "Datang Gajah Mada. Tahun 1336, ia bersumpah..."
  3: { start: 474, tone: 'tragic', opp: 'sumpah Palapa', chars: {
    31: [{ t: 0, action: 'walk', emotion: 'determined', walk: { dist: 2.0, speed: 0.95, mode: 'walk' } }, // B3a: GM walkProud masuk istana
      { t: 1.46, action: 'sumpah', emotion: 'determined' }, // B3b: sumpah (gong 20,23 dtk)
      { t: 4.43, action: 'handOver', emotion: 'determined', opp: 'surat' }], // B3c: serah surat
    32: [{ t: 0, action: 'bow', emotion: 'serious' }], // B3a: HW/pembesar bow hormat
    33: [{ t: 4.43, action: 'bow', emotion: 'serious' }], // B3c: Wijaya bow menyaksikan serah surat
    34: [{ t: 4.43, action: 'receiveItem', emotion: 'serious', walk: { dist: 1.0, speed: 1.0, mode: 'walk' } }, // B3c: utusan melangkah + menerima — FIX6g: dist 1,8->1,0 (base kini (1,2,11,2); 1,8 m menabrak GM; tiba f637, tangan bertemu GM di f625)
      { t: 6.36, action: 'lift', emotion: 'serious', opp: 'surat' }, // surat diangkat — FIX7: t 5,83→6,36 (jendela surat utusan u≥0,75 = f665; lift lama mulai f649, 16f SEBELUM jendela → surat di orang salah di f661)
      { t: 7.43, action: 'bowDeep', emotion: 'serious' }], // bowDeep hormat (terpotong akhir shot — bend dalam terlihat)
  } },
  // S4 PUNCAK (f728-1020; 24,252-33,994 dtk) — "Di bawah Hayam Wuruk... Sumatra sampai Papua."
  4: { start: 728, tone: 'neutral', opp: 'armada + pasar', chars: {
    41: [{ t: 0, action: 'pullRope', emotion: 'determined' }], // B4a: pelaut-1 tarik tali
    42: [{ t: 0.5, action: 'pullRope', emotion: 'determined' }], // B4a: pelaut-2 bergantian (fase +0.5 dtk)
    43: [{ t: 1.16, action: 'pointFar', emotion: 'awe', opp: 'armada' }, // B4b: menunjuk cakrawala/armada
      { t: 3.0, action: 'cheer', emotion: 'happy' }], // B4b: sorak di "puncak"
    44: [{ t: 6.58, action: 'presentExplain', emotion: 'determined', opp: 'roti' }], // B4c: pedagang-0 menjajakan roti
    45: [{ t: 6.58, action: 'waveBig', emotion: 'happy' }], // B4c: pedagang-1 menjajakan (dipertahankan dari staging lama)
    46: [{ t: 6.58, action: 'pour', emotion: 'neutral', opp: 'kendi' }], // B4c: pedagang-2 menuang kendi (dipertahankan)
    47: [{ t: 6.58, action: 'carry', emotion: 'neutral', walk: { dist: 2.2, speed: 0.9, mode: 'walk' } }], // B4c: pedagang-3 memikul karung + jalan
  } },
  // S5 KITAB (f1020-1232; 33,994-41,054 dtk) — "Kitab Nagarakretagama, 1365, mencatat 98 daerah..."
  5: { start: 1020, tone: 'tragic', opp: 'kitab + peta', chars: {
    51: [{ t: 0, action: 'readScroll', emotion: 'serious' }, // B5a: buka lontar
      { t: 1.2, action: 'write', emotion: 'serious' }, // B5a: write loop (quill di lontar)
      { t: 3.3, action: 'kneelWrite', emotion: 'serious' }, // B5b: berlutut di tepi peta (kneelWrite)
      { t: 4.9, action: 'lightPoint', emotion: 'awe', opp: 'peta' }, // B5b: quill sentuh titik 1 -> ignite
      { t: 6.1, action: 'lightPoint', emotion: 'awe', opp: 'peta' }], // B5b: quill sentuh titik 2 -> ignite
    52: [{ t: 0.5, action: 'noticeLook', emotion: 'serious', opp: 'lontar' }], // B5a: HW menoleh ke tulisan
  } },
  // S6 TROWULAN (f1232-1407; 41,054-46,91 dtk) — "Ibu kotanya, Trowulan, kota dari bata merah..."
  6: { start: 1232, tone: 'tragic', opp: 'surat + Trowulan', chars: {
    61: [{ t: 0, action: 'walk', emotion: 'determined', walk: { dist: 5.8, speed: 1.93, mode: 'walk' } }, // B6a: utusan walkProud masuk kota (gapura z=18 -> halaman z=12,2)
      { t: 3.0, action: 'handOver', emotion: 'serious', opp: 'surat' }, // B6b: serah surat
      { t: 4.2, action: 'bowDeep', emotion: 'serious' }], // B6b: membungkuk (terpotong akhir shot — bend dalam terlihat)
    62: [{ t: 3.0, action: 'receiveItem', emotion: 'serious' }, // B6b: HW menerima
      { t: 4.4, action: 'lift', emotion: 'serious', opp: 'surat' }], // B6b: HW angkat surat
    65: [{ t: 0, action: 'walk', emotion: 'neutral', walk: { dist: 3.2, speed: 0.55, mode: 'walk' } }], // warga latar (jalan latar z>=14, Commit 4)
    66: [{ t: 0, action: 'walk', emotion: 'neutral', walk: { dist: 3.2, speed: 0.55, mode: 'walk' } }],
    67: [{ t: 0, action: 'walk', emotion: 'neutral', walk: { dist: 3.2, speed: 0.55, mode: 'walk' } }, // anak latar
      { t: 2.0, action: 'wave', emotion: 'neutral' }], // anak melambai kecil di latar — emosi NEUTRAL (bukan 'happy'): shot S6 tone tragic, P31 melarang senyum di latar beat tragis; lambaian kecil netral, bukan tawa. Jika gate tetap keberatan, cabut beat ini (Commit 3/4).
    68: [{ t: 0, action: 'walk', emotion: 'neutral', walk: { dist: 3.2, speed: 0.55, mode: 'walk' } }],
    69: [{ t: 0, action: 'walk', emotion: 'neutral', walk: { dist: 3.2, speed: 0.55, mode: 'walk' } }],
  } },
  // S7 TAKHTA (f1407-1627; 46,91-54,223 dtk) — "Tapi setelah Hayam Wuruk wafat 1389... Perang saudara..."
  // Commit 4 — GAP B7a->B7b [1,4-5,4]s DITUTUP (A7 GAGAL 45% -> 100%):
  //   w71 walk t=1.4 (VO "wafat" 48,48): pointFar hold lepas -> gait mengambil alih,
  //     lengan turun perlahan + melangkah 1,5 m ke takhta kosong (tengah frame, +x).
  //     Kit: walkTo tidak menghapus act; pointFar hold berakhir di 1,4 -> act=null,
  //     _restBody(hold) menahan pose, lalu gait (speed>0,06, !act) mengambil alih
  //     lengan (ayunan march) — lengan turun lewat spring, bukan snap.
  //   w74 noticeLook t=3.4 (VO "kerajaan berebut" 51,04): angkat kepala dari bowHead
  //     duka -> menoleh ke Wijaya yang masuk.
  //   w72 walk t=4.4 (VO "kerajaan berebut takhta" 51,04-52,13): Wijaya march masuk
  //     2 m; shakeFist t=5.4 dimainkan SAMBIL berjalan (kit: play() tidak membunuh
  //     walkTo — kaki terus melangkah, lengan menantang). VO "Perang saudara" 52,26.
  //   CATATAN KAMERA (Commit 5, BUKAN Commit 4): w72 (x=5) + w74 (x=8) di luar
  //   frame S7a (look x=-4,2) maupun S7b (pusat x=-8) saat ini — beat mereka
  //   mengisi audit desain A7, terlihat setelah reframe S7b (two-shot/cut).
  //   Probe f1518 (tengah gap, S7a) dibuktikan HW mid-step; f1585 butuh reframe.
  7: { start: 1407, tone: 'tragic', opp: 'takhta kosong', chars: {
    71: [{ t: 0, action: 'pointFar', emotion: 'serious', opp: 'Wijaya' }, // B7a: HW menunjuk menuduh
      { t: 1.4, action: 'walk', emotion: 'serious', walk: { dist: 1.5, speed: 0.6, mode: 'walk' } }], // B7a2: lengan turun perlahan + melangkah ke takhta (VO "wafat" 48,48)
    72: [{ t: 4.4, action: 'walk', emotion: 'determined', walk: { dist: 2.0, speed: 1.0, mode: 'walk' } }, // B7b0: Wijaya march masuk lebih awal (VO "kerajaan berebut takhta" 51,04)
      { t: 5.4, action: 'shakeFist', emotion: 'determined' }], // B7b: Wijaya menantang (ganti grin) — emosi 'determined' (bukan 'angry': 'angry' di luar TRAGIC_SAFE kit; penantangan dibaca lewat kepalan, bukan wajah)
    73: [{ t: 5.4, action: 'walk', emotion: 'determined', walk: { dist: 2.0, speed: 1.0, mode: 'walk' } }], // B7b: prajurit-1 march maju 2 m
    74: [{ t: 0, action: 'bowHead', emotion: 'grief' }, // B7a: prajurit-2 menunduk duka (pembesar)
      { t: 3.4, action: 'noticeLook', emotion: 'serious', opp: 'Wijaya' }, // B7a2: angkat kepala, menoleh ke Wijaya yang masuk (VO "kerajaan berebut" 51,04)
      { t: 5.4, action: 'handToHilt', emotion: 'serious' }], // B7b: tangan ke gagang senjata — emosi 'serious' (bukan 'angry': di luar TRAGIC_SAFE kit)
  } },
  // S8 PELABUHAN (f1627-1828; 54,223-60,937 dtk) — "Abad ke-15... Islam menyebar lewat pedagang."
  8: { start: 1627, tone: 'tragic', opp: 'pelabuhan + masjid', chars: {
    82: [{ t: 0, action: 'wave', emotion: 'sad', speed: 0.5 }], // B8a: kapten waveSlow (perpisahan; wave speed 0.5)
    81: [{ t: 0, action: 'walk', emotion: 'tired', walk: { dist: 4.0, speed: 0.6, mode: 'walk' } }, // B8b: pedagang walkTired pergi
      { t: 4.82, action: 'noticeLook', emotion: 'serious', opp: 'masjid' }], // B8b: menoleh ke masjid
  } },
  // S9 TWIST (f1828-2014; 60,937-67,127 dtk) — "Sekitar 1527, Majapahit runtuh... lenyap dari peta."
  9: { start: 1828, tone: 'tragic', opp: 'reruntuhan + peta', chars: {
    91: [{ t: 0, action: 'walk', emotion: 'tired', walk: { dist: 2.0, speed: 0.8, mode: 'walk' } }, // B9a: petani walkTired di sawah
      { t: 2.0, action: 'noticeLook', emotion: 'shocked', opp: 'reruntuhan' }, // B9a: STOP + menoleh
      { t: 2.45, action: 'gasp', emotion: 'shocked' }, // B9a: gasp di "runtuh" (reaksi <=0,3 dtk)
      { t: 3.0, action: 'pointDown', emotion: 'sad', opp: 'reruntuhan' }, // B9a: menunjuk reruntuhan
      { t: 4.0, action: 'bowHead', emotion: 'grief' }], // B9b: CUT petani close + menunduk (butuh cut kamera Commit 5)
    92: [{ t: 0, action: 'walk', emotion: 'tired', walk: { dist: 2.0, speed: 0.8, mode: 'walk' } }, // B9a: petani-2
      { t: 2.45, action: 'shock', emotion: 'shocked' }, // B9a: shock di "runtuh"
      // Commit 4 — KEPUTUSAN shadeEyes: TAMBAH BEAT (bukan cabut). Alasan: (1) narasi:
      // VO "lenyap dari peta." 66,12-67,18 (lokal 5,18-6,24) — petani-2 melindungi mata
      // + menatap kejauhan MENCARI kota yang lenyap = visual literal kata "lenyap";
      // (2) slot bersih: walk berakhir 2,5; shock (dur 0,9) berakhir 3,35; tidak ada
      // beat lain di w92 sesudahnya — shadeEyes t=5,2 (dur 1,2, hold) tidak memotong
      // apa pun; (3) mengisi gap akhir S9 [5,2-6,19] (A7 S9 84% -> 100%);
      // (4) aksi port (shadeEyes, shieldK) jadi TERBUKTI di frame (probe f2000),
      // bukan mati di daftar port. Emosi 'sad' (TRAGIC_SAFE) — duka menatap reruntuhan.
      { t: 5.2, action: 'shadeEyes', emotion: 'sad', opp: 'reruntuhan' }], // B9b: menatap kejauhan mencari kota yang lenyap (VO "lenyap dari peta.")
  } },
  // S10 OUTRO SUNYI (f2014-2145; 67,127-71,5 dtk) — tanpa VO, tanpa CTA
  10: { start: 2014, tone: 'neutral', opp: 'surat tua', chars: {
    101: [{ t: 1.2, action: 'pickUp', emotion: 'sad' }, // B10a: tangan anak masuk frame, ambil surat (cast Commit 4: anak ada di S10a)
      { t: 2.2, action: 'wave', emotion: 'happy', speed: 1.0 }], // B10b: anak wave + senyum LEMBUT (SATU-SATUNYA senyum di video) — FIX8 #6 (B1 S10 motion 10,6->12): speed 0,5->1,0 (lambaian normal, bukan slow; gerak lengan 2x lebih cepat = motion naik)
    102: [{ t: 2.2, action: 'bow', emotion: 'neutral' }], // B10b: warga bow perpisahan
    103: [{ t: 2.2, action: 'bow', emotion: 'neutral' }], // B10b: warga bow perpisahan
  } },
};
module.exports = { P6SHOT };
