// 3D-ΕΛΑΦ-07, στην αληθινή σελίδα σε Chromium: ό,τι δεν εξαρτάται από τα δεδομένα των ελέγχων ζητείται πριν έρθουν.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { monoSympiesmena } from './sympiesmeni_vasi.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
// η ερώτηση για τα δεδομένα των ελέγχων φτάνει στη βάση με καθυστέρηση: ό,τι ζητήθηκε πριν από αυτήν δεν τα περίμενε
const KATHYSTERISI_MS = 6000;
const kane = kodikas => (p, k) => (p === '/index.html' ? k.replace('<head>', `<head><script>{ const f = window.fetch; window.fetch = async (u, ...a) => { ${kodikas} return f(u, ...a); }; }</script>`) : k);
const argaDedomena = kane(`if (String(u).startsWith('/__vasi/erga/')) await new Promise(ok => setTimeout(ok, ${KATHYSTERISI_MS}));`);
const kathari = s => assert.deepEqual(s.konsola.filter(x => !/GPU stall|GL Driver|GPU-process/i.test(x)), []);

for (const [query, me3d] of [['?provoli=3d&xronoi=1', true], ['?xronoi=1', false]]) {
  test(`${query}: ευρετήριο και worker πριν από τα δεδομένα, κώδικας 3D μόνο όταν ανοίγει 3D`, EPILOGES, async t => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: monoSympiesmena(pseytikiVasi(), PROEPILOGI), query, allagi: argaDedomena });
    try {
      const z = [...s.zitithikan], prin = z.slice(0, z.indexOf(`/__vasi/erga/${PROEPILOGI}`));
      assert.ok(z.includes(`/__vasi/erga/${PROEPILOGI}`));
      for (const x of [`/__vasi/montela/${PROEPILOGI}/xartis`, '/paketa_ergatis.js', ...(me3d ? ['/v3/pyrinas.js'] : [])]) assert.ok(prin.includes(x), `${x} πριν από τα δεδομένα`);
      if (!me3d) assert.equal(z.includes('/v3/pyrinas.js'), false, 'χωρίς 3D στον σύνδεσμο ο κώδικάς του δεν κατεβαίνει');
      await s.perimene(`!document.querySelector('#prov').hidden`, 'το κουμπί της προβολής');
      if (me3d) await s.perimene(`/στάδιο πρώτο καρέ με κτίριο/.test(document.querySelector('#xronoi')?.textContent)`, 'το κτίριο');
      await s.perimene(`/στάδιο worker: αναμονή \\d+ ms, δουλειά \\d+ ms, επιστροφή \\d+ ms/.test(document.querySelector('#xronoi')?.textContent)`, 'οι χρόνοι του worker');
      const k = await s.trexe(`return document.querySelector('#xronoi').textContent;`);
      t.diagnostic(k);
      assert.match(k, /στάδιο η καρτέλα/);
      kathari(s);
    } finally { await s.kleise(); }
  });
}

const PLITHOS = `const d = await new Promise((ok, oxi) => { const r = indexedDB.open('pagonis-montelo-3d', 1); r.onsuccess = () => ok(r.result); r.onerror = () => oxi(r.error); });
  const n = await new Promise(ok => { const r = d.transaction('kommatia').objectStore('kommatia').count(); r.onsuccess = () => ok(r.result); }); d.close(); return n;`;
// στο δεύτερο άνοιγμα η βάση αρνείται: όλα, ή μόνο τα δεδομένα, με το ευρετήριο να έρχεται αργότερα και να γράφεται στον δίσκο
for (const [onoma, arnisi, adeia] of [['άρνηση παντού', '/__vasi/', false], ['άρνηση στα δεδομένα, το ευρετήριο έρχεται μετά', '/__vasi/erga/', true]]) {
  test(`χάθηκε η πρόσβαση, ${onoma}: η τοπική μνήμη αδειάζει`, EPILOGES, async () => {
    const allagi = kane(`if (sessionStorage.arnisi && String(u).startsWith(sessionStorage.arnisi)) throw Object.assign(new Error('Permission denied'), { code: 'PERMISSION_DENIED' });
      if (sessionStorage.arnisi && String(u).includes('/m/')) await new Promise(ok => setTimeout(ok, 1500));`);
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: monoSympiesmena(pseytikiVasi(), PROEPILOGI), query: '?xronoi=1&mnimi=1', allagi });
    const plithos = () => s.trexe(PLITHOS);
    try {
      await s.perimene(`!document.querySelector('#prov').hidden`, 'πρώτο άνοιγμα');
      assert.ok(await plithos() > 0, 'το ευρετήριο κρατήθηκε');
      if (adeia) await s.trexe(`await (await import('/mnimi_paketon.js')).svise(); return 1;`);   // άδεια αποθήκη: το ευρετήριο θα ξαναγραφτεί
      const apo = s.zitithikan.length;
      await s.trexe(`sessionStorage.arnisi = ${JSON.stringify(arnisi)}; document.querySelector('#eisodos-minima').textContent = ''; setTimeout(() => location.reload()); return 1;`);
      await s.perimene(`/Δεν έχεις πρόσβαση/.test(document.querySelector('#eisodos-minima')?.textContent)`, 'το μήνυμα της άρνησης');
      if (adeia) await s.perimene(`/πακέτο index: αποκωδικοποιήθηκε/.test(document.querySelector('#xronoi')?.textContent)`, 'ήρθε και το ευρετήριο');
      await s.perimene(`(await (async () => { ${PLITHOS} })()) === 0`, 'η αποθήκη άδειασε');
      await new Promise(ok => setTimeout(ok, 1500));
      assert.equal(await plithos(), 0, 'και μένει άδεια');
      if (adeia) assert.ok(s.zitithikan.slice(apo).some(p => p.includes('/m/')), 'το ευρετήριο ζητήθηκε από τη βάση');
    } finally { await s.kleise(); }
  });
}
