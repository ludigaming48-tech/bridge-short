// Bandung cast v2 (NASKAH-08-BANDUNG-V2.md): flat 2D characters in the 3D city,
// reusing the bridge drawing kit (toon.ts) and sprite pool (bridge cast.ts
// Pool/Actor/Fx). Characters are front-facing billboards (yawed toward the
// camera) — "menoleh ke belakang" (shot 5) is staged by putting the camera
// north of Darma so he faces the camera = faces the city, with headTilt +
// eye `look`; the kit has no true profile turn for a front billboard.
// Pak Darma, the shopkeeper — TOKOH FIKSI — is the face of the short:
// same outfit + same seed (i:11, okey "darma") in shots 1/5/6/9 so the face
// is recognisably the same man; shot 9 is the CALLBACK (same framing as
// shot 1, expr relief instead of nervous). Close-ups use scale 1.5 at
// ~3.5-4 m (pola Krakatau v3).
// TRI fighters = soldier() (green jacket, rifle); the British officer and
// Colonel Nasution = OFFICER (tall shako, sash, sword); civilians = townsfolk /
// PARENT / KID. Every shot is a DIFFERENT set with different people doing
// different things (format baru — no repeated subject).
// CAPTION-SAFE: faces stay in the upper 2/3 of frame; the bottom ~25% is ground
// and legs only, reserved for the synchronised caption layer (Pisa v2 pattern).
// Torch (shots 1/6) = Prop "torch" BARU di toon.ts (P8 H12): tangkai kayu +
// api digambar DI TANGAN Darma (jalur lengan liftK) — bukan lagi billboard
// fxBurst di samping tangan. Billboard lama DIHAPUS.
// Kid in the evacuation (shot 5) = anak DUDUK DI GEROBAK (P8 H5): gerobak Kenney
// `cart` di world.ts pada evacSlot(4, t); orang tua berjalan 1,6 m di depannya.
// Kompromi lama ("kid walks beside a parent") DIHAPUS.
import * as THREE from "three";
import { Pen, bodyFront, townsfolk, soldier, RIFLEMAN, OFFICER, KID, PARENT, fxContact, fxPuff, fxBurst, kCurve, fx, fxSmear, Outfit, Expr, FrontOpts, type MouthK } from "../bridge/toon";
import { Pool, Actor, Fx, type Place, type FxPlace, type Stage, type CamInfo } from "../bridge/cast";
import { FPS, SHOTS, SHOT_STARTS_S, DARMA_SHOP_POS, DARMA_HILL_POS, DARMA_EVAC_X, darmaEvacZ, evacSlot, blastAt, fuseSpark, snap, smooth, clamp01 as clamp01s } from "./story";
import { WORDS_BANDUNG_V2 } from "./words-bandung-v2";

export { Pool, Actor, Fx };
export type { Place, FxPlace, Stage, CamInfo };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const CONTACT: [number, number, number] = [0.2, 0.21, 0.33];

const FOLK = [0, 1, 2, 3, 4, 5].map((v) => townsfolk(v));
const TRI = [0, 1, 2, 3].map((v) => soldier(v));
const NASUTION: Outfit = { ...OFFICER, sash: "#c0353a" }; // Colonel A.H. Nasution, Divisi III TRI
const BRITISH: Outfit = { ...OFFICER, jacket: "#6a6a4a", sash: "#1f2a44", moustache: "#8a7a5a" }; // British post officer
/** Pak Darma, penjaga toko kelontong di garis batas — TOKOH FIKSI (naskah v2).
 * Brown shopkeeper's jacket, dark cap, greying moustache, stout build.
 * Same outfit + seed in every appearance: the face of the short. */
const DARMA: Outfit = {
  jacket: "#7a5a34", pants: "#3b3f52", boots: "#4a3426",
  hat: "cap", cap: "#5a4632", moustache: "#8a7a5a", skin: "#f5c9a0", build: "stout",
};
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
/** P0-2 (PANDUAN-MIRIP-REFERENSI §3.2, port p7-titanic): MOUTH CYCLE — mulut
 * bersiklus 5–6 bentuk/detik saat VO aktif (putar mouth kinds tiap 6 frame
 * mengikuti kata). Kill-switch: MOUTH_CYCLE = false mematikan siklus
 * (mulut = FACE[expr].mouth).
 * LINGKUP: HANYA Pak Darma (S1/S5b/S6a/S9b) — dia figur pencerita di layar
 * (VO #8 murni narasi, bukan dialog — tidak ada pembicara di layar).
 * Menerapkan siklus ke semua karakter akan menciptakan lip-sync palsu.
 * KINDS TRAGIS (P6): ["o", "O", "dash", "frown", "wave"] — TANPA "grin"
 * (pelajaran #7: kind "grin" muncul di S4 tragedi). Kata AKTIF
 * (t di dalam [s, e] sebuah kata): mulut bersiklus tiap 6 frame; 2 frame
 * terakhir tiap kata + antar-kata = mulut ekspresi (bentuk akhir kata =
 * mulut ekspresi). Timing kata = WORDS_BANDUNG_V2 (Whisper Edge v2, 174 kata;
 * RETIME Tigor = ganti file words di fase audio). */
export const MOUTH_CYCLE = true;
const MOUTH_KINDS: MouthK[] = ["o", "O", "dash", "frown", "wave"];
const FACE_MOUTH: Partial<Record<Expr, MouthK>> = { neutral: "dash", shock: "O", nervous: "wave", sad: "frown", relief: "smileWide" };
const mouthFor = (t: number, f: number, expr: Expr): MouthK | undefined => {
  if (!MOUTH_CYCLE) return undefined;
  const w = WORDS_BANDUNG_V2.find((x) => t >= x.s && t < x.e);
  if (!w) return undefined; // antar-kata: mulut ekspresi
  if (w.e - t < 2 / 30) return FACE_MOUTH[expr] ?? "dash"; // 2 frame terakhir kata: mulut ekspresi
  return MOUTH_KINDS[Math.floor(f / 6) % MOUTH_KINDS.length];
};

/** everyone with a face in shot `id` at time t (t = seconds within the video) */
export const bandungStage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const f = Math.round(t * FPS);
  const put = (who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1) => {
    // rev5 PENGHALUSAN AKSI (perintah L 05:46): idle layer — napas + blink
    // deterministik di SEMUA karakter. toon.ts: sway=0 utk stand/sit dan
    // blink tidak pernah di-passing cast.ts → tanpa ini karakter BEKU di
    // celah antar aksi. Amplitudo kecil (napas ±0,8° tilt, blink 4f tiap
    // ~3,1–3,9 dtk + offset seed, micro-sway kepala ±0,012 rad) agar tidak
    // melawan gestur scripted. blink = sine ramp 0→1→0 (lid: 0 = buka,
    // 1 = tutup — eyeKind: lid>0 = halfLid, lid>=1 = dash).
    const idle = fo.mode === "stand" || fo.mode === "sit";
    const blinkPeriod = 93 + (who.i % 5) * 17;
    const blinkPh = (f + who.i * 29) % blinkPeriod;
    const fo2: FrontOpts = {
      ...fo,
      tilt: (fo.tilt ?? 0) + (idle ? 0.8 * Math.sin((2 * Math.PI * f) / 120 + who.i * 1.7) : 0),
      blink: blinkPh < 4 ? Math.sin((blinkPh / 4) * Math.PI) : 0,
      headTilt: (fo.headTilt ?? 0) + 0.012 * Math.sin((2 * Math.PI * f) / 150 + who.i * 2.1),
    };
    out.places.push(person(cam, who, x, y, z, fo2, scale));
    blob(out, x, y, z, scale);
  };
  switch (id) {
    case 1: { // hook: Darma CLOSE-UP in front of his shop, torch in hand, dusk
      // P8 A1/A2/P0-2: obor TERANGKAT dalam 12 frame pertama (liftK kCurve
      // f0-12: wind-up f0-4, strike f4-9, settle f9-12, lalu HOLD) + kepala
      // menoleh + nervous -> sad (ramp lambat, wajah tidak snap). Hook
      // BERGERAK sejak frame 0 (pelajaran P21 #7).
      const lift1 = kCurve(f, 0);
      const uSad1 = smooth(clamp01s((f - 60) / 60));
      const expr1: Expr = uSad1 > 0.5 ? "sad" : "nervous";
      put({ i: 11, o: DARMA, okey: "darma" }, ...DARMA_SHOP_POS, { mode: "stand", expr: expr1, headTilt: -0.25 + 0.15 * uSad1, prop: "torch", liftK: lift1, mouth: mouthFor(t, f, expr1) }, 1.5);
      // rev5: fxSmear selama whip S1b→S1b2 (f166-178, 12f) — cermin pola S6.
      if (f >= 166 && f < 178) {
        out.fx.push({ key: `smear${f}`, cw: 400, ch: 200, draw: (p: Pen) => fxSmear(p, (f - 166) / 12, 0, 300), x: 0, y: 2.5, z: 5, w: 12, h: 3, soft: true });
      }
      // one neighbour far behind on the street + thin smoke in the distance
      put({ i: 12, o: FOLK[3], okey: "f3" }, -4, 0, 10, { mode: "stroll", phase: q(((t * 0.7) % 1), 120), expr: "neutral" });
      // rev6 Tier B: tetangga ke-2 melintas foreground S1b2 (jendela f190-220) —
      // jalur kontinu (5,8,4,4)→(-0,8,0) f150-260: masuk dari luar frame kanan,
      // melintas ~2-3 m dari lensa S1b2 (~f195-212), keluar kiri; tanpa pop-in
      // (di luar frame S1a/S1b — di belakang/kanan kamera).
      const uCross1 = smooth(clamp01s((f - 150) / 110));
      put({ i: 13, o: FOLK[4], okey: "f4" }, 5.8 - 6.6 * uCross1, 0, 4.4 - 4.4 * uCross1, { mode: "stroll", phase: q(((t * 0.8) % 1), 120), expr: "neutral" });
      out.fx.push({ key: `puff-far`, cw: 300, ch: 300, draw: (p: Pen) => fxPuff(p, 0.4), x: 0, y: 8, z: -20, w: 6, h: 6, soft: true });
      break;
    }
    case 2: { // divided city: TRI patrol the south side, British officer north.
      // P8 QA-P31/P32 + P23: TIDAK ADA yang diam mematung — TRI[0] BERDIRI di
      // garis sambil MENUNJUK ke selatan (jalur pengungsian, aksi S2b darat);
      // TRI[1] + perwira Inggris BERPATROLI (march/stroll + geser posisi, gerak
      // terbaca di aerial S2a/S2c); hanya RIFLEMAN yang diam (1 dari 4).
      put({ i: 21, o: TRI[0], okey: "tri0" }, 1, 0, 5, { mode: "stand", expr: "stern", point: true, pointK: 1 }); // rev7 (R4: huruf "G" GARIS BATAS ~50% tertutup prajurit patroli di f440 — TRI[0] di (2,4) berdiri tepat di barat-laut "G"; pindah ke (1,5), menjauh diagonal dari huruf).
      // rev6 Tier B: RIFLEMAN (yang tadinya diam 1 dari 4) jadi CROSSER S2b —
      // melintas f330-410 dari (-6,8) ke (6,3): masuk dari luar frame kiri S2b,
      // melintas foreground ~2,5 m dari lensa (f350-390), keluar dekat lensa
      // di cut ke S2c. Sebelum f330 dia march di tempat (-6,8); sesudah f410
      // dia stand di (6,3) (terlihat di aerial S2c sebagai prajurit berdiri).
      const uRif2 = smooth(clamp01s((f - 330) / 80));
      put({ i: 24, o: RIFLEMAN, okey: "rif" }, -6 + 12 * uRif2, 0, 8 - 5 * uRif2, { mode: f >= 330 && f <= 410 ? "march" : "stand", phase: q(((t * 0.9) % 1), 120), expr: "neutral" });
      put({ i: 22, o: TRI[1], okey: "tri1" }, -3 - 1.2 * Math.sin(t * 0.4 + 1), 0, 6, { mode: "march", phase: q(((t * 0.9) % 1), 120), expr: "stern" });
      put({ i: 23, o: BRITISH, okey: "bri" }, -6 + 0.8 * Math.sin(t * 0.3), 0, -4, { mode: "stroll", phase: q(((t * 0.7) % 1), 120), expr: "stern" });
      break;
    }
    case 3: { // ultimatum post: British officer hands the letter to the TRI officer
      // P8 A1: pemberi MELANGKAH ke arah Nasution (posisi lerp S3a) dengan surat
      // di tangan (prop "letter", cabang lengan letter); penerima MERENTANGKAN
      // kedua lengan (reachK snap f520-525) lalu HOLD. reach + prop TIDAK
      // digabung — reach menggambar prop di KEDUA tangan (surat ganda, salah).
      const uStep3 = smooth(clamp01s((f - 490) / 60));
      // P8 rev4 (R2 gate, Aturan 26): S3 motion 2,2 / still 47% — dua pria
      // BERDIRI sepanjang shot. Sesudah serah-terima (f540+), perwira
      // Inggris BERJALAN KELUAR ke timur-laut (mode march) — S3a tidak lagi
      // mematung di paruh kedua.
      // rev6 (R3 gate: S3 VOID — rumah grid(-12,-12) menutup kedua pria):
      // rumah dibersihkan (world.ts) + staging dirapatkan ke tengah frame
      // S3a baru (kamera (-13,2,6,-2,5), look TETAP (-13,6,1,4,-10,5)):
      // British start (-12,6)→(-13,0), keluar diperpanjang f540-615 (bukan
      // f540-600) + jarak +2,0→+2,5 (x akhir -11,0 — jelas keluar frame kanan).
      // KOREKSI stills uji f550: langkah -0,9 → -0,5 — langkah -0,9 membuat
      // jarak British–Nasution tinggal 0,43 m (topi + wajah BERTUMPUK,
      // terbaca satu figur); -0,5 → jarak 0,7 m (serah-terima lengan-jarak,
      // kepala tetap terpisah).
      // KOREKSI stills uji f605: keluar LURUS ke timur (z tetap -10,5) —
      // jalur lama (-1,8z, menuju timur-laut) MEMOTONG posisi TRI[2] dan
      // melewati meja; jalur baru menyusuri sisi selatan meja lalu keluar kanan.
      // rev7 (R4 gate: British selipan di tepi kiri S3b bertahan s.d. f674 — keluar lurus timur ke (-11,0,-10,5) ternyata 11,8° off-axis di S3b (di dalam bingkai, tepi kiri). Keluar kini DIAGONAL tenggara: +4,5x +2,0z → (-9,0,-8,5) di f615 — 25,8° off-axis S3b (di luar bingkai) + sudah keluar kanan S3a (~38° off-axis). Lompatan kontinuitas tertutup: dia keluar kanan S3a lalu TIDAK ADA di S3b.
      const uExit3 = smooth(clamp01s((f - 540) / 75));
      // rev5 (perintah L 05:46): mode flip HARUS di phase-zero crossing
      // (phase 0/0,5 = kedua kaki di tanah — L = lift·0,55/1,25 × sin,
      // sin=0 di crossing → kaki tidak teleport 0→L dalam 1 frame).
      // Offset fase −0,7: phase=0 di f490 (mulai melangkah) dan f557
      // (stroll→march); phase=0,5 di f537 (lerp keluar mulai, kaki di tanah).
      const phase3 = q(((t * 0.9 - 0.7) % 1), 120);
      // P12 (6 Des, ray-vs-piramida + stills R2 f550/f600 firsthand): staging
      // LAMA Nasution di (-15,5,-15) = DI BALIK tenda dari kamera S3a
      // (sightline menembus piramida) → S3a = VOID, penerima surat tak
      // terlihat. Percobaan-1 (Nasution (-14,5,-12,5), kamera lama) GAGAL:
      // frame portrait terlalu sempit → kedua kepala LUAR FRAME + kaki
      // terpotong rok tenda (alas tenda 4,5 m lebar, z=-11,74). Kini kedua
      // pria di SELATAN meja: British (-13,0,-10,5), Nasution (-14,2,-10,5)
      // — serah-terima di depan meja, tenda jadi latar; kamera ditarik ke
      // (-13,2,6,-2,5) (story.ts rev6). British melangkah ke arahnya: (-0,5, 0).
      // Framing f490 (kamera z=-2,5, jarak ~8 m, setengah-lebar ~1,64 m):
      // British Δ+0,7 → ~71%W, Nasution Δ-0,7 → ~29%W; f550 British -13,9
      // (Δ-0,3) → ~37%W, Nasution -14,2 → ~24%W; f605 Nasution -13,83 → ~40%W.
      put({ i: 31, o: BRITISH, okey: "bri" }, -13.0 - 0.5 * uStep3 + 4.5 * uExit3, 0, -10.5 + 2.0 * uExit3, { mode: f >= 557 ? "march" : f >= 490 ? "stroll" : "stand", phase: phase3, expr: "stern", prop: "letter" });
      // rev5: Nasution 2 LANGKAH ke arah meja, 0,4 m f560–605 — mode stroll
      // dgn phase=0 di f560 (offset +0,067). rev6: dari posisi BARU
      // (-14,2,-10,5): arah (0,92,-0,37)·0,4 → ujung (-13,83,-10,65),
      // makin dekat ke meja, sightline bersih (ray-vs-piramida LOLOS).
      const uNas3 = smooth(clamp01s((f - 560) / 45));
      // rev7 (R4: Nasution ABSEN di semua frame S3b f605-674 — posisinya (-13,83,-10,65) = 16,4° off-axis S3b (di luar bingkai kiri). Sesudah serah-terima, dia BERJALAN ke jam (f605-640) ke (-11,8,-11,2) — 9° off-axis S3b (di dalam bingkai, di antara jam + TRI[2], 1,0-1,2 m dari keduanya, tidak menutupi papan). Gerak ini juga memberi S3b (shot paling statis, 4,7/3%) satu crosser.
      const uNas3b = smooth(clamp01s((f - 605) / 35));
      // rev8 (R5 §9.4 + audit §4: Nasution parkir (-11,8,-11,2) sejak f640 tapi push-in memperbesar off-axis-nya (ndcX -0,81→-0,91, X% 9%→4% f640→f674) — JANGAN geser look timur (memperburuk ke -1,14). Obat = lanjutkan jalan +0,8 m ke timur f640–674 (uNas3c), parkir baru (-11,0,-11,2); ndcX prediksi -0,71, X% 14% di f674. Bonus: gerak ini mengisi ekor S3b.
      const uNas3c = smooth(clamp01s((f - 640) / 34));
      put({ i: 32, o: NASUTION, okey: "nas" }, -14.2 + 0.37 * uNas3 + 2.03 * uNas3b + 0.8 * uNas3c, 0, -10.5 - 0.15 * uNas3 - 0.55 * uNas3b, { mode: f >= 560 && f <= 674 ? "stroll" : "stand", phase: q(((t * 0.8 + 0.067) % 1), 120), expr: "stern", headTilt: 0.1 - 0.1 * uStep3, reach: true, reachK: kCurve(f, 520) });
      // P8 QA-P31: TRI[2] berdiri di samping jam dinding sambil MENENGADAH
      // membacanya (headTilt -0,35) — S3b (cut jam, 2,33 dtk) TIDAK jadi shot
      // objek tanpa karakter.
      // rev5: MENOLEH f650–675 — kepala naik + mata ke kamera + torso ikut
      // (3 joint group: headTilt + look + tilt — K4, bukan head-only).
      // rev6: posisi (-9,8,-12,8)→(-12,5,-12,0) (di BARAT jam, 2 m darinya —
      // bukan lagi di jalur keluar British) + Tier B: MELANGKAH 1 m ke kiri
      // (barat) f640-670, di depan jam (crosser foreground S3b).
      // KOREKSI stills uji f605: posisi lama (-11,2,-12,6) BERTUMPUK dengan
      // British yang keluar (-11,17,-12,17 — jarak 0,43 m); posisi baru
      // (-12,5,-12,0) 2,1 m dari jalur keluar British (kini lurus ke timur,
      // z tetap -10,5 — tidak lagi menuju jam).
      const uLook3 = smooth(clamp01s((f - 650) / 25));
      const uStepTri3 = smooth(clamp01s((f - 640) / 30));
      put({ i: 33, o: TRI[2], okey: "tri2" }, -12.5 - 1.0 * uStepTri3, 0, -12.0, { mode: f >= 640 && f <= 670 ? "stroll" : "stand", phase: q(((t * 0.8) % 1), 120), expr: "nervous", headTilt: -0.35 + 0.35 * uLook3, look: -0.4 * uLook3, tilt: 1.5 * uLook3 });
      break;
    }
    case 4: { // MP3 council in the pavilion: seated circle, Nasution standing to decide
      // P8 A1/A2: di cut S4b (f763) lingkaran BERDIRI + Nasution MENUNJUK peta
      // (pointK snap f773-778, lalu HOLD); anggota-1 nervous -> stern. Di S4a
      // Nasution SUDAH menunjuk peta (pointK 0,7 — menjelaskan peta) agar S4a
      // bukan duduk diam (QA-P31: aksi sejak detik pertama shot).
      const decided = f >= 763;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 1.185; // rev6.1: offset 0,4→1,185 (+π/4) — kursi i=2 (13,16,15,98) 0,10 m dari garis kamera S4b→peta, 3 m dari lensa = raksasa 78%H menutup S4b (f805 re-render). Putar lingkaran: tak ada kursi di garis pandang (i=0 0,59 m = tepi bingkai).
        const seatX = 14 + Math.sin(a) * 2.2, seatZ = 18 + Math.cos(a) * 2.2;
        if (i === 1) {
          // rev6 Tier B: anggota-1 (TRI[1]) DATANG TERLAMBAT — crosser S4b.
          // KOREKSI stills uji f805: rute lama (5,8)→kursi MELEWATI PERSIS
          // kamera S4b (11,5,13,5) — jarak terdekat 0,11 m → close-up raksasa
          // ~1,4 m yang menutupi peta+Nasution; DAN 14,3 m/50f = 8,6 m/dtk =
          // GLIDE (P28). Rute BARU: menunggu di (16,22) — utara kursi, di
          // sumbu pandang S4a = penjaga latar (kecil, jauh, tak menghalangi);
          // f740–820 march ke kursi (16,02,17,14): 4,86 m/80f = 1,8 m/dtk
          // (brisk march). Di S4b dia masuk frame ~6° off-axis (f763) lalu
          // melintas lateral ke tepi kanan (16° off-axis, f820) — jarak
          // terdekat ke lensa 5,8 m (figur 28–40%H, crosser bukan blocker).
          // Tak menghalangi Nasution (14,14,5) / peta (14,17) — dia di x≈16.
          const uIn4 = smooth(clamp01s((f - 740) / 80));
          put({ i: 41, o: TRI[1], okey: "tri1" }, 16 + (seatX - 16) * uIn4, 0, 20 + (seatZ - 20) * uIn4,
            { mode: f >= 740 && f <= 820 ? "march" : "stand", phase: q(((t * 0.9) % 1), 120), expr: "stern" });
          continue;
        }
        put({ i: 40 + i, o: i % 2 ? FOLK[i] : TRI[i], okey: i % 2 ? `f${i}` : `tri${i}` },
          seatX, 0, seatZ,
          { mode: decided ? "stand" : "sit", expr: decided || i !== 1 ? "stern" : "nervous" });
      }
      put({ i: 45, o: NASUTION, okey: "nas" }, 14, 0, 14.5, { mode: "stand", expr: "stern", point: true, pointK: decided ? 0.7 + (kCurve(f, 773) - 0.7) * smooth(clamp01s((f - 763) / 12)) : 0.7 }); // rev5 (perintah L 05:46): pointK LAMA teleport 0,7→0 dalam 1 frame di f762→f763 (kCurve(f,773)=0 di f763) — BLEND 12f: kontinu di f763, wind-up lalu snap ke 1,1 + settle 1,0 (anticipation → action → settle, tanpa loncat)
      break;
    }
    case 5: { // evacuation road: a column of civilians walking south — Darma in the
      // column, looking back north toward the city (close-up, heavy face)
      for (let i = 0; i < 6; i++) {
        // P8 H5: slot 4 = GEROBAK — orang tua berjalan 1,6 m di depan gerobak
        // (menariknya), anak DUDUK di bak gerobak (y 0,85 = tinggi bak; gerobak
        // 3D di world.ts pada evacSlot(4, t) yang sama). Bukan lagi kompromi
        // "anak jalan di samping orang tua".
        const [sx, sz] = evacSlot(i, t);
        if (i === 4) {
          put({ i: 54, o: PARENT, okey: "par" }, sx, 0, sz + 1.6,
            { mode: "stroll", phase: q(((t * 0.8 + i * 0.31) % 1), 120), expr: "sad" });
          put({ i: 50 + i, o: KID, okey: "kid" }, sx, 0.85, sz,
            { mode: "sit", expr: "sad" }, 0.72);
          continue;
        }
        if (i === 2) {
          // P8 H5 (checklist butir 10): slot 2 = MENGGENDONG — orang tua
          // membawa anak di punggung (carry overlay di toon.ts bodyFront:
          // kepala anak mengintip di bahu + kaki menjuntai di pinggul +
          // lengan pembawa menekuk ke belakang), di samping slot 4 gerobak
          // (anak duduk di bak). Dua cara membawa anak dalam satu kolom.
          put({ i: 52, o: PARENT, okey: "par2" }, sx, 0, sz,
            { mode: "stroll", phase: q(((t * 0.8 + i * 0.31) % 1), 120), expr: "sad", carry: true });
          continue;
        }
        put({ i: 50 + i, o: FOLK[i % 6], okey: `f${i % 6}` },
          sx, 0, sz,
          { mode: "stroll", phase: q(((t * 0.8 + i * 0.31) % 1), 120), expr: i === 0 ? "stern" : "neutral" });
      }
      // Darma walks with the column (same pace formula as the camera tracks);
      // he stays till the end, then looks back. P8 P6: expr "sad" (muram),
      // bukan "nervous"; mouth-cycle di S5b (close-up).
      put({ i: 11, o: DARMA, okey: "darma" }, DARMA_EVAC_X, 0, darmaEvacZ(t),
        { mode: "stroll", phase: q(((t * 0.8) % 1), 120), expr: "sad", headTilt: -0.3, look: -0.6, mouth: mouthFor(t, f, "sad"), point: true, pointK: 0.5 * smooth(clamp01s((f - 980) / 30)) }, 1.5); // rev5: Darma MENUNJUK kota f980–1010 ("Pak Dharma tinggal sampai akhir") — pointK naik pelan 0→0,5 dalam 30f; di pointK=0 tangan = hang+swing stroll (takeover aman, tanpa teleport)
      // one TRI rifleman at the rear, urging the column on
      put({ i: 56, o: TRI[3], okey: "tri3" }, 3.5, 0, 24 + ((t - SHOT_STARTS_S[4]) * 1.1) % 34, { mode: "march", phase: q(((t * 0.9) % 1), 120), expr: "stern" });
      // rev6 Tier B: TRI pengawal ke-2 di LATAR S5b — 10 m di depan Darma
      // (di belakang kolom dari kamera S5b yang menatap ke selatan), march
      // mengikuti kolom sepanjang S5 (bukan hanya f1000-1030 — muncul/hilang
      // mendadak = pop-in; dia figur kolom yang sah).
      put({ i: 57, o: TRI[2], okey: "tri2" }, -1.5, 0, darmaEvacZ(t) + 10, { mode: "march", phase: q(((t * 0.9 + 0.4) % 1), 120), expr: "stern" });
      break;
    }
    case 6: { // first torch: Darma touches the torch to his wooden shop, 21.00
      // P8 H12/A1 + 6 prioritas #2: obor DI TANGAN (prop "torch") — wind-up +
      // strike + follow-through, BUKAN pose satu tangan terangkat: kCurve
      // f1043-1047 wind-up (lengan menukik, -0,15), f1047-1052 STRIKE ke
      // dinding (overshoot 1,1 = lanjutan), f1052-1055 settle, lalu HOLD.
      // Api menyala lewat fireAt + bara + fireLight di world.ts.
      const lift6 = kCurve(f, 1043);
      put({ i: 11, o: DARMA, okey: "darma" }, ...DARMA_SHOP_POS, { mode: "stand", expr: "shock", headTilt: -0.2, prop: "torch", liftK: lift6, mouth: mouthFor(t, f, "shock") }, 1.5);
      // P8 restudy P2c.5 (checklist butir 10): warga LARI — mode "run"
      // (frekuensi 2x stroll, phase t*2,2), bukan jalan santai saat toko terbakar.
      // rev6 Tier B: pelari FOLK[3] BERGERAK ke selatan (z 12→20, f1220-1292)
      // — bukan lari di tempat; kamera S6b2 whip + tracking mengikutinya.
      // rev7 (R4 gate: pelari S6b2 GAGAL P28 — "meluncur tanpa langkah", pose berdiri statis 10/10 frame. AKAR: FOLK[3] = wanita BERGAUN (townsfolk v ganjil → dress); cabang `o.dress` di bodyFront (toon.ts) menggambar kaki sebagai 2 garis STATIS — phase/mode diabaikan, gaun menutupi kaki. Pelari diganti FOLK[2] (pria, tophat, tanpa gaun) — cabang kaki non-gaun MENGANIMASI lift 1,6x + ayun lengan 1,8x + bob 8% (mode run). Warna jaket hijau #5d7a3a (tetap kontras dengan api oranye). Karakter S7b (FOLK[3], pejalan) TIDAK diubah — dia berjalan pelan di kejauhan (5-7%H), gaun statis tidak terflag gate.
      const zRun6 = 12 + 8 * smooth(clamp01s((f - 1220) / 72));
      put({ i: 62, o: FOLK[2], okey: "f2" }, -2, 0, zRun6, { mode: "run", phase: q(((t * 2.2) % 1), 120), expr: "shock" });
      put({ i: 63, o: KID, okey: "kid" }, 0, 0, 14, { mode: "run", phase: q(((t * 2.2 + 0.5) % 1), 120), expr: "shock" }, 0.72);
      // P8 restudy P3 (checklist butir 5): keringat Darma — tetes di kepala
      // saat obor menyentuh toko (pola Jagung t=14,6), f>=1060.
      if (f >= 1060) {
        out.fx.push({ key: `sweat${q(clamp01s((f - 1060) / 45), 12)}`, cw: 200, ch: 200, draw: (p: Pen) => fx(p, "sweat", q(clamp01s((f - 1060) / 45), 12), 1), x: 1.2, y: 2.8, z: 5.0, w: 1.2, h: 1.2, soft: true });
      }
      // P8 restudy P2 (checklist butir 12): fxSmear HANYA selama glide whip
      // S6a->S6b1 (f1153-1165, 12f) — streak gerak kamera, bukan gerak normal.
      if (f >= 1153 && f < 1165) {
        out.fx.push({ key: `smear${f}`, cw: 400, ch: 200, draw: (p: Pen) => fxSmear(p, (f - 1153) / 12, 0, 300), x: 0, y: 3, z: 8, w: 12, h: 3, soft: true });
      }
      // rev6 Tier B: fxSmear selama whip-pan ke-2 S6b2 (f1250-1262, 12f).
      if (f >= 1250 && f < 1262) {
        out.fx.push({ key: `smear2-${f}`, cw: 400, ch: 200, draw: (p: Pen) => fxSmear(p, (f - 1250) / 12, 0, 300), x: -1, y: 2.5, z: 14, w: 12, h: 3, soft: true });
      }
      for (let n = 0; n < 2; n++) {
        const u = q(((t * 0.4 + n * 0.5) % 1), 30);
        // P8 rev4 (R2 gate): puff LAMA di x=-3/+4, z=15 — tepat di sightline
        // kamera S6b2 (f1256 firsthand: gumpalan putih memenuhi frame, warga
        // lari tak terlihat). Pindah ke x=-6/+8 (luar sightline, tetap asap
        // di wide S6b).
        out.fx.push({ key: `puff${u}`, cw: 300, ch: 300, draw: (p: Pen) => fxPuff(p, u), x: -6 + n * 14, y: 2.5, z: 15, w: 3.5, h: 3.5, soft: true });
      }
      break;
    }
    case 7: { // sea of fire aerial: the burning city + evacuees on the south road.
      // P8 QA-P32: S7b (oblique rendah) WAJIB ada karakter — 3 pejalan di jalan
      // selatan (tepi bawah bingkai, P19 api + warga pergi). S7a (3,00 dtk,
      // aerial tinggi) tetap hitungan objek — ≤4 dtk, lalu potong ke karakter.
      for (let i = 0; i < 3; i++) {
        // rev7 (R4 gate: S7b hanya 1 pejalan terlihat (crosser z=28) — 3 pejalan lama di z≈40 ternyata DI LUAR frame S7b (34° off-axis). Pindah ke z≈26-32 (di dalam bingkai tanah S7b z 20-32, terverifikasi hitung) — kini S7b punya 3 pejalan + 1 crosser = 4 figur. Tetap berjalan selatan 0,55 m/dtk (mode stroll).
        // rev8 TRIAL — GAGAL, DIHAPUS (fallback (d) desain §8.1 butir 8). Bukti still batch #2: f1330 (sha256 1a87ac2a…) + f1350 (sha256 c0d00773…) — pejalan di z~48–52 TIDAK terbaca: hanya 1 figur ~20 px sebagian di tepi kiri f1330 (walker i=0, x=-2), 2 lainnya tidak terlihat; f1350 jalan selatan KOSONG. Akar (sesuai prediksi desain §8.3): kamera S7a di [0,80,62] menatap [0,0,10] — tanah z≈48 SUDAH di tepi bawah bingkai (batas bawah ~48 m); pejalan z 48–54 berada DI/DI BAWAH tepi bawah → tak terlihat, bukan lebih besar. Pejalan berjalan selatan 0,55 m/dtk → makin keluar frame selama S7a. Fallback (d): shift DIHAPUS (z7 kembali 26+2i+0,55·t); S7a diterima sebagai hitungan objek (QA-P32: aerial 3,0 dtk tanpa karakter terbaca; P-10 dipenuhi S7b ≥3 terbaca). JANGAN pecah case 7 per angle untuk skala (berisiko S7b).
        const z7 = 26 + i * 2 + (t - SHOT_STARTS_S[6]) * 0.55;
        put({ i: 70 + i, o: FOLK[i % 6], okey: `f${i % 6}` }, -2 + i * 2, 0, z7,
          { mode: "stroll", phase: q(((t * 0.8 + i * 0.31) % 1), 120), expr: i === 0 ? "sad" : "neutral" });
      }
      // rev6 Tier B: pejalan ke-4 melintas S7b (f1400-1430) — (-6,0,28)→
      // (6,0,28): melintas frame S7b dari kiri ke kanan. KOREKSI rev5:
      // 3 pejalan lama (z≈40) ternyata DI LUAR frame S7b (34° off-axis —
      // kamera (18,14,44) menatap (0,2,26): bingkai tanah hanya z≈20-32);
      // crosser ini di z=28 (di dalam bingkai, terverifikasi hitung) sehingga
      // S7b BENAR-BENAR punya karakter (QA-P32). "Dekat lensa" tak mungkin
      // harfiah — kamera 14 m di atas tanah; z=28 = posisi tanah terdekat
      // yang masih di frame.
      const uCross7 = smooth(clamp01s((f - 1400) / 30));
      put({ i: 74, o: FOLK[3], okey: "f3" }, -6 + 12 * uCross7, 0, 28, { mode: "stroll", phase: q(((t * 0.8 + 0.5) % 1), 120), expr: "sad" });
      // rev6 Tier B: fxSmear selama whip-pan 90° S7a (f1335-1347, 12f). rev7: whip digeser +5f (R4: palang atap menutupi "KM" di f1330 saat whip mulai).
      if (f >= 1335 && f < 1347) {
        out.fx.push({ key: `smear7-${f}`, cw: 400, ch: 200, draw: (p: Pen) => fxSmear(p, (f - 1335) / 12, 0, 300), x: 0, y: 3, z: 20, w: 12, h: 3, soft: true });
      }
      // P8 restudy P3 (checklist butir 5): asap/uap bergelombang dari garis
      // api (fxLines "steam", intensitas 2) — efek menempel sumber (0,3,20).
      out.fx.push({ key: `steam${q(((t * 0.3) % 1), 30)}`, cw: 400, ch: 400, draw: (p: Pen) => fx(p, "lines", q(((t * 0.3) % 1), 30), 2, "steam"), x: -14, y: 3, z: 20, w: 10, h: 6, soft: true }); // rev6.1: x 0→-14 — billboard tepat di atas papan "12 KM" (0,1.5,20) menutup teks dari aerial (f1330 2× gagal; kolom asap terbukti BUKAN sumbernya). Tetap di garis api z=20, lepas dari papan (x -19..-9 vs papan -8..8); di S7b 8° off-axis = masih terlihat di kiri.
      break;
    }
    case 8: { // Dayeuhkolot depot: Toha and Ramdan slip in through the DOORWAY —
      // v1 placed them INSIDE the solid hall box (occluded by its walls); v2
      // stages them outside at the door, crates beside them — then the blast.
      // P8 A1: selama S8a mereka MELANGKAH ke pintu (posisi lerp ke ambang);
      // Ramdan MENUNJUK sumbu (pointK snap f1520-1525) + percikan — penyebab
      // ledakan TERLIHAT (P25). Di cut S8b (f1557) mereka SUDAH DI DALAM gudang
      // (tidak terlihat — gugur di dalam, sesuai narasi) dan yang tersisa
      // hanya ledakan.
      if (f < 1557) {
        const uIn = smooth(clamp01s((f - 1456) / 60));
        // rev5 (perintah L 05:46): walk-in LAMA = lerp posisi dgn mode stand
        // (1,0–1,6 m meluncur, kaki beku — glide P28). Kini stroll dgn
        // phase=0 di f1456 (offset +0,173; Toha +0,5 = phase 0,5, juga
        // crossing) — mereka MASUK sambil melangkah sejak frame pertama S8a.
        put({ i: 81, o: TRI[0], okey: "tri0" }, -16.5 - 1.0 * uIn, 0, 38.5 - 1.3 * uIn, { mode: "stroll", phase: q(((t * 0.8 + 0.173 + 0.5) % 1), 120), expr: "nervous" });
        put({ i: 82, o: TRI[1], okey: "tri1" }, -19.5 + 1.0 * uIn, 0, 38.8 - 1.6 * uIn, { mode: "stroll", phase: q(((t * 0.8 + 0.173) % 1), 120), expr: "nervous", point: true, pointK: kCurve(f, 1520) });
      }
      // rev6: percikan sumbu MENGIKUTI fuseSpark(f) (story.ts) — nyala penuh
      // f1456-1557 (101f, 0,15 m/f). Dulu: billboard statis di titik nyala
      // (-18,2,39,2) f1520-1557 — percikan sudah berjalan 4,4 m darinya.
      if (f >= 1456 && f < 1557) {
        const sp = fuseSpark(f);
        out.fx.push({ key: `spark${q(clamp01s((f - 1456) / 101), 12)}`, cw: 256, ch: 256, draw: (p: Pen) => fxBurst(p, q(clamp01s((f - 1456) / 101), 12), "#ffe9a8", 6, 18, 90), x: sp[0], y: 0.6, z: sp[2], w: 2.2, h: 2.2, soft: true });
      }
      const b = blastAt(t);
      if (b > 0.02) {
        // P8 restudy P3 (checklist butir 5): fx() ber-intensitas menggantikan
        // fxBurst mentah — flash BESAR (12+ elemen, bola api + spike rays) +
        // debris SEDANG (poligon tak beraturan, bukan lingkaran/gelembung).
        out.fx.push({ key: `flash${q(b, 20)}`, cw: 512, ch: 512, draw: (p: Pen) => fx(p, "flash", q(b, 20), 3), x: -18, y: 4, z: 34, w: 16, h: 16, soft: true });
        out.fx.push({ key: `debris${q(b, 20)}`, cw: 512, ch: 512, draw: (p: Pen) => fx(p, "debris", q(b, 20), 2), x: -18, y: 3, z: 36, w: 8, h: 8, soft: true });
      }
      for (let n = 0; n < 2; n++) {
        const u = q(((t * 0.35 + n * 0.5) % 1), 30);
        out.fx.push({ key: `puff${u}`, cw: 300, ch: 300, draw: (p: Pen) => fxPuff(p, u), x: -21 + n * 6, y: 3, z: 33, w: 4, h: 4, soft: true });
      }
      break;
    }
    case 9: { // dawn hill: survivors look back at the smoking city — quiet hope.
      // Darma CALLBACK: same outfit/seed/scale/framing as shot 1, now calm.
      // rev8 (R5 §9.2 + audit §2: mulut "O" f1747–51 BUKAN sisa punch "bakar" — itu siklus mouthFor pada kata "lagu." f1746–1755; punch "bakar" hanya kamera S9a, kata f1656–1665. Siklus DIPERTAHANKAN; beat dagu-angkat f1740–46 (headTilt -0,15→+0,10 ramp + hold, pola uOld10 S10a) + idle napas/blink eksplisit dari put() membuat "O" terbaca MENYANYI, bukan melayang. Gerak kepala/napas/blink hidup di 67f CU S9b.
      const uSing9 = smooth(clamp01s((f - 1740) / 6));
      put({ i: 11, o: DARMA, okey: "darma" }, ...DARMA_HILL_POS, { mode: "stand", expr: f < 1725 ? "relief" : "shock", headTilt: -0.15 + 0.25 * uSing9, mouth: mouthFor(t, f, "relief") }, 1.5); // rev8.2 (bar chef f06 §8.5: beat lega f1715–1725 TETAP relief — mata "happy" tertutup + senyum; f1725+ expr "shock" — mata TERBUKA LEBAR sklera putih + pupil (toon.ts EyeK "shock", bukti f1100 S6a); mouthFor + chin-lift TETAP — mouth di-override mouthFor, expr hanya mata/alis; blink tak kena frame sampel)
      put({ i: 92, o: FOLK[4], okey: "f4" }, 2, 5, 66, { mode: "stand", expr: "relief_open", headTilt: -0.15 });
      put({ i: 93, o: KID, okey: "kid" }, -1.0, 5, 62, { mode: "stand", expr: "smile", wave: 0.5 + 0.75 * Math.sin(t * 6) }, 0.72); // rev6 Tier B: amplitudo wave ×1,5. rev8 (R5 §9.10 + audit §11b: KID (0,5,62) segaris lurus di belakang Darma (0,5,64) dari kamera S9a — hanya torso+kaki menyembul di antara kaki Darma): geser (-1,5,5,62), keluar siluet Darma, tetap di bukit + di frame S9a. rev8.1 (koordinator 11:30: f1710 KID di tepi kiri ekstrem x≈0–60px, terpotong — punch "bakar" mendolly kamera ke Darma, KID terdorong keluar frame; geser +0,5 m timur → -1,0; buktikan still f1667/f1710).
      put({ i: 94, o: PARENT, okey: "par" }, 4, 5, 64, { mode: "stand", expr: "smile", headTilt: -0.15 });
      // a youth humming the song (expr "whistle" = the closest the kit has)
      put({ i: 95, o: FOLK[1], okey: "f1" }, -2, 5, 64, { mode: "stand", expr: "whistle", headTilt: -0.15 });
      // P8 restudy P3 (checklist butir 5): kilau pagi (fxSparkle, intensitas 1)
      // — cahaya pagi menembus asap di bukit (0,7,64).
      // rev6 Tier B: sparkle 1→3 titik kilau pagi (fase offset agar tidak serentak).
      out.fx.push({ key: `sparkle${q(((t * 0.2) % 1), 30)}`, cw: 300, ch: 300, draw: (p: Pen) => fx(p, "sparkle", q(((t * 0.2) % 1), 30), 1), x: 0, y: 7, z: 64, w: 6, h: 4, soft: true });
      out.fx.push({ key: `sparkle2-${q(((t * 0.2 + 0.33) % 1), 30)}`, cw: 300, ch: 300, draw: (p: Pen) => fx(p, "sparkle", q(((t * 0.2 + 0.33) % 1), 30), 1), x: -3, y: 7, z: 62, w: 5, h: 3, soft: true });
      out.fx.push({ key: `sparkle3-${q(((t * 0.2 + 0.66) % 1), 30)}`, cw: 300, ch: 300, draw: (p: Pen) => fx(p, "sparkle", q(((t * 0.2 + 0.66) % 1), 30), 1), x: 3, y: 7, z: 66, w: 5, h: 3, soft: true });
      break;
    }
    case 10: { // Bandung today: modern street, a waving kid + strolling visitors (CTA, no text)
      // P8 QA-P31 + twist: Darma TUA (outfit + cap + kumis yang sama, skala
      // 1,5) berdiri di tikungan menatap kota kini — pria yang sama 80 tahun
      // kemudian; outro BUKAN tanpa karakter. S10a = street-close dengannya.
      // rev5: Darma tua MENOLEH f1830–1870 — kepala naik + mata ke kota +
      // torso ikut (3 joint group: headTilt + look + tilt — K4).
      const uOld10 = smooth(clamp01s((f - 1830) / 40));
      put({ i: 100, o: DARMA, okey: "darma" }, -1, 0, 13, { mode: "stand", expr: "smile", headTilt: -0.1 + 0.15 * uOld10, look: -0.3 * uOld10, tilt: 1.2 * uOld10 }, 1.5);
      put({ i: 101, o: KID, okey: "kid" }, 3, 0, 10, { mode: "stand", expr: "laugh", wave: 0.5 + 0.5 * Math.sin(t * 8) }, 0.72);
      // rev6 Tier B: FOLK[2] BERJALAN (bukan stroll di tempat) — (2,0,12)→
      // (-2,0,12) sepanjang S10a (4 m / 110f = 1,1 m/dtk, cocok fase stroll
      // 0,7 Hz — tanpa foot-slide): masuk dari luar frame kanan, melintas di
      // belakang Darma tua (z=12 vs Darma z=13 — tidak menutupi wajah),
      // di tengah frame ~f1840-1870, lalu terus ke barat (cut ke S10b).
      const uWalk10 = smooth(clamp01s((f - 1783) / 110));
      put({ i: 102, o: FOLK[2], okey: "f2" }, 2 - 4 * uWalk10, 0, 12, { mode: "stroll", phase: q(((t * 0.7) % 1), 120), expr: "smile" });
      put({ i: 103, o: FOLK[5], okey: "f5" }, 7, 0, 8, { mode: "stand", expr: "grin" });
      put({ i: 104, o: PARENT, okey: "par" }, -5, 0, 9, { mode: "stand", expr: "smile" });
      break;
    }
    default: break;
  }
  return out;
};
export { FPS, SHOTS };
