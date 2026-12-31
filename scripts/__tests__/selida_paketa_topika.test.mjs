// ADR-0042, στην αληθινή σελίδα σε Chromium: με ?mnimi=1 το δεύτερο άνοιγμα παίρνει τα κομμάτια του μοντέλου από τον browser και όχι από τη βάση, και η
// αποσύνδεση αδειάζει την αποθήκη. Χωρίς την παράμετρο δεν γράφεται τίποτα στον δίσκο.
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
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const ANOIXTO = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length && /πρώτο καρέ με κτίριο/.test(document.querySelector('#xronoi')?.textContent)`;
const PLITHOS = `const d = await new Promise((ok, oxi) => { const r = indexedDB.open('pagonis-montelo-3d', 1); r.onsuccess = () => ok(r.result); r.onerror = () => oxi(r.error); });
  const n = await new Promise(ok => { const r = d.transaction('kommatia').objectStore('kommatia').count(); r.onsuccess = () => ok(r.result); }); d.close(); return n;`;

test('?mnimi=1, δεύτερο άνοιγμα: κανένα κομμάτι από τη βάση, ίδιο κτίριο', EPILOGES, async t => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: monoSympiesmena(pseytikiVasi(), PROEPILOGI), query: '?provoli=3d&xronoi=1&mnimi=1', allagi });
  const kommatia = apo => s.zitithikan.slice(apo).filter(p => p.startsWith(`/__vasi/montela/${PROEPILOGI}/m/`));
  const ktirio = () => s.trexe(`return [...__v3.eswteriko.FL.values()].map(r => [r.id, r.feats.length, r.meshes.reduce((n, o) => n + (o.geometry.index?.count || 0), 0)]).sort();`);
  try {
    await s.perimene(ANOIXTO, 'πρώτο άνοιγμα');
    const proto = kommatia(0), a = await ktirio();
    assert.ok(proto.length >= 2, `ευρετήριο και όροφοι από τη βάση: ${proto}`);
    await s.perimene(`(await (async () => { ${PLITHOS} })()) >= ${proto.length}`, 'κρατήθηκαν στον browser');
    const apo = s.zitithikan.length;
    await s.trexe(`window.__v3 = null; document.querySelector('#xronoi').textContent = ''; setTimeout(() => location.reload()); return 1;`);
    await s.perimene(ANOIXTO, 'δεύτερο άνοιγμα');
    t.diagnostic(await s.trexe(`return document.querySelector('#xronoi').textContent;`));
    assert.deepEqual(kommatia(apo), [], 'κανένα κομμάτι δεν ξανακατέβηκε');
    assert.ok(s.zitithikan.slice(apo).includes(`/__vasi/montela/${PROEPILOGI}/xartis`), 'ο χάρτης έρχεται πάντα από τη βάση');
    assert.deepEqual(await ktirio(), a);
    assert.match(await s.trexe(`return document.querySelector('#xronoi').textContent;`), /στάδιο πακέτο index: από τον browser/);
    // αποσύνδεση: η σελίδα καλεί αυτό όταν δεν υπάρχει χρήστης
    assert.equal(await s.trexe(`await (await import('/mnimi_paketon.js')).svise(); ${PLITHOS}`), 0);
    assert.deepEqual(s.konsola.filter(x => !/GPU stall|GL Driver|GPU-process/i.test(x)), []);
  } finally { await s.kleise(); }
});

test('χωρίς την παράμετρο: τίποτα στον δίσκο, και το μοντέλο ξανακατεβαίνει', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: monoSympiesmena(pseytikiVasi(), PROEPILOGI), query: '?provoli=3d&xronoi=1', allagi });
  try {
    await s.perimene(ANOIXTO, 'το 3D άνοιξε');
    assert.deepEqual(await s.trexe(`return (await indexedDB.databases()).map(b => b.name).filter(n => n.startsWith('pagonis-montelo'));`), []);
    assert.deepEqual(s.zitithikan.filter(p => /mnimi_paketon|paketa_mnimi/.test(p)), [], 'ούτε ο κώδικάς της δεν φορτώνει');
  } finally { await s.kleise(); }
});
