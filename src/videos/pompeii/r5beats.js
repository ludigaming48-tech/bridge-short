'use strict';
// r5beats.js — jadwal beat R5 (kit baru character_kit.js): emosi + aksi + lawan main + tone.
// Format: R5SHOT[id] = { start, tone, opp, chars: { whoI: [beat] } }.
// beat = { t, action, emotion, tone?, opp?, event?, dir?, walk? }.
//   t: detik dari awal shot. action: nama aksi kit (ACTIONS/LOOPS) atau 'walk'/'run' (→ walkTo).
//   tone: 'tragic' | 'neutral' (default = tone shot). opp: lawan main (default = opp shot).
//   event: tipe kejadian reactTo — bila ada, driver memanggil reactTo (bukan play);
//          action = aksi pertama yang dijadwalkan reactTo (untuk lintBeats).
//   walk: {dist, speed, mode} — jarak (m) sepanjang arah hadap; driver mengakumulasi.
//   Kata (say) TIDAK di sini — driver memuat WORDS[shot][who] dari r5words.js (pembicara saja).
// Diturunkan dari beatSchedule.js R4 + suplemen R5 (crosser, S4 point, S7 shock,
// reaksi 0,25/0,2, S10 lambai khidmat, S18 shock di f1717). Emosi dari cast.ts + narasi.
const R5SHOT = {
  1: { start: 0, tone: 'neutral', opp: 'roti/oven', chars: {
    11: [{ t: 0, action: 'pull', emotion: 'serious', opp: 'peel roti' }],
    16: [{ t: 0, action: 'walk', emotion: 'neutral', opp: 'pasar', walk: { dist: 2.53, speed: 1.0, mode: 'walk' } }],
    17: [{ t: 0, action: 'walk', emotion: 'neutral', opp: 'pasar', walk: { dist: 2.53, speed: 1.0, mode: 'walk' } }],
    42: [{ t: 1.33, action: 'run', emotion: 'happy', opp: 'jalan', walk: { dist: 2.08, speed: 2.6, mode: 'run' } }],
  } },
  2: { start: 76, tone: 'neutral', opp: 'roti', chars: {
    11: [{ t: 0, action: 'lift', emotion: 'serious' }, { t: 1.0, action: 'handOver', emotion: 'serious' }, { t: 2.2, action: 'nod', emotion: 'serious' }], // R5fix1: port handOver (dulu carry — serah-terima roti tidak terbaca)
    12: [{ t: 0.5, action: 'receiveItem', emotion: 'neutral' }, { t: 1.8, action: 'nod', emotion: 'neutral' }, { t: 2.4, action: 'nod', emotion: 'neutral' }], // R5fix1: port receiveItem (dulu carry — pelanggan mengulurkan tangan menerima)
    14: [{ t: 0, action: 'walk', emotion: 'neutral', walk: { dist: 2.0, speed: 0.66, mode: 'walk' } }],
    15: [{ t: 0.3, action: 'walk', emotion: 'neutral', opp: 'pasar', walk: { dist: 1.5, speed: 1.0, mode: 'walk' } }],
    13: [{ t: 1.8, action: 'run', emotion: 'panic', walk: { dist: 4.0, speed: 3.6, mode: 'run' } }], // R5motion1: crosser lari S2b (tuas lama) — whoI 13 BEBAS di S2 (beats+cast); masuk tepi barat f130 (x=-3,8) lari 4 m ke timur di belakang pasangan (z=12 vs ~14,4); di f135/f140 di x≈-3,2/-2,6 (tepi barat, TIDAK menutupi handover); jendela cast f130-163 = dist/speed
  } },
  3: { start: 167, tone: 'tragic', opp: 'letusan Vesuvius', chars: {
    11: [{ t: 0, action: 'shock', emotion: 'shocked', event: 'explosion', dir: -1 }, { t: 1.0, action: 'lookThrough', emotion: 'awe' }, { t: 2.2, action: 'nod', emotion: 'awe' }, { t: 2.77, action: 'point', emotion: 'awe' }], // R5fix1: reaksi letusan <=0,3 dtk di f167 (dulu lookThrough netral + mata .35)
    12: [{ t: 0.2, action: 'shock', emotion: 'shocked', event: 'explosion', dir: -1 }, { t: 1.9, action: 'nod', emotion: 'fear' }, { t: 2.6, action: 'nod', emotion: 'fear' }],
    13: [{ t: 0.3, action: 'shock', emotion: 'shocked', event: 'explosion', dir: -1 }, { t: 2.0, action: 'nod', emotion: 'fear' }, { t: 2.8, action: 'nod', emotion: 'fear' }],
    14: [{ t: 0.43, action: 'run', emotion: 'panic', walk: { dist: 2.52, speed: 3.6, mode: 'run' } }],
  } },
  4: { start: 273, tone: 'tragic', opp: 'langit hitam', chars: {
    11: [{ t: 0, action: 'lookThrough', emotion: 'awe' }, { t: 1.5, action: 'nod', emotion: 'awe' }, { t: 2.2, action: 'nod', emotion: 'awe' }, { t: 3.0, action: 'shield', emotion: 'awe' }, { t: 3.6, action: 'point', emotion: 'shocked', opp: 'gunung' }], // R5fix1: point akhir shocked (dulu awe — mata setengah terpejam = bosan di f390/f392)
    15: [{ t: 0, action: 'shock', emotion: 'panic' }, { t: 0.9, action: 'run', emotion: 'panic', walk: { dist: 12.0, speed: 3.6, mode: 'run' } }],
  } },
  5: { start: 415, tone: 'tragic', opp: 'abu/batu apung', chars: {
    11: [{ t: 0, action: 'lookUp', emotion: 'awe', event: 'ashfall', dir: -1 }, { t: 1.5, action: 'coverHead', emotion: 'fear' }, { t: 2.0, action: 'flinch', emotion: 'fear', event: 'impact', opp: 'batu apung' }, { t: 2.7, action: 'coverHead', emotion: 'fear' }],
    12: [{ t: 0.25, action: 'lookUp', emotion: 'awe', event: 'ashfall', dir: -1 }, { t: 1.75, action: 'coverHead', emotion: 'fear' }, { t: 2.3, action: 'flinch', emotion: 'fear', event: 'impact', opp: 'batu apung' }],
    13: [{ t: 0.2, action: 'lookUp', emotion: 'awe', event: 'ashfall', dir: -1 }, { t: 1.7, action: 'coverHead', emotion: 'fear' }, { t: 2.2, action: 'flinch', emotion: 'fear', event: 'impact', opp: 'batu apung' }],
  } },
  6: { start: 514, tone: 'tragic', opp: 'atap runtuh', chars: {
    11: [{ t: 0, action: 'coverHead', emotion: 'fear' }, { t: 1.8, action: 'walkPanic', emotion: 'panic', walk: { dist: 3.08, speed: 2.25, mode: 'run' } }], // R5fix1: port walkPanic | R5fix2 (tambahan S6 f580): walkPanic 2.2->1.8 — coverHead berakhir ~1.6, celah idle 0,6 dtk (karakter diam) ditutup
    12: [{ t: 0.5, action: 'coverHead', emotion: 'fear' }, { t: 2.5, action: 'flinch', emotion: 'fear', event: 'debris', dir: -1 }],
    13: [{ t: 0.3, action: 'coverHead', emotion: 'fear' }, { t: 2.6, action: 'flinch', emotion: 'fear', event: 'debris', dir: -1 }],
    15: [{ t: 2.87, action: 'walkPanic', emotion: 'panic', walk: { dist: 2.52, speed: 3.6, mode: 'run' } }], // R5fix1: port walkPanic
  } },
  7: { start: 621, tone: 'tragic', opp: 'awan panas', chars: {
    11: [{ t: 0.1, action: 'shock', emotion: 'panic', event: 'surge', dir: -1 }], // R5fix1: dir -1 (lari ke TIMUR, tetap di frame — dulu dir 1 lari ke barat 4 m, kepala keluar tepi kiri f646)
    12: [{ t: 0.2, action: 'coverHead', emotion: 'fear' }],
    13: [{ t: 0.35, action: 'coverHead', emotion: 'fear' }],
    14: [{ t: 0.13, action: 'run', emotion: 'panic', walk: { dist: 2.52, speed: 3.6, mode: 'run' } }],
  } },
  8: { start: 710, tone: 'tragic', opp: 'api/gas', chars: {
    11: [{ t: 0, action: 'run', emotion: 'panic', walk: { dist: 2.1, speed: 1.8, mode: 'run' } }, { t: 2.0, action: 'lift', emotion: 'panic' }, { t: 2.5, action: 'nod', emotion: 'fear' }], // R5fix2 (butir 8): lift 1.17->2.0 (= CUT S8b f770) — lift mematikan gait, lari hanya hidup 1,17 dtk (f710-745) lalu karakter berdiri sementara kamera tracking terus jalan; kini lari hidup penuh f710-770
    12: [{ t: 0, action: 'slump', emotion: 'grief' }, { t: 1.2, action: 'nod', emotion: 'grief' }, { t: 1.8, action: 'nod', emotion: 'grief' }, { t: 2.4, action: 'getUp', emotion: 'determined' }],
    13: [{ t: 0.3, action: 'cower', emotion: 'fear' }], // R5fix1: port cower (dulu coverHead)
    14: [{ t: 0.5, action: 'cower', emotion: 'fear' }], // R5fix1: port cower (dulu coverHead)
    15: [{ t: 0.17, action: 'run', emotion: 'panic', walk: { dist: 2.52, speed: 3.6, mode: 'run' } }],
  } },
  9: { start: 806, tone: 'tragic', opp: 'kapal', chars: {
    21: [{ t: 0, action: 'point', emotion: 'serious' }, { t: 1.5, action: 'nod', emotion: 'serious' }, { t: 2.2, action: 'nod', emotion: 'serious' }],
    16: [{ t: 0.13, action: 'walk', emotion: 'neutral', opp: 'teras', walk: { dist: 1.2, speed: 1.2, mode: 'walk' } }],
  } },
  10: { start: 894, tone: 'tragic', opp: 'kapal berlayar', chars: {
    21: [{ t: 0, action: 'wave', emotion: 'sad', opp: 'kapal' }, { t: 1.0, action: 'wave', emotion: 'sad' }], // R5fix1: wave ganda (dulu wave+nod — nod memotong wave di f940, wave tidak terbaca)
    16: [{ t: 1.2, action: 'walk', emotion: 'neutral', opp: 'teras', walk: { dist: 1.25, speed: 1.5, mode: 'walk' } }],
  } },
  11: { start: 959, tone: 'tragic', opp: 'surat', chars: {
    21: [{ t: 0, action: 'readScroll', emotion: 'serious' }, { t: 1.2, action: 'write', emotion: 'serious' }, { t: 2.6, action: 'write', emotion: 'serious' }], // R5fix1: port readScroll + write ganda (dulu write+nod — nod memutus write di f1040, quill tidak menulis)
    22: [{ t: 0, action: 'slump', emotion: 'grief' }, { t: 0.7, action: 'point', emotion: 'serious' }, { t: 1.4, action: 'nod', emotion: 'serious' }, { t: 2.0, action: 'lookThrough', emotion: 'serious' }, { t: 2.7, action: 'nod', emotion: 'serious' }, { t: 3.2, action: 'nod', emotion: 'serious' }],
    16: [{ t: 0.37, action: 'walk', emotion: 'neutral', opp: 'teras', walk: { dist: 1.2, speed: 1.2, mode: 'walk' } }],
  } },
  12: { start: 1069, tone: 'tragic', opp: 'kapal karam', chars: {
    21: [{ t: 0, action: 'write', emotion: 'sad' }, { t: 1.03, action: 'shield', emotion: 'sad' }, { t: 2.2, action: 'nod', emotion: 'sad' }],
    22: [{ t: 0, action: 'slump', emotion: 'grief' }, { t: 0.7, action: 'point', emotion: 'grief' }, { t: 1.4, action: 'nod', emotion: 'grief' }, { t: 2.0, action: 'lookThrough', emotion: 'grief' }, { t: 2.7, action: 'nod', emotion: 'grief' }],
    16: [{ t: 0.2, action: 'walk', emotion: 'neutral', opp: 'teras', walk: { dist: 1.0, speed: 1.0, mode: 'walk' } }],
  } },
  13: { start: 1167, tone: 'tragic', opp: 'dinding strata', chars: {
    31: [{ t: 0, action: 'trace', emotion: 'serious' }, { t: 0.7, action: 'walk', emotion: 'serious', walk: { dist: 0.35, speed: 0.5, mode: 'walk' } }, { t: 1.4, action: 'trace', emotion: 'serious' }, { t: 2.1, action: 'walk', emotion: 'serious', walk: { dist: 0.35, speed: 0.5, mode: 'walk' } }, { t: 2.8, action: 'trace', emotion: 'serious' }], // R5fix2 (butir 9): trace+walk selang-seling — kaki arkeolog BEKU pose-A identik f1167/f1193/f1210 (trace loop tak gerakkan kaki); kini melangkah 2×0,35 m sambil menelusuri (gait tak bisa jalan + trace serentak, jadi selang-seling)
    32: [{ t: 2.1, action: 'pullCart', emotion: 'neutral', opp: 'gerobak', walk: { dist: 1.5, speed: 0.9, mode: 'walk' } }], // R5fix2 (butir 9): walk 0.43->pullCart 2.1 (= f1230, jendela S13b) — gerobak + pendorong di luar frame S13a/a2 (close-up, lebar frame di strata hanya ~1,8 m); kini di S13b (lebar ~4,8 m) mendorong gerobak masuk frame
  } },
  14: { start: 1270, tone: 'tragic', opp: 'korban', chars: {
    31: [{ t: 0, action: 'brushDust', emotion: 'grief' }], // R5fix1: port brushDust (dulu brush — loop 1,6 dtk, to 35°) // R5fix4 (S14 f1318 GAGAL): DUA beat 'nod' t=1.2/2.0 DICABUT — play() aksi deliberate mematikan loop (kit: this.loop = null) dan loop TIDAK PERNAH kembali, jadi fo.touch mati f1307-1350 -> bodySide jatuh ke cabang prop (tangan di lutut, sikat pendek 21u) -> bulu melayang ~15%H di f1318. JANGAN jadwalkan aksi deliberate setelah loop bila efek loop (touch) masih dibutuhkan sesudahnya — lihat peringatan lintBeats.
  } },
  15: { start: 1350, tone: 'tragic', opp: 'lapisan abu', chars: {
    // R5: jalan-sambil-menggali R4 (walk 0.47 + dig) TIDAK didukung kit
    // (gait meng-override loop saat bergerak) — dig di tempat, kamera dolly
    // yang memberi gerak. Jarak jalan 1,21 m dihapus; cek stills S15.
    31: [{ t: 0, action: 'dig', emotion: 'serious' }],
    32: [{ t: 0.17, action: 'walk', emotion: 'serious', opp: 'galian', walk: { dist: 2.25, speed: 1.5, mode: 'walk' } }], // R5motion1: 1,25 m @0,83 -> 2,25 m @1,5 (jendela cast f1355-1400 = 45f tetap)
  } },
  16: { start: 1427, tone: 'tragic', opp: 'cetakan', chars: {
    31: [{ t: 0, action: 'dig', emotion: 'serious' }, { t: 0.8, action: 'nod', emotion: 'serious' }, { t: 1.77, action: 'brushDust', emotion: 'serious' }, { t: 2.6, action: 'kneel', emotion: 'serious' }, { t: 3.2, action: 'digReveal', emotion: 'awe' }], // R5fix1: port brushDust + kneel + digReveal (dulu dig+nod+brush+nod — K3 kapsul tegak, "1748" tidak terlihat)
    32: [{ t: 0.5, action: 'dig', emotion: 'serious' }, { t: 2.5, action: 'kneel', emotion: 'serious' }], // R5fix1: port kneel (dulu dig+brush)
    33: [{ t: 0.8, action: 'dig', emotion: 'serious' }, { t: 2.8, action: 'kneelPray', emotion: 'serious' }], // R5fix1: port kneelPray (dulu dig saja)
    34: [{ t: 1.0, action: 'dig', emotion: 'serious' }],
    35: [{ t: 0.43, action: 'walk', emotion: 'neutral', opp: 'galian', walk: { dist: 2.7, speed: 1.8, mode: 'walk' } }], // R5motion1: 1,8 m @1,2 -> 2,7 m @1,8 (jendela cast f1440-1485 = 45f tetap)
  } },
  17: { start: 1556, tone: 'tragic', opp: 'plester', chars: {
    31: [{ t: 0, action: 'pourHold', emotion: 'sad' }], // R5fix5: SATU loop tuang penuh (f1556-1693) — pourDown deliberate + 3 nod DICABUT: pourDown berakhir f1622 + nod t=1.2/2.0/3.8 memotongnya -> driver hanya isi liftK saat active===pourDown -> kendi jatuh ke pinggang f1596-1635 + ekor f1674-1693 sementara stream tetap panjang (P34 GAGAL demo-motion). Loop pourHold menahan kendi terangkat+miring di bahu selama tuang penuh; anggukan hormat jadi ayunan head loop, bukan beat nod. | R5fix1: port pourDown (dulu pour — lengan 118°, event pour) | R5fix2 (butir 1): serious->sad — stern (alis dalam turun) + viseme O terbaca MARAH saat menuang (adegan hormat); sad = solemn (mata terbuka kecil + alis sedih + frown)
    32: [{ t: 0.47, action: 'walk', emotion: 'neutral', opp: 'galian', walk: { dist: 2.4, speed: 1.8, mode: 'walk' } }], // R5motion1: 1,6 m @1,2 -> 2,4 m @1,8 (jendela cast f1570-1610 = 40f tetap)
  } },
  18: { start: 1693, tone: 'tragic', opp: 'cetakan bangkit', chars: {
    // R5: shock di f1717 (t=0.8, saat wajah muncul) — bukan 1.5 (f1738).
    31: [{ t: 0, action: 'lift', emotion: 'serious' }, { t: 0.8, action: 'shock', emotion: 'shocked' }, { t: 2.5, action: 'nod', emotion: 'awe' }],
    32: [{ t: 0.23, action: 'walk', emotion: 'neutral', opp: 'galian', walk: { dist: 2.1, speed: 1.8, mode: 'walk' } }], // R5motion1: 1,4 m @1,2 -> 2,1 m @1,8 (jendela cast f1700-1735 = 35f tetap)
  } },
  19: { start: 1792, tone: 'neutral', opp: 'kota mati', chars: {
    41: [{ t: 0, action: 'point', emotion: 'neutral' }, { t: 1.5, action: 'nod', emotion: 'neutral' }, { t: 1.93, action: 'lift', emotion: 'neutral' }, { t: 2.8, action: 'nod', emotion: 'neutral' }],
    42: [{ t: 0.27, action: 'wave', emotion: 'serious' }, { t: 1.93, action: 'point', emotion: 'serious' }, { t: 2.8, action: 'nod', emotion: 'sad' }], // R5fix1: happy -> serious/sad di beat "membunuh" (f1824/f1840 — karakter kecil oranye JANGAN tersenyum)
    43: [{ t: 0.27, action: 'walk', emotion: 'neutral', opp: 'kota', walk: { dist: 2.4, speed: 1.6, mode: 'walk' } }], // R5motion1: 1,8 m @1,2 -> 2,4 m @1,6 (jendela cast f1800-1845 = 45f tetap)
  } },
  20: { start: 1892, tone: 'neutral', opp: 'kota', chars: {
    41: [{ t: 0, action: 'walk', emotion: 'happy', walk: { dist: 3.0, speed: 0.83, mode: 'walk' } }, { t: 2.8, action: 'wave', emotion: 'happy' }], // R5fix1: wave 3.6 -> 3.2 -> 2.8 (lag pegas ~0,4 dtk: wave baru terangkat f2006 bila start 3.2 — di f2000 lengan masih turun; start 2.8 = lengan sudah naik di f2000, melambai sambil berjalan = perpisahan natural)
    42: [{ t: 0, action: 'walk', emotion: 'happy', walk: { dist: 3.0, speed: 0.83, mode: 'walk' } }, { t: 2.8, action: 'wave', emotion: 'happy' }], // R5fix1: wave 3.6 -> 3.2 -> 2.8 (sama)
    43: [{ t: 0.27, action: 'walk', emotion: 'neutral', opp: 'kota', walk: { dist: 1.8, speed: 1.2, mode: 'walk' } }],
  } },
};
module.exports = { R5SHOT };
