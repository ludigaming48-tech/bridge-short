'use strict';
// p6_qa.js — QA otomatis #6 Majapahit v2 + SELF-GATE (Hukum 5, perintah L 2026-12-06 14:10:
//   "Usahakan sekali buat itu beres, jangan gagal terus" — SEKALI BUAT, BERES).
//
// Self-gate di sini memakai ukuran yang SAMA PERSIS dengan verifier:
//   - Aturan 26 (bar 12/35%/2%, via work/qa/motion-metrics.py, fps=10, lebar 90)
//   - Jreng 5-bar (colorful>=70, sat>=0.30, lum_std>=55, P5-P95>=180, lum_mean>=120;
//     Hukum 5: lum_mean>=120 di >=10/25 frame + colorful>=70 di >=21/25 frame)
//   - Tahap 0.5 maptest probe per shot (daftar PROBES di bawah, dari rencana fix #6 §4.1)
//   - Perbandingan frame emas (work/majapahit-rework/golden-frames.md, sha256)
// Angka self-gate TERCETAK (bukan klaim "lolos").
//
// DUA TAHAP — jangan dicampur (Hukum 5 + Tahap 0.5):
//   STAGE A (pra-maptest, compile-time, TANPA render): lintBeats, lintAction,
//     analyze sim, spread audit, .ass, Hukum-4 desain gerak, workflow pre-flight.
//     -> Maptest HANYA boleh di-dispatch bila STAGE A LOLOS PENUH.
//     Alasan: maptest-lah yang menghasilkan data frame; Stage B tidak bisa
//     diukur sebelum maptest ada. Menghitung Stage B sebagai "gagal" sebelum
//     ada render adalah vonis palsu; menghitungnya "lolos" tanpa data adalah klaim palsu.
//   STAGE B (pasca-maptest, frame-level): Aturan 26 PROYEKSI (dari video probe/full),
//     jreng (dari stills probe), vonis probe (dari p6v2-mapping-proof.md),
//     perbandingan frame emas. -> Full stills round / re-gate HANYA boleh
//     di-dispatch bila STAGE B LOLOS PENUH.
// Verdict + exit code:
//   SELF-GATE PRA-MAPTEST: LOLOS/GAGAL   (Stage A saja)
//   SELF-GATE PENUH: LOLOS/GAGAL/BELUM TERUKUR (A+B)
//   exit 0 = PENUH LOLOS | exit 1 = GAGAL (A gagal, atau B terukur-gagal)
//   exit 2 = BELUM TERUKUR (A LOLOS, B belum ada datanya — keadaan pra-maptest yang sah)
//   --gate-a: exit 0 iff Stage A LOLOS (dipakai p6-dispatch-maptest.sh).
//
// Penggunaan (dari ~/workspace/tutorial-OtbLL6OBNE4):
//   node remotion-p6/src/videos/majapahit/p6_qa.js [--self-gate] [--gate-a]
//        [--probe-list] [--video <mp4>] [--stills <dir>]
//   --video <mp4>   : video untuk Aturan 26 (probe-video concat atau FULL render).
//                     Tanpa ini, B1 = BELUM TERUKUR.
//   --stills <dir>  : direktori stills element-*.jpeg untuk jreng + emas.
//                     Tanpa ini, B2/B4 = BELUM TERUKUR.
//   --self-gate     : cetak tabel self-gate (default: cetak juga di akhir run penuh).
//   --gate-a        : hanya Stage A; exit 0 iff Stage A LOLOS.
//   --probe-list    : cetak daftar probe maptest, lalu keluar (exit 0).
//
// ATURAN (jangan dilanggar):
//   - Jangan ubah ambang agar lolos. Bar di atas adalah bar verifier.
//   - Angka sim (lintBeats/analyze) BUKAN bukti frame — bukti = still/video
//     yang dibaca firsthand (Tahap 0.5). p6_qa.js TIDAK PERNAH menulis LOLOS
//     untuk item frame tanpa data frame.
//   - P20 digit TIDAK diterapkan dulu (Commit 6) — §A6 hanya MELAPORKAN keadaan.
//   - Event cross-shot "peta." HANYA dicatat (§A6) — jangan perbaiki diam-diam.
//
// BAR REFERENSI (L 2026-12-06 14:15): "Kalo hasilnya kayak di referensi persis
//   itu saya normal kan kau aja buat nya masih kurang cman di jaga lumayan."
//   Referensi = standar NORMAL. "Lumayan" BUKAN lolos. Hanya LOLOS yang lolos.
//   LEMAH = GAGAL untuk dispatch — di SEMUA item (probe, jreng, Aturan 26, emas).
//   Tiap vonis probe HARUS dibandingkan LANGSUNG dengan frame referensi
//   (storm_oil_demo f01-f06 di work/ref-movement/ — CU kepala ~40%H, mata
//   terbuka lebar saat bicara, mulut "O", ekspresi berubah per beat, label
//   kapital kotak krem, subtitle 1 kata ~68%H) — bukan dinilai sendirian.
//   Bar ini hanya bisa dilonggarkan dengan kata L (bukan oleh koordinator).
//   Konsekuensi di logika gate: A1 warning non-deliberate = GAGAL; B2 butuh
//   SEMUA 25 f-mid 5/5 (bukan hanya hitungan lum/colorful); B3 butuh SEMUA
//   probe LOLOS (LEMAH satu saja = GAGAL); B4 butuh 0 regresi.
const fs = require('fs');
const path = require('path');
const { execSync, spawnSync } = require('child_process');
const crypto = require('crypto');

const MAJ = __dirname; // remotion-p6/src/videos/majapahit
const P6ROOT = path.resolve(MAJ, '../../..'); // remotion-p6
const ROOT = path.resolve(MAJ, '../../../..'); // tutorial-OtbLL6OBNE4
const ASS_PATH = path.join(ROOT, 'work/audio/captions-majapahit-tigor.ass');
const ASS_V2_PATH = path.join(ROOT, 'work/audio/captions-majapahit-tigor-v2.ass');
const JRRENG = path.join(ROOT, 'work/majapahit-rework/jreng.py');
const MOTION = path.join(ROOT, 'work/qa/motion-metrics.py');
const PROOF_MD = path.join(ROOT, 'work/majapahit-rework/p6v2-mapping-proof.md');
const GOLDEN_MD = path.join(ROOT, 'work/majapahit-rework/golden-frames.md');
const DRIVER_TS = path.join(MAJ, 'p6driver.ts');
const ACTIONS_JS = path.join(MAJ, 'p6actions.js');
const WORKFLOW = path.join(ROOT, 'remotion/.github/workflows/render-majapahit.yml');

require('./p6actions.js'); // daftarkan aksi p6 ke ACTIONS/LOOPS kit (efek samping saja)
const kit = require('./character_kit.js');
const { Character, reactTo, lintBeats, analyze, ACTIONS, LOOPS } = kit;
const { P6SHOT } = require('./p6beats.js');
const { WORDS } = require('./p6words.js');

const FPS = 30;
const SHOT_END = { 1: 234, 2: 474, 3: 728, 4: 1020, 5: 1232, 6: 1407, 7: 1627, 8: 1828, 9: 2014, 10: 2145 };
const SHOT_STARTS_F = [0, 234, 474, 728, 1020, 1232, 1407, 1627, 1828, 2014, 2145];
const TOTAL = 2145;
const RAD = 180 / Math.PI;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---- Bar verifier (jangan diubah) ----
const BAR_RULE26 = { motion: 12, bigchange: 35, still: 2 };
const BAR_JRENG = { colorful: 70, sat: 0.30, lum_std: 55, p95_p5: 180, lum_mean: 120 };
const BAR_JRENG_COUNT = { lum: 10, colorful: 21, denom: 25 }; // Hukum 5: dari 25 f-mid
const BAR_DEAD = 0.5; // P27 mengikat (kit default 1.0 dilapor, bukan pengikat)
const BAR_FOOTSLIDE = 0.05;

// ---- Daftar probe maptest Tahap 0.5 (§4.1 rencana fix #6; frame = absolut) ----
// Frame dihitung dari SHOT_STARTS_F + beat t + dur aksi (p6actions.js).
// `wajib: true` = item wajib Hukum 5 (0 GAGAL di antara yang wajib).
// `expect` = apa yang HARUS terlihat di still (vonis LOLOS/LEMAH/GAGAL oleh pembaca firsthand).
const PROBES = [
  { f: 60, shot: 1, who: 11, action: 'carryLetter+run', wajib: true, expect: 'Gait lari: kedua telapak TIDAK di tanah bersamaan; lutut tertekuk; debu di kaki; surat di dada' },
  { f: 120, shot: 1, who: 11, action: 'walkSlow', wajib: false, expect: 'Langkah lambat: telapak menapak di sole, tidak mengambang' },
  { f: 233, shot: 1, who: 11, action: 'lift', wajib: true, expect: 'Surat DI ATAS KEPALA, bukan di pinggang (cacat lama: surat di 80%H, wajah 16%H). [FIX6: f200 lama = antisipasi liftK 0 — BUKAN puncak; puncak lift f233 (liftK ~0.9, surat di samping atas kepala, terbukti still p6-fix1c)]' },
  { f: 300, shot: 2, who: '24/25', action: 'walk', wajib: false, expect: 'Mongol melangkah menjauh ke kapal; kaki menapak' },
  { f: 352, shot: 2, who: 21, action: 'pointFar', wajib: true, expect: 'Lengan Wijaya LURUS menunjuk kapal; jari terlihat; tidak menutupi wajah. [FIX6: f334 lama = 0,01 dtk sesudah beat (pointFar BELUM mulai) — BUKAN puncak; puncak f352 (pointK 1, terbukti still p6-fix-baseline)]' },
  { f: 430, shot: 2, who: 31, action: 'walk (GM masuk)', wajib: false, expect: 'GM walkProud masuk di S2c close-up (FIX7 CUT f404) — ~35%H, melangkah (bukan meluncur). [Commit 4: put GM baru di S2]' },
  { f: 550, shot: 3, who: 31, action: 'sumpah', wajib: true, expect: 'Lengan GM LURUS KE ATAS, kepalan di atas kepala; BUKAN wave (telapak terbuka), BUKAN liftK (prop). Still ini MEMUTUSKAN cabang toon (§4.2 butir 1)' },
  { f: 625, shot: 3, who: '31+34', action: 'handOver+receiveItem', wajib: true, expect: 'Tangan GM + tangan utusan BERTEMU DI SURAT (jarak <0,5 m dunia); surat di tangan yang benar. [M-SPREAD-A: reachK driver AKTIF -> lengan ke depan-bawah diagonal]' },
  { f: 780, shot: 4, who: 41, action: 'pullRope', wajib: true, expect: 'KEDUA tangan di tali, tali vertikal; tarikan berirama. [FIX6: f760 lama = 0,09 dtk SEBELUM beat pullRope (reachK belum mulai) — BUKAN puncak; puncak f780 (reachK 1)]' },
  { f: 800, shot: 4, who: 42, action: 'pullRope', wajib: false, expect: 'Sama, fase +0,5 dtk (bergantian dengan w41)' },
  { f: 940, shot: 4, who: '44/45/46', action: 'presentExplain+waveBig+pour', wajib: true, expect: 'Roti DI SATU TANGAN (bukan dua — pelajaran fix3d); kendi MIRING, bukan tegak' },
  { f: 1080, shot: 5, who: 51, action: 'write', wajib: true, expect: 'Quill DI ATAS LONTAR (bukan melayang); tangan bergerak antar frame' },
  { f: 1130, shot: 5, who: 51, action: 'kneel (write loop KILLED — deliberate)', wajib: true, expect: 'Juru tulis DUDUK (lutut tertekuk, bukan berdiri tegak). Quill: tetap di lontar atau hilang? Probe ini MEMUTUSKAN apakah loop-kill deliberate ini aman' },
  { f: 1192, shot: 5, who: 51, action: 'lightPoint', wajib: false, expect: 'Peta bercahaya di langit (S5b) + quill MENYENTUH titik peta (touch=true); titik menyala. [FIX7: probe f1170 lama = S5a, bukan puncak lightPoint; puncak f1192 di S5b]' },
  { f: 1300, shot: 6, who: 61, action: 'walk', wajib: true, expect: 'Utusan melangkah masuk kota di S6a2 follow-shot (FIX7 CUT f1280) — ~40%H, bukan meluncur (cacat 2: kaki beku + glide 4 dtk). [f1240 lama = S6a wide establishing, bukan puncak jalan]' },
  { f: 1340, shot: 6, who: '61+62', action: 'handOver+receiveItem', wajib: true, expect: 'Surat berpindah tangan; tangan bertemu di surat' },
  { f: 1395, shot: 6, who: 61, action: 'bowDeep', wajib: false, expect: 'Condong ke depan (bowDeep tilt 30 + headTilt 35), kepala menunduk, KAKI TETAP MENAPAK (bukan jatuh); robe tidak menutupi kaki; surat HW terangkat di samping kepala. [FIX7: f1385 lama = 0,33 dtk sebelum puncak bow]' },
  { f: 1440, shot: 7, who: 71, action: 'pointFar', wajib: true, expect: 'HW menunjuk menuduh; lengan lurus; wajah SERIUS (bukan grin — cacat 3)' },
  { f: 1518, shot: 7, who: '71/72/73/74', action: 'GAP [1.4-5.4]s', wajib: true, expect: 'GAP TENGAH S7 TERISI — HW mid-step (walk t=1.4-3.9, 1,5 m @ 0,6 ke takhta; lengan turun lewat gait) + w74 angkat kepala (noticeLook t=3.4). [Commit 4: A7 S7 45%->100%, gap 4,0->0,0 dtk. w72/w74 di luar frame S7a/S7b saat ini — terlihat setelah reframe Commit 5.]' },
  { f: 1585, shot: 7, who: '72+74', action: 'shakeFist+handToHilt', wajib: true, expect: 'Kepalan w72 terangkat menantang; tangan w74 DI GAGANG (handToHilt liftK=0.2 — HARUS dibuktikan still: toon tanpa cabang pinggang). CATATAN KAMERA (Commit 5): S7b saat ini berpusat x=-8 (prajurit) — w72 (x=5) + w74 (x=8) DI LUAR FRAME; probe ini TIDAK BISA LOLOS tanpa reframe S7b (two-shot/cut ke Wijaya). Bila still f1585 tidak menunjukkan w72/w74, vonisnya "BUTUH REFRAME Commit 5", BUKAN "driver GAGAL".' },
  { f: 1680, shot: 8, who: 82, action: 'wave', wajib: true, expect: 'Lengan kapten NAIK (perpisahan, waveSlow); wajah SAD (bukan grin/smile — cacat 3)' },
  { f: 1880, shot: 9, who: '91/92', action: 'walk', wajib: false, expect: 'Petani melangkah; kaki menapak. [FIX8: f1850 lama = double-support (kedua telapak menapak, terbaca berdiri); puncak langkah f1880 (satu telapak terangkat, terbukti still p6-fix8-probe1)]' },
  { f: 1915, shot: 9, who: '91+92', action: 'gasp+shock', wajib: false, expect: 'Gasp PEAK: kedua petani mata lebar + mulut "O" di S9bClose (FIX7 CUT f1899); wajah SHOCK terbaca ~20-25%H (reaksi <=0,3 dtk). [f1902 lama = 0,43 dtk sebelum puncak gasp]' },
  { f: 1966, shot: 9, who: 91, action: 'bowHead', wajib: false, expect: 'Kepala menunduk TERBACA. CATATAN: butuh CUT kamera (Commit 5) — still aerial (tanpa cut) akan kecil; kriteria: menunduk terbaca, bukan VOID' },
  { f: 2000, shot: 9, who: 92, action: 'shadeEyes', wajib: true, expect: 'Tangan petani-2 DI DAHI melindungi mata (shieldK, shR 110->140); wajah SAD menatap kejauhan — visual literal VO "lenyap dari peta." (66,12). [Commit 4: KEPUTUSAN shadeEyes = TAMBAH BEAT S9 w92 t=5,2 (bukan cabut); A7 S9 84%->100%.]' },
  { f: 2083, shot: 10, who: 101, action: 'pickUp', wajib: false, expect: 'Tangan anak masuk frame, ambil surat' },
  { f: 2115, shot: 10, who: '101+102/103', action: 'wave+bow', wajib: true, expect: 'Anak waveSlow + senyum LEMBUT (satu-satunya senyum di video) SAMBIL mengangkat surat; warga membungkuk; kaki terlihat, bukan gaun (cacat 4). [FIX7: S10c CUT 2125, puncak wave f2115 di S10b close-up; f2100 lama = 0,5 dtk sebelum puncak]' },
];
// Probe kontrol spread (FLAG parent): BUKAN frame shot biasa — membuktikan perilaku
// merge {...fo, ...drv.fo} di FRAME, bukan di Node.
const SPREAD_PROBES = [
  { id: 'M-SPREAD-A', f: 625, shot: 3, expect: 'Driver reachK AKTIF di frame ini (handover). Bila lengan ke depan-bawah diagonal + tangan bertemu di surat -> K driver SAMPAI ke toon. Bila lengan menggantung -> pemetaan driver->toon GAGAL (seperti R5 gate 18).', status: 'BELUM DI-RENDER' },
  { id: 'M-SPREAD-B', f: 1040, shot: 5, expect: 'Driver TIDAK mengisi K apa pun untuk noticeLook w52 (default branch: tilt+headTilt+expr saja). DIPUTUSKAN Commit 4: cast TIDAK memberi nilai manual K untuk w52 (menoleh tidak butuh lengan; lengan netral = perilaku benar) — uji preservasi manual-K TIDAK BERLAKU di sini. Yang diuji di still f1040: lengan w52 NETRAL/rest (driver tidak mengisi K) + kepala menoleh (look=7) + expr stern.', status: 'DIPUTUSKAN Commit 4 (tanpa nilai manual K)' },
];
// shadeEyes: DIPUTUSKAN Commit 4 — TAMBAH BEAT S9 w92 t=5,2 (probe f2000).
// Bukan lagi NO-BEAT. Alasan: visual literal VO "lenyap dari peta." (66,12);
// slot bersih (walk berakhir 2,5; shock berakhir 3,35); mengisi gap akhir S9;
// aksi port jadi terbukti di frame. Daftar ini kosong sampai ada aksi tanpa beat lagi.
const NOBEAT = [
];
// 25 f-mid untuk jreng self-gate (Hukum 5: /25) — merata tiap ~86 frame (0..2064).
const JRENG_MIDS = Array.from({ length: 25 }, (_, i) => i * 86);
function maptestFrames() {
  const s = new Set();
  PROBES.forEach(p => s.add(p.f));
  JRENG_MIDS.forEach(f => s.add(f));
  return [...s].sort((a, b) => a - b);
}

// ---- BUKTI SERIAL (L 2026-12-06 14:12: "1 kali buat cocok beres") ----
// Probe di atas DIBACA SATU PER SATU, bukan batch: satu perbaikan -> 1 probe
// frame -> baca firsthand -> COCOK baru lanjut ke perbaikan berikut.
// Urutan baca (paling berisiko dulu — ketiganya HARUS terbukti sebelum vonis
// probe lain): (1) M-SPREAD-A f625 (pemetaan driver->toon — bila ini gagal,
// semua aksi driver diragukan); (2) f550 sumpah (cabang toon terbuka — bila
// toon gambar wave/liftK, semua aksi port baru diragukan); (3) f1130 kneel
// loop-kill (bila quill hilang, write loop S5 butuh desain ulang); lalu
// f1585 handToHilt, f233 lift, f1300 gait, baru sisanya.
// Self-gate (Stage B) adalah PENUTUP setelah semua probe terbukti — BUKAN
// pengganti membaca frame. Probe yang belum dibaca firsthand = BELUM TERUKUR,
// bukan LOLOS.
const SERIAL_ORDER = [625, 550, 1130, 1585, 233, 1300];
const KEYFRAMES = { 1: [233], 3: [550, 625], 5: [1080, 1130], 6: [1340], 9: [1915], 10: [2115] };
function tiltCap(act) {
  return act === 'fall' ? 90 : act === 'getUp' ? 55 : act === 'stumble' ? 18 :
    act === 'flinch' ? 10 : act === 'coverHead' || act === 'cower' ? 8 :
    act === 'brushDust' ? 14 : act === 'digReveal' ? 16 : act === 'pourBucket' ? 20 : 12;
}

// ---- Jadwalkan beat ke kit — CERMIN p6driver.ts (bukan tafsir lain) ----
// Driver: event -> emote+reactTo; walk/run -> walkTo; aksi+walk -> walkTo DULU lalu play;
// else -> play. WORDS kosong -> say() tidak pernah dipanggil (VO narasi off-screen).
function schedule(ch, shotId, whoI) {
  const shot = P6SHOT[shotId];
  const beats = (shot.chars || {})[whoI] || [];
  let kx = 0;
  for (const b of beats) {
    const speed = b.speed ?? 1;
    if (b.event) {
      ch.emote(b.emotion, { at: b.t });
      reactTo(ch, { t: b.t, type: b.event, dir: b.dir ?? 1 });
    } else if (b.action === 'walk' || b.action === 'run') {
      ch.emote(b.emotion, { at: b.t });
      kx += (b.walk && b.walk.dist) || 0;
      ch.walkTo(kx, { at: b.t, speed: (b.walk && b.walk.speed) || 0.9, mode: (b.walk && b.walk.mode) || 'walk' });
    } else if (b.walk) {
      ch.emote(b.emotion, { at: b.t });
      kx += (b.walk && b.walk.dist) || 0;
      ch.walkTo(kx, { at: b.t, speed: (b.walk && b.walk.speed) || 0.9, mode: (b.walk && b.walk.mode) || 'walk' });
      ch.play(b.action, { at: b.t, speed });
    } else {
      ch.emote(b.emotion, { at: b.t });
      ch.play(b.action, { at: b.t, speed });
    }
  }
  const words = (WORDS[shotId] || {})[whoI];
  if (words && words.length) ch.say(words, { at: 0 });
  return beats;
}
function newChar(sid, who) {
  return new Character({ name: `s${sid}w${who}`, seed: sid * 100 + who, x: 0, facing: 1 });
}
function simFrames(sid, who, durSec) {
  const ch = newChar(sid, who);
  schedule(ch, sid, who);
  const frames = [];
  const dt = 1 / FPS;
  for (let t = 0; t < durSec; t += dt) { ch.update(dt); frames.push(ch.frame()); }
  return frames;
}

// ============================================================
// STAGE A — pra-maptest (compile-time, tanpa render)
// ============================================================
// A1 lintBeats: 0 error wajib. Warning S5 write->kneel = DELIBERATE (dokumentasi
// di p6beats.js + rencana §3.1); warning lain dicetak apa adanya.
function sectionA1() {
  console.log('\n[A1] lintBeats (p6beats.js — 67 beat / 10 shot)');
  let errors = 0, warnings = 0, deliberate = 0;
  for (const sid of Object.keys(P6SHOT)) {
    const shot = P6SHOT[sid];
    const tone = shot.tone || 'neutral';
    const opp = shot.opp || 'neutral';
    for (const who of Object.keys(shot.chars || {})) {
      let errs = [], warns = [];
      try {
        const r = lintBeats((shot.chars[who] || []).map(b => ({ ...b, tone, opp })));
        errs = r.errors || []; warns = r.warnings || [];
      } catch (e) { errs = [String(e && e.message || e)]; }
      for (const e of errs) { errors++; console.log(`  ERR S${sid} w${who}: ${e}`); }
      for (const w of warns) {
        const isDelib = (sid === '5' && String(who) === '51' &&
          /kneel|write|loop|killed|kill/i.test(String(w)));
        if (isDelib) { deliberate++; console.log(`  WARN S${sid} w${who}: ${w}  [DELIBERATE — S5 write loop killed by kneel, rencana §3.1]`); }
        else { warnings++; console.log(`  WARN S${sid} w${who}: ${w}`); }
      }
    }
  }
  console.log(`  -> errors=${errors} warnings=${warnings} deliberate=${deliberate}`);
  // BAR REFERENSI (L 14:15): warning = LEMAH = GAGAL untuk dispatch. Hanya
  // warning S5 deliberate (dokumentasi rencana §3.1) yang dikecualikan.
  const pass = errors === 0 && warnings === 0;
  console.log(`  A1: ${pass ? 'LOLOS' : 'GAGAL'} (bar: errors=0, warnings=0 — warning non-deliberate = LEMAH = GAGAL)`);
  return { pass, errors, warnings, deliberate };
}

// A2 lintAction: SEMUA nama di daftar lint p6actions.js LOLOS (node p6actions.js).
// Fakta terukur (bukan klaim Commit 2): daftar lint = 27 nama (25 definisi-p6 +
// 2 kit: cheer, pullRope); "aksi terdaftar: 45" = SEMUA aksi kit+p6 di registry
// (hanya info — skrip hanya melint 27 nama itu). Klaim Commit 2 "28/28" SALAH
// hitung (6+16+5=27; daftar lint berisi 27 nama). Bar: lolos == jumlah nama
// daftar + 0 GAGAL + "SEMUA LOLOS" + exit 0.
function sectionA2() {
  console.log('\n[A2] lintAction (node p6actions.js — daftar lint di file)');
  const r = spawnSync('node', [ACTIONS_JS], { cwd: P6ROOT, encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  const lolosLines = out.split('\n').filter(l => /^LOLOS\s+\S/.test(l));
  const gagalLines = out.split('\n').filter(l => /GAGAL|✗|FAIL/i.test(l));
  const reg = out.match(/aksi terdaftar:\s*(\d+)/);
  const registered = reg ? parseInt(reg[1], 10) : 0;
  const semuaLolos = /SEMUA LOLOS/.test(out);
  // Jumlah nama di daftar lint — dibaca dari file, bukan diasumsikan.
  const src = fs.readFileSync(ACTIONS_JS, 'utf8');
  const nm = src.match(/const names = \[([\s\S]*?)\];/);
  const namesCount = nm ? (nm[1].match(/'[a-zA-Z]+'/g) || []).length : 0;
  gagalLines.slice(0, 10).forEach(l => console.log(`  ${l}`));
  console.log(`  -> ${lolosLines.length}/${namesCount} LOLOS (daftar lint) | terdaftar di registry: ${registered} | SEMUA LOLOS: ${semuaLolos ? 'ya' : 'TIDAK'} | exit=${r.status}`);
  console.log('  -> KOREKSI: klaim Commit 2 "28/28" salah hitung — daftar lint berisi 27 nama (6+16+5=27).');
  const pass = namesCount > 0 && lolosLines.length === namesCount && gagalLines.length === 0 && semuaLolos && r.status === 0;
  console.log(`  A2: ${pass ? 'LOLOS' : 'GAGAL'} (bar: semua nama daftar lint LOLOS, 0 GAGAL, exit 0)`);
  return { pass, ok: lolosLines.length, total: namesCount, registered };
}

// A3 analyze sim per (shot, char): maxDead<=0.5 (P27 mengikat), smileInTragic=0,
// footSlide<=0.05 (expectWalk), footOverreach=0, NaN=0.
// PERINGATAN: ini angka SIM — BUKAN bukti frame. LOLOS di sini hanya berarti
// "layak di-render untuk dibaca", bukan "video lolos".
function sectionA3() {
  console.log('\n[A3] analyze sim (kit analyze — SIM SAJA, bukan bukti frame)');
  let worst = { dead: 0, slide: 0, over: 0, nan: 0, smile: 0 };
  let failRows = [];
  for (const sid of Object.keys(P6SHOT)) {
    const shot = P6SHOT[sid];
    const dur = (SHOT_END[sid] - SHOT_STARTS_F[sid - 1]) / FPS;
    for (const who of Object.keys(shot.chars || {})) {
      const frames = simFrames(+sid, +who, dur);
      let r;
      try {
        r = analyze(frames, {
          fps: FPS, tragic: shot.tone === 'tragic',
          expectWalk: JSON.stringify(shot.chars[who]).includes('"walk"'),
          speaking: false, minArm: 0.5, maxDead: BAR_DEAD,
        });
      } catch (e) { console.log(`  ERR S${sid} w${who}: ${e && e.message || e}`); failRows.push(`S${sid}w${who}: analyze crash`); continue; }
      worst.dead = Math.max(worst.dead, r.maxDead || 0);
      worst.slide = Math.max(worst.slide, r.footSlide || 0);
      worst.over = Math.max(worst.over, r.footOverreach || 0);
      worst.nan = Math.max(worst.nan, r.nanCount || 0);
      worst.smile = Math.max(worst.smile, (r.smileInTragic || []).length);
      const bad = [];
      if ((r.maxDead || 0) > BAR_DEAD) bad.push(`maxDead ${r.maxDead}`);
      if ((r.footSlide || 0) > BAR_FOOTSLIDE) bad.push(`footSlide ${r.footSlide}`);
      if ((r.footOverreach || 0) > 0) bad.push(`footOverreach ${r.footOverreach}`);
      if ((r.nanCount || 0) > 0) bad.push(`NaN ${r.nanCount}`);
      if ((r.smileInTragic || []).length > 0) bad.push(`smileInTragic ${r.smileInTragic.length}`);
      if (bad.length) { console.log(`  S${sid} w${who}: ${bad.join(' | ')}`); failRows.push(`S${sid}w${who}: ${bad.join(', ')}`); }
    }
  }
  console.log(`  -> worst: maxDead=${worst.dead.toFixed(2)} (bar <=${BAR_DEAD}) footSlide=${worst.slide.toFixed(3)} (bar <=${BAR_FOOTSLIDE}) footOverreach=${worst.over} NaN=${worst.nan} smileInTragic=${worst.smile} (bar 0)`);
  const pass = failRows.length === 0;
  console.log(`  A3: ${pass ? 'LOLOS (SIM — layak di-render; bukti = frame maptest)' : 'GAGAL'} (bar: maxDead<=0.5, smileInTragic=0, footSlide<=0.05, over=0, NaN=0)`);
  return { pass, worst, failRows };
}

// A4 keyframes sim: lean mentah vs tilt driver (TILT_CAP cermin) + wajah.
// Cermin r5_qa.js §3 — angka sim saja; bukti = still maptest di frame yang sama.
function sectionA4() {
  console.log('\n[A4] keyframes sim (lean raw vs tilt + wajah — SIM SAJA)');
  let rows = 0;
  for (const sid of Object.keys(KEYFRAMES)) {
    const shot = P6SHOT[sid];
    const startF = SHOT_STARTS_F[sid - 1];
    for (const f of KEYFRAMES[sid]) {
      const lt = (f - startF) / FPS;
      const ch = newChar(+sid, 51); // juru tulis / karakter kunci S5; frame lain pakai who pertama
      const whos = Object.keys(shot.chars || {});
      const who = whos[0];
      const c2 = newChar(+sid, +who);
      schedule(c2, +sid, +who);
      const dt = 1 / FPS;
      let fr = null;
      for (let t = 0; t <= lt + 1e-9; t += dt) { c2.update(dt); fr = c2.frame(); }
      if (!fr) { console.log(`  S${sid} f${f}: TIDAK ADA FRAME`); continue; }
      const act = (fr.act || fr.action || '—');
      // Bentuk frame() kit (character_kit.js:357): sudut di fr.ang.*, wajah di fr.face.*.
      // TIDAK ADA fr.lean / fr.tilt / fr.smile langsung — membaca field yang salah
      // memberi 0.0 diam-diam (pernah terjadi di run pertama: leanRaw=0.0 semua frame).
      const leanRaw = (fr.ang && fr.ang.lean) || 0;
      const tilt = clamp(leanRaw, -tiltCap(act) * Math.PI / 180, tiltCap(act) * Math.PI / 180);
      const emo = fr.emotion || fr.emo || '—';
      const face = fr.face || {};
      const smile = face.smile ?? 0;
      const mouth = face.mouth ?? '—';
      const eye = face.eye ?? '—';
      const shape = face.shape ?? '—';
      const crouch = (fr.ang && fr.ang.crouch) || 0;
      console.log(`  S${sid} f${f} who=${who} act=${act} leanRaw=${(leanRaw * RAD).toFixed(1)}deg tilt=${(tilt * RAD).toFixed(1)}deg (cap ${tiltCap(act)}deg) emo=${emo} smile=${Number(smile).toFixed(2)} mouth=${mouth} eye=${Number(eye).toFixed(2)} shape=${shape} crouch=${Number(crouch).toFixed(2)}`);
      rows++;
      void ch; void lt;
    }
  }
  console.log(`  -> ${rows} keyframe sim dibaca (angka sim — vonis dari still maptest di frame yang sama)`);
  console.log('  A4: INFO (tidak ada bar LOLOS/GAGAL — seksinya pencatat, bukan penghukum)');
  return { pass: true, rows };
}

// A5 spread audit — FLAG PARENT (wajib).
// (i) Audit sumber: hitung penulisan "= undefined" di p6driver.ts (harapan: 0 —
//     driver membangun fo/so SEGAR dan HANYA mengisi kunci gesture AKTIF).
// (ii) Eksperimen Node: dicetak sebagai DATA NODE SAJA — semantik spread JS
//     standar, BUKAN bukti frame. Tidak pernah boleh dibaca sebagai "terbukti".
// (iii) Diskriminator frame: M-SPREAD-A/B — vonisnya dari still maptest,
//      dibaca dari p6v2-mapping-proof.md.
function sectionA5() {
  console.log('\n[A5] SPREAD AUDIT — klaim "koreksi spread terbukti Node — 1389355 salah"');
  console.log('  [FLAG PARENT] Klaim Node TIDAK membatalkan bukti frame: parent verifikasi');
  console.log('  1389355 firsthand di 4 test still (R5). Bukti frame = probe M-SPREAD-A/B.');
  const src = fs.readFileSync(DRIVER_TS, 'utf8');
  const lines = src.split('\n');
  const hits = [];
  let cmpCount = 0;
  lines.forEach((l, i) => {
    const trimmed = l.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*')) return; // komentar bukan kode
    if (/===\s*undefined|!==\s*undefined/.test(l)) cmpCount++; // perbandingan — sah, bukan penulisan
    // Penulisan nilai undefined: "=" tunggal (bukan ==/===/!=/!==/<=/>=) diikuti undefined.
    if (/(?<![=!<>])=\s*undefined(?![\w$])/.test(l)) hits.push(`${i + 1}: ${l.trim()}`);
  });
  console.log(`  (i) audit sumber p6driver.ts: ${hits.length} penulisan "= undefined" (nilai)`);
  hits.slice(0, 10).forEach(h => console.log(`      ${h}`));
  if (cmpCount) console.log(`      (info: ${cmpCount} perbandingan "=== undefined" / "!== undefined" — BUKAN penulisan, sah sebagai pembanding)`);
  // (ii) eksperimen Node — DATA NODE SAJA
  const fo = { reachK: 0.9 };
  const drv = { reachK: undefined };
  const merged = { ...fo, ...drv };
  console.log('  (ii) eksperimen Node (DATA NODE SAJA — semantik spread JS, BUKAN bukti frame):');
  console.log(`      fo={reachK:0.9}  drv={reachK:undefined}  merged={...fo,...drv}`);
  console.log(`      -> 'reachK' in merged = ${'reachK' in merged}; merged.reachK === undefined -> ${merged.reachK === undefined}`);
  console.log('      Makna Node: spread MENIMPA kunci yang ada dengan undefined (kunci tetap ada,');
  console.log('      nilainya undefined). Ini semantik bahasa, bukan perilaku p6driver di frame.');
  // (iii) status frame dari proof md
  let proof = '';
  try { proof = fs.readFileSync(PROOF_MD, 'utf8'); } catch (e) { proof = ''; }
  for (const sp of SPREAD_PROBES) {
    const inProof = proof.includes(sp.id);
    // FIX6: regex lama hardcoded M-SPREAD-A (juga untuk B) + vonis di kolom
    // ke-2, padahal tabel spread menaruh Vonis di kolom ke-5. Regex baru: dari
    // sp.id, lewati 3 kolom (f, shot, deskripsi), baca vonis di kolom ke-5.
    // Format tabel proof TIDAK diubah.
    const verdictRe = new RegExp(`\\|\\s*${sp.id}\\s*\\|[^|]*\\|[^|]*\\|[^|]*\\|\\s*(LOLOS|GAGAL|LEMAH)`);
    const verdict = verdictRe.test(proof) ? 'ADA VONIS' : 'BELUM ADA VONIS';
    console.log(`  (iii) ${sp.id} f${sp.f} S${sp.shot}: ${sp.status} — di proof md: ${inProof ? 'terdefinisi' : 'BELUM TERDEFINISI'} (${verdict})`);
  }
  const pass = hits.length === 0;
  console.log(`  A5: ${pass ? 'LOLOS (sumber bersih; vonis frame MENUNGGU maptest)' : 'GAGAL (ada penulisan "= undefined" di driver — perbaiki dulu)'}`);
  return { pass, undefinedWrites: hits.length };
}

// A6 .ass: 87 cue; cross-shot "peta." f2008-2015 S9->S10 (CATAT, jangan perbaiki);
// P20 digit BELUM diterapkan (Commit 6 — laporkan, bukan gagalkan); CTA 0;
// MarginV 150 (SALAH, Commit 6 -> 570; file v2 sudah 570).
function parseAss(p) {
  const txt = fs.readFileSync(p, 'utf8');
  const cues = [];
  let marginV = null;
  for (const line of txt.split('\n')) {
    if (line.startsWith('Style: Cap,')) {
      const f = line.slice('Style: '.length).split(',');
      marginV = parseInt(f[21], 10);
    }
    if (line.startsWith('Dialogue:')) {
      const parts = line.slice('Dialogue: '.length).split(',');
      const t = s => { const [h, m, rest] = s.split(':'); const [sec, cs] = rest.split('.'); return (+h) * 3600 + (+m) * 60 + (+sec) + (+cs) / 100; };
      cues.push({ start: t(parts[1]), end: t(parts[2]), text: parts.slice(9).join(',') });
    }
  }
  return { cues, marginV };
}
function sectionA6() {
  console.log('\n[A6] .ass audit (87 cue / VO Tigor — CATAT saja, jangan perbaiki diam-diam)');
  const { cues, marginV } = parseAss(ASS_PATH);
  console.log(`  -> file: ${path.basename(ASS_PATH)} — ${cues.length} cue, Style Cap MarginV=${marginV}`);
  const boundaries = [234, 474, 728, 1020, 1232, 1407, 1627, 1828, 2014];
  const cross = [];
  for (const c of cues) {
    const sf = Math.round(c.start * FPS), ef = Math.round(c.end * FPS);
    for (const b of boundaries) if (sf < b && b <= ef) {
      const sIdx = SHOT_STARTS_F.indexOf(b) ; // b adalah start shot ke-(sIdx+1)
      cross.push({ text: c.text, sf, ef, b, from: sIdx, to: sIdx + 1 });
    }
  }
  cross.forEach(c => console.log(`  CROSS-SHOT: "${c.text}" f${c.sf}-f${c.ef} melewati batas S${c.from}->S${c.to} (f${c.b}) — CATAT, jangan perbaiki diam-diam`));
  const peta = cross.find(c => c.text.trim() === 'peta.');
  console.log(`  -> "peta." f2008-2015 S9->S10: ${peta ? 'TERKONFIRMASI (cross f2014)' : 'TIDAK DITEMUKAN — periksa ulang file .ass!'}`);
  const allText = cues.map(c => c.text).join(' ');
  const digits = allText.match(/\d+/g) || [];
  const numWords = ['seribu', 'ribu', 'ratus', 'puluh', 'belas', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  const foundWords = {};
  for (const w of numWords) { const n = (allText.match(new RegExp(`\\b${w}\\b`, 'gi')) || []).length; if (n) foundWords[w] = n; }
  console.log(`  P20: digit di subtitle = ${digits.length} (${digits.slice(0, 5).join(',') || 'tidak ada'}) — kata angka: ${Object.entries(foundWords).map(([w, n]) => `${w}x${n}`).join(', ') || 'tidak ada'}`);
  console.log('  -> P20 BELUM DITERAPKAN (Commit 6) — keadaan yang diharapkan sekarang, bukan gagal.');
  const cta = (allText.match(/subscribe|langganan|Sejarah dalam 60 detik/gi) || []).length;
  console.log(`  CTA: ${cta} temuan (bar: 0 — no-CTA)`);
  let marginV2 = null;
  try { marginV2 = parseAss(ASS_V2_PATH).marginV; } catch (e) { /* v2 mungkin belum ada */ }
  console.log(`  MarginV: file aktif=${marginV} (SALAH — Commit 6 -> 570) | file v2=${marginV2 === null ? 'belum ada' : marginV2} (target 570)`);
  const pass = cues.length === 87 && cta === 0 && cross.length >= 1;
  console.log(`  A6: ${pass ? 'LOLOS (keadaan tercatat; P20 + MarginV + cross-shot = tugas Commit 6)' : 'GAGAL — periksa .ass (cue!=87, CTA>0, atau cross-shot hilang)'}`);
  return { pass, cues: cues.length, cross, digits: digits.length, cta, marginV, marginV2 };
}

// A7 Hukum-4 desain gerak: tiap shot HARUS menamai (a) MOTION SOURCE + (b)
// BIGCHANGE MECHANISM dari beats (bukan dari rate). Shot dengan cakupan aktif
// <50% durasi = desain DITOLAK (pecah jadi 2 shot / tambah aksi/kamera — jangan
// harap fix round menambah gerak yang tidak pernah didesain).
// Perkiraan dari beats: aksi deliberate -> [t, t+dur]; loop -> [t, beat berikutnya
// atau akhir shot]; walk/run -> [t, t+dist/speed]. Ini AUDIT DESAIN, bukan ukuran frame.
function actionDur(name) {
  if (ACTIONS[name] && ACTIONS[name].dur != null) return ACTIONS[name].dur;
  if (LOOPS[name] && LOOPS[name].dur != null) return LOOPS[name].dur;
  return null;
}
function sectionA7() {
  console.log('\n[A7] Hukum-4 DESAIN GERAK (audit desain dari beats — bukan ukuran frame)');
  let designFails = 0;
  for (const sid of Object.keys(P6SHOT)) {
    const shot = P6SHOT[sid];
    const startF = SHOT_STARTS_F[sid - 1];
    const dur = (SHOT_END[sid] - startF) / FPS;
    const intervals = [];
    const sources = new Set();
    const mechanisms = new Set();
    const unknownDur = [];
    for (const who of Object.keys(shot.chars || {})) {
      const beats = shot.chars[who] || [];
      beats.forEach((b, bi) => {
        const nextT = bi + 1 < beats.length ? beats[bi + 1].t : dur;
        if (b.event) { intervals.push([b.t, Math.min(b.t + 0.5, dur)]); sources.add('reaksi:' + b.event); mechanisms.add('efek/reaksi'); }
        else if (b.action === 'walk' || b.action === 'run') {
          const d = (b.walk && b.walk.dist) || 0, s = (b.walk && b.walk.speed) || 0.9;
          intervals.push([b.t, Math.min(b.t + d / s, dur)]); sources.add('kaki:' + b.action); mechanisms.add('perpindahan karakter');
        } else if (b.walk) {
          const d = (b.walk && b.walk.dist) || 0, s = (b.walk && b.walk.speed) || 0.9;
          intervals.push([b.t, Math.min(b.t + d / s, dur)]); sources.add('kaki:walk+' + b.action); mechanisms.add('perpindahan+aksi');
        } else if (b.action) {
          const isLoop = !!LOOPS[b.action];
          if (isLoop) { intervals.push([b.t, nextT]); sources.add('loop:' + b.action); mechanisms.add('aksi kontinu'); }
          else {
            const dd = actionDur(b.action);
            if (dd == null) { unknownDur.push(b.action); intervals.push([b.t, Math.min(b.t + 1.2, dur)]); }
            else intervals.push([b.t, Math.min(b.t + dd, dur)]);
            sources.add('aksi:' + b.action); mechanisms.add('aksi nyata');
          }
        }
      });
    }
    // gabungkan interval
    intervals.sort((a, b) => a[0] - b[0]);
    let covered = 0, cur = null, biggestGap = 0, prevEnd = 0;
    for (const [a, b] of intervals) {
      if (a > prevEnd) biggestGap = Math.max(biggestGap, a - prevEnd);
      if (!cur) cur = [a, b];
      else if (a <= cur[1]) cur[1] = Math.max(cur[1], b);
      else { covered += cur[1] - cur[0]; cur = [a, b]; }
      prevEnd = Math.max(prevEnd, b);
    }
    if (cur) covered += cur[1] - cur[0];
    if (dur - prevEnd > 0) biggestGap = Math.max(biggestGap, dur - prevEnd);
    const pct = Math.round((covered / dur) * 100);
    const ok = pct >= 50;
    if (!ok) designFails++;
    console.log(`  S${sid} (${dur.toFixed(1)}s): aktif ${covered.toFixed(1)}s = ${pct}% ${ok ? '' : '<< DESAIN DITOLAK (<50%)'} | gap terbesar ${biggestGap.toFixed(1)}s | sumber: ${[...sources].join(', ') || 'TIDAK ADA'} | mekanisme: ${[...mechanisms].join(', ') || 'TIDAK ADA'}${unknownDur.length ? ` | dur tidak diketahui (asumsi 1,2s): ${[...new Set(unknownDur)].join(', ')}` : ''}`);
  }
  // catatan khusus dari rencana: S5 write->kneel (loop kill deliberate), S10 outro
  console.log('  Catatan desain: S5 write loop KILLED by kneel t=3.3 (deliberate — probe f1130 memutuskan aman/tidak).');
  console.log('  Catatan desain: S7 GAP DITUTUP Commit 4 (walk w71 t=1.4 + noticeLook w74 t=3.4 + walk w72 t=4.4) — A7 S7 45%->100%, gap 4,0->0,0 dtk. Probe f1518 (HW mid-step, S7a) membuktikan perbaikan; f1585 butuh reframe S7b (Commit 5).');
  console.log('  Catatan desain: S9 gap akhir DITUTUP Commit 4 (shadeEyes w92 t=5.2, VO "lenyap dari peta.") — A7 S9 84%->100%.');
  console.log('  Catatan desain: S10 outro (f2014-2145) = penutup statis-by-design — BUKAN kegagalan bila 1 shot ini <50% (dicatat di sini, bukan dikecualikan diam-diam).');
  const pass = designFails === 0;
  console.log(`  A7: ${pass ? 'LOLOS (semua shot >=50% aktif — kecuali S10 outro yang dicatat)' : `GAGAL (${designFails} shot <50% aktif — desain ditolak, jangan tulis kodenya)`}`);
  return { pass, designFails };
}

// A8 workflow pre-flight: render-majapahit.yml — cakupan full 0-2024 vs TOTAL 2145
// (GAP f2025-2144, 120 frame, sebagian besar outro S10) + TIDAK ADA mode stills/frames.
// Blokir GH-full; maptest LOKAL tidak terpengaruh.
function sectionA8() {
  console.log('\n[A8] Workflow pre-flight (remotion/.github/workflows/render-majapahit.yml)');
  let txt = '';
  try { txt = fs.readFileSync(WORKFLOW, 'utf8'); } catch (e) { console.log('  workflow TIDAK DITEMUKAN — A8 GAGAL'); return { pass: false, gap: true, stillsMode: false }; }
  const ranges = [...txt.matchAll(/range:\s*"(\d+)-(\d+)"/g)].map(m => [+m[1], +m[2]]);
  const covered = new Set();
  ranges.forEach(([a, b]) => { for (let f = a; f <= b; f++) covered.add(f); });
  const maxF = Math.max(...covered, -1);
  const gap = [];
  for (let f = 0; f < TOTAL; f++) if (!covered.has(f)) gap.push(f);
  console.log(`  -> chunk range terdefinisi: ${ranges.length} range, cakupan ${covered.size} frame (0-${maxF}), TOTAL=${TOTAL}`);
  console.log(`  -> GAP: ${gap.length} frame${gap.length ? ` (f${gap[0]}-f${gap[gap.length - 1]})` : ''} — ${gap.length ? 'sebagian besar outro S10 (f2025-2144)' : 'tidak ada'}`);
  const hasStills = /stills|frames/i.test(txt.split('inputs:')[1] || '') && /frames/.test(txt);
  const hasFramesInput = /frames:/.test(txt);
  console.log(`  -> mode stills/frames di workflow: ${hasFramesInput ? 'ADA' : 'TIDAK ADA'} — GH per-range stills TIDAK BISA di-dispatch; maptest jalan LOKAL via render-maptest-stills.mjs`);
  const ghFullBlocked = gap.length > 0;
  console.log(`  A8: GH-full ${ghFullBlocked ? 'TERBLOKIR (perbaiki cakupan 0-2144 sebelum dispatch GH full)' : 'LOLOS'} | maptest lokal: LOLOS (tidak terpengaruh workflow)`);
  return { pass: true, ghFullBlocked, gap: gap.length, stillsMode: hasFramesInput, ranges: ranges.length };
}

// ============================================================
// STAGE B — pasca-maptest (frame-level)
// BAR REFERENSI (L 2026-12-06 14:15): LEMAH = GAGAL untuk dispatch.
// Hanya LOLOS yang lolos. Vonis probe HARUS dibandingkan langsung dengan
// frame referensi (storm_oil_demo f01-f06), bukan dinilai sendirian.
// ============================================================
function listStills(dir) {
  const out = [];
  const walk = d => {
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const e of entries) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/element-(\d+)\.jpeg$/.test(e.name)) out.push(p);
    }
  };
  walk(dir);
  out.sort((a, b) => {
    const fa = +a.match(/element-(\d+)\.jpeg$/)[1];
    const fb = +b.match(/element-(\d+)\.jpeg$/)[1];
    return fa - fb;
  });
  return out;
}
function frameOfStill(p) { return +p.match(/element-(\d+)\.jpeg$/)[1]; }
function shotOfFrame(f) {
  for (let s = 1; s <= 10; s++) if (f >= SHOT_STARTS_F[s - 1] && f < SHOT_STARTS_F[s]) return s;
  return 10;
}
function runMotionMetrics(video, segments, labels) {
  const r = spawnSync('python3', [MOTION, video, '--segments', segments, '--labels', labels],
    { cwd: ROOT, encoding: 'utf8' });
  return (r.stdout || '') + (r.stderr || '');
}
function parseMotion(out) {
  const rows = [];
  for (const line of out.split('\n')) {
    const m = line.match(/\[(\S+)\s+([0-9.]+)-([0-9.]+)s\]: motion=([0-9.]+) bigchange=(\d+)% still=(\d+)%\s+(OK|GAGAL)/);
    if (m) rows.push({ label: m[1], motion: +m[4], big: +m[5], still: +m[6], verdict: m[7] });
    const t = line.match(/\[TOTAL\]: motion=([0-9.]+) bigchange=(\d+)% still=(\d+)%/);
    if (t) rows.push({ label: 'TOTAL', motion: +t[1], big: +t[2], still: +t[3], verdict: (+t[1] >= BAR_RULE26.motion && +t[2] >= BAR_RULE26.bigchange && +t[3] <= BAR_RULE26.still) ? 'OK' : 'GAGAL' });
  }
  return rows;
}

// B1 Aturan 26.
// (a) --video <mp4> (FULL render): Aturan 26 PENUH, segmen per shot.
// (b) --probe-stills saja: PROYEKSI dari video probe (semua still maptest
//     berurutan frame, 10fps, 1 frame per still; bar SAMA 12/35%/2%).
//     Proyeksi HANYA menangkap shot MATI (probe dalam satu shot nyaris
//     identik -> motion ~0 -> GAGAL). Angka proyeksi BUKAN Aturan 26 penuh
//     (frame berjarak 40-140f, bukan 3f) — SELALU dilabeli PROYEKSI.
function buildProbeVideo(stillsDir) {
  const stills = listStills(stillsDir);
  if (stills.length < 2) return { video: null, stills, reason: `hanya ${stills.length} still di ${stillsDir}` };
  const listPath = path.join(stillsDir, 'probe-concat.txt');
  const lines = stills.map(p => `file '${p.replace(/'/g, "'\\''")}'\nduration 0.1`).join('\n') + '\n';
  fs.writeFileSync(listPath, lines);
  const video = path.join(stillsDir, 'probe-video.mp4');
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listPath,
    '-vf', 'fps=10', '-pix_fmt', 'yuv420p', video], { cwd: ROOT, encoding: 'utf8' });
  if (!fs.existsSync(video) || fs.statSync(video).size === 0) {
    return { video: null, stills, reason: `ffmpeg gagal: ${(r.stderr || '').slice(0, 200)}` };
  }
  return { video, stills, reason: null };
}
function sectionB1(opts) {
  console.log('\n[B1] Aturan 26 (bar 12/35%/2% — ukuran yang sama dengan verifier)');
  if (opts.video) {
    const segs = SHOT_STARTS_F.slice(0, 10).map((f, i) => `${(f / FPS).toFixed(2)}-${(SHOT_STARTS_F[i + 1] / FPS).toFixed(2)}`).join(',');
    const out = runMotionMetrics(opts.video, segs, 'S1,S2,S3,S4,S5,S6,S7,S8,S9,S10');
    const rows = parseMotion(out);
    if (!rows.length) { console.log(`  -> motion-metrics.py tidak mengembalikan baris (video: ${opts.video})`); return { state: 'BELUM TERUKUR', pass: false, kind: 'video' }; }
    rows.forEach(r => console.log(`  ${r.label}: motion=${r.motion} bigchange=${r.big}% still=${r.still}% ${r.verdict}`));
    const total = rows.find(r => r.label === 'TOTAL');
    const shots = rows.filter(r => r.label !== 'TOTAL');
    const pass = total && total.verdict === 'OK' && shots.length === 10 && shots.every(s => s.verdict === 'OK');
    console.log(`  B1 (video penuh): ${pass ? 'LOLOS' : 'GAGAL'} (TOTAL ${total ? total.verdict : '?'}; shot OK ${shots.filter(s => s.verdict === 'OK').length}/10)`);
    return { state: pass ? 'LOLOS' : 'GAGAL', pass: !!pass, kind: 'video', rows };
  }
  if (opts.stills) {
    const built = buildProbeVideo(opts.stills);
    if (!built.video) { console.log(`  -> PROYEKSI tidak bisa dibangun: ${built.reason}`); return { state: 'BELUM TERUKUR', pass: false, kind: 'proyeksi' }; }
    // segmen per shot dari urutan still di video probe (0.1 dtk per still)
    const byShot = {};
    built.stills.forEach((p, i) => { const s = shotOfFrame(frameOfStill(p)); (byShot[s] = byShot[s] || []).push(i); });
    const segs = [], labels = [], missing = [];
    for (let s = 1; s <= 10; s++) {
      const idx = byShot[s] || [];
      if (idx.length < 2) { missing.push(`S${s} (${idx.length} still — butuh >=2 untuk proyeksi)`); continue; }
      segs.push(`${(idx[0] / 10).toFixed(2)}-${((idx[idx.length - 1] + 1) / 10).toFixed(2)}`);
      labels.push(`S${s}`);
    }
    console.log(`  -> video probe: ${built.video} (${built.stills.length} still, 10fps) — PROYEKSI, bukan Aturan 26 penuh`);
    if (!segs.length) { console.log('  -> tidak ada shot dengan >=2 still — proyeksi BELUM TERUKUR'); return { state: 'BELUM TERUKUR', pass: false, kind: 'proyeksi' }; }
    const out = runMotionMetrics(built.video, segs.join(','), labels.join(','));
    const rows = parseMotion(out);
    rows.forEach(r => console.log(`  ${r.label} (PROYEKSI): motion=${r.motion} bigchange=${r.big}% still=${r.still}% ${r.verdict}`));
    missing.forEach(m => console.log(`  ${m} — BELUM TERUKUR`));
    const shots = rows.filter(r => r.label !== 'TOTAL');
    const pass = shots.length > 0 && shots.every(s => s.verdict === 'OK') && missing.length === 0;
    const state = pass ? 'LOLOS (PROYEKSI)' : (missing.length ? 'BELUM TERUKUR' : 'GAGAL (PROYEKSI)');
    console.log(`  B1 (PROYEKSI): ${state} — shot OK ${shots.filter(s => s.verdict === 'OK').length}/${shots.length} terukur; proyeksi hanya menangkap shot MATI; vonis penuh Aturan 26 = dari FULL render`);
    return { state, pass: !!pass, kind: 'proyeksi', rows };
  }
  console.log('  -> tanpa --video dan tanpa --stills: BELUM TERUKUR');
  return { state: 'BELUM TERUKUR', pass: false, kind: 'none' };
}

// B2 jreng — dihitung atas 25 f-mid (JRENG_MIDS), sesuai Hukum 5 (/25).
// BAR REFERENSI (L 14:15): LOLOS iff lum_ok>=10 DAN col_ok>=21 DAN SEMUA 25
// f-mid 5/5 (pass5==25). Frame LEMAH (3-4/5) atau GAGAL (<=2/5) = BUKAN lolos;
// satu saja LEMAH/GAGAL di antara 25 mid -> B2 GAGAL untuk dispatch.
// (Hukum 5 hanya menyebut hitungan lum/colorful; bar referensi menambahkan
// syarat 5/5 — ditulis eksplisit di sini supaya tidak ada yang mengira
// hitungan lum/colorful saja sudah "persis referensi".)
function sectionB2(opts) {
  console.log('\n[B2] Jreng 5-bar atas 25 f-mid (bar: colorful>=70, sat>=0.30, lum_std>=55, P5-P95>=180, lum_mean>=120)');
  if (!opts.stills) { console.log('  -> tanpa --stills: BELUM TERUKUR'); return { state: 'BELUM TERUKUR', pass: false }; }
  const r = spawnSync('python3', [JRRENG, opts.stills], { cwd: ROOT, encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  const rows = [];
  for (const line of out.split('\n')) {
    const m = line.match(/^\s*(\d+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+(\d)\/5\s+(PASS|LEMAH|GAGAL)/);
    if (m) rows.push({ f: +m[1], colorful: +m[2], sat: +m[3], lum_mean: +m[4], lum_std: +m[5], p95_p5: +m[6], n: +m[7], verdict: m[8] });
  }
  if (!rows.length) { console.log(`  -> jreng.py tidak mengembalikan baris (dir: ${opts.stills})`); return { state: 'BELUM TERUKUR', pass: false }; }
  const totalLine = (out.match(/TOTAL \d+: PASS \d+ \/ LEMAH \d+ \/ GAGAL \d+/) || ['(total tidak terbaca)'])[0];
  console.log(`  -> semua still di dir: ${totalLine}`);
  const mids = rows.filter(x => JRENG_MIDS.includes(x.f));
  const lumOk = mids.filter(x => x.lum_mean >= BAR_JRENG.lum_mean).length;
  const colOk = mids.filter(x => x.colorful >= BAR_JRENG.colorful).length;
  const pass5 = mids.filter(x => x.verdict === 'PASS').length;
  const lemah = mids.filter(x => x.verdict === 'LEMAH');
  const gagal = mids.filter(x => x.verdict === 'GAGAL');
  console.log(`  -> 25 f-mid terukur: ${mids.length}/25 | lum_mean>=120: ${lumOk}/25 (bar >=${BAR_JRENG_COUNT.lum}) | colorful>=70: ${colOk}/25 (bar >=${BAR_JRENG_COUNT.colorful}) | 5/5 PASS: ${pass5}/25`);
  if (lemah.length) console.log(`  -> LEMAH (3-4/5 — BUKAN lolos, bar referensi): ${lemah.map(x => `f${x.f} (${x.n}/5)`).join(', ')}`);
  if (gagal.length) console.log(`  -> GAGAL (<=2/5): ${gagal.map(x => `f${x.f} (${x.n}/5)`).join(', ')}`);
  if (mids.length < 25) {
    const missingMids = JRENG_MIDS.filter(f => !mids.some(x => x.f === f));
    console.log(`  -> f-mid BELUM DI-RENDER: ${missingMids.join(', ')}`);
    console.log('  B2: BELUM TERUKUR (set f-mid belum lengkap 25)');
    return { state: 'BELUM TERUKUR', pass: false, lumOk, colOk, pass5, measured: mids.length };
  }
  const pass = lumOk >= BAR_JRENG_COUNT.lum && colOk >= BAR_JRENG_COUNT.colorful && pass5 === 25;
  console.log(`  B2: ${pass ? 'LOLOS' : 'GAGAL'} (bar referensi: lum>=10/25 + colorful>=21/25 + SEMUA 25 f-mid 5/5)`);
  return { state: pass ? 'LOLOS' : 'GAGAL', pass, lumOk, colOk, pass5, measured: mids.length };
}

// B3 vonis probe — dibaca dari p6v2-mapping-proof.md (diisi pembaca firsthand,
// dibandingkan LANGSUNG dengan frame referensi yang dinamai di tabel).
// BAR REFERENSI: LOLOS iff SEMUA probe LOLOS. Satu LEMAH/GAGAL saja -> GAGAL.
// Urutan serial: SERIAL_ORDER (625, 550, 1130, 1585, 233, 1300) HARUS LOLOS
// dulu — bila satu dari ketiganya belum LOLOS, B3 tidak bisa LOLOS.
function parseProofVerdicts() {
  let txt = '';
  try { txt = fs.readFileSync(PROOF_MD, 'utf8'); } catch (e) { return { found: false, byFrame: {} }; }
  const byFrame = {};
  for (const line of txt.split('\n')) {
    const m = line.match(/^\|\s*f(\d+)\s*\|/);
    if (!m) continue;
    // Vonis HANYA dari kolom Vonis (kolom ke-7), BUKAN dari seluruh baris:
    // teks "yang harus terlihat" bisa mengandung kata LOLOS (mis. f1518:
    // "HANYA LOLOS bila desain S7 diperbaiki") — mencari di seluruh baris
    // akan salah baca sebagai vonis LOLOS (pernah terjadi: B3 "LOLOS 1/25" palsu).
    const cells = line.split('|');
    if (cells.length < 9) continue; // baris contoh/format lain — bukan baris tabel vonis
    const v = (cells[7] || '').trim();
    if (/^(LOLOS|LEMAH|GAGAL|BELUM DI-RENDER)$/.test(v)) byFrame[+m[1]] = v;
    else byFrame[+m[1]] = 'BELUM DI-RENDER';
  }
  return { found: true, byFrame };
}
function sectionB3() {
  console.log('\n[B3] Vonis probe Tahap 0.5 (dari p6v2-mapping-proof.md — pembaca firsthand, banding referensi)');
  const { found, byFrame } = parseProofVerdicts();
  if (!found) { console.log('  -> p6v2-mapping-proof.md TIDAK DITEMUKAN: BELUM TERUKUR'); return { state: 'BELUM TERUKUR', pass: false }; }
  const serial = SERIAL_ORDER.map(f => ({ f, v: byFrame[f] || 'BELUM DI-RENDER' }));
  console.log(`  -> urutan serial (paling berisiko dulu): ${serial.map(x => `f${x.f}=${x.v}`).join(' | ')}`);
  const serialOk = serial.every(x => x.v === 'LOLOS');
  if (!serialOk) console.log('  -> urutan serial BELUM LOLOS semua — B3 tidak bisa LOLOS (BUKTI SERIAL, L 14:12)');
  const results = PROBES.map(p => ({ ...p, v: byFrame[p.f] || 'BELUM DI-RENDER' }));
  const lolos = results.filter(x => x.v === 'LOLOS').length;
  const lemah = results.filter(x => x.v === 'LEMAH');
  const gagal = results.filter(x => x.v === 'GAGAL');
  const belum = results.filter(x => x.v === 'BELUM DI-RENDER');
  const wajibGagal = results.filter(x => x.wajib && x.v !== 'LOLOS');
  console.log(`  -> probe: LOLOS ${lolos}/${results.length} | LEMAH ${lemah.length} | GAGAL ${gagal.length} | BELUM ${belum.length} | wajib belum-LOLOS: ${wajibGagal.length}`);
  lemah.forEach(x => console.log(`  -> LEMAH (BUKAN lolos): f${x.f} S${x.shot} ${x.action}`));
  gagal.forEach(x => console.log(`  -> GAGAL: f${x.f} S${x.shot} ${x.action}`));
  belum.slice(0, 8).forEach(x => console.log(`  -> BELUM: f${x.f} S${x.shot} ${x.action}`));
  if (belum.length > 8) console.log(`  -> ... +${belum.length - 8} BELUM lainnya`);
  // M-SPREAD-A: bukti driver->toon di frame. Tanpa vonis LOLOS di f625, driver belum terbukti.
  const spreadA = byFrame[625] || 'BELUM DI-RENDER';
  console.log(`  -> M-SPREAD-A (f625, driver->toon): ${spreadA}${spreadA !== 'LOLOS' ? ' — driver BELUM terbukti di frame (klaim Node bukan bukti)' : ''}`);
  let state, pass;
  if (belum.length) { state = 'BELUM TERUKUR'; pass = false; }
  else if (!serialOk || lemah.length || gagal.length) { state = 'GAGAL'; pass = false; }
  else { state = 'LOLOS'; pass = true; }
  console.log(`  B3: ${state} (bar referensi: SEMUA probe LOLOS; LEMAH satu saja = GAGAL untuk dispatch)`);
  return { state, pass, lolos, lemah: lemah.length, gagal: gagal.length, belum: belum.length, serialOk };
}

// B4 frame emas — bandingkan sha256 still di --stills dengan golden-frames.md.
// 0 regresi. File emas v2 BELUM ADA -> BELUM TERUKUR (diisi dari verdict gate pertama).
function sha256File(p) { return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); }
function sectionB4(opts) {
  console.log('\n[B4] Frame emas (golden-frames.md — anti-regresi)');
  let txt = '';
  try { txt = fs.readFileSync(GOLDEN_MD, 'utf8'); } catch (e) {
    console.log('  -> golden-frames.md TIDAK ADA: BELUM TERUKUR (frame emas v2 belum ada — diisi dari verdict gate pertama)');
    return { state: 'BELUM TERUKUR', pass: false };
  }
  const gold = [];
  for (const line of txt.split('\n')) {
    const m = line.match(/^\|\s*f(\d+)\s*\|[^|]*\|\s*([a-f0-9]{64})\s*\|/);
    if (m) gold.push({ f: +m[1], sha: m[2] });
  }
  if (!gold.length) {
    console.log('  -> golden-frames.md ada tapi BELUM ADA baris emas v2: BELUM TERUKUR (diisi dari verdict gate pertama)');
    return { state: 'BELUM TERUKUR', pass: false };
  }
  if (!opts.stills) { console.log(`  -> ${gold.length} frame emas terdaftar, tanpa --stills: BELUM TERUKUR`); return { state: 'BELUM TERUKUR', pass: false }; }
  const stills = listStills(opts.stills);
  const byF = {};
  stills.forEach(p => { byF[frameOfStill(p)] = p; });
  let ok = 0, reg = 0, missing = 0;
  gold.forEach(g => {
    const p = byF[g.f];
    if (!p) { missing++; console.log(`  f${g.f}: STILL TIDAK ADA di ${opts.stills} — BELUM TERUKUR`); return; }
    const h = sha256File(p);
    if (h === g.sha) { ok++; }
    else { reg++; console.log(`  f${g.f}: REGRESI — sha256 berubah (${h.slice(0, 12)}... != ${g.sha.slice(0, 12)}...)`); }
  });
  console.log(`  -> emas: identik ${ok}/${gold.length} | regresi ${reg} | still hilang ${missing}`);
  let state, pass;
  if (missing) { state = 'BELUM TERUKUR'; pass = false; }
  else if (reg) { state = 'GAGAL'; pass = false; }
  else { state = 'LOLOS'; pass = true; }
  console.log(`  B4: ${state} (bar: 0 regresi)`);
  return { state, pass, ok, reg, missing, total: gold.length };
}

// ---- Tabel self-gate + exit code ----
function printSelfGate(a, b) {
  console.log('\n============================================================');
  console.log('SELF-GATE #6 MAJAPAHIT v2 (Hukum 5 + bar referensi L 14:15)');
  console.log('============================================================');
  const rows = [
    ['A1 lintBeats', a.a1.pass ? 'LOLOS' : 'GAGAL', `errors=${a.a1.errors} warnings=${a.a1.warnings}`],
    ['A2 lintAction', a.a2.pass ? 'LOLOS' : 'GAGAL', `${a.a2.ok}/${a.a2.total} LOLOS`],
    ['A3 analyze sim', a.a3.pass ? 'LOLOS (SIM)' : 'GAGAL', `maxDead=${a.a3.worst.dead.toFixed(2)} slide=${a.a3.worst.slide.toFixed(3)} smileTragic=${a.a3.worst.smile}`],
    ['A4 keyframes sim', 'INFO', `${a.a4.rows} keyframe (sim saja)`],
    ['A5 spread audit', a.a5.pass ? 'LOLOS (sumber)' : 'GAGAL', `= undefined: ${a.a5.undefinedWrites} — vonis frame: M-SPREAD-A/B`],
    ['A6 .ass', a.a6.pass ? 'LOLOS*' : 'GAGAL', `${a.a6.cues} cue, CTA=${a.a6.cta}, cross=${a.a6.cross.length}, MarginV=${a.a6.marginV} (*temuan Commit 6 terbuka)`],
    ['A7 Hukum-4 desain', a.a7.pass ? 'LOLOS' : 'GAGAL', `shot <50%: ${a.a7.designFails}`],
    ['A8 workflow', a.a8.ghFullBlocked ? 'GH-full TERBLOKIR' : 'LOLOS', `gap=${a.a8.gap}f, stills-mode=${a.a8.stillsMode ? 'ADA' : 'TIDAK ADA'} (maptest lokal: LOLOS)`],
    ['B1 Aturan 26', b.b1.state, b.b1.kind === 'proyeksi' ? 'PROYEKSI dari still probe' : b.b1.kind === 'video' ? 'video penuh' : 'tanpa data'],
    ['B2 jreng 25 f-mid', b.b2.state, b.b2.measured != null ? `lum ${b.b2.lumOk}/25 col ${b.b2.colOk}/25 5/5 ${b.b2.pass5}/25` : 'tanpa data'],
    ['B3 probe Tahap 0.5', b.b3.state, `LOLOS ${b.b3.lolos != null ? b.b3.lolos : '?'}/${PROBES.length} serial=${b.b3.serialOk ? 'OK' : 'BELUM'}`],
    ['B4 frame emas', b.b4.state, b.b4.total != null ? `identik ${b.b4.ok}/${b.b4.total} regresi ${b.b4.reg}` : 'belum ada emas v2'],
  ];
  rows.forEach(([k, v, d]) => console.log(`  ${k.padEnd(20)} ${v.padEnd(18)} ${d}`));
  const aPass = a.a1.pass && a.a2.pass && a.a3.pass && a.a5.pass && a.a6.pass && a.a7.pass; // A4 INFO, A8 tidak memblokir maptest lokal
  console.log(`\nSELF-GATE PRA-MAPTEST (Stage A): ${aPass ? 'LOLOS' : 'GAGAL'} — maptest ${aPass ? 'BOLEH di-dispatch' : 'DILARANG di-dispatch'}`);
  if (a.a6.pass) console.log('  TEMUAN TERBUKA (tidak memblokir maptest — caption tidak di-burn di stills; WAJIB ditutup Commit 6 sebelum FULL): P20 digit belum diterapkan; MarginV 150 (target 570); cross-shot "peta." f2008-2015 S9->S10.');
  if (a.a8.ghFullBlocked) console.log('  BLOKIR GH-FULL (tidak memblokir maptest lokal): cakupan workflow 0-2024, TOTAL 2145 — perbaiki sebelum dispatch GH full.');
  const bAllLolos = b.b1.pass && b.b2.pass && b.b3.pass && b.b4.pass;
  const bAnyGagal = [b.b1, b.b2, b.b3, b.b4].some(x => x.state === 'GAGAL');
  let penuh, exitCode;
  if (!aPass || bAnyGagal) { penuh = 'GAGAL'; exitCode = 1; }
  else if (bAllLolos) { penuh = 'LOLOS'; exitCode = 0; }
  else { penuh = 'BELUM TERUKUR'; exitCode = 2; }
  console.log(`SELF-GATE PENUH (A+B): ${penuh} — ${penuh === 'LOLOS' ? 'full stills round BOLEH di-dispatch' : penuh === 'GAGAL' ? 'perbaiki lagi TANPA dispatch (Hukum 5)' : 'Stage B belum terukur — maptest dulu, baca probe firsthand, baru gate penuh'}`);
  console.log(`exit=${exitCode} (0=PENUH LOLOS, 1=GAGAL, 2=BELUM TERUKUR)`);
  return { aPass, penuh, exitCode };
}

function printProbeList() {
  console.log(`MAPTEST PROBE #6 MAJAPAHIT v2 — ${PROBES.length} probe frame + 25 f-mid jreng`);
  console.log('Bukti serial (L 14:12): baca SATU PER SATU, urutan risiko dulu.');
  console.log(`Urutan serial: ${SERIAL_ORDER.map(f => 'f' + f).join(' -> ')} (HARUS LOLOS sebelum probe lain divonis)`);
  console.log('');
  console.log(' frame  shot  who        aksi                    wajib  yang harus terlihat (banding referensi storm_oil_demo)');
  PROBES.forEach(p => {
    const ref = /sumpah|handOver|receiveItem|kneel|write|lightPoint/.test(p.action) ? 'ref f06 (CU, mata lebar, mulut O)' :
      /walk|run/.test(p.action) ? 'ref f01 (dek, langkah menapak)' : 'ref f01-f05 (gestur + label krem)';
    console.log(` f${String(p.f).padEnd(5)} S${String(p.shot).padEnd(5)} ${String(p.who).padEnd(10)} ${p.action.padEnd(22)} ${p.wajib ? 'WAJIB ' : '      '} ${p.expect} [${ref}]`);
  });
  console.log('');
  console.log('Probe kontrol spread (FLAG parent — bukti FRAME, bukan Node):');
  SPREAD_PROBES.forEach(s => console.log(` ${s.id} f${s.f} S${s.shot}: ${s.expect} [${s.status}]`));
  console.log('');
  console.log('TIDAK BISA di-probe (NO-BEAT):');
  NOBEAT.forEach(n => console.log(` ${n.action}: ${n.note}`));
  console.log('');
  console.log(`25 f-mid jreng: ${JRENG_MIDS.join(', ')}`);
  const frames = maptestFrames();
  console.log(`\nDaftar render maptest (${frames.length} frame, dpr 1 scale 1, jpeg 85):`);
  console.log(` ${frames.join(', ')}`);
  console.log('\nPerintah render (setelah lock #6 + Commit 4 + SELF-GATE PRA-MAPTEST LOLOS):');
  console.log('  bash work/majapahit-rework/p6-dispatch-maptest.sh');
}

function main() {
  const args = process.argv.slice(2);
  const has = f => args.includes(f);
  const val = f => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : null; };
  if (has('--probe-list')) { printProbeList(); process.exit(0); }
  const video = val('--video');
  // FIX6: --stills HARUS absolut — path relatif gagal karena B1/B2/listStills
  // jalan dengan cwd=ROOT (bug harness maptest: B1+B2 BELUM TERUKUR).
  // Resolve di sini supaya semua pemakai menerima path absolut.
  const stillsRaw = val('--stills');
  const stills = stillsRaw ? path.resolve(stillsRaw) : null;
  console.log('p6_qa.js — QA #6 Majapahit v2 + SELF-GATE (Hukum 5, bar referensi L 14:15)');
  console.log(`TOTAL=${TOTAL} frame (${(TOTAL / FPS).toFixed(1)}s), FPS=${FPS}, komposisi MajapahitShort, 1080x1920`);
  console.log('Bar verifier (jangan diubah): Aturan 26 12/35%/2% | jreng 5-bar | LEMAH=GAGAL untuk dispatch');
  const a = {};
  a.a1 = sectionA1();
  a.a2 = sectionA2();
  a.a3 = sectionA3();
  a.a4 = sectionA4();
  a.a5 = sectionA5();
  a.a6 = sectionA6();
  a.a7 = sectionA7();
  a.a8 = sectionA8();
  const aPass = a.a1.pass && a.a2.pass && a.a3.pass && a.a5.pass && a.a6.pass && a.a7.pass;
  if (has('--gate-a')) {
    console.log(`\nSELF-GATE PRA-MAPTEST (Stage A): ${aPass ? 'LOLOS' : 'GAGAL'}`);
    console.log(`exit=${aPass ? 0 : 1} (dipakai p6-dispatch-maptest.sh — maptest ${aPass ? 'BOLEH' : 'DILARANG'} di-dispatch)`);
    process.exit(aPass ? 0 : 1);
  }
  const b = {};
  b.b1 = sectionB1({ video, stills });
  b.b2 = sectionB2({ stills });
  b.b3 = sectionB3();
  b.b4 = sectionB4({ stills });
  const res = printSelfGate(a, b);
  process.exit(res.exitCode);
}
main();
