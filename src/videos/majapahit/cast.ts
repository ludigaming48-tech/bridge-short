// Majapahit cast — Commit 4 (2026-12-06): SEMUA gerak karakter lewat pustaka aksi.
// put() memanggil drive() (p6driver.ts, pola R5 cast.ts:112-114) + merge
// {...fo, ...drv.fo}: driver meng-override sendi/ekspresi/gestur (kepala/badan/
// lengan/mulut/alis/topi, squash, langkah+fase); staging minimal = posisi dasar,
// outfit, prop, scale, mode default. Nilai gestur/ekspresi manual (wave/point/
// reach/shield/expr/tilt/headTilt/phase/lift) DIHAPUS — driver memilikinya
// (manual yang bertahan = cacat: lengan menunjuk saat idle, senyum di beat
// tragis). Gerak = beat walk (worldX sepanjang dx/dz); posisi dasar = posisi
// AWAL shot. Kamera ikut worldX driver SELESAI Commit 5 (story.ts drvXZ:
// S1a/S1b zc, S7a x71, S7b two-shot Wijaya, S8b tz — bukti probe-p6-commit5).
// Timing: VO Tigor (SHOT_STARTS_S story.ts, 71,5 dtk, 2145 frame).
// Flat 2D characters in the 3D Trowulan world, reusing the bridge drawing kit
// (toon.ts) and sprite pool (bridge cast.ts Pool/Actor/Fx). Characters are
// front-facing billboards (yawed toward the camera).
import * as THREE from "three";
import { Pen, bodyFront, townsfolk, KID, fxContact, fxPuff, Outfit, Expr, FrontOpts } from "../bridge/toon";
import { Pool, Actor, Fx, type Place, type FxPlace, type Stage, type CamInfo } from "../bridge/cast";
import { FPS, SHOTS, SHOT_STARTS_S, runnerAt, shipBobAt, departAt } from "./story";
import { drive } from "./p6driver";

export { Pool, Actor, Fx };
export type { Place, FxPlace, Stage, CamInfo };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const CONTACT: [number, number, number] = [0.2, 0.21, 0.33];

// Court: gold cap + deep red jacket. Gajah Mada: stout, gold sash, moustache.
// Commit 4 (c): `dress: undefined` di SEMUA outfit — townsfolk(v) ganjil memberi
// `dress` (toon.ts:73), dan bodyFront menggambar blob gaun tunggal bila o.dress
// (kaki TIDAK PERNAH terlihat melangkah — cacat 4). Verifikasi sumber: WIJAYA
// (townsfolk 1), HAYAM_WURUK (3), UTUSAN (5) SEMUA ganjil = kena dress (klaim
// rencana "tokoh utama aman" SALAH — dibuktikan dari townsfolk()). FOLK[1,3,5]
// + TRADER[1,3] juga kena. Tanpa ini, utusan BERLARI di balik gaun.
const WIJAYA: Outfit = { ...townsfolk(1), hat: "cap", cap: "#c8352a", jacket: "#8c3b4a", sash: "#d9a441", dress: undefined };
const GAJAH_MADA: Outfit = { ...townsfolk(0), hat: "cap", cap: "#d9a441", jacket: "#5d2f1e", sash: "#d9a441", moustache: "#2a201a", build: "stout", dress: undefined };
const HAYAM_WURUK: Outfit = { ...townsfolk(3), hat: "cap", cap: "#d9a441", jacket: "#7a1f2b", sash: "#e8c45a", dress: undefined };
const SCRIBE: Outfit = { ...townsfolk(4), hat: "hair", hair: "#2a201a", jacket: "#2f5f6a", dress: undefined };
const SOLDIER: Outfit = { ...townsfolk(2), hat: "cap", cap: "#3f6fb5", jacket: "#3d4440", dress: undefined, sword: true }; // FIX8 #6 (f1585): prajurit BERPEDANG — gagang terlihat di pinggang (toon gambar sword bila o.sword); handToHilt kini ada yang dipegang.
// Utusan: ikat kepala merah + jaket biru + selempang emas — langsung dikenali di semua shot.
const UTUSAN: Outfit = { ...townsfolk(5), hat: "cap", cap: "#c8352a", jacket: "#3f6fb5", sash: "#d9a441", dress: undefined };
// Prajurit Mongol (shot 3): topi cokelat gelap + jaket abu — beda dari prajurit Majapahit.
const MONGOL: Outfit = { ...townsfolk(2), hat: "cap", cap: "#6b3a2a", jacket: "#4a4440", dress: undefined };
// Kapten kapal terakhir (shot 8): jaket biru gelap + selempang merah + topi emas — beda dari utusan (jaket biru + topi merah).
const CAPTAIN: Outfit = { ...townsfolk(0), hat: "cap", cap: "#d9a441", jacket: "#1f3a5f", sash: "#c8352a", dress: undefined };
// Pelaut geladak (shot 4): rambut biasa + jaket cokelat kerja — beda dari pedagang pasar.
const SAILOR: Outfit = { ...townsfolk(2), hat: "hair", hair: "#2a201a", jacket: "#5a4a3a", dress: undefined };
const FOLK = [0, 1, 2, 3, 4, 5].map((v) => (v % 2 ? { ...townsfolk(v), hat: "hair" as const, hair: "#2a201a", dress: undefined } : { ...townsfolk(v), hat: "cap" as const, cap: "#d9a441", dress: undefined }));
const TRADER = [FOLK[0], FOLK[1], FOLK[2], FOLK[3]]; // market traders, plain clothes
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const tmp = new THREE.Vector3();
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, seed: seedOf(who.i) };
  return {
    key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale,
    yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z),
    draw: (p: Pen) => bodyFront(p, who.o, f2),
    size: [w, h, k],
  };
};
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const cc = hexOf(CONTACT, 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p: Pen) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot: 0 });
};
// Debu jalan di kaki pelari (shot 1): 2 kepul bergantian, fase dari waktu.
const dust = (out: Stage, x: number, z: number, t: number) => {
  for (let k = 0; k < 2; k++) {
    const ph = ((t * 1.8 + k * 0.5) % 1);
    out.fx.push({
      key: `dust|run|${k}`, cw: 256, ch: 256, draw: (p: Pen) => fxPuff(p, ph),
      x: x + (k ? 0.35 : -0.3), y: 0.05, z: z + 0.4 + k * 0.3,
      w: 1.7, h: 1.3, flat: true, rot: 0,
    });
  }
};

/** everyone with a face in shot `id` at time t (t = seconds within the video) */
export const majapahitStage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const f = Math.round(t * FPS);
  /** put (Commit 4, pola R5 cast.ts:112-114): fo = staging minimal (posisi dasar,
   *  outfit, prop, scale, mode default) + drive() meng-override sendi/ekspresi/
   *  gestur (kepala/badan/lengan/mulut/alis/topi, squash, langkah+fase).
   *  dx/dz = arah hadap/jalan; worldX driver ditambah ke (x,z) sepanjang (dx,dz);
   *  yOff = lompatan (naik saja). Driver HANYA mengisi kunci gestur AKTIF —
   *  nilai manual cast bertahan sebagai fallback (koreksi spread 1389355:
   *  driver tidak pernah menulis "= undefined", jadi {...fo,...drv.fo} aman).
   *  mode staging dipertahankan sebagai DEFAULT (pola R5): driver menyetel mode
   *  hanya saat bergerak/aksi khusus (march/sit/fall/push/write/kneel); tanpa
   *  mode staging, bodyFront default "march" untuk semua karakter berdiri.
   *  Mengembalikan posisi driver (dipakai dust S1). */
  const put = (who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1, opts: { dx?: number; dz?: number } = {}): { x: number; z: number } => {
    const { dx = 0, dz = 1 } = opts;
    const drv = drive(who.i, id, f);
    const fo2: FrontOpts = { ...fo, ...drv.fo };
    const wx = x + drv.worldX * dx;
    const wz = z + drv.worldX * dz;
    const wy = y + drv.yOff;
    const pl = person(cam, who, wx, wy, wz, fo2, scale);
    // Squash & stretch pustaka (crouch -> sy) -> Place sx/sy -> skala mesh (world.ts).
    pl.sx = drv.sx;
    pl.sy = drv.sy;
    out.places.push(pl);
    blob(out, wx, wy, wz, scale);
    return { x: wx, z: wz };
  };
  switch (id) {
    case 1: { // HOOK: utusan BERLARI + surat DIANGKAT — driver: carryLetter+run, walkSlow, bowHead, noticeLook, lift
      // Commit 4: posisi dasar (0,0,30) + worldX driver (dz=-1); gerak = beat
      // (lari 5,9 m + walkSlow 1,9 m = 7,8 m, BUKAN 16 m runnerAt lama).
      // Commit 5: kamera S1a/S1b ikut worldX driver (story.ts drvXZ) — SELESAI.
      const rp = put({ i: 11, o: UTUSAN, okey: "utusan" }, 0, 0, 30,
        { mode: "stand", prop: "letter" }, 1.15, { dx: 0, dz: -1 });
      dust(out, rp.x, rp.z, t);
      break;
    }
    case 2: { // 1293: Wijaya MENUNJUK kapal Mongol yang mundur
      put({ i: 21, o: WIJAYA, okey: "wijaya" }, 4, 0, 10, { mode: "stand" });
      put({ i: 22, o: SOLDIER, okey: "sold" }, 7.5, 0, 8, { mode: "stand" });
      // Prajurit-2 MAJU ke pelabuhan (beat walk 3,0 m @ 0,64 dari t=3,32).
      put({ i: 23, o: SOLDIER, okey: "sold" }, 1, 0, 13, { mode: "stand" }, 1, { dx: 0, dz: -1 });
      // FIX9a (f300): Mongol DIAGONAL barat-laut mengitari sudut barat-daya candi
      // (bukan lurus utara dari DALAM tapak candi — dulu (-2,2)/(5.5,4) start di
      // dalam tapak x -8..8 z -8..8, tersembunyi di balik alas). Start di selatan
      // muka candi (z 10-10.5, ~5 m dari kamera S2a) + dir UNIT (-0.707,-0.707)
      // (put() TIDAK normalisasi: dx/dz HARUS unit, cf. utusan -0.76/-0.65).
      // Walk 2,8 m @ 1,25 berakhir di sudut candi (3.0,8.0)/(3.8,8.5) — di
      // DALAM frame S2a f300/f352 (frustum terukur), tidak menabrak Wijaya (4,10).
      put({ i: 24, o: MONGOL, okey: "mongol" }, 5.0, 0, 10, { mode: "stand" }, 1, { dx: -0.707, dz: -0.707 });
      put({ i: 25, o: MONGOL, okey: "mongol" }, 5.8, 0, 10.5, { mode: "stand" }, 1, { dx: -0.707, dz: -0.707 });
      // Commit 4: GM (31) MASUK di akhir S2 (jembatan ke S3; catatan p6beats.js) —
      // walkProud 2 m t=5,51 (S2b wide, aerial). Basis (2,0,12) di tepi selatan
      // medan, berjalan -z ke arah Wijaya/istana.
      put({ i: 31, o: GAJAH_MADA, okey: "gm" }, 2, 0, 12, { mode: "stand" }, 1, { dx: 0, dz: -1 });
      break;
    }
    case 3: { // Sumpah Palapa: Gajah Mada BERSUMPAH lalu SERAH SURAT
      // FIX6 (maptest f550/f625 VOID): staging LAMA di DALAM tapak candi
      // (z 2-6,4, muka candi z=8) — kamera menatap dinding bata/kayu.
      // Staging PINDAH KE SELATAN muka candi (z 11-14, halaman terbuka),
      // candi jadi latar belakang (bukan penghalang). Kamera ikut ke selatan
      // (story.ts S3a/S3b/S3c). Narasi sama (sumpah di halaman istana).
      // Surat: GM memegangnya u 0,55-0,75 (diulurkan), utusan u>=0,75 (diterima +
      // diangkat). Jendela u dipertahankan dari staging lama (koreografi prop);
      // driver menambah reachK/liftK di atasnya.
      const u = clamp01((t - SHOT_STARTS_S[2]) / (SHOT_STARTS_S[3] - SHOT_STARTS_S[2]));
      put({ i: 31, o: GAJAH_MADA, okey: "gm" }, 0, 0, 12,
        { mode: "stand", prop: u >= 0.55 && u < 0.75 ? "letter" : null, propSide: 1 }, 1, { dx: 0, dz: -1 });
      put({ i: 32, o: HAYAM_WURUK, okey: "hw" }, -4, 0, 11, { mode: "stand" });
      put({ i: 33, o: WIJAYA, okey: "wijaya" }, 4.5, 0, 11, { mode: "stand" });
      // Utusan: MELANGKAH MAJU + meraih surat -> MENERIMA + mengangkat surat.
      // FIX6g (f625 M-SPREAD-A): base (2,6,14) -> (1,2,11,2) — utusan mulai
      // ~1,7 m dari GM (bukan 4,3 m) agar tangan bertemu di f625; walk 1,8 m
      // dipendekkan di p6beats.js (1,0 m) supaya tidak menabrak GM di akhir.
      put({ i: 34, o: UTUSAN, okey: "utusan" }, 1.2, 0, 11.2,
        { mode: "stand", prop: u >= 0.75 ? "letter" : null, propSide: 1 }, 1.1, { dx: -0.76, dz: -0.65 });
      break;
    }
    case 4: { // Puncak: pelaut MENARIK TALI (tangan bergerak berirama) + pedagang BERDAGANG
      const deckY = shipBobAt(t, 1) + 2.2;
      const pull1 = 0.5 + 0.4 * Math.sin(t * 2.2); // irama tarikan (animasi prop, bukan gestur)
      const pull2 = 0.5 + 0.4 * Math.sin(t * 2.2 + Math.PI);
      // Commit 4 (e): ["rope", pull] manual DIPERTAHANKAN — driver tidak punya
      // ropeK (pickK hanya untuk "dig"); driver pullRope menambah reachK lengan.
      put({ i: 41, o: SAILOR, okey: "sail1" }, -2, deckY, -71, { mode: "stand", prop: ["rope", pull1] });
      put({ i: 42, o: SAILOR, okey: "sail2" }, 2, deckY, -73, { mode: "stand", prop: ["rope", pull2] });
      put({ i: 43, o: SAILOR, okey: "sail3" }, 0, deckY, -70, { mode: "stand" });
      // --- pasar: pedagang beraksi di antara dagangan (prop dari staging; driver
      // menambah reachK/liftK/waveK di atasnya) ---
      // FIX7 (re-maptest f940): pedagang TERSEBAR x=13-22 (9 m) — S4b half-width
      // ~1,7 m, hanya SATU kepala di atas meja besar. REGROUP ke sekitar look
      // (16,5,15): t0 (16,14), t1 (18,15), t2 (15,16), t3 (19,14, jalan ke
      // tengah). propSide=1 loaf/jug (tangan ke arah pelanggan, bukan duplikat).
      put({ i: 44, o: TRADER[0], okey: "t0" }, 16, 0, 14, { mode: "stand", prop: "loaf", propSide: 1 });
      put({ i: 45, o: TRADER[1], okey: "t1" }, 18, 0, 15, { mode: "stand" });
      put({ i: 46, o: TRADER[2], okey: "t2" }, 15, 0, 16, { mode: "stand", prop: "jug", propSide: 1 });
      // Pedagang-3 MEMIKUL karung + BERJALAN melintasi pasar (beat carry+walk
      // 2,2 m @ 0,9 dari t=6,58; arah manual (22,12)->(20,13) dinormalisasi).
      // FIX7: basis (22,12)->(19,14) — jalan 2,2 m ke (17,15), masuk kelompok.
      put({ i: 47, o: TRADER[3], okey: "t3" }, 19, 0, 14, { mode: "stand", prop: "loaf" }, 1, { dx: -0.89, dz: 0.45 });
      break;
    }
    case 5: { // 1365: juru tulis MENULIS (quill melintasi lontar) lalu MENGANGKAT quill
      // Commit 4: mode staging "sit" — juru tulis DUDUK di meja sepanjang shot
      // (readScroll/write/kneel/lightPoint semua duduk; driver kneel menyetel
      // mode "sit" saat aktif, staging "sit" menahannya sesudah kneel berakhir
      // 4,9). Prop quill staging; driver readScroll meng-override jadi "letter"
      // (lontar) selama buka lontar, lightPoint mengembalikan "quill".
      // M-SPREAD-B (f1040, w52 noticeLook): TIDAK ADA nilai manual K di sini —
      // menoleh tidak butuh lengan; lengan netral = perilaku benar. Lihat
      // p6v2-mapping-proof.md.
      // FIX6e (f1040 fix4d): HW LAMA (-6,13) 4 m di kiri sumbu — TIDAK PERNAH
      // dalam frame S5a (juga di staging lama). HW PINDAH ke (-4,5,12,5),
      // 2,5 m di kiri juru tulis — raja mengawasi dari dekat, keduanya dalam
      // satu frame S5a. M-SPREAD-B (w52 noticeLook) baru bisa dibuktikan.
      // FIX6i (f1040 fix4h): juru tulis readScroll memegang DUA SURAT (satu
      // di tiap tangan — prop digambar di kedua tangan depan tanpa propSide;
      // pola sama seperti GM fix4). propSide=1: surat/quill hanya di tangan
      // kanan (tulis dengan kanan, kiri menahan lontar).
      put({ i: 51, o: SCRIBE, okey: "scribe" }, -2, 0, 12, { mode: "sit", prop: "quill", propSide: 1 }, 1.15);
      put({ i: 52, o: HAYAM_WURUK, okey: "hw" }, -4.5, 0, 12.5, { mode: "stand" });
      break;
    }
    case 6: { // Trowulan: utusan TIBA (berjalan) + SERAH SURAT (surat berpindah) + MEMBUNGKUK
      const u6 = clamp01((t - SHOT_STARTS_S[5]) / (SHOT_STARTS_S[6] - SHOT_STARTS_S[5]));
      // Surat: utusan memegangnya u6 0,51-0,75 (diulurkan), HW u6>=0,75 (diterima
      // + diangkat). Jendela u dipertahankan dari staging lama.
      // Arah jalan utusan: manual (1,5;18)->(0,2;12,2) dinormalisasi (-0,22;-0,98).
      put({ i: 61, o: UTUSAN, okey: "utusan" }, 1.5, 0, 18,
        { mode: "stand", prop: u6 >= 0.51 && u6 < 0.75 ? "letter" : null, propSide: -1 }, 1.1, { dx: -0.22, dz: -0.98 });
      // FIX7 (re-maptest f1340): HW (−1,5,11)→(−0,7,11,6) — jarak ke ujung jalan
      // utusan (0,22,12,32) 2,17 m→1,17 m (tangan bertemu, seperti f625 1,22 m);
      // propSide utusan −1 (tangan ke arah HW — kamera selatan, HW di kiri
      // layar; +1 menaruh surat di sisi JAUH), HW +1 (tangan ke arah utusan).
      put({ i: 62, o: HAYAM_WURUK, okey: "hw" }, -0.7, 0, 11.6,
        { mode: "stand", prop: u6 >= 0.75 ? "letter" : null, propSide: 1 });
      // Commit 4: warga DINOMORI ULANG 60+i -> 65+i (loop lama TABRAKAN dengan
      // utusan 61 + HW 62 — catatan p6beats.js; drive(60..64) tidak punya beat
      // sehingga warga lama IDLE). Posisi dasar z = 21,5 - (i*3,2 % 12); wrap %12
      // manual DICABUT — gerak = beat walk 3,2 m @ 0,55 (dz=-1).
      for (let i = 0; i < 5; i++) {
        const kid = i === 2;
        const z = 21.5 - ((i * 3.2) % 12);
        put({ i: 65 + i, o: kid ? KID : FOLK[i % 6], okey: kid ? "kid" : `f${i % 6}` },
          -3 + i * 1.8 + (hh(i) - 0.5), 0, z,
          { mode: "stand" }, kid ? 0.72 : 1, { dx: 0, dz: -1 });
      }
      break;
    }
    case 7: { // Perebutan takhta: dua kubu BERHADAPAN — tunjuk, lambaian, prajurit maju, tangan ke senjata
      // Commit 4: SEMUA gestur/ekspresi dari driver (pointFar/shakeFist/handToHilt/
      // bowHead/noticeLook + walk baru: w71 t=1,4 ke takhta, w72 t=4,4 masuk).
      // Staging minimal: posisi + mode. CATATAN: prajurit (73) TETAP x=-8 (bukan
      // -6,5 rencana beat-plan) — geser x + geser kamera S7b adalah PASANGAN
      // (Commit 5 — SELESAI: kamera digeser ke two-shot Wijaya, prajurit tidak).
      // Kamera S7b ikut worldX driver (story.ts drvXZ w72) + S7a ikut w71.
      put({ i: 71, o: HAYAM_WURUK, okey: "hw" }, -5, 0, 9, { mode: "stand" }, 1, { dx: 1, dz: 0 });
      put({ i: 72, o: WIJAYA, okey: "wijaya" }, 5, 0, 11, { mode: "stand" }, 1, { dx: -1, dz: 0 });
      put({ i: 73, o: SOLDIER, okey: "sold" }, -8, 0, 7, { mode: "stand" }, 1, { dx: 0, dz: -1 });
      // FIX6 (maptest f1585): w74 LAMA (8,7) DI SUDUT candi (x=8 muka timur,
      // z=7 di dalam tapak) — setengah tersembunyi di balik sudut; w72 (5,4)
      // DI BALIK muka selatan (z=4). Keduanya PINDAH KE SELATAN muka candi
      // (z=11-12, halaman terbuka) — two-shot S7b tanpa penghalang. w71
      // TETAP (-5,4): S7a membuktikannya terlihat (f1518). w73 TETAP (-8,7).
      put({ i: 74, o: SOLDIER, okey: "sold" }, 8, 0, 12, { mode: "stand" });
      break;
    }
    case 8: { // Pelabuhan sepi: kapten MELAMBAI perpisahan + MENOLEH ke kota; pedagang BERJALAN pergi
      // Kapten di geladak kapal terakhir (ikut kapal yang menjauh).
      // FIX6 (maptest f1680 + fix4k): kapten LAMA di (0,sz) — TEPAT DI
      // BELAKANG layar bawah sail2 (3,4 m lebar, x -1,7..1,7, y 1,9-4,5) +
      // tiang (x=0). Kamera x=6 TIDAK menolong (layar DoubleSide, menutup
      // dari utara maupun selatan). Kini kapten di (2,2,sz) — sisi kanan
      // geladak, BEBAS dari layar + tiang; kamera S8a look ikut ke x=2,2.
      const dep = departAt(t);
      const capZ = -72 - dep * 34;
      put({ i: 82, o: CAPTAIN, okey: "captain" }, 2.2, shipBobAt(t, 1) + 2.2, capZ, { mode: "stand" });
      // Commit 4: pedagang berjalan 4,0 m @ 0,6 (beat) — BUKAN 0,9 m/dtk manual.
      // Commit 5: kamera S8b ikut worldX driver (story.ts drvXZ) — SELESAI.
      put({ i: 81, o: FOLK[1], okey: "f1" }, -6, 0, -20, { mode: "stand" }, 1, { dx: 0, dz: 1 });
      break;
    }
    case 9: { // Twist: petani BERJALAN di sawah + MENUNJUK reruntuhan + MELINDUNGI mata
      // Commit 4: petani berjalan 2,0 m @ 0,8 (beat, berhenti 2,5 dtk) — BUKAN
      // drift 0,8 m/dtk sepanjang shot (manual). Kamera S9a (fz + 0,8/dtk) cocok
      // selama jendelanya (f1828-1889, lokal 0-2,03 dtk — jalan masih aktif);
      // S9b aerial. F1 di x=0 (tengah jalur candi) supaya petani + candi searah
      // utara (FIX probe-p6 ronde 3, dipertahankan).
      put({ i: 91, o: FOLK[0], okey: "f0" }, 0, 0, 56, { mode: "stand" }, 1, { dx: 0, dz: -1 });
      // FIX6 (S9b CUT f1966/f2000): w92 LAMA (-4,58) — 4 m dari w91, keduanya
      // di luar frame close-up (half-width 1,4 m di 6 m). Kini (-2,5,58):
      // 2,5 m dari w91, keduanya masuk frame S9bClose (half-width 1,6-2,1 m).
      put({ i: 92, o: FOLK[4], okey: "f4" }, -2.5, 0, 58, { mode: "stand" }, 1, { dx: 0, dz: -1 });
      break;
    }
    case 10: { // Outro SUNYI: anak MELAMBAI perpisahan (lengan naik) + warga membungkuk
      // FIX7 (re-maptest f2083/f2100): surat tua di dinding (12,2,24,8) 9 m dari
      // anak (3,14) + pickUp t=1,5 terpotong wave t=2,2 → anak tangan kosong.
      // REDESAIN: surat di TANAH (10,5,0,03,8,5, world.ts) + anak pindah ke
      // (11,3,9,2) 0,9 m dari surat + pickUp t=1,2 (grab f2074, wave f2115) +
      // warga regroup di sekitar anak (bow perpisahan).
      // FIX7b (f2074 duplikasi + f2083/f2115 surat hilang): anak pegang SATU
      // surat (propSide=1) SEJAK grab (t>=69,127 = f2074) s.d. akhir — prop
      // staging (bukan driver) supaya surat TETAP di tangan saat wave
      // (driver wave tidak set prop; toon wave arm kini front:true supaya
      // surat tergambar di tangan yang melambai).
      const grab = t >= SHOT_STARTS_S[9] + 2.0;
      put({ i: 101, o: KID, okey: "kid" }, 11.3, 0, 9.2, { mode: "stand", prop: grab ? "letter" : null, propSide: 1 }, 0.72);
      put({ i: 102, o: FOLK[2], okey: "f2" }, 9, 0, 10.5, { mode: "stand" });
      put({ i: 103, o: FOLK[5], okey: "f5" }, 13, 0, 10.5, { mode: "stand" });
      break;
    }
    default: break;
  }
  return out;
};
export { FPS, SHOTS };
