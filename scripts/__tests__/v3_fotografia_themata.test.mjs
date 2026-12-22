// ΘΕΜ-01 βήμα 5 (#61, #182): φωτογραφία κινητού στο θέμα, Realtime Database (όχι Storage). Χωρίς φυλλομετρητή.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { themaDiorthosis } from '../../public/v3/themata_bcf.js';
import {
  MEGISTI_PLEYRA, ORIO_DEDOMENON, diastaseis, eggrafiFotografias, einaiFotografia, minimaXorou, sympiesi, xoros,
} from '../../public/v3/fotografia_themata.js';
import { themataVasi } from '../../public/v3/themata_vasi.js';

const JPG = 'data:image/jpeg;base64,' + 'QUJD'.repeat(10);
const R = JSON.parse(readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8')).rules;

test('διαστάσεις: μεγαλύτερη πλευρά ≤ 1280, ίδια αναλογία, ποτέ μεγέθυνση, άκυρο → null', () => {
  assert.deepEqual(diastaseis(4000, 3000), { platos: 1280, ypsos: 960 });
  assert.deepEqual(diastaseis(3000, 4000), { platos: 960, ypsos: 1280 });
  assert.deepEqual(diastaseis(800, 600), { platos: 800, ypsos: 600 });
  assert.deepEqual(diastaseis(100000, 1), { platos: 1280, ypsos: 1 });
  assert.equal(diastaseis(0, 10), null); assert.equal(diastaseis(NaN, 10), null);
});

test('έγκυρη φωτογραφία: μόνο JPEG base64 ≤ όριο', () => {
  assert.ok(einaiFotografia(JPG));
  assert.ok(!einaiFotografia('data:image/png;base64,QUJD'));
  assert.ok(!einaiFotografia('data:image/jpeg;base64,'));
  assert.ok(!einaiFotografia('data:image/jpeg;base64,<script>'));
  assert.ok(!einaiFotografia('data:image/jpeg;base64,' + 'A'.repeat(ORIO_DEDOMENON)));
  assert.ok(einaiFotografia('data:image/jpeg;base64,' + 'A'.repeat(ORIO_DEDOMENON - 23)));
  assert.ok(!einaiFotografia(null));
});

test('συμπίεση: μικραίνει στα 1280 px και κατεβάζει ποιότητα ώς να χωρέσει· αν δεν χωρά → null', async () => {
  const zoges = [], ergaleia = (megethoi) => ({
    createImageBitmap: async () => ({ width: 4032, height: 3024 }),
    kamvas: (w, h) => ({ zografise: (b, ww, hh) => zoges.push([ww, hh]), jpeg: p => { zoges.push(p); return 'data:image/jpeg;base64,' + 'A'.repeat(megethoi(p)); } }),
  });
  const s = await sympiesi({}, ergaleia(p => (p > 0.7 ? 300_000 : 150_000)));
  assert.deepEqual(zoges[0], [1280, 960]);
  assert.ok(s.dedomena.length <= ORIO_DEDOMENON); assert.equal(s.platos, 1280); assert.equal(s.ypsos, 960);
  assert.ok(s.poiotita < 0.72);
  assert.equal(await sympiesi({}, ergaleia(() => 900_000)), null);
  assert.equal(await sympiesi({}, { createImageBitmap: async () => ({ width: 0, height: 5 }), kamvas: () => assert.fail() }), null);
  assert.equal(MEGISTI_PLEYRA, 1280);
});

test('εγγραφή: ελαφριά + βαριά, μέγεθος = μήκος δεδομένων, tg προαιρετικό και φραγμένο', () => {
  const e = eggrafiFotografias({ dedomena: JPG, uid: 'u1', imerominia: '2026-12-21T10:00:00.000Z', tg: 'AgACfile' });
  assert.deepEqual(e.elafri, { uid: 'u1', megethos: JPG.length, imerominia: '2026-12-21T10:00:00.000Z', tg: 'AgACfile' });
  assert.equal(e.vari.dedomena, JPG); assert.equal(e.vari.megethos, e.vari.dedomena.length);
  assert.equal(eggrafiFotografias({ dedomena: JPG, uid: 'u1', tg: 'x'.repeat(201) }).elafri.tg, undefined);
  assert.equal(eggrafiFotografias({ dedomena: 'data:image/png;base64,QUJD', uid: 'u1' }), null);
  assert.equal(eggrafiFotografias({ dedomena: JPG, uid: '' }), null);
});

test('μετρητής χώρου: προειδοποίηση στο 70%, γεμάτο στο 100%', () => {
  const th = n => [{ fotografies: { a: { megethos: n }, b: { megethos: 'x' }, c: null } }];
  const x = xoros(th(100), 1000);
  assert.equal(x.bytes, 100); assert.equal(x.proeidopoiisi, false); assert.equal(minimaXorou(x), null);
  const y = xoros(th(700), 1000);
  assert.ok(y.proeidopoiisi && !y.gemato); assert.match(minimaXorou(y), /70%/);
  assert.ok(xoros(th(1000), 1000).gemato); assert.match(minimaXorou(xoros(th(1000), 1000)), /γέμισε/);
  assert.equal(xoros(null).bytes, 0);
});

test('κανόνες βάσης: ίδια όρια με το module, ο συγγραφέας μόνος, χωρίς email', () => {
  const f = R.fotografies.$ergo.$guid.$f, m = R.themata.$ergo.$guid.fotografies.$f;
  assert.match(f.dedomena['.validate'], new RegExp(`length <= ${ORIO_DEDOMENON}\\b`));
  assert.match(f.dedomena['.validate'], /beginsWith\('data:image\/jpeg;base64,'\)/);
  assert.match(m.megethos['.validate'], new RegExp(`<= ${ORIO_DEDOMENON}\\b`));
  assert.equal(f['.read'], R.erga.$ergo['.read']);
  assert.ok(f['.write'].startsWith(R.erga.$ergo['.read'] + ' && '));
  assert.match(f['.write'], /newData\.child\('uid'\)\.val\(\) == auth\.uid/); assert.match(f['.write'], /data\.child\('uid'\)\.val\(\) == auth\.uid/);
  assert.match(f['.validate'], /megethos'\)\.val\(\) == newData\.child\('dedomena'\)\.val\(\)\.length/);
  assert.equal(f.$allo['.validate'], false); assert.equal(m.$allo['.validate'], false);
  assert.match(m['.write'], /root\.child\('fotografies'\)/, 'η ελαφριά εγγραφή μόνο αφού υπάρχει η βαριά');
  assert.equal(R.fotografies['.read'], undefined); assert.equal(R['.read'], false);
});

// ψεύτικη βάση με set / remove / onValue
function vasi() {
  const dentro = {}, ak = [];
  const pare = p => p.split('/').reduce((o, k) => (o == null ? undefined : o[k]), dentro);
  const vale = (p, v) => { const k = p.split('/'), t = k.pop(); let o = dentro; for (const x of k) o = o[x] = o[x] && typeof o[x] === 'object' ? o[x] : {}; if (v == null) delete o[t]; else o[t] = structuredClone(v); };
  const eid = () => ak.forEach(a => a.ok({ val: () => structuredClone(pare(a.p) ?? null) }));
  return { dentro, fb: {
    ref: p => p,
    onValue(p, ok) { const a = { p, ok }; ak.push(a); queueMicrotask(() => ok({ val: () => structuredClone(pare(p) ?? null) })); return () => ak.splice(ak.indexOf(a), 1); },
    async set(p, v) { vale(p, v); eid(); }, async update(p, o) { for (const [k, v] of Object.entries(o)) vale(`${p}/${k}`, v); eid(); }, async remove(p) { vale(p, null); eid(); },
  } };
}
const perimene = () => new Promise(r => setTimeout(r, 0));

test('κοινή βάση: φωτογραφία → βαριά + ελαφριά εγγραφή, μετρητής, ανάγνωση, διαγραφή', async () => {
  const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b';
  const t = themaDiorthosis({ titlos: 'Φρεάτιο', stoixeia: ['2O2Fr$t4X7Zf8NOew3FLOH'], opsi: { v: 1, onoma: 'Θ', gramma: null, orofos: '5', leitourgia: 'upto',
    tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null }, oria: { min: [0, 0, 0], max: [1, 1, 1] }, apostasi_stoxou: 1,
    bcf: { orthogonal_camera: { camera_view_point: { x: 1, y: 2, z: 3 }, camera_direction: { x: 0, y: 0, z: -1 }, camera_up_vector: { x: 0, y: 1, z: 0 }, view_to_world_scale: 8, aspect_ratio: 1.5 }, clipping_planes: [], components: { visibility: { default_visibility: true, exceptions: [] } } } },
    stigmiotypo: 'data:image/png;base64,iVBORw0KGgo=', syggrafeas: 'Μέλος', ypefthynos: 'Α', guid: GUID, guidOpsis: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a', dimiourgia: '2026-12-21T10:00:00.000Z' });
  const V = vasi(), sf = [];
  const A = themataVasi({ fb: V.fb, ergo: 'e1', xristis: { uid: 'u1', email: 'a@b.gr' }, sfalma: m => sf.push(m) });
  await perimene();
  assert.equal(await A.prosthese(t), true);
  assert.equal(await A.prosthesiFotografias(GUID, 'data:image/png;base64,QUJD'), false, 'μόνο JPEG');
  assert.equal(sf.length, 1);
  const f = await A.prosthesiFotografias(GUID, JPG, 'AgACfile');
  assert.match(f, /^[a-f0-9-]{36}$/);
  assert.equal(V.dentro.fotografies.e1[GUID][f].dedomena, JPG);
  assert.equal(V.dentro.fotografies.e1[GUID][f].megethos, JPG.length);
  assert.deepEqual(Object.keys(V.dentro.themata.e1[GUID].fotografies[f]).sort(), ['imerominia', 'megethos', 'tg', 'uid']);
  await perimene();
  assert.deepEqual(A.fotografies(GUID).map(x => x.guid), [f]);
  assert.equal(A.xoros().bytes, JPG.length);
  assert.equal(await A.fotografia(GUID, f), JPG);
  assert.equal(await A.fotografia(GUID, 'nope'), null);
  assert.equal(await A.prosthesiFotografias('1f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', JPG), false, 'άγνωστο θέμα');
  assert.equal(await A.afairesiFotografias(GUID, f), true);
  assert.equal(V.dentro.fotografies.e1[GUID][f], undefined); assert.equal(A.fotografies(GUID).length, 0);
  A.kleise();
});
