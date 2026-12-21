// 3D-ΑΚΜ-02 (#180): καμπύλες με λίγα τμήματα χωρίς ψεύτικες ακμές, και ομαλή σκίαση μόνο στις καμπύλες.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { akmesStoixeion, kanonikaKampylon, maskaKampylon, GONIA_AKMIS } = await import('../../public/v3/akmes.js');
const { omaliSkiasi, ouraOmalis, cacheKampylon, psevdonymoFid } = await import('../../public/v3/ylika.js');

/** Κλειστός ημικύλινδρος: ακτίνα 1, μήκος 2 (άξονας z), N λωρίδες στην καμπύλη, επίπεδη βάση στο y = 0, δύο ημικύκλια στα άκρα. */
function imikylindros(N, dx = 0) {
  const thesi = [], deiktes = [], s = (x, y, z) => thesi.push(x + dx, y, z) / 3 - 1;
  const tox = z => Array.from({ length: N + 1 }, (_, i) => s(Math.cos(Math.PI * i / N), Math.sin(Math.PI * i / N), z));
  const a = tox(0), b = tox(2);
  for (let i = 0; i < N; i++) deiktes.push(a[i], a[i + 1], b[i + 1], a[i], b[i + 1], b[i]);    // καμπύλη (προς τα έξω)
  deiktes.push(a[0], b[0], b[N], a[0], b[N], a[N]);                                            // βάση (προς −y)
  const k0 = s(0, 0, 0), k2 = s(0, 0, 2);
  for (let i = 0; i < N; i++) { deiktes.push(k0, a[i + 1], a[i]); deiktes.push(k2, b[i], b[i + 1]); }   // τα δύο ημικύκλια
  return { thesi, deiktes };
}

/** Κουτί 1 × 1 × 1 με 12 τρίγωνα. */
function kouti(dx) {
  const thesi = [], deiktes = [];
  for (let i = 0; i < 8; i++) thesi.push((i & 1) + dx, (i >> 1) & 1, (i >> 2) & 1);
  for (const [a, b, c, d] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) deiktes.push(a, b, c, a, c, d);
  return { thesi, deiktes };
}

function enose(...meri) {
  const thesi = [], deiktes = [], fid = [];
  for (const [m, f] of meri) { const n = thesi.length / 3; thesi.push(...m.thesi); deiktes.push(...m.deiktes.map(i => i + n)); for (let i = 0; i < m.thesi.length / 3; i++) fid.push(f); }
  return [Float32Array.from(thesi), Uint32Array.from(deiktes), Int32Array.from(fid)];
}

/** Ακμή κατά μήκος του ημικυλίνδρου (παράλληλη στο z) που ΔΕΝ είναι στη βάση y = 0: ψεύτικη ραφή της καμπύλης. */
function rafesKampylis(a) {
  let n = 0;
  for (let i = 0; i < a.thesi.length; i += 6) {
    const dz = Math.abs(a.thesi[i + 5] - a.thesi[i + 2]), y = Math.max(a.thesi[i + 1], a.thesi[i + 4]);
    if (dz > 1.9 && y > 1e-3 && a.thesi[i] < 1.5) n++;
  }
  return n;
}

for (const N of [8, 32]) {
  test(`ημικύλινδρος ${N} τμημάτων: καμία ακμή κατά μήκος της καμπύλης, το κουτί κρατά τις 12 ακμές του`, () => {
    assert.ok(N > 8 || 180 / N > GONIA_AKMIS, 'με 8 τμήματα το βήμα (22,5°) περνά το όριο των ακμών: εκεί ήταν το πρόβλημα');
    const a = akmesStoixeion(...enose([imikylindros(N), 0], [kouti(3), 1]));
    assert.equal(rafesKampylis(a), 0);
    const ana = f => { let n = 0; for (let i = 0; i < a.fid.length; i += 2) if (a.fid[i] === f) n++; return n; };
    assert.equal(ana(0), 2 * N + 4, 'δύο τόξα + δύο ευθείες της βάσης + δύο πλευρές της βάσης στα άκρα');
    assert.equal(ana(1), 12);
  });
}

test('μία μεμονωμένη αλλαγή κλίσης 30° μένει ακμή (δεν είναι καμπύλη)', () => {
  const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6);
  const thesi = [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1 + c, s, 0, 1 + c, s, 1];
  const a = akmesStoixeion(Float32Array.from(thesi), Uint32Array.from([0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2]), new Int32Array(6));
  let mesi = 0;
  for (let i = 0; i < a.thesi.length; i += 6) if (Math.abs(a.thesi[i] - 1) < 1e-6 && Math.abs(a.thesi[i + 3] - 1) < 1e-6 && Math.abs(a.thesi[i + 1]) < 1e-6) mesi++;
  assert.equal(mesi, 1);
});

test('ομαλά κάθετα: στην καμπύλη ακτινικά, στις επίπεδες όψεις το κάθετο της όψης· το κουτί μόνο του → null', () => {
  assert.equal(kanonikaKampylon(...enose([kouti(0), 0])), null);
  for (const N of [8, 32]) {
    const [thesi, deiktes, fid] = enose([imikylindros(N), 0], [kouti(3), 1]), ap = kanonikaKampylon(thesi, deiktes, fid);
    assert.ok(ap);
    const plithosTrig = deiktes.length / 3;
    assert.equal(ap.deiktes.length, plithosTrig * 3, 'κανένα τρίγωνο δεν χάνεται');
    for (let i = 0; i < ap.deiktes.length; i++) {
      const v = ap.deiktes[i], p = ap.pigi[v], x = thesi[p * 3], y = thesi[p * 3 + 1], z = thesi[p * 3 + 2], k = [...ap.kanonika.subarray(v * 3, v * 3 + 3)].map(c => c / 127);
      const t = Math.floor(i / 3), e = 0.02;   // Int8: ακρίβεια ~1/127
      assert.ok(Math.abs(Math.hypot(...k) - 1) < e);
      if (t < 2 * N && y < 1e-6) {   // άκρο της καμπύλης (ακμή με τη βάση): μόνο η πρώτη λωρίδα, μισό βήμα από την ακτίνα
        assert.ok(Math.abs(k[2]) < e && k[0] * x + k[1] * y > Math.cos(Math.PI / N) - e);
      } else if (t < 2 * N) {   // λωρίδες της καμπύλης: κάθετο = ακτίνα (x, y, 0)
        assert.ok(Math.abs(k[0] - x) < e && Math.abs(k[1] - y) < e && Math.abs(k[2]) < e, `καμπύλη ${k} ≠ ${[x, y]}`);
      } else if (t < 2 * N + 2) assert.deepEqual(k.map(x => Math.round(x) + 0), [0, -1, 0]);
      else if (t < 4 * N + 2) assert.deepEqual(k.map(x => Math.round(x) + 0), [0, 0, z < 1 ? -1 : 1]);
      else assert.equal(Math.max(...k.map(Math.abs)), 1, 'κουτί: επίπεδη σκίαση');
    }
  }
});

/** BufferGeometry από μέρη, με «fid»· `typos` = τύπος του _feature_id_0 (π.χ. Uint16Array, όπως στο GLB). */
function plegma(meri, typos = Float32Array) {
  const [thesi, deiktes, fid] = enose(...meri), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(thesi, 3));
  g.setAttribute('_feature_id_0', new THREE.BufferAttribute(typos.from(fid), 1));
  g.setIndex(new THREE.BufferAttribute(deiktes, 1));
  psevdonymoFid(g);
  return g;
}

test('omaliSkiasi: το πλέγμα με καμπύλη παίρνει κάθετα και διπλές κορυφές στις ακμές· το κουτί μένει ίδιο', () => {
  const k = plegma([[kouti(0), 4]]), prin = k.getAttribute('position');
  assert.equal(omaliSkiasi(k), false);
  assert.equal(k.getAttribute('position'), prin);
  assert.equal(k.getAttribute('normal'), undefined);

  const g = plegma([[imikylindros(8), 2], [kouti(3), 5]]), n0 = g.getAttribute('position').count, t0 = g.index.count;
  assert.equal(omaliSkiasi(g), true);
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  assert.ok(p.count > n0, 'οι κορυφές των ακμών διπλασιάστηκαν');
  assert.equal(n.count, p.count);
  assert.equal(g.index.count, t0);
  assert.equal(g.getAttribute('fid'), g.getAttribute('_feature_id_0'), 'το ψευδώνυμο μένει το ίδιο αντικείμενο');
  const fids = new Set(); for (let i = 0; i < p.count; i++) fids.add(g.getAttribute('fid').getX(i));
  assert.deepEqual([...fids].sort(), [2, 5]);
});

test('omaliSkiasi κρατά τον τύπο και το normalized κάθε χαρακτηριστικού (και interleaved)', () => {
  const g = plegma([[imikylindros(8), 300]], Uint16Array), n = g.getAttribute('position').count;
  const xr = new THREE.BufferAttribute(new Uint8Array(n * 4).fill(200), 4, true);
  const ib = new THREE.InterleavedBuffer(new Int16Array(n * 4).map((_, i) => i), 4);
  g.setAttribute('color', xr);
  g.setAttribute('uv', new THREE.InterleavedBufferAttribute(ib, 2, 1, false));
  assert.equal(omaliSkiasi(g), true);
  const fid = g.getAttribute('fid'), c = g.getAttribute('color'), uv = g.getAttribute('uv'), nr = g.getAttribute('normal');
  assert.ok(fid.array instanceof Uint16Array && !fid.normalized);
  assert.equal(fid.getX(0), 300);
  assert.ok(c.array instanceof Uint8Array && c.normalized && c.itemSize === 4);
  assert.equal(c.array[0], 200);
  assert.ok(uv.array instanceof Int16Array && uv.itemSize === 2);
  assert.ok(g.getAttribute('position').array instanceof Float32Array);
  assert.ok(nr.array instanceof Int8Array && nr.normalized, 'κάθετα Int8 κανονικοποιημένα (¼ της μνήμης)');
  assert.ok(g.index.array instanceof Uint16Array, 'λίγες κορυφές → δείκτες 16 bit');
  // το uv της νέας κορυφής = το uv της αρχικής της
  const ap = kanonikaKampylon(...enose([imikylindros(8), 300]));
  for (let i = 0; i < ap.pigi.length; i++) assert.equal(uv.getX(i), ap.pigi[i] * 4 + 1);
});

test('γρήγορη έξοδος: χωρίς ραφή 0,5°–40° η μάσκα είναι null (κουτιά, ορθές γωνίες)', () => {
  assert.equal(maskaKampylon(...enose([kouti(0), 0], [kouti(2), 1])), null);
  const m = maskaKampylon(...enose([imikylindros(8), 0]));
  assert.ok(m instanceof Uint8Array);
  let bits = 0; for (const x of m) for (let j = 0; j < 3; j++) if (x & (1 << j)) bits++;
  assert.equal(bits, 7 * 2, '7 ραφές της καμπύλης, η καθεμία σε δύο τρίγωνα');
});

test('η ανάλυση καμπυλών υπολογίζεται μία φορά: οι ακμές γεμίζουν το cache, η ομαλή σκίαση το ξαναχρησιμοποιεί (και αντίστροφα)', () => {
  const args = enose([imikylindros(8), 0], [kouti(3), 1]), cache = {};
  const a = akmesStoixeion(...args, undefined, cache);
  assert.ok(cache.maska instanceof Uint8Array);
  const maska = cache.maska;
  // απόδειξη ότι διαβάζεται: με ψεύτικη μάσκα «καμία καμπύλη» οι ραφές ξαναγίνονται ακμές
  assert.equal(akmesStoixeion(...args, undefined, { maska: new Uint8Array(maska.length) }).fid.length / 2, a.fid.length / 2 + 7);
  assert.equal(kanonikaKampylon(...args, { maska: new Uint8Array(maska.length) }), null);
  assert.equal(kanonikaKampylon(...args, { maska: null }), null);
  assert.deepEqual(kanonikaKampylon(...args, cache), kanonikaKampylon(...args));
  assert.equal(cache.maska, maska);

  // πλέγμα: ακμές πρώτα → cache στο geometry.userData → omaliSkiasi → οι ακμές του νέου πλέγματος (ίδια σειρά τριγώνων) ίδιες
  const g = plegma([[imikylindros(8), 0], [kouti(3), 1]]), c = cacheKampylon(g);
  const akmesApo = () => { const p = g.getAttribute('position'), f = g.getAttribute('fid');
    return akmesStoixeion(Float32Array.from({ length: p.count * 3 }, (_, i) => p.array[i]), g.index.array, Int32Array.from({ length: p.count }, (_, i) => f.getX(i)), undefined, c); };
  const prin = akmesApo(), m = c.maska;
  assert.ok(m);
  assert.equal(omaliSkiasi(g), true);
  assert.equal(c.maska, m, 'το omaliSkiasi δεν ξαναϋπολόγισε τη μάσκα');
  assert.equal(akmesApo().fid.length, prin.fid.length);
  const kouti1 = plegma([[kouti(0), 0]]);
  assert.equal(omaliSkiasi(kouti1), false);
  assert.equal(cacheKampylon(kouti1).maska, null, 'και το «καμία καμπύλη» μένει στο cache');
});

test('ouraOmalis: φόρτωση επίπεδη, ένα πλέγμα ανά αδρανές διάστημα, και στο τέλος flatShading = false μόνο στα καμπύλα', async () => {
  const ylika = () => ({ vasiko: new THREE.MeshLambertMaterial({ flatShading: true }), realistiko: new THREE.MeshStandardMaterial({ flatShading: true }) });
  const kampylo = { geometry: plegma([[imikylindros(8), 0]]), userData: ylika() }, epipedo = { geometry: plegma([[kouti(0), 1]]), userData: ylika() };
  const anamoni = [], energa = [];
  const q = ouraOmalis([epipedo, kampylo], { idle: f => anamoni.push(f), energo: o => energa.push(o) });
  assert.equal(anamoni.length, 1, 'τίποτα συγχρονισμένα');
  assert.equal(kampylo.userData.vasiko.flatShading, true);
  const v0 = kampylo.userData.vasiko.version;
  anamoni.shift()();   // κουτί
  assert.equal(epipedo.userData.vasiko.flatShading, true);
  assert.equal(kampylo.userData.vasiko.flatShading, true, 'ένα πλέγμα ανά διάστημα');
  anamoni.shift()();   // ημικύλινδρος
  for (const m of [kampylo.userData.vasiko, kampylo.userData.realistiko]) assert.equal(m.flatShading, false);
  assert.ok(kampylo.userData.vasiko.version > v0, 'needsUpdate');
  assert.equal(kampylo.userData.omalo, true);
  assert.equal(epipedo.userData.omalo, undefined);
  assert.deepEqual(energa, [kampylo]);
  assert.equal(q.allages, 1);
  anamoni.shift()();
  assert.equal(await q.telos, true);

  // με την προεπιλογή (setTimeout στο node) τελειώνει μόνο του· ακύρωση = σταματά
  const b = { geometry: plegma([[imikylindros(32), 0]]), userData: ylika() };
  assert.equal(await ouraOmalis([b]).telos, true);
  assert.equal(b.userData.vasiko.flatShading, false);
  const c = { geometry: plegma([[imikylindros(8), 0]]), userData: ylika() }, qc = ouraOmalis([c]);
  qc.akyrosi();
  assert.equal(await qc.telos, false);
  assert.equal(c.userData.vasiko.flatShading, true);
});
