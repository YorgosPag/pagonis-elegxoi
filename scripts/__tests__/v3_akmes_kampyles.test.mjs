// 3D-ΑΚΜ-02 (#180): καμπύλες με λίγα τμήματα χωρίς ψεύτικες ακμές, και ομαλή σκίαση μόνο στις καμπύλες.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { akmesStoixeion, kanonikaKampylon, GONIA_AKMIS } = await import('../../public/v3/akmes.js');
const { omaliSkiasi, psevdonymoFid } = await import('../../public/v3/ylika.js');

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
      const v = ap.deiktes[i], p = ap.pigi[v], x = thesi[p * 3], y = thesi[p * 3 + 1], z = thesi[p * 3 + 2], k = ap.kanonika.subarray(v * 3, v * 3 + 3);
      const t = Math.floor(i / 3);
      assert.ok(Math.abs(Math.hypot(...k) - 1) < 1e-5);
      if (t < 2 * N && y < 1e-6) {   // άκρο της καμπύλης (ακμή με τη βάση): μόνο η πρώτη λωρίδα, μισό βήμα από την ακτίνα
        assert.ok(Math.abs(k[2]) < 1e-6 && k[0] * x + k[1] * y > Math.cos(Math.PI / N) - 1e-6);
      } else if (t < 2 * N) {   // λωρίδες της καμπύλης: κάθετο = ακτίνα (x, y, 0)
        assert.ok(Math.abs(k[0] - x) < 1e-5 && Math.abs(k[1] - y) < 1e-5 && Math.abs(k[2]) < 1e-6, `καμπύλη ${[...k]} ≠ ${[x, y]}`);
      } else if (t < 2 * N + 2) assert.deepEqual([...k].map(x => Math.round(x) + 0), [0, -1, 0]);
      else if (t < 4 * N + 2) assert.deepEqual([...k].map(x => Math.round(x) + 0), [0, 0, z < 1 ? -1 : 1]);
      else assert.equal(Math.max(...[...k].map(Math.abs)), 1, 'κουτί: επίπεδη σκίαση');
    }
  }
});

test('omaliSkiasi: το πλέγμα με καμπύλη παίρνει κάθετα και διπλές κορυφές στις ακμές· το κουτί μένει ίδιο', () => {
  const plegma = (...meri) => {
    const [thesi, deiktes, fid] = enose(...meri), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(thesi, 3));
    g.setAttribute('_feature_id_0', new THREE.BufferAttribute(Float32Array.from(fid), 1));
    g.setIndex(new THREE.BufferAttribute(deiktes, 1));
    psevdonymoFid(g);
    return g;
  };
  const k = plegma([kouti(0), 4]), prin = k.getAttribute('position');
  assert.equal(omaliSkiasi(k), false);
  assert.equal(k.getAttribute('position'), prin);
  assert.equal(k.getAttribute('normal'), undefined);

  const g = plegma([imikylindros(8), 2], [kouti(3), 5]), n0 = g.getAttribute('position').count, t0 = g.index.count;
  assert.equal(omaliSkiasi(g), true);
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  assert.ok(p.count > n0, 'οι κορυφές των ακμών διπλασιάστηκαν');
  assert.equal(n.count, p.count);
  assert.equal(g.index.count, t0);
  assert.equal(g.getAttribute('fid'), g.getAttribute('_feature_id_0'), 'το ψευδώνυμο μένει το ίδιο αντικείμενο');
  const fids = new Set(); for (let i = 0; i < p.count; i++) fids.add(g.getAttribute('fid').getX(i));
  assert.deepEqual([...fids].sort(), [2, 5]);
});
