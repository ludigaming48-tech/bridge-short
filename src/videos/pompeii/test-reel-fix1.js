// Test reel R5fix1 (§3): aksi port + beat lanjutan berantai (pola jadwal R5
// nyata — aksi tidak pernah berdiri sendiri 5 dtk). analyze 5 dtk.
const { Character, analyze, simulate } = require('./character_kit');
require('./r5actions');
// [aksi, dur-aksi, aksi-lanjutan, t-lanjutan]
const cases = [
  ['handOver', 1.2, 'nod', 1.2],
  ['receiveItem', 1.4, 'nod', 1.4],
  ['walkPanic', 2.0, 'nod', 2.0],
  ['cower', 1.6, 'nod', 1.6],
  ['readScroll', 1.2, 'write', 1.2],
  ['brushDust', 1.6, 'nod', 1.6],
  ['kneel', 1.6, 'nod', 1.6],
  ['kneelPray', 2.0, 'nod', 2.0],
  ['digReveal', 2.4, 'nod', 2.4],
  ['pourDown', 2.2, 'nod', 2.2],
  ['pourBucket', 2.6, 'nod', 2.6],
];
let fail = 0;
for (const [n, dur, next, tNext] of cases) {
  const c = new Character({ seed: 7 });
  c.emote('serious', { at: 0 });
  c.play(n, { at: 0 });
  c.play(next, { at: tNext });
  c.play('nod', { at: tNext + 1.0 });
  const frames = simulate(c, tNext + 2.5);
  const r = analyze(frames, { tragic: true, maxDead: 1.0 });
  const ok = r.ok;
  if (!ok) fail++;
  console.log((ok ? 'LOLOS  ' : 'GAGAL  ') + n.padEnd(12),
    'maxDead=' + r.maxDeadSec.toFixed(2) + 's',
    'slide=' + (r.footSlide ?? 0).toFixed(3),
    'overreach=' + (r.footOverreach ?? 0),
    'smileTrag=' + (r.smileInTragicFrames ?? 0),
    'nan=' + r.nan,
    'armRange=' + (r.armRange ?? 0).toFixed(2),
    r.errors.join(' | '));
}
console.log(fail ? fail + ' GAGAL' : 'TEST REEL SEMUA LOLOS');
process.exit(fail ? 1 : 0);
