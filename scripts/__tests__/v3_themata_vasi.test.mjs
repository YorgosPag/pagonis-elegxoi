// ΣΥΝ-01 (#56 / #61 σημ. 7): κοινά θέματα 3D στη Realtime Database (v3/themata_vasi.js), με ψεύτικη βάση στη μνήμη.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { themaDiorthosis, prosthikiSxoliou } from '../../public/v3/themata_bcf.js';
import {
  ORIO_STIGMIOTYPOU_VASIS, apothikiThematon, eggrafiApoThema, kleidiEmail, themaApoEggrafi, themataTopika, themataVasi,
} from '../../public/v3/themata_vasi.js';

const G1 = '2O2Fr$t4X7Zf8NOew3FLOH', G3 = '1aB2cD3eF4gH5iJ6kL7mN8';
const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', GUID2 = '4f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', GOPSI = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const opsi = () => ({
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '5', leitourgia: 'upto',
  tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    orthogonal_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 0, z: -1 }, camera_up_vector: { x: 0, y: 1, z: 0 }, view_to_world_scale: 8, aspect_ratio: 1.5 },
    clipping_planes: [],
    components: { visibility: { default_visibility: true, exceptions: [{ ifc_guid: G3 }] } },
  },
});
const neo = (a = {}) => themaDiorthosis({ titlos: 'Φρεάτιο', stoixeia: [G1], opsi: opsi(), stigmiotypo: PNG, syggrafeas: 'Μέλος', ypefthynos: 'Α',
  guid: GUID, guidOpsis: GOPSI, dimiourgia: '2026-12-21T10:00:00.000Z', ...a });

/** Ψεύτικη Realtime Database: δέντρο στη μνήμη, onValue ζωντανό, set/update με προαιρετική άρνηση (όπως οι κανόνες). */
function pseytikiVasi({ arnisi = () => false } = {}) {
  const dentro = {}, akroates = [], egrapsan = [];
  const pare = p => p.split('/').reduce((o, k) => (o == null ? undefined : o[k]), dentro);
  const vale = (p, v) => {
    const k = p.split('/'), tel = k.pop();
    let o = dentro; for (const x of k) o = o[x] = o[x] && typeof o[x] === 'object' ? o[x] : {};
    if (v == null) delete o[tel]; else o[tel] = structuredClone(v);
  };
  const eidopoiise = () => { for (const a of akroates) a.ok({ val: () => structuredClone(pare(a.p) ?? null) }); };
  const fb = {
    ref: p => p,
    onValue(p, ok, lathos) { const a = { p, ok, lathos }; akroates.push(a); queueMicrotask(() => ok({ val: () => structuredClone(pare(p) ?? null) })); return () => akroates.splice(akroates.indexOf(a), 1); },
    async set(p, v) { egrapsan.push(['set', p, v]); if (arnisi(p, v)) throw Object.assign(new Error('PERMISSION_DENIED'), { code: 'PERMISSION_DENIED' }); vale(p, v); eidopoiise(); },
    async update(p, o) { egrapsan.push(['update', p, o]); if (arnisi(p, o)) throw Object.assign(new Error('PERMISSION_DENIED'), { code: 'PERMISSION_DENIED' }); for (const [k, v] of Object.entries(o)) vale(`${p}/${k}`, v); eidopoiise(); },
  };
  return { fb, dentro, egrapsan, akroates, vale, eidopoiise };
}
const perimene = () => new Promise(r => setTimeout(r, 0));
const MELOS = { uid: 'u1', email: 'Melos.A@dokimi.example' };

test('εγγραφή ↔ θέμα: χωρίς σχόλια στο json, στιγμιότυπο χωριστά, κατάσταση / υπεύθυνος από τους δικούς τους κόμβους', () => {
  const t = neo();
  const e = eggrafiApoThema(t, 'u1');
  assert.deepEqual(Object.keys(e).sort(), ['json', 'katastasi', 'stigmiotypo', 'uid', 'ypefthynos']);
  assert.equal(e.stigmiotypo, PNG);
  assert.doesNotMatch(e.json, /base64/);
  assert.equal(e.uid, 'u1');
  const piso = themaApoEggrafi(GUID, { ...e, katastasi: 'Σε εξέλιξη', ypefthynos: 'S',
    sxolia: { 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb': { uid: 'u2', syggrafeas: 'Β', keimeno: 'δεύτερο', imerominia: '2026-12-21T12:00:00.000Z' },
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa': { uid: 'u1', syggrafeas: 'Α', keimeno: 'πρώτο', imerominia: '2026-12-21T11:00:00.000Z' } } });
  assert.equal(piso.thema.katastasi, 'Σε εξέλιξη'); assert.equal(piso.thema.ypefthynos, 'S');
  assert.deepEqual(piso.sxolia.map(c => c.keimeno), ['πρώτο', 'δεύτερο'], 'σειρά κατά ημερομηνία');
  assert.equal(piso.opseis[0].stigmiotypo, PNG);
  assert.equal(themaApoEggrafi(GUID2, e), null, 'κλειδί ≠ guid του θέματος');
  assert.equal(themaApoEggrafi(GUID, { ...e, json: '{' }), null);
  assert.equal(themaApoEggrafi(GUID, { ...e, katastasi: 'Άλλη' }), null);
  assert.equal(eggrafiApoThema(t, ''), null, 'χωρίς uid');
});

test('πολύ μεγάλο στιγμιότυπο: το θέμα μπαίνει χωρίς εικόνα', () => {
  const big = 'data:image/png;base64,' + 'A'.repeat(ORIO_STIGMIOTYPOU_VASIS);
  const e = eggrafiApoThema(neo({ stigmiotypo: big }), 'u1');
  assert.ok(e); assert.equal(e.stigmiotypo, undefined);
  assert.equal(kleidiEmail(' A.B@X.Gr'), 'a,b@x,gr');
});

test('κοινή βάση: νέο θέμα φαίνεται ΑΜΕΣΩΣ (αισιόδοξα) και γράφεται στο themata/<έργο>/<guid>', async () => {
  const V = pseytikiVasi(), allages = [];
  const A = themataVasi({ fb: V.fb, ergo: 'kolokytha', xristis: MELOS, allagi: l => allages.push(l) });
  await perimene();
  assert.equal(A.koini, true); assert.equal(A.fortothike(), true);
  const p = A.prosthese(neo());
  assert.equal(A.themata().length, 1, 'πριν απαντήσει η βάση');
  assert.equal(await p, true);
  const e = V.dentro.themata.kolokytha[GUID];
  assert.equal(e.uid, 'u1'); assert.equal(e.katastasi, 'Ανοιχτό');
  assert.deepEqual(V.egrapsan.map(([m, d]) => [m, d]), [['set', `themata/kolokytha/${GUID}`]]);
  assert.deepEqual(A.themata()[0], neo(), 'ό,τι γράφτηκε ξαναδιαβάζεται ίδιο');
  assert.equal(A.themata()[0].uid, undefined, 'το uid δεν βγαίνει στο BCF');
  assert.deepEqual(V.akroates.map(a => a.p), ['themata/kolokytha', `diaxeiristes/${kleidiEmail(MELOS.email)}`]);
  A.kleise(); assert.equal(V.akroates.length, 0);
});

test('κοινή βάση: ζωντανά τα θέματα και τα σχόλια των άλλων', async () => {
  const V = pseytikiVasi(); let teleftaia = [];
  const A = themataVasi({ fb: V.fb, ergo: 'e', xristis: MELOS, allagi: l => { teleftaia = l; } });
  await perimene();
  V.vale(`themata/e/${GUID}`, eggrafiApoThema(neo(), 'u2'));
  V.vale(`themata/e/${GUID}/sxolia/cccccccc-cccc-4ccc-8ccc-cccccccccccc`, { uid: 'u2', syggrafeas: 'Άλλος', keimeno: 'Το είδα.', imerominia: '2026-12-21T11:00:00.000Z' });
  V.vale(`themata/e/${GUID2}`, { json: 'σκουπίδι', katastasi: 'Ανοιχτό', ypefthynos: 'Α', uid: 'u2' });
  V.eidopoiise();
  assert.equal(teleftaia.length, 1, 'το άκυρο αγνοείται');
  assert.equal(teleftaia[0].sxolia[0].syggrafeas, 'Άλλος');
});

test('κοινή βάση: σχόλιο → γράφεται ΜΟΝΟ το νέο σχόλιο, με uid του συνδεδεμένου', async () => {
  const V = pseytikiVasi();
  V.vale(`themata/e/${GUID}`, eggrafiApoThema(neo(), 'u2'));
  const A = themataVasi({ fb: V.fb, ergo: 'e', xristis: MELOS });
  await perimene();
  const n = prosthikiSxoliou(A.themata()[0], { keimeno: 'Διορθώθηκε;', syggrafeas: 'Μέλος', guid: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' });
  assert.equal(await A.sxoliase(n), true);
  const [[m, d, o]] = V.egrapsan;
  assert.equal(m, 'update'); assert.equal(d, `themata/e/${GUID}`);
  assert.deepEqual(Object.keys(o), ['sxolia/dddddddd-dddd-4ddd-8ddd-dddddddddddd']);
  assert.equal(o['sxolia/dddddddd-dddd-4ddd-8ddd-dddddddddddd'].uid, 'u1');
  assert.equal(A.themata()[0].sxolia.length, 1);
  assert.equal(await A.sxoliase(n), true, 'ίδιο σχόλιο ξανά: τίποτα νέο');
  assert.equal(V.egrapsan.length, 1);
});

test('«Κλειστό» μόνο ο διαχειριστής (diaxeiristes/<email>)· άρνηση της βάσης γυρίζει πίσω την αλλαγή', async () => {
  const V = pseytikiVasi({ arnisi: (p, o) => o && o.ypefthynos === 'S' });
  V.vale(`themata/e/${GUID}`, eggrafiApoThema(neo(), 'u2'));
  const minimata = []; let teleftaia = [];
  const A = themataVasi({ fb: V.fb, ergo: 'e', xristis: MELOS, sfalma: m => minimata.push(m), allagi: l => { teleftaia = l; } });
  await perimene();
  assert.equal(A.diaxeiristis(), false);
  assert.equal(await A.allaxe(GUID, { katastasi: 'Κλειστό' }), false);
  assert.match(minimata.pop(), /διαχειριστής/);
  assert.equal(V.egrapsan.length, 0, 'ούτε φτάνει στη βάση');
  assert.equal(await A.allaxe(GUID, { katastasi: 'Σε εξέλιξη' }), true);
  assert.equal(V.dentro.themata.e[GUID].katastasi, 'Σε εξέλιξη');
  // άρνηση της βάσης: η λίστα γυρίζει πίσω
  const p = A.allaxe(GUID, { ypefthynos: 'S' });
  assert.equal(teleftaia[0].thema.ypefthynos, 'S', 'αισιόδοξα');
  assert.equal(await p, false);
  assert.equal(teleftaia[0].thema.ypefthynos, 'Α', 'πίσω μετά την άρνηση');
  assert.match(minimata.pop(), /αρνήθηκε/);
  // διαχειριστής
  V.vale(`diaxeiristes/${kleidiEmail(MELOS.email)}`, true); V.eidopoiise();
  assert.equal(A.diaxeiristis(), true);
  assert.equal(await A.allaxe(GUID, { katastasi: 'Κλειστό' }), true);
  assert.equal(V.dentro.themata.e[GUID].katastasi, 'Κλειστό');
});

test('χωρίς βάση (file:): τοπική αποθήκη, ίδιο κλειδί με πριν, ίδιο API', async () => {
  const m = new Map(), apothiki = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const A = apothikiThematon({ vasi: null, ergo: 'e', apothiki, kleidi: 'elegxoi-e:themata' });
  assert.equal(A.koini, false);
  assert.equal(await A.prosthese(neo()), true);
  assert.equal(JSON.parse(m.get('elegxoi-e:themata')).length, 1);
  assert.equal(await A.allaxe(GUID, { katastasi: 'Κλειστό' }), true);
  const B = themataTopika({ apothiki, kleidi: 'elegxoi-e:themata' });
  assert.equal(B.themata()[0].thema.katastasi, 'Κλειστό');
  const gemati = themataTopika({ apothiki: { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } }, kleidi: 'k', sfalma: x => m.set('sf', x) });
  assert.equal(await gemati.prosthese(neo()), false);
  assert.match(m.get('sf'), /γέμισε/);
  const V = pseytikiVasi();
  assert.equal(apothikiThematon({ vasi: { fb: V.fb, xristis: MELOS }, ergo: 'e', kleidi: 'k' }).koini, true);
});
