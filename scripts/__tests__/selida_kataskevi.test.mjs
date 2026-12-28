// Η ΑΛΗΘΙΝΗ σελίδα «3D Κατασκευής» σε Chromium, με φανταστικό μοντέλο και ψεύτικο Firebase: τι κατεβαίνει, τι φαίνεται, κτίριο, όροφος,
// σκυρόδεμα / καλούπι, κινητό. Και η σελίδα ελέγχων, που δεν ξέρει πια από καλούπια.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { HM, KAL, fantastikoMontelo } from './kataskevi_fantastika.mjs';
import { anoixeSelida, iremia3D, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const HTML = readFileSync(`${PUBLIC}/kataskevi.html`, 'utf8');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const lipseis = (s, ergo) => [...new Set(s.zitithikan.filter(p => p.startsWith(`/__vasi/montela/${ergo}/`)).map(p => p.split('/').at(-1)))].sort();

test('σελίδα κατασκευής: ένας όροφος, μόνο φέρων και καλούπι του κτιρίου, κανένα άλλο αρχείο', EPILOGES, async t => {
  const { vasi } = fantastikoMontelo('dokimi');
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document') : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi' });
  const etoimo = async (ktirio, orofos) => {
    await s.perimene(`window.__s && __s.v3.trexonOrofos === '${orofos}' && __s.v3.stoixeia('${orofos}').length && document.getElementById('minima').hidden
      && document.querySelector('#ktirio [aria-pressed=true]').dataset.timi === '${ktirio}'`, `${ktirio}, όροφος ${orofos}`);
    await s.trexe('window.__v3 = __s.v3; return true;');
    await iremia3D(s);
  };
  const orata = () => s.trexe(`const v = __s.v3, l = [];
    for (const [id, r] of v.eswteriko.FL) if (r.group.visible) for (const o of r.meshes) if (o.visible) l.push(o.userData.ly);
    return [...new Set(l)].sort();`);
  const pata = (id, timi) => s.klik(`#${id} [data-timi="${timi}"]`);
  try {
    await etoimo('T1', '0');
    assert.equal(await s.trexe(`return document.querySelector('.k-kartela[aria-current=page]').dataset.selida;`), 'kataskevi');
    assert.deepEqual(lipseis(s, 'dokimi'), ['0', 'index', 'kal_T1_0'], 'μόνο ο όροφος και το καλούπι του');
    assert.deepEqual(await orata(), ['ΦΕΡΩΝ', KAL('T1'), KAL('T1').replace('ΚΟΛΟΝΕΣ', 'ΚΥΡΙΑ_ΞΥΛΑ')].sort());
    assert.deepEqual(await s.trexe(`return __s.v3.stoixeia('0').map(f => f.n);`), ['ΚΟΛΩΝΑ_00_0', 'ΚΟΛΩΝΑ_05_0', 'ΚΟΛΩΝΑ_50_0', 'ΚΟΛΩΝΑ_55_0', 'ΠΛΑΚΑ_0'], 'ούτε κούφωμα, ούτε μάρμαρο, ούτε το άλλο κτίριο');
    t.diagnostic(`EIKONA ${(await s.cdp('Page.captureScreenshot', { format: 'webp', quality: 45 })).data}`);

    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#skini button')].filter(b => b.getClientRects().length && !b.innerText.trim() && !b.querySelector('svg')).map(b => b.title || b.className);`), [], 'κουμπί χωρίς όνομα και χωρίς εικονίδιο');

    await pata('deixe', 'skyrodema');
    assert.deepEqual(await orata(), ['ΦΕΡΩΝ']);
    await pata('deixe', 'kaloupi');
    assert.ok(!(await orata()).includes('ΦΕΡΩΝ') && (await orata()).length === 2);
    assert.match(await s.trexe('return location.search;'), /deixe=kaloupi/);
    await pata('deixe', 'ola');

    // επιλογή: η κάρτα γράφει ό,τι λέει το μοντέλο
    await s.trexe(`__s.v3.epilogi.polla([{ orofos: 'kal_T1_0', id: 0 }], 'nea'); return true;`);
    assert.match(await s.trexe(`return document.getElementById('stoixeio').innerText;`), /Καλούπι κολόνας[^]*4 τεμάχια[^]*10,40/);

    // άλλο κτίριο: ο όροφος δεν ξανακατεβαίνει
    const fores = () => s.zitithikan.filter(p => p.endsWith('/montela/dokimi/0')).length;
    await pata('ktirio', 'T2');
    await etoimo('T2', '0');
    assert.ok(await s.trexe(`return __s.v3.stoixeia('0').length === 5 && __s.v3.stoixeia('0').every(f => f.n.startsWith('T2_'));`));
    assert.deepEqual([fores(), lipseis(s, 'dokimi')], [1, ['0', 'index', 'kal_T1_0', 'kal_T2_0']]);

    // όροφος χωρίς καλούπι: το λέει
    await pata('orofos', '1');
    await etoimo('T2', '1');
    assert.match(await s.trexe(`return document.getElementById('simeioma').innerText;`), /καλούπι/);
    assert.equal(await s.trexe('return location.search;'), '?ergo=dokimi&ktirio=T2&orofos=1');

    // κινητό: τίποτα έξω από την οθόνη
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
    assert.deepEqual(await s.trexe(`return { platos: document.documentElement.scrollWidth, exo: [...document.querySelectorAll('.k-kartela, #ergaleia button, main > *')]
      .filter(x => x.getClientRects().length).filter(x => { const b = x.getBoundingClientRect(); return b.left < 0 || b.right > 320.5; }).map(x => x.id || x.textContent) };`), { platos: 320, exo: [] });
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('σελίδα ελέγχων: τα καλούπια δεν υπάρχουν ούτε στη λίστα ούτε στις λήψεις', EPILOGES, async () => {
  const vasi = pseytikiVasi(), kl = `montela/${PROEPILOGI}`, ix = JSON.parse(vasi[`${kl}/index`]), { idx, vasi: f } = fantastikoMontelo('x');
  for (const id of ['kal_T1_0', 'hm']) { vasi[`${kl}/${id}`] = f[`montela/x/${id}`]; ix.orofoi.push(idx.orofoi.find(o => o.id === id)); }
  const synoda = idx.synoda.filter(s => ['kal_T1_0', 'hm'].includes(s.paketo)).map(s => ({ ...s, me: ['1', '2'] }));
  ix.synoda = synoda; ix.materials.push(...idx.materials.filter(m => synoda.some(s => s.epipeda.includes(m.layer))));
  vasi[`${kl}/index`] = JSON.stringify(ix);
  const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('2')?.length > 1 && document.querySelector('#v3layers [data-l3="${HM}"]')`);
    assert.equal(await s.trexe(`return document.querySelectorAll('#v3layers [data-l3^="ΚΑΛΟΥΠΙ_"]').length;`), 0);
    assert.ok(!lipseis(s, PROEPILOGI).includes('kal_T1_0'));
  } finally { await s.kleise(); }
});
