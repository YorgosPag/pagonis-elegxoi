// 3D-ΠΡΟΒ 2: ακμές, κλειστά στερεά, κάμερες, μορφή BCF και ισοπαλία της προεπιλογής — τα ΙΔΙΑ modules της σελίδας, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { akmesStoixeion, enoseAkmes, einaiPerigramma, PYKNOTITA_MAX } = await import('../../public/v3/akmes.js');
const { AKMES } = await import('../../public/v3/ylika.js');
const { anoixtaStoixeia, oratotitaBcf } = await import('../../public/v3/logiki.js');
const { kameraBcf, kameres, misoYpsos, misoGiaKouti, valeAnalogia } = await import('../../public/v3/kamera.js');
const { epipedaEisodou } = await import('../../public/v3/gemisma.js');
const { ploigisi } = await import('../../public/v3/ploigisi.js');
const { apodosi } = await import('../../public/v3/apodosi.js');

const konta = (a, b, orio = 1e-6, ti = '') => assert.ok(Math.abs(a - b) <= orio, `${ti} ${a} ≠ ${b}`);

// --- ακμές
/** Γεωμετρίες → ένα σύνολο σημείων, κάθε μία με τον αριθμό του στοιχείου της. */
function enose(...meri) {
  const thesi = [], deiktes = [], fid = [];
  for (const [g, id] of meri) {
    const n = fid.length, p = g.getAttribute('position');
    thesi.push(...p.array); for (let i = 0; i < p.count; i++) fid.push(id);
    deiktes.push(...(g.index ? [...g.index.array] : [...Array(p.count).keys()]).map(i => i + n));
  }
  return [Float32Array.from(thesi), Uint32Array.from(deiktes), Int32Array.from(fid)];
}
const kouti = (x, y, z, dx = 0, dy = 0, dz = 0) => new THREE.BoxGeometry(x, y, z).translate(dx, dy, dz);
const akmes = (...meri) => { const a = akmesStoixeion(...enose(...meri)); return { ...a, n: a.fid.length / 2 }; };
const mikos = a => { let s = 0; for (let i = 0; i < a.thesi.length; i += 6) s += Math.hypot(a.thesi[i + 3] - a.thesi[i], a.thesi[i + 4] - a.thesi[i + 1], a.thesi[i + 5] - a.thesi[i + 2]); return s; };

test('ακμές κουτιού = 12, χωρίς τις διαγώνιες των τριγώνων', () => {
  const a = akmes([kouti(2, 3, 4), 7]);
  assert.equal(a.n, 12);
  konta(mikos(a), 4 * (2 + 3 + 4), 1e-3);
  assert.deepEqual([...new Set(a.fid)], [7]);
});

test('γωνία ορίου: κύλινδρος 64 πλευρών δείχνει μόνο τους δύο κύκλους, οκταγωνικός και τις γενέτειρες', () => {
  assert.equal(akmes([new THREE.CylinderGeometry(1, 1, 2, 64), 0]).n, 128);
  assert.equal(akmes([new THREE.CylinderGeometry(1, 1, 2, 8), 0]).n, 24);
});

test('ραφές: κολλητά κουτιά του ΙΔΙΟΥ στοιχείου = ένα σώμα· δύο στοιχεία που εφάπτονται κρατούν τις ακμές τους', () => {
  const a = kouti(2, 1, 2, -1), b = kouti(2, 1, 2, 1);
  konta(mikos(akmes([a, 1], [b, 1])), 4 * (4 + 1 + 2), 1e-3, 'ίδιο στοιχείο: περίγραμμα 4 × 1 × 2');
  konta(mikos(akmes([a, 1], [b, 2])), 2 * 4 * (2 + 1 + 2), 1e-3, 'δύο στοιχεία');
  // πλευρές που πατούν εν μέρει: το δεύτερο κουτί πιο στενό. Η ραφή μένει μόνο όπου αλλάζει η όψη
  const s = akmes([a, 1], [kouti(2, 1, 1, 1), 1]);
  assert.ok(mikos(s) < mikos(akmes([a, 1], [kouti(2, 1, 1, 1), 2])) - 2, 'το κοινό τμήμα της ραφής δεν είναι ακμή');
});

test('πυκνότητα: κάγκελα κάθε 10 cm → απόσταση της δεύτερης γειτονικής, μοναχικό κουτί → ανώτατη', () => {
  const p = akmes(...[...Array(8).keys()].map(i => [kouti(0.02, 1, 0.02, i * 0.1), 0]));
  const orthies = [...p.pyknotita].filter((_, i) => { const e = i - (i % 2); return Math.abs(p.thesi[e * 3 + 1] - p.thesi[e * 3 + 4]) > 0.9; });
  assert.equal(orthies.length, 8 * 4 * 2);
  assert.ok(Math.max(...orthies) < 0.15, `κάγκελα ${Math.max(...orthies)}`);
  const m = akmes([kouti(3, 3, 3), 0]);
  konta(Math.min(...m.pyknotita), PYKNOTITA_MAX);
});

// --- 3D-ΑΚΜΕΣ-01: ραφές μέσα σε επίπεδη όψη, σε τυχαία θέση και γωνία (όπως ένα περιστραμμένο κτίριο σε συντεταγμένες έργου)
/** Ψευδοτυχαίοι αριθμοί με σπόρο (mulberry32): το τεστ βγαίνει ίδιο κάθε φορά. */
const tyxaio = sporos => () => { sporos = (sporos + 0x6D2B79F5) | 0; let t = Math.imul(sporos ^ (sporos >>> 15), 1 | sporos); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('3D-ΑΚΜΕΣ-01: ραφή με T-junction σε επίπεδη όψη δεν είναι ακμή, σε όποια θέση και γωνία κι αν πέσει', () => {
  const r = tyxaio(135), ap = (a, b) => a + r() * (b - a);
  for (let n = 0; n < 1000; n++) {
    const ox = ap(-30, 30), oy = ap(-30, 30), oz = ap(0, 20), th = ap(0, Math.PI), L = ap(0.05, 3), ux = Math.cos(th), uy = Math.sin(th);
    const P = (s, t) => [ox + s * ux - t * uy, oy + s * uy + t * ux, oz];
    // πάνω: ένα τρίγωνο με ολόκληρη την πλευρά 0–1· κάτω: δύο τρίγωνα με τις μισές (σημείο 2 στη μέση) → ραφή που πατά εν μέρει
    const a = akmesStoixeion(Float32Array.from([P(0, 0), P(L, 0), P(L / 2, 0), P(L / 2, L / 2), P(L / 2, -L / 2)].flat()),
      [0, 1, 3, 0, 4, 2, 2, 4, 1], new Int32Array(5).fill(4));
    assert.equal(a.fid.length / 2, 4, `ρόμβος ${n}: μόνο το περίγραμμα (θ = ${th}, L = ${L}, αρχή ${ox}, ${oy})`);
  }
});

test('3D-ΑΚΜΕΣ-01: διαγώνιος τετραπλεύρου με διπλά σημεία που διαφέρουν κατά float δεν είναι ακμή', () => {
  const r = tyxaio(4012), ap = (a, b) => a + r() * (b - a), j = () => ap(-3e-6, 3e-6);
  for (let n = 0; n < 1000; n++) {
    const ox = ap(-30, 30), oy = ap(-30, 30), oz = ap(0, 20), a = ap(0.05, 3), b = ap(0.05, 3);
    const P = [[ox, oy, oz], [ox + a, oy, oz], [ox + a, oy + b, oz], [ox, oy + b, oz]];
    const t2 = [[ox + j(), oy + j(), oz], [ox + a + j(), oy + b + j(), oz], P[3]];   // GLB χωρίς κοινούς δείκτες
    const e = akmesStoixeion(Float32Array.from([P[0], P[1], P[2], ...t2].flat()), [0, 1, 2, 3, 4, 5], new Int32Array(6).fill(3));
    assert.equal(e.fid.length / 2, 4, `τετράπλευρο ${n}: μόνο οι 4 πλευρές`);
  }
});

test('3D-ΑΚΜΕΣ-01: δύο πραγματικές παράλληλες ακμές 1 mm μακριά μένουν δύο (η ανοχή της ευθείας είναι 0,2 mm)', () => {
  const a = akmes([kouti(2, 1, 0.001), 1]);
  assert.equal(a.n, 12, 'λεπτή στρώση 1 mm: 12 ακμές, όχι 8');
});

// --- 3D-ΑΚΜ-01: καθαρές ακμές
const enoseOla = (...meri) => enoseAkmes(meri.map(m => akmesStoixeion(...enose(m))));
const kathetoStin = (a, i, k) => [0, 1, 2].map(j => a[k][i * 4 + j] / 127);

test('ΑΚΜ-01: μία ακμή εκεί που δύο στοιχεία εφάπτονται — και κρατά και τα δύο στοιχεία, για απόκρυψη και επιλογή', () => {
  const a = [kouti(2, 1, 2, -1), 1], b = [kouti(2, 1, 2, 1), 2];
  const xorisEnosi = akmes(a, b).n, e = enoseOla(a, b), n = e.fid.length / 2;
  assert.equal(xorisEnosi, 24);
  assert.equal(n, 20, '12 + 12 − οι 4 ακμές της κοινής όψης');
  const koines = [...Array(n).keys()].filter(i => e.fid2[i * 2] > 0);
  assert.equal(koines.length, 4);
  for (const i of koines) assert.deepEqual([e.fid[i * 2], e.fid2[i * 2] - 1].sort(), [1, 2], 'η ακμή ανήκει και στα δύο στοιχεία');
  assert.equal(e.fid2.filter((x, i) => i % 2 === 0 && x === 0).length, 16, 'οι υπόλοιπες: ένα στοιχείο (fid2 + 1 = 0)');
  // πολύ κοντά (0,2 mm) = ίδια ακμή· πιο μακριά (3 mm) = δύο
  assert.equal(enoseOla([kouti(2, 1, 2, -1), 1], [kouti(2, 1, 2, 1.0002), 2]).fid.length / 2, 20);
  assert.equal(enoseOla([kouti(2, 1, 2, -1), 1], [kouti(2, 1, 2, 1.003), 2]).fid.length / 2, 24);
  // 3D-ΑΚΜ-01-Σ1: δύο σημεία που απέχουν 0,2 mm αλλά πέφτουν εκατέρωθεν του ορίου κουτιού του πλέγματος (ανοχή 0,5 mm) → πάλι μία ακμή
  assert.equal(enoseOla([kouti(2, 1, 2, -1.0001), 1], [kouti(2, 1, 2, 1.0001), 2]).fid.length / 2, 20, 'εκατέρωθεν του 0');
  assert.equal(enoseOla([kouti(2, 1, 2, -0.99976), 1], [kouti(2, 1, 2, 1.00026), 2]).fid.length / 2, 20, 'εκατέρωθεν του 0,25 mm');
  assert.equal(enoseOla([kouti(2, 1, 2, -0.99951), 1], [kouti(2, 1, 2, 1.00049), 2]).fid.length / 2, 20, 'εκατέρωθεν του 0,5 mm');
  // το ίδιο στοιχείο δεν γίνεται δεύτερο στοιχείο του εαυτού του
  assert.ok(enoseOla([kouti(1, 1, 1), 5], [kouti(1, 1, 1), 5]).fid2.every(x => x === 0));
});

test('ΑΚΜ-01: τα κάθετα των δύο όψεων → περίγραμμα μόνο όταν η μία όψη κοιτά προς και η άλλη από την κάμερα', () => {
  const a = akmesStoixeion(...enose([kouti(2, 2, 2), 0]));
  assert.equal(a.k1.length, a.fid.length * 4);
  assert.equal(a.megethos[0].toFixed(3), Math.hypot(2, 2, 2).toFixed(3), 'μέγεθος στοιχείου = διαγώνιος του κουτιού του');
  // η ακμή του κουτιού στο (+1, +1, ·): όψεις +x και +y
  let vrethike = 0;
  for (let i = 0; i < a.fid.length; i += 2) {
    const p = [a.thesi[i * 3], a.thesi[i * 3 + 1]], n1 = kathetoStin(a, i, 'k1'), n2 = kathetoStin(a, i, 'k2');
    if (Math.abs(p[0] - 1) > 1e-6 || Math.abs(p[1] - 1) > 1e-6) continue;
    vrethike++;
    assert.ok(einaiPerigramma(n1, n2, [1, 0.2, 0.3]) === false, 'και οι δύο όψεις κοιτούν την κάμερα: εσωτερική');
    assert.ok(einaiPerigramma(n1, n2, [1, -0.2, 0.3]) === true, 'η μία κοιτά, η άλλη όχι: περίγραμμα');
    assert.ok(einaiPerigramma(n1, n2, [-1, -0.2, 0.3]) === false, 'και οι δύο πίσω: εσωτερική (η μπροστινή κρύβει)');
  }
  assert.equal(vrethike, 1);
  // φύλλο χωρίς πάχος (δύο όψεις) και άκρο ανοιχτού κελύφους: πάντα περίγραμμα
  const f = akmesStoixeion(...enose([new THREE.PlaneGeometry(2, 2), 0]));
  for (let i = 0; i < f.fid.length; i += 2) assert.ok(einaiPerigramma(kathetoStin(f, i, 'k1'), kathetoStin(f, i, 'k2'), [0.3, 0.2, 1]) && einaiPerigramma(kathetoStin(f, i, 'k1'), kathetoStin(f, i, 'k2'), [0.3, 0.2, -1]));
});

test('ΑΚΜ-01: ιεραρχία 2:1 και κατώτατο όριο — τα σταθερά του shader (ISO 128-20)', () => {
  assert.equal(1 / AKMES.esoteriki, 2, 'περίγραμμα : εσωτερική = 2 : 1');
  assert.ok(AKMES.elaxisto > 0 && AKMES.megethosPx[0] < AKMES.megethosPx[1]);
});

test('κλειστά στερεά: κουτί ναι, πλάκα χωρίς κάτω όψη όχι (GLB των εξωστών), μικρή τρύπα μόνο με ανοχή', () => {
  const [th, d, f] = enose([kouti(5, 0.2, 2), 1], [kouti(5, 0.2, 2, 9), 2]);
  assert.deepEqual(anoixtaStoixeia(th, d, f, 0.001), []);
  // η κάτω όψη (−y) του BoxGeometry = δείκτες 18..23
  const lipei = Uint32Array.from([...d.slice(0, 18), ...d.slice(24)]);
  assert.deepEqual(anoixtaStoixeia(th, lipei, f, 0.05), [1]);
  // λείπει ένα μικρό πλαϊνό τρίγωνο
  const mikro = Uint32Array.from([...d.slice(3)]);
  assert.deepEqual([anoixtaStoixeia(th, mikro, f, 0.05), anoixtaStoixeia(th, mikro, f, 0.001)], [[], [1]]);
});

// --- κάμερες
function neaKamera({ aspect = 4 / 3, provoli = 'orthografiki' } = {}) {
  const ak = new AbortController(), kam = kameres(), gegonota = [];
  valeAnalogia(kam, aspect);
  const canvas = Object.assign(new EventTarget(), { style: {}, clientWidth: 800, clientHeight: 600, getRootNode() { return this; }, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  const oria = () => new THREE.Box3(new THREE.Vector3(-10, 0, -8), new THREE.Vector3(6, 15, 12));
  const ctx = { THREE, canvas, kameres: kam, camera: kam[provoli], scene: new THREE.Scene(), signal: ak.signal, xromaEpilogis: { value: new THREE.Color() }, ev: { emit: (t, d) => gegonota.push([t, d]) },
    SEIRA: ['0'], proSxediasi: [], metaSxediasi: [], zitaSxediasi() {}, ndc: () => new THREE.Vector2(), aktina: () => [], oria, r: {} };
  ctx.ploigisi = ploigisi(ctx);
  ctx.ploigisi.estiasi('iso', false);
  return { ctx, api: ctx.ploigisi.api, gegonota };
}
/** Μεγαλύτερη απόλυτη συντεταγμένη οθόνης (NDC) των 8 κορυφών του κουτιού. */
function stinOthoni(ctx) {
  const b = ctx.oria(), c = ctx.camera; c.updateMatrixWorld(); let x = 0, z = 0;
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(c);
    x = Math.max(x, Math.abs(p.x), Math.abs(p.y)); z = Math.max(z, Math.abs(p.z));
  }
  return { x, z };
}

test('αρχή = «3D» = ισομετρική (ISO 5456-3): OrthographicCamera, διεύθυνση (±1, ±1, ±1)/√3, όλο το κτίριο μέσα', () => {
  const { ctx, api } = neaKamera();
  assert.ok(ctx.camera.isOrthographicCamera);
  api.katastasi().kateythynsi.forEach((v, i) => konta(v, [1, -1, -1][i] / Math.sqrt(3), 1e-6));
  const o = stinOthoni(ctx);
  assert.ok(o.x <= 1 && o.x > 0.85, `γεμίζει την οθόνη χωρίς να κόβεται: ${o.x}`);
  assert.ok(o.z <= 1, 'μέσα στο near / far');
});

test('οι 8 γωνίες του κύβου = τα 8 ισομετρικά· «Πάνω» κατακόρυφο με τον βορρά πάνω· με την ΙΔΙΑ κάμερα (V3-ΠΡΟΕΠ-01)', () => {
  for (const p of ['orthografiki', 'prooptiki']) {
    for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) {
      const { ctx, api } = neaKamera();
      api.provoli(p);
      ctx.ploigisi.apoKateythynsi([x, y, z], null, true);
      assert.equal(api.katastasi().provoli, p, 'ο κύβος κρατά την κάμερα');
      api.katastasi().kateythynsi.forEach((v, i) => konta(v, -[x, y, z][i] / Math.sqrt(3), 1e-6));
    }
    const { ctx, api } = neaKamera();
    api.provoli(p);
    for (const o of ['pano', 'iso']) {
      ctx.ploigisi.estiasi(o, false);
      const k = api.katastasi();
      assert.equal(k.provoli, p, `«${o}» κρατά την κάμερα`);
      if (o === 'pano') { konta(k.kateythynsi[1], -1, 1e-6); konta(k.pano[2], -1, 1e-6); }
      const s = stinOthoni(ctx);
      // προοπτική: σφαίρα γύρω από το κουτί × 0.92 (misoGiaKouti) → οι κοντινές γωνίες ως ~10 % έξω, όπως και σήμερα
      assert.ok(s.x <= (p === 'prooptiki' ? 1.15 : 1) && s.x > 0.5 && s.z <= 1, `${p} / ${o}: το κτίριο στην οθόνη (${s.x}, ${s.z})`);
      assert.ok(!ctx.oria().containsPoint(ctx.camera.position), 'η κάμερα έξω από το κτίριο');
    }
  }
});

test('αρχική κάμερα προοπτική (r.provoli): η πρώτη εστίαση «3D» τη κρατά, χωρίς γεγονός «provoli»', () => {
  const { ctx, api, gegonota } = neaKamera({ provoli: 'prooptiki' });
  assert.ok(ctx.camera.isPerspectiveCamera);
  assert.equal(api.katastasi().provoli, 'prooptiki');
  api.katastasi().kateythynsi.forEach((v, i) => konta(v, [1, -1, -1][i] / Math.sqrt(3), 1e-6));
  assert.deepEqual(gegonota.filter(g => g[0] === 'provoli'), []);
});

test('Ορθογραφική ↔ Προοπτική: ίδιος στόχος, ίδια διεύθυνση, ίδια κλίμακα στον στόχο· γεγονός «provoli»', () => {
  const { ctx, api, gegonota } = neaKamera();
  ctx.camera.zoom *= 3; ctx.camera.updateProjectionMatrix();
  const a = api.katastasi();
  assert.equal(api.provoli('prooptiki'), 'prooptiki');
  const b = api.katastasi();
  assert.ok(ctx.camera.isPerspectiveCamera);
  assert.ok(ctx.controls.object === ctx.camera, 'τα controls κινούν τη νέα κάμερα');
  konta(b.ypsos, a.ypsos, 1e-6, 'ύψος εικόνας');
  b.stoxos.forEach((v, i) => konta(v, a.stoxos[i], 1e-6)); b.kateythynsi.forEach((v, i) => konta(v, a.kateythynsi[i], 1e-6));
  api.provoli('orthografiki');
  konta(api.katastasi().ypsos, a.ypsos, 1e-6);
  api.provoli('orthografiki'); api.provoli('άγνωστη');
  assert.deepEqual(gegonota.filter(g => g[0] === 'provoli').map(g => g[1]), ['prooptiki', 'orthografiki']);
});

test('katastasi() → orise(): ίδια όψη και κλίμακα, και για τις δύο κάμερες', () => {
  for (const p of ['orthografiki', 'prooptiki']) {
    const { ctx, api } = neaKamera();
    api.provoli(p);
    api.orise({ thesi: [20, 9, 14], stoxos: [1, 2, 3], ypsos: 7.5 }, false);
    const a = api.katastasi();
    api.provoli(p === 'prooptiki' ? 'orthografiki' : 'prooptiki'); ctx.ploigisi.estiasi('pano', false);
    api.orise(a, false);
    const b = api.katastasi();
    assert.equal(b.provoli, p);
    konta(b.ypsos, 7.5, 1e-6);
    b.stoxos.forEach((v, i) => konta(v, [1, 2, 3][i], 1e-6)); b.kateythynsi.forEach((v, i) => konta(v, a.kateythynsi[i], 1e-6));
  }
});

test('ορθογραφική: όσο κοντά κι αν είναι το ζουμ, η κάμερα μένει έξω από το μοντέλο και τίποτα δεν κόβεται', () => {
  const { ctx, api } = neaKamera();
  api.orise({ thesi: [0.5, 5, 0.5], stoxos: [0, 5, 0], ypsos: 0.5 }, false);   // θέση μέσα στο κτίριο
  assert.ok(!ctx.oria().containsPoint(ctx.camera.position));
  assert.ok(stinOthoni(ctx).z <= 1, 'όλο το βάθος του μοντέλου ανάμεσα σε near και far');
  konta(api.katastasi().ypsos, 0.5, 1e-6);
  // περιστροφή / μετατόπιση που έφερε την κάμερα μέσα στο κτίριο: βγαίνει πίσω στον ίδιο άξονα, η εικόνα δεν αλλάζει
  const stoxos = new THREE.Vector3(...api.katastasi().stoxos), prin = api.katastasi().kateythynsi;
  ctx.camera.position.copy(stoxos).addScaledVector(new THREE.Vector3(...prin), -1);
  ctx.ploigisi.kontaMakria();
  assert.ok(!ctx.oria().containsPoint(ctx.camera.position), 'έμεινε μέσα στο μοντέλο');
  assert.ok(stinOthoni(ctx).z <= 1);
  const p = stoxos.clone().project(ctx.camera); konta(p.x, 0, 1e-6); konta(p.y, 0, 1e-6);
});

test('BCF: OrthogonalCamera με ViewToWorldScale = ορατό ύψος, PerspectiveCamera με FieldOfView· άξονες του IFC (Z πάνω)', () => {
  const { ctx, api } = neaKamera({ aspect: 1.5 });
  const o = api.katastasi().bcf;
  assert.deepEqual(Object.keys(o), ['orthogonal_camera']);
  konta(o.orthogonal_camera.view_to_world_scale, 2 * misoYpsos(ctx.camera), 1e-9);
  konta(o.orthogonal_camera.aspect_ratio, 1.5, 1e-9);
  const [d, u] = [o.orthogonal_camera.camera_direction, o.orthogonal_camera.camera_up_vector], r = 1 / Math.sqrt(3);
  konta(d.x, r); konta(d.y, r); konta(d.z, -r);   // από νοτιοδυτικά προς βορειοανατολικά και κάτω
  assert.ok(u.z > 0.8);
  // ορατό ύψος: σημείο στο μισό ύψος πάνω από το κέντρο της όψης πέφτει στην πάνω άκρη της οθόνης
  const p = new THREE.Vector3(...api.katastasi().stoxos).addScaledVector(new THREE.Vector3(...api.katastasi().pano), o.orthogonal_camera.view_to_world_scale / 2);
  ctx.camera.updateMatrixWorld(); konta(p.project(ctx.camera).y, 1, 1e-6);
  api.provoli('prooptiki');
  const v = api.katastasi().bcf;
  assert.deepEqual(Object.keys(v), ['perspective_camera']);
  assert.equal(v.perspective_camera.field_of_view, 38);
  const t = kameres().prooptiki; t.position.set(1, 2, 3);
  assert.deepEqual(kameraBcf(t).perspective_camera.camera_view_point, { x: 1, y: -3, z: 2 });
});

test('όψη σε στενή οθόνη (κινητό): χωρά και κατά πλάτος', () => {
  const k = kameres(); valeAnalogia(k, 0.5);
  const b = new THREE.Box3(new THREE.Vector3(-10, 0, -1), new THREE.Vector3(10, 3, 1));
  konta(misoGiaKouti(k.orthografiki, b, new THREE.Vector3(0, 0, 1)), 10 / 0.5 * 1.08, 1e-6);
});

test('γέμισμα: μετρούν μόνο τα επίπεδα από τα οποία ΜΠΑΙΝΕΙ η ματιά', () => {
  const k = kameres(), plH = new THREE.Plane(new THREE.Vector3(0, -1, 0), 4), plX = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  for (const c of [k.orthografiki, k.prooptiki]) {
    c.position.set(10, 30, 0); c.lookAt(10, 0, 0.001);
    assert.deepEqual(epipedaEisodou(c, [plH, plX]), [plH], 'από πάνω: μόνο η οριζόντια');
    c.position.set(10, -30, 0); c.lookAt(10, 0, 0.001);
    assert.deepEqual(epipedaEisodou(c, [plH]), [], 'από κάτω: η τομή δεν φαίνεται');
  }
});

// --- ελαφριά λειτουργία
test('αργός υπολογιστής: οι ακμές σβήνουν όσο κινείται η εικόνα και γυρίζουν όταν σταματήσει· γρήγορος: μένουν', async () => {
  const neo = () => {
    const ctx = { orofos: '1', leitourgia: 'all', emfanisi: { n: 0, efarmogi() { this.n++; } }, ev: { emit() {} }, zitaSxediasi() {}, megethos() {}, oratotitaEpipedon() {} };
    return { ctx, a: apodosi(ctx) };
  };
  const kinisi = (a, ms, kare, t = 1000) => { for (let i = 0; i < kare; i++) a.katagrafi(t + i * ms, 1); };
  const g = neo(); kinisi(g.a, 16.7, 40); assert.ok(!g.ctx.xorisAkmes); g.a.katastrofi();
  const { ctx, a } = neo();
  kinisi(a, 40, 8); assert.ok(!ctx.xorisAkmes, 'πριν μετρηθούν 10 καρέ');
  kinisi(a, 40, 8, 1000 + 8 * 40); assert.equal(ctx.xorisAkmes, true);
  await new Promise(r => setTimeout(r, 400));
  assert.equal(ctx.xorisAkmes, false, 'σταμάτησε');
  kinisi(a, 40, 2, 9000); assert.equal(ctx.xorisAkmes, true, 'δεύτερη κίνηση: από την αρχή της');
  a.katastrofi();
});

test('μέτρηση χωρίς ακμές: καρέ λίγο πριν αρχίσει (φόρτωση, όψη 3D) δεν ξανανάβει τις ακμές', async () => {
  const ctx = { orofos: '1', leitourgia: 'all', emfanisi: { efarmogi() {}, api: () => 'skiasi' }, ev: { emit() {} }, zitaSxediasi() {}, megethos() {}, oratotitaEpipedon() {}, proSxediasi: [], oratoi: () => ['1'],
    controls: { target: new THREE.Vector3() }, camera: new THREE.PerspectiveCamera(), canvas: {},
    renderer: { getContext: () => ({ getExtension: () => null, getParameter: () => 'gpu' }), getPixelRatio: () => 1 },
    ploigisi: { katastasi: () => ({}), estiasi() {}, orise() {}, kontaMakria() {} } };
  ctx.camera.position.set(0, 0, 10);
  const a = apodosi(ctx); let t = 1000;
  ctx.enimerosi = async () => { a.katagrafi(t += 16, 1); };   // το καρέ της φόρτωσης ξεκινά το «σταμάτησε η κίνηση»
  const p = a.api.metrisi({ leitourgies: ['one', 'all'], diarkeia: 40, akmes: false }), kare = [];
  await assert.rejects(a.api.metrisi(), /ήδη μέτρηση/);
  const id = setInterval(() => { if (!ctx.proSxediasi.length) return; kare.push(ctx.xorisAkmes); for (const f of [...ctx.proSxediasi]) f(t += 16); a.katagrafi(t, 1); }, 5);
  try { await p; } finally { clearInterval(id); }
  assert.ok(kare.length > 4 && kare.every(x => x === true), `χωρίς ακμές σε όλα τα καρέ: ${kare}`);
  assert.equal(ctx.xorisAkmes, false, 'μετά τη μέτρηση: με ακμές');
  a.katastrofi();
});

// --- BCF Visibility: ισοπαλία (απόφαση 17/12: «ορατό»)
test('BCF Visibility: τόσα κρυφά όσα ορατά → προεπιλογή «ορατό», με εξαιρέσεις τα κρυφά', () => {
  const s = [{ gid: 'a', orato: true }, { gid: 'b', orato: false }, { gid: 'c', orato: true }, { gid: 'd', orato: false }];
  assert.deepEqual(oratotitaBcf(s).visibility, { default_visibility: true, exceptions: [{ ifc_guid: 'b' }, { ifc_guid: 'd' }] });
  assert.equal(oratotitaBcf([...s, { gid: 'e', orato: false }]).visibility.default_visibility, false, 'ένα παραπάνω κρυφό: η μικρότερη λίστα είναι των ορατών');
});
