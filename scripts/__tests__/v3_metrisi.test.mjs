// ΣΥΓ-01: πλήρης μέτρηση (public/v3/metrisi.js, καθαρή λογική) και το εργαλείο του 3D (metrisi3d.js) με ψεύτικο canvas.
// Γνωστές τιμές με ανοχή 1 mm (ό,τι ζητά η προδιαγραφή για τα επίπεδα / τις τιμές).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';
const M = await import('../../public/v3/metrisi.js');
const { metrisi3d, geometriaStoixeiou } = await import('../../public/v3/metrisi3d.js');
const { elegktisKinisis } = await import('../../public/v3/arthroseis.js');
const THREE = await import('three');

const MM = 0.001;
const kontaSe = (a, b, msg) => assert.ok(Math.abs(a - b) <= MM, `${msg ?? ''} ${a} ≠ ${b}`);
const P = (x, y, z) => ({ x, y, z });

test('απόσταση 3D: 3-4-12 → 13 · οριζόντια και κατακόρυφα', () => {
  const r = M.apostasi3(P(0, 0, 0), P(3, 12, 4));
  kontaSe(r.d, 13); kontaSe(r.orizontia, 5); kontaSe(r.dy, 12);
  assert.equal(M.apostasi3(null, P(0, 0, 0)), null);
  assert.match(M.keimenoApostasis(r), /^13,00 μ\. · οριζόντια 5,00 · κατακόρυφα 12,00$/);
  assert.match(M.keimenoApostasis(M.apostasi3({ x: 0, y: 0 }, { x: 3, y: 4 }), { kat: true }), /^5,00 μ\. · Δx 3,00 · Δy 4,00$/);
});

test('εμβαδό (Newell): ορθογώνιο 4×2,5 σε δάπεδο, τοίχο και κεκλιμένο επίπεδο = 10 μ²', () => {
  kontaSe(M.emvadoPolygonou([P(0, 0, 0), P(4, 0, 0), P(4, 0, 2.5), P(0, 0, 2.5)]).emvado, 10);
  kontaSe(M.emvadoPolygonou([P(0, 0, 0), P(4, 0, 0), P(4, 2.5, 0), P(0, 2.5, 0)]).emvado, 10);
  const s = Math.SQRT1_2 * 2.5;   // κεκλιμένο 45°: πλευρά 2,5 μ.
  const r = M.emvadoPolygonou([P(0, 0, 0), P(4, 0, 0), P(4, s, s), P(0, s, s)]);
  kontaSe(r.emvado, 10); kontaSe(r.perimetros, 13);
  kontaSe(M.emvadoPolygonou([P(0, 0, 0), P(2, 0, 0), P(2, 0, 2), P(1, 0, 1), P(0, 0, 2)]).emvado, 3, 'μη κυρτό');
  assert.equal(M.emvadoPolygonou([P(0, 0, 0), P(1, 0, 0)]), null);
  assert.equal(M.morfiEmvadou(1234.5678), '1.234,57 μ²');
});

test('γωνία: ορθή 90°, 45°, ευθεία 180°, μηδενικό σκέλος = null', () => {
  kontaSe(M.gonia(P(1, 0, 0), P(0, 0, 0), P(0, 0, 1)), 90);
  kontaSe(M.gonia(P(1, 0, 0), P(0, 0, 0), P(1, 1, 0)), 45);
  kontaSe(M.gonia(P(-1, 0, 0), P(0, 0, 0), P(1, 0, 0)), 180);
  assert.equal(M.gonia(P(0, 0, 0), P(0, 0, 0), P(1, 0, 0)), null);
  assert.equal(M.morfiGonias(89.996), '90,0°');
});

test('υψόμετρο: ως προς ±0,00, από τη στάθμη, απόλυτο ΜΟΝΟ με RefElevation', () => {
  const r = M.ypsometro(P(1, 3.2, 5), { refElevation: 42.5, stathmi: 3 });
  kontaSe(r.sxetiko, 3.2); kontaSe(r.apolyto, 45.7); kontaSe(r.apoStathmi, 0.2);
  assert.equal(M.ypsometro(P(0, -0.35, 0)).apolyto, null, 'χωρίς RefElevation: ποτέ μαντεψιά');
  assert.equal(M.keimenoYpsometrou(M.ypsometro(P(0, -0.35, 0))), '−0,35 (ως προς ±0,00)');
  assert.equal(M.keimenoYpsometrou(r), '+3,20 (ως προς ±0,00) · +0,20 από τη στάθμη · απόλυτο +45,70');
});

// κουτί ως τρίγωνα (12), για την ελάχιστη απόσταση
function koutiTrigona(x0, y0, z0, x1, y1, z1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed();
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return Float32Array.from(g.getAttribute('position').array);
}

test('ελάχιστη απόσταση: ελεύθερο ύψος κάτω από δοκάρι = 2,60 · διαγώνια κουτιά · επικάλυψη = 0', () => {
  const plaka = koutiTrigona(0, -0.2, 0, 5, 0, 5), dokari = koutiTrigona(2, 2.6, 0, 2.3, 3.0, 5);
  const r = M.elaxistiApostasi(plaka, dokari);
  kontaSe(r.apostasi, 2.6); kontaSe(r.a.y, 0); kontaSe(r.b.y, 2.6);
  const d = M.elaxistiApostasi(koutiTrigona(0, 0, 0, 1, 1, 1), koutiTrigona(2, 2, 2, 3, 3, 3));
  kontaSe(d.apostasi, Math.sqrt(3));
  assert.equal(M.elaxistiApostasi(koutiTrigona(0, 0, 0, 2, 2, 2), koutiTrigona(1, 1, 1, 3, 3, 3)).apostasi, 0);
  assert.equal(M.elaxistiApostasi(new Float32Array(0), plaka), null);
  // τμήματα: παράλληλα και διασταυρούμενα
  kontaSe(M.plisiesteraTmimaton(P(0, 0, 0), P(1, 0, 0), P(0, 1, 0), P(1, 1, 0)).apostasi, 1);
  kontaSe(M.plisiesteraTmimaton(P(-1, 0, 0), P(1, 0, 0), P(0, -1, 2), P(0, 1, 2)).apostasi, 2);
});

test('έλξη 3D: κορυφή > μέσο > ακμή > επιφάνεια, μέσα στην ανοχή', () => {
  const proj = p => ({ x: p.x * 100, y: p.z * 100 });   // κάτοψη: 1 μ. = 100 px
  const akmes = [[P(0, 0, 0), P(2, 0, 0)]];
  const ola = d => M.elxi3d({ akmes, epifaneia: P(d.x / 100, 0, d.y / 100), proj, deiktis: d });
  assert.equal(ola({ x: 4, y: 3 }).eidos, 'koryfi');
  assert.deepEqual(ola({ x: 4, y: 3 }).simeio, P(0, 0, 0));
  assert.equal(ola({ x: 104, y: 5 }).eidos, 'meso');
  kontaSe(ola({ x: 104, y: 5 }).simeio.x, 1);
  const a = ola({ x: 150, y: 6 });
  assert.equal(a.eidos, 'akmi'); kontaSe(a.simeio.x, 1.5); kontaSe(a.simeio.z, 0);
  assert.equal(ola({ x: 150, y: 40 }).eidos, 'epifaneia');
  assert.equal(M.elxi3d({ akmes, proj, deiktis: { x: 150, y: 40 } }), null, 'κενό: τίποτα');
  // με ακτίνα (προοπτική): το σημείο πάνω στην ακμή είναι το πλησιέστερο στην ακτίνα
  const r = M.elxi3d({ akmes, proj, deiktis: { x: 130, y: 2 }, aktina: { o: P(1.3, 5, 0.02), d: P(0, -1, 0) } });
  assert.equal(r.eidos, 'akmi'); kontaSe(r.simeio.x, 1.3);
});

test('κατάσταση: απόσταση, γωνία, εμβαδό (κλείσιμο, αναίρεση), ελάχιστη θέλει στοιχεία', () => {
  let m = M.nea('apostasi');
  assert.equal(M.odigia(m), 'Κλικ στο πρώτο σημείο');
  m = M.prosthese(m, P(0, 0, 0));
  kontaSe(M.apotelesma(m, { deiktis: P(3, 0, 4) }).timi, 5, 'ζωντανή ένδειξη');
  m = M.prosthese(m, P(0, 0, 2));
  assert.ok(M.teleiose(m)); kontaSe(M.apotelesma(m).timi, 2);
  m = M.prosthese(m, P(9, 9, 9));
  assert.equal(m.simeia.length, 1, 'μετά την τελειωμένη: νέα μέτρηση ίδιου είδους');

  let e = M.nea('emvado');
  for (const p of [P(0, 0, 0), P(2, 0, 0), P(2, 0, 2)]) e = M.prosthese(e, p);
  assert.ok(!M.teleiose(e));
  e = M.prosthese(e, P(0, 0, 2));
  e = M.prosthese(e, P(0, 0, 0));   // κλικ στο πρώτο σημείο = κλείσιμο
  assert.ok(e.kleisto && M.teleiose(e)); kontaSe(M.apotelesma(e).timi, 4);
  e = M.anairesi(e); assert.ok(!e.kleisto);
  e = M.anairesi(e); assert.equal(e.simeia.length, 3);
  assert.ok(M.teleiose(M.kleise(e)));

  let g = M.nea('gonia');
  for (const p of [P(1, 0, 0), P(0, 0, 0), P(0, 1, 0)]) g = M.prosthese(g, p);
  kontaSe(M.apotelesma(g).timi, 90);

  let x = M.nea('elaxisti');
  x = M.prosthese(x, P(0, 0, 0));
  assert.equal(x.simeia.length, 0, 'κενό σημείο χωρίς στοιχείο δεν μετρά');
  assert.equal(M.nea('άγνωστο').eidos, 'apostasi');
  assert.deepEqual([...M.EIDI], ['apostasi', 'emvado', 'gonia', 'ypsometro', 'elaxisti']);
});

// ------------------------------------------------------------ το εργαλείο του 3D

/** Πλέγμα κουτιού 2×2×2 στο (0..2), με το feature id (fid) όπως τα πλέγματα του viewer. */
function plegma(id = 7) {
  const g = new THREE.BoxGeometry(2, 2, 2);
  g.translate(1, 1, 1);
  g.setAttribute('fid', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(id), 1));
  const o = new THREE.Mesh(g); o.updateMatrixWorld(true);
  return o;
}

test('geometriaStoixeiou: 12 τρίγωνα, 12 πραγματικές ακμές (χωρίς τις διαγώνιους των όψεων)', () => {
  const rec = { meshes: [plegma(7)] };
  const g = geometriaStoixeiou(rec, 7);
  assert.equal(g.trigona.length / 9, 12);
  assert.equal(g.akmes.length, 12);
  for (const [a, b] of g.akmes) kontaSe(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), 2, 'ακμή κύβου, όχι διαγώνιος');
  assert.equal(geometriaStoixeiou(rec, 8).akmes.length, 0, 'άλλο στοιχείο: τίποτα');
});

test('geometriaStoixeiou: μετά από κίνηση μετρά τη νέα θέση του στοιχείου', () => {
  const o = plegma(7), rec = { meshes: [o] }, cache = new WeakMap(), y = g => [...g.trigona].filter((_, i) => i % 3 === 1);
  const arthrosi = { typos: 'olisthisi', axonas: { simeio: [0, 0, 0], katefthynsi: [0, 1, 0] }, oria: { kato: 0, pano: 3 }, timi: 0 };
  const k = elegktisKinisis({ THREE, meshes: [o], kinita: [{ index: 7, gid: 'G', arthrosi }] });
  kontaSe(Math.min(...y(geometriaStoixeiou(rec, 7, cache))), 0);
  k.thesi(1);
  const meta = geometriaStoixeiou(rec, 7, cache);
  kontaSe(Math.min(...y(meta)), 3); kontaSe(Math.max(...y(meta)), 5);
  assert.ok(meta.akmes.every(([a, b]) => a.y > 2.99 && b.y > 2.99), 'και οι ακμές');
});

test('εργαλείο 3D: η έλξη δεν πιάνει κορυφή στη θέση όπου ήταν το κινητό', () => {
  const { t, ctx } = stisi(), o = ctx.FL.get('1').meshes[0], [x, y] = px(0, 0);
  t.api.ergaleio('apostasi');
  assert.equal(t.api.elxi(x + 3, y + 4).eidos, 'koryfi');
  const arthrosi = { typos: 'olisthisi', axonas: { simeio: [0, 0, 0], katefthynsi: [1, 0, 0] }, oria: { kato: 0, pano: 1 }, timi: 0 };
  elegktisKinisis({ THREE, meshes: [o], kinita: [{ index: 7, gid: 'G', arthrosi }] }).thesi(1);
  assert.notEqual(t.api.elxi(x + 3, y + 4)?.eidos, 'koryfi', 'παλιά κορυφή');
  assert.equal(t.api.elxi(...px(1, 0)).eidos, 'koryfi', 'νέα κορυφή');
});

/** Ψεύτικο ctx: κάμερα από πάνω, ακτίνα που χτυπά το κουτί στο (x, 2, z), canvas 200×200 με ακροατές. */
function stisi({ doc = null, goneas = null } = {}) {
  const akroates = [], gegonota = [], akoui = {};
  const canvas = {
    style: {}, ownerDocument: doc, parentElement: goneas,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
    addEventListener: (t, f, o) => akroates.push({ t, f, capture: !!o?.capture }),
  };
  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 100);
  camera.position.set(1, 10, 1); camera.lookAt(1, 0, 1); camera.updateMatrixWorld(true);
  const o = plegma(7), rec = { id: '1', meshes: [o] };
  const ctx = {
    THREE, canvas, camera, signal: null, FL: new Map([['1', rec]]), r: { refElevation: 40 }, idx: {}, orofos: '1',
    flo: () => ({ stathmes: { L: 0 } }), metaSxediasi: [], zitaSxediasi: () => {},
    ev: { emit: (t, e) => { gegonota.push([t, e]); for (const f of akoui[t] ?? []) f(e); }, on: (t, f) => (akoui[t] ??= []).push(f) },
    ndc: (x, y) => new THREE.Vector2(x / 100 - 1, 1 - y / 100),
    aktina: ndc => {   // κάθετα από πάνω: σημείο στην πάνω όψη του κουτιού (y = 2) αν x, z μέσα στο 0..2
      const x = ndc.x * 2 + 1, z = 1 - ndc.y * 2;
      return x >= 0 && x <= 2 && z >= 0 && z <= 2 ? [{ orofos: '1', id: 7, simeio: new THREE.Vector3(x, 2, z) }] : [];
    },
  };
  const t = metrisi3d(ctx);
  const steile = (tipos, e) => {
    const ev = { pointerId: 1, isPrimary: true, button: 0, buttons: 0, pointerType: 'mouse', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false,
      stamatise: false, preventDefault() { this.prolipsi = true; }, stopImmediatePropagation() { this.stamatise = true; }, ...e };
    for (const a of akroates.filter(a => a.t === tipos)) a.f(ev);
    return ev;
  };
  const klik = (x, y) => { steile('pointerdown', { clientX: x, clientY: y }); steile('pointerup', { clientX: x, clientY: y }); };
  return { t, ctx, gegonota, klik, steile };
}
// (x, z) σκηνής → px: x = 50·(x−1) + 100 · y = 50·(z−1) + 100 (z προς τα κάτω στην οθόνη)
const px = (x, z) => [50 * (x - 1) + 100, 50 * (z - 1) + 100];

test('εργαλείο 3D: κλειστό = καμία μέτρηση· ανοιχτό: κλικ κοντά σε κορυφές → απόσταση 2,00 με έλξη', () => {
  const { t, gegonota, klik } = stisi();
  klik(...px(0, 0));
  assert.equal(t.api.trexousa().simeia.length, 0, 'κλειστό εργαλείο: τίποτα');
  assert.equal(t.energo, false);
  t.api.ergaleio('apostasi');
  assert.equal(t.energo, true, 'το epilogi.js βλέπει ctx.metrisi.energo και δεν επιλέγει');
  assert.deepEqual(gegonota.at(-1), ['metrisiErgaleio', { energo: true, eidos: 'apostasi' }]);
  const [x0, y0] = px(0, 0), [x1, y1] = px(2, 0);
  klik(x0 + 3, y0 + 4);   // 5 px από την κορυφή (0, 2, 0)
  assert.equal(t.api.elxi(x0 + 3, y0 + 4).eidos, 'koryfi');
  klik(x1 - 2, y1 + 3);
  const ap = gegonota.find(g => g[0] === 'metrisiApotelesma')?.[1];
  assert.ok(ap, 'γεγονός αποτελέσματος');
  kontaSe(ap.timi, 2); assert.equal(ap.keimeno, '2,00 μ. · οριζόντια 2,00 · κατακόρυφα 0,00');
  assert.deepEqual(ap.simeia, [P(0, 2, 0), P(2, 2, 0)]);
  assert.equal(t.api.metriseis().length, 1);
  t.api.katharise(); assert.equal(t.api.metriseis().length, 0);
});

test('εργαλείο 3D: σύρσιμο (> 5 px) = περιστροφή, όχι σημείο · μέσο ακμής · υψόμετρο με απόλυτο', () => {
  const { t, gegonota, steile, klik } = stisi();
  t.api.ergaleio('apostasi');
  steile('pointerdown', { clientX: 60, clientY: 60 }); steile('pointerup', { clientX: 80, clientY: 60 });
  assert.equal(t.api.trexousa().simeia.length, 0);
  const [mx, my] = px(1, 0);
  assert.equal(t.api.elxi(mx + 2, my + 4).eidos, 'meso');
  t.api.ergaleio('ypsometro');
  klik(...px(1, 1));
  const ap = gegonota.filter(g => g[0] === 'metrisiApotelesma').at(-1)[1];
  assert.equal(ap.eidos, 'ypsometro'); kontaSe(ap.sxetiko, 2); kontaSe(ap.apolyto, 42);
});

test('εργαλείο 3D: πληκτρολόγιο (βέλη, Space, Enter, Backspace, Esc) χωρίς τα βέλη της κάμερας · διπλό κλικ κλείνει εμβαδό', () => {
  const { t, gegonota, steile, klik } = stisi();
  t.api.ergaleio('emvado');
  assert.equal(steile('keydown', { key: 'ArrowLeft' }).stamatise, true, 'τα βέλη δεν φτάνουν στο OrbitControls');
  assert.equal(steile('keydown', { key: 'f' }).stamatise, false, 'τα γράμματα μένουν των εντολών προβολής (ΣΥΓ-04)');
  // σταυρόνημα από το κέντρο (100, 100) = (1, 2, 1) → 5 × 10 px αριστερά (το ένα έγινε ήδη), 5 × 10 πάνω = (0, 2, 0)
  for (let i = 0; i < 4; i++) steile('keydown', { key: 'ArrowLeft' });
  for (let i = 0; i < 5; i++) steile('keydown', { key: 'ArrowUp' });
  steile('keydown', { key: ' ' });
  assert.deepEqual(t.api.trexousa().simeia, [P(0, 2, 0)]);
  steile('keydown', { key: 'Backspace' });
  assert.equal(t.api.trexousa().simeia.length, 0);
  for (const [x, z] of [[0, 0], [2, 0], [2, 2], [0, 2]]) klik(...px(x, z));
  assert.equal(steile('dblclick', {}).stamatise, true, 'όχι «ένα επίπεδο μέσα» της επιλογής');
  const ap = gegonota.filter(g => g[0] === 'metrisiApotelesma').at(-1)[1];
  kontaSe(ap.timi, 4); assert.match(ap.keimeno, /^4,00 μ² · περίμετρος 8,00 μ\.$/);
  klik(...px(0, 0));
  steile('keydown', { key: 'Escape' });
  assert.equal(t.api.trexousa().simeia.length, 0, 'Esc: ακύρωση της μέτρησης σε εξέλιξη');
  assert.equal(t.energo, true);
  steile('keydown', { key: 'Escape' });
  assert.equal(t.energo, false, 'δεύτερο Esc: κλείνει το εργαλείο');
  assert.equal(steile('keydown', { key: 'ArrowLeft' }).stamatise, false, 'κλειστό: τα βέλη είναι πάλι της κάμερας');
});

test('εργαλείο 3D: ελάχιστη απόσταση ανάμεσα σε δύο στοιχεία', () => {
  const s = stisi();
  const b = plegma(9); b.position.set(0, 3, 0); b.updateMatrixWorld(true);   // δεύτερο κουτί 1 μ. πάνω από το πρώτο (y 3..5)
  s.ctx.FL.get('1').meshes.push(b);
  const aktina = s.ctx.aktina;
  let poio = 7;
  s.ctx.aktina = ndc => aktina(ndc).map(h => ({ ...h, id: poio }));
  s.t.api.ergaleio('elaxisti');
  s.klik(...px(1, 1)); poio = 9; s.klik(...px(1.5, 1.5));
  const ap = s.gegonota.filter(g => g[0] === 'metrisiApotelesma').at(-1)[1];
  assert.equal(ap.eidos, 'elaxisti'); kontaSe(ap.timi, 1); kontaSe(ap.dy, 1);
});

test('ελάχιστη απόσταση: ίδια με την εξαντλητική σύγκριση όλων των ζευγών · χιλιάδες τρίγωνα σε κλάσματα δευτερολέπτου', () => {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const soma = (n, dx) => { const T = []; for (let i = 0; i < n; i++) { const c = [r() * 2 + dx, r() * 2, r() * 2]; for (let k = 0; k < 9; k++) T.push(c[k % 3] + r() * 0.3); } return T; };
  const pt = (T, i) => [0, 3, 6].map(k => P(T[i + k], T[i + k + 1], T[i + k + 2]));
  for (const dx of [3, 1, 0.5]) {
    const A = soma(80, 0), B = soma(80, dx);
    let ex = Infinity;
    for (let i = 0; i < A.length; i += 9) for (let j = 0; j < B.length; j += 9) ex = Math.min(ex, M.elaxistiTrigonon(pt(A, i), pt(B, j)).apostasi);
    assert.ok(Math.abs(M.elaxistiApostasi(A, B).apostasi - ex) < 1e-9, `dx = ${dx}`);
  }
  const A = soma(2000, 0), B = soma(2000, 3), t0 = performance.now();
  assert.ok(M.elaxistiApostasi(A, B));
  assert.ok(performance.now() - t0 < 1000, 'όχι πίνακας όλων των ζευγών (2000 × 2000)');
});

test('εργαλείο 3D: διπλό κλικ = ένα σημείο · ελάχιστη απόσταση μία φορά (όχι σε κάθε καρέ) · αλλαγή είδους με γεγονός', () => {
  const { t, ctx, gegonota, steile } = stisi();
  t.api.ergaleio('apostasi');
  const [x, y] = px(0, 0);
  for (const timeStamp of [1000, 1200]) { steile('pointerdown', { clientX: x, clientY: y }); steile('pointerup', { clientX: x, clientY: y, timeStamp }); }
  assert.equal(t.api.trexousa().simeia.length, 1, 'το δεύτερο κλικ του διπλού δεν κλείνει μέτρηση μηδενικού μήκους');
  steile('pointerdown', { clientX: x, clientY: y }); steile('pointerup', { clientX: x, clientY: y, timeStamp: 2000 });
  assert.equal(t.api.metriseis().length, 1, 'αργό δεύτερο κλικ = κανονικό σημείο');
  t.api.ergaleio('emvado');
  assert.deepEqual(gegonota.at(-1), ['metrisiErgaleio', { energo: true, eidos: 'emvado' }], 'κουμπιά της σελίδας ενημερώνονται');
  // ελάχιστη: μετά το τέλος, το σχέδιο δεν ξαναϋπολογίζει
  const b = plegma(9); b.position.set(0, 3, 0); b.updateMatrixWorld(true); ctx.FL.get('1').meshes.push(b);
  const aktina = ctx.aktina; let poio = 7;
  ctx.aktina = ndc => aktina(ndc).map(h => ({ ...h, id: poio }));
  t.api.ergaleio('elaxisti');
  steile('pointerdown', { clientX: 100, clientY: 100 }); steile('pointerup', { clientX: 100, clientY: 100 });
  poio = 9; steile('pointerdown', { clientX: 120, clientY: 120 }); steile('pointerup', { clientX: 120, clientY: 120 });
  let fores = 0;   // ίδιο αντικείμενο αποτελέσματος = από την κρυφή μνήμη, όχι νέος υπολογισμός
  const ap1 = t.api.metriseis().at(-1).apotelesma;
  for (let i = 0; i < 5; i++) { ctx.metaSxediasi.forEach(f => f()); fores += t.api.metriseis().at(-1).apotelesma === ap1 ? 0 : 1; }
  assert.equal(fores, 0, 'ίδιο αποτέλεσμα από την κρυφή μνήμη'); kontaSe(ap1.timi, 1);
});

test('ελάχιστη απόσταση: μπλεγμένα στοιχεία (το ένα μέσα στο κουτί του άλλου) · σωστή και χωρίς τετραγωνικό κόστος', () => {
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const tri = (T, c, e) => { for (let k = 0; k < 9; k++) T.push(c[k % 3] + (r() - 0.5) * e); };
  const plaka = n => { const T = []; for (let i = 0; i < n; i++) tri(T, [r() * 10, 0, r() * 10], 0.3); return T; };
  const dokari = n => { const T = []; for (let i = 0; i < n; i++) { const t = r(); tri(T, [t * 10, 0.5 + t * 2.5 + r() * 0.2, t * 10], 0.2); } return T; };
  const pt = (T, i) => [0, 3, 6].map(k => P(T[i + k], T[i + k + 1], T[i + k + 2]));
  const A = dokari(150), B = plaka(150);
  let ex = Infinity;
  for (let i = 0; i < A.length; i += 9) for (let j = 0; j < B.length; j += 9) ex = Math.min(ex, M.elaxistiTrigonon(pt(A, i), pt(B, j)).apostasi);
  assert.ok(Math.abs(M.elaxistiApostasi(A, B).apostasi - ex) < 1e-9, 'ίδια με την εξαντλητική');
  const A2 = dokari(10000), B2 = plaka(10000), t0 = performance.now();
  assert.ok(M.elaxistiApostasi(A2, B2));
  assert.ok(performance.now() - t0 < 2000, 'διαγώνιο δοκάρι πάνω από πλάκα, 10000 × 10000 τρίγωνα (ήταν δεκάδες δευτερόλεπτα)');
});

test('εργαλείο 3D: ανοίγει και όταν είναι ανοιχτό το «Ζουμ παράθυρο» (το κλείσιμό του δεν ξανακλείνει τη μέτρηση)', () => {
  const { t, ctx, gegonota } = stisi();
  // όπως το plaisio.js: orise(p, z) → γεγονός «ergaleio» {parathyro, zoom}
  let parathyro = false, zoom = true;
  const orise = (p, z) => { parathyro = !!p; zoom = !!z && !parathyro; ctx.ev.emit('ergaleio', { parathyro, zoom }); };
  ctx.plaisio = { ergaleio: nai => (orise(nai, zoom && !nai), parathyro), zoom: nai => (orise(parathyro && !nai, nai), zoom) };
  assert.equal(t.api.ergaleio('apostasi'), true);
  assert.equal(t.energo, true); assert.equal(zoom, false, 'το ζουμ έκλεισε');
  assert.deepEqual(gegonota.filter(g => g[0] === 'metrisiErgaleio'), [['metrisiErgaleio', { energo: true, eidos: 'apostasi' }]]);
  ctx.plaisio.zoom(true);
  assert.equal(t.energo, false, 'άλλο εργαλείο ανοίγει → η μέτρηση κλείνει');
});

test('έλξη: μόνο ό,τι φαίνεται · κρυμμένη κορυφή (πίσω όψη τοίχου 20 εκ.) ή κομμένη από τομή δεν πιάνεται', () => {
  // τοίχος: μπροστινή κορυφή F (z = 0,20) και πίσω B (z = 0), η B 2,5 px πιο κοντά στον δείκτη στην οθόνη
  const F = P(0, 0, 0.2), B = P(0, 0, 0), proj = p => (p.z > 0.1 ? { x: 102.5, y: 100 } : { x: 100, y: 100 });
  const akmes = [[F, P(4, 0, 0.2)], [B, P(4, 0, 0)]], deiktis = { x: 100, y: 100 };
  assert.deepEqual(M.elxi3d({ akmes, proj, deiktis }).simeio, B, 'χωρίς ορατότητα: η πιο κοντινή στην οθόνη');
  const e = M.elxi3d({ akmes, proj, deiktis, orato: p => p.z > 0.1 });
  assert.equal(e.eidos, 'koryfi'); assert.deepEqual(e.simeio, F, 'με ορατότητα: η ορατή μπροστινή');
  // 3D: τομή στο 1,5 μ. κόβει την πάνω όψη (y = 2) · η κάτω κορυφή (y = 0) κρύβεται πίσω από την όψη που χτυπά η ακτίνα
  const { t, ctx } = stisi();
  t.api.ergaleio('apostasi');
  const [x, y] = px(0, 0);
  assert.deepEqual(t.api.elxi(x + 2, y + 2).simeio, P(0, 2, 0), 'χωρίς τομή: η ορατή πάνω κορυφή');
  ctx.renderer = { clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.5)] };
  assert.notEqual(t.api.elxi(x + 2, y + 2)?.eidos, 'koryfi', 'κομμένη πάνω, κρυμμένη κάτω: καμία κορυφή');
});

test('εργαλείο 3D: ελάχιστη απόσταση δεν δέχεται το ίδιο στοιχείο δύο φορές · το κλείσιμο δεν σβήνει τον δείκτη άλλου εργαλείου', () => {
  const { t, ctx, klik } = stisi();
  t.api.ergaleio('elaxisti');
  klik(...px(1, 1)); klik(...px(1.5, 1.5));
  assert.equal(t.api.metriseis().length, 0, 'ίδιο στοιχείο: όχι 0,00');
  assert.equal(t.api.trexousa().simeia.length, 1, 'μένει μόνο το πρώτο σημείο');
  assert.equal(ctx.canvas.style.cursor, 'crosshair');
  ctx.canvas.style.cursor = 'zoom-in';   // άλλο εργαλείο άνοιξε και έβαλε τον δικό του δείκτη
  t.api.ergaleio(false);
  assert.equal(ctx.canvas.style.cursor, 'zoom-in');
});

test('έλξη: η ορατότητα ελέγχεται νωχελικά · μία κλήση όταν ο πρώτος υποψήφιος φαίνεται', () => {
  const akmes = [[P(0, 0, 0), P(4, 0, 0)], [P(0, 2, 0), P(4, 2, 0)], [P(0, 0, 0), P(0, 2, 0)]];
  const proj = p => ({ x: 100 + p.x * 50, y: 100 - p.y * 50 }), deiktis = { x: 103, y: 100 };
  let n = 0;
  const e = M.elxi3d({ akmes, proj, deiktis, orato: () => { n++; return true; } });
  assert.equal(e.eidos, 'koryfi'); assert.equal(n, 1, 'μία ακτίνα, όχι μία για κάθε «καλύτερο ως τώρα»');
  n = 0;
  const k = M.elxi3d({ akmes, proj, deiktis, orato: p => { n++; return p.x > 0; } });
  assert.notEqual(k.eidos, 'koryfi'); assert.ok(n >= 2);
});

test('εργαλείο 3D: Esc με τον δείκτη πάνω στο 3D ακυρώνει και με την εστίαση αλλού · ο όροφος που φορτώθηκε ξανά δεν δίνει παλιά γεωμετρία', () => {
  const doc = { akr: [], addEventListener(t, f, o) { this.akr.push({ t, f }); } };
  const { t, ctx, klik, steile } = stisi({ doc });
  const esc = (target, extra = {}) => { const e = { key: 'Escape', target, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() {}, ...extra }; doc.akr.filter(a => a.t === 'keydown').forEach(a => a.f(e)); return e; };
  t.api.ergaleio('apostasi');
  klik(...px(0, 0));
  assert.equal(t.api.trexousa().simeia.length, 1);
  esc({ tagName: 'BUTTON' });
  assert.equal(t.api.trexousa().simeia.length, 1, 'δείκτης έξω από το 3D: τίποτα');
  steile('pointerenter', {});
  esc({ tagName: 'INPUT', closest: sel => (sel.includes('input') ? {} : null) });
  assert.equal(t.api.trexousa().simeia.length, 1, 'σε πεδίο κειμένου: τίποτα');
  assert.ok(esc({ tagName: 'BUTTON' }).defaultPrevented);
  assert.equal(t.api.trexousa().simeia.length, 0, 'ακυρώθηκε');
  esc({ tagName: 'BUTTON' });
  assert.equal(t.energo, false, 'δεύτερο Esc: κλείνει το εργαλείο');
  // ξαναφόρτωση ορόφου: νέο rec με το στοιχείο μετακινημένο 1 μ. πάνω
  t.api.ergaleio('apostasi');
  const [x, y] = px(0, 0);
  assert.deepEqual(t.api.elxi(x + 2, y + 2).simeio, P(0, 2, 0));
  const o = plegma(7); o.position.y = 1; o.updateMatrixWorld(true);
  ctx.FL.set('1', { id: '1', meshes: [o] });
  assert.equal(t.api.elxi(x + 2, y + 2)?.simeio.y, 3, 'νέα γεωμετρία, όχι η αποθηκευμένη');
});

// ψεύτικο DOM, όσο χρειάζεται: στοιχεία με closest() (σε επιλογέα που αναφέρει την ετικέτα τους) και ένα document με activeElement
function stoixeioDom(tag, { dialogos = false } = {}) {
  const el = { tagName: tag.toUpperCase(), style: {}, children: [], setAttribute() {}, remove() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), append(...c) { el.children.push(...c); }, get lastChild() { return el.children.at(-1); },
    closest: sel => (sel.split(',').some(x => x.trim().split(/[\s[]/)[0] === tag) || (dialogos && sel.includes('dialog')) ? el : null) };
  return el;
}
function psevdoDoc() {
  return { akr: [], activeElement: null, dialogoi: false,
    addEventListener(t, f) { this.akr.push({ t, f }); }, querySelector(sel) { return sel === 'dialog[open]' && this.dialogoi ? {} : null; },
    createElementNS: (_, t) => stoixeioDom(t), createElement: t => stoixeioDom(t) };
}

test('ΣΥΓ-01β: Esc με την εστίαση σε κουμπί του 3D ακυρώνει · όχι από πεδίο κειμένου, παράθυρο διαλόγου ή εστίαση έξω από το 3D', () => {
  const doc = psevdoDoc(), goneas = stoixeioDom('div'), mesa = new Set();
  goneas.contains = x => mesa.has(x);
  const { t, klik } = stisi({ doc, goneas });
  const koumpi3d = stoixeioDom('button'), koumpiExo = stoixeioDom('button'), pedio = stoixeioDom('input'), dialogos = stoixeioDom('button', { dialogos: true });
  mesa.add(koumpi3d); mesa.add(pedio); mesa.add(dialogos);
  const esc = target => { doc.activeElement = target; const e = { key: 'Escape', target, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false,
    defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() {} };
    doc.akr.filter(a => a.t === 'keydown').forEach(a => a.f(e)); return e; };
  t.api.ergaleio('apostasi');
  klik(...px(0, 0));
  esc(koumpiExo);
  assert.equal(t.api.trexousa().simeia.length, 1, 'εστίαση και δείκτης έξω από το 3D: τίποτα');
  esc(pedio);
  assert.equal(t.api.trexousa().simeia.length, 1, 'πεδίο κειμένου μέσα στο 3D: το Esc είναι δικό του');
  esc(dialogos);
  assert.equal(t.api.trexousa().simeia.length, 1, 'παράθυρο διαλόγου (π.χ. η λίστα «?»): το Esc είναι δικό του');
  doc.dialogoi = true; esc(koumpi3d); doc.dialogoi = false;
  assert.equal(t.api.trexousa().simeia.length, 1, 'ανοιχτό <dialog> στη σελίδα: τίποτα');
  assert.ok(esc(koumpi3d).defaultPrevented, 'το pliktra.js βλέπει defaultPrevented και δεν σβήνει την επιλογή');
  assert.equal(t.api.trexousa().simeia.length, 0, 'κουμπί του 3D: ακυρώθηκε');
  esc(koumpi3d);
  assert.equal(t.energo, false, 'δεύτερο Esc: κλείνει το εργαλείο');
  esc(koumpi3d);
  assert.equal(t.energo, false, 'κλειστό εργαλείο: το Esc δεν το αγγίζει');
});

test('ΣΥΓ-01β: η γεωμετρία των στοιχείων καθαρίζει με το γεγονός «orofoi» · κανένα raycast όσο η μέτρηση είναι κλειστή', () => {
  const { t, ctx, steile } = stisi();
  let aktines = 0;
  const aktina = ctx.aktina;
  ctx.aktina = (...x) => { aktines++; return aktina(...x); };
  steile('pointermove', { clientX: 50, clientY: 50 });
  assert.equal(aktines, 0, 'κλειστό εργαλείο: καμία ακτίνα');
  t.api.ergaleio('apostasi');
  const [x, y] = px(0, 0);
  assert.deepEqual(t.api.elxi(x + 2, y + 2).simeio, P(0, 2, 0));
  // ίδιο rec, αλλαγμένα πλέγματα (π.χ. ξαναφόρτωση στη θέση του): μόνο το γεγονός το πιάνει
  const o = plegma(7); o.position.y = 1; o.updateMatrixWorld(true);
  ctx.FL.get('1').meshes = [o];
  assert.equal(t.api.elxi(x + 2, y + 2).simeio.y, 2, 'χωρίς γεγονός: η αποθηκευμένη');
  ctx.ev.emit('orofoi', { oratoi: ['1'] });
  assert.equal(t.api.elxi(x + 2, y + 2).simeio.y, 3, 'μετά το «orofoi»: η νέα');
});

test('ΣΥΓ-01γ: κρατημένο Esc (e.repeat) δεν κλείνει το εργαλείο · το καταναλώνει χωρίς ενέργεια', () => {
  const doc = psevdoDoc(), goneas = stoixeioDom('div'), mesa = new Set();
  goneas.contains = x => mesa.has(x);
  const { t, klik } = stisi({ doc, goneas });
  const koumpi3d = stoixeioDom('button'); mesa.add(koumpi3d);
  const esc = (repeat) => { doc.activeElement = koumpi3d; const e = { key: 'Escape', repeat, target: koumpi3d, ctrlKey: false, metaKey: false, altKey: false,
    shiftKey: false, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() {} };
    doc.akr.filter(a => a.t === 'keydown').forEach(a => a.f(e)); return e; };
  t.api.ergaleio('apostasi');
  klik(...px(0, 0));
  esc(false);
  assert.equal(t.api.trexousa().simeia.length, 0, 'πρώτο πάτημα: ακυρώνει τη μέτρηση');
  const r = esc(true);
  assert.equal(t.energo, true, 'επανάληψη: το εργαλείο μένει ανοιχτό');
  assert.ok(r.defaultPrevented, 'η επανάληψη καταναλώνεται (δεν φτάνει στην επιλογή)');
  esc(false);
  assert.equal(t.energo, false, 'νέο πάτημα: κλείνει');
});
