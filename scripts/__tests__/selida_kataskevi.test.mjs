// Η ΑΛΗΘΙΝΗ σελίδα «3D Κατασκευής» σε Chromium, με φανταστικό μοντέλο και ψεύτικο Firebase: τι κατεβαίνει, τι φαίνεται, κτίριο, όροφος,
// σκυρόδεμα / καλούπι, κινητό. Και η σελίδα ελέγχων, που δεν ξέρει πια από καλούπια.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import '../../public/pinakas_sxedion.js';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { DIAK, GID, HM, KAL, KYRIA, fantastikoMontelo, xorisKaloupi } from './kataskevi_fantastika.mjs';
import { GRAMMES, arxeiaDyoOrofon, arxeiaYlikonDokimis, sha as shaYlikon } from './ylika_fantastika.mjs';
import { anoixeSelida, iremia3D, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { monoSympiesmena } from './sympiesmeni_vasi.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const HTML = readFileSync(`${PUBLIC}/kataskevi.html`, 'utf8');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const lipseis = (s, ergo) => [...new Set(s.zitithikan.filter(p => p.startsWith(`/__vasi/montela/${ergo}/`)).map(p => p.split('/').at(-1)).filter(k => k !== 'xartis'))].sort();

/** Διπλό κλικ σε όροφο: μόνο αυτός. Το απλό κλικ προσθέτει ή βγάζει. */
const monoOrofos = (s, id) => s.trexe(`document.querySelector('#orofos [data-timi="${id}"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); return true;`);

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
    t.diagnostic(`METRISI κατασκευής: ${lipseis(s, 'dokimi').reduce((a, id) => a + Buffer.byteLength(vasi[`montela/dokimi/${id}`]), 0)} bytes από ${Object.values(vasi).reduce((a, x) => a + Buffer.byteLength(x), 0)} όλου του μοντέλου · ${await s.trexe('return Math.round(performance.now());')} ms`);
    assert.deepEqual(await orata(), ['ΕΡΚΕΡ', 'ΦΕΡΩΝ', KAL('T1'), KAL('T1').replace('ΚΟΛΟΝΕΣ', 'ΚΥΡΙΑ_ΞΥΛΑ')].sort());
    assert.deepEqual(await s.trexe(`return __s.v3.stoixeia('0').map(f => f.n);`), ['ΚΟΛΩΝΑ_00_0', 'ΚΟΛΩΝΑ_05_0', 'ΚΟΛΩΝΑ_50_0', 'ΚΟΛΩΝΑ_55_0', 'ΠΛΑΚΑ_0', 'ΠΛΑΚΑ_ΕΡΚΕΡ_0'], 'ούτε κούφωμα, ούτε μάρμαρο, ούτε το άλλο κτίριο');
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#skini button')].filter(b => b.getClientRects().length && !b.innerText.trim() && !b.querySelector('svg')).map(b => b.title || b.className);`), [], 'κουμπί χωρίς όνομα και χωρίς εικονίδιο');

    await pata('deixe', 'skyrodema');
    assert.deepEqual(await orata(), ['ΕΡΚΕΡ', 'ΦΕΡΩΝ']);
    await pata('deixe', 'kaloupi');
    assert.ok(!(await orata()).some(ly => ['ΦΕΡΩΝ', 'ΕΡΚΕΡ'].includes(ly)) && (await orata()).length === 2);
    assert.match(await s.trexe('return location.search;'), /deixe=kaloupi/);
    await pata('deixe', 'ola');

    // επιλογή: η κάρτα γράφει ό,τι λέει το μοντέλο
    await s.trexe(`__s.v3.epilogi.polla([{ orofos: 'kal_T1_0', id: 0 }], 'nea'); return true;`);
    assert.match(await s.trexe(`return document.getElementById('stoixeio').innerText;`), /Καλούπι κολόνας[^]*4 τεμάχια[^]*10,40/);

    // άλλο κτίριο: ο όροφος δεν ξανακατεβαίνει
    const fores = () => s.zitithikan.filter(p => p.endsWith('/montela/dokimi/0')).length;
    await pata('ktirio', 'T2');
    await etoimo('T2', '0');
    assert.ok(await s.trexe(`return __s.v3.stoixeia('0').length === 6 && __s.v3.stoixeia('0').every(f => f.n.startsWith('T2_'));`));
    assert.deepEqual([fores(), lipseis(s, 'dokimi')], [1, ['0', 'index', 'kal_T1_0', 'kal_T2_0']]);

    // όροφος χωρίς καλούπι: το λέει
    await monoOrofos(s, '1');
    await etoimo('T2', '1');
    assert.match(await s.trexe(`return document.getElementById('simeioma').innerText;`), /καλούπι/);
    assert.equal(await s.trexe('return location.search;'), '?ergo=dokimi&ktirio=T2&orofos=1');

    // κινητό, και με τον ρυθμιστή ύψους ανοιχτό: τίποτα έξω από την οθόνη
    await s.klik('#tomi');
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
    assert.deepEqual(await s.trexe(`return { platos: document.documentElement.scrollWidth, exo: [...document.querySelectorAll('.k-kartela, #ergaleia button, #ergaleia input, main > *')]
      .filter(x => x.getClientRects().length).filter(x => { const b = x.getBoundingClientRect(); return b.left < 0 || b.right > 320.5; }).map(x => x.id || x.textContent) };`), { platos: 320, exo: [] });
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('βάση με συμπιεσμένο μοντέλο: η σελίδα ανοίγει μόνο από αυτό', EPILOGES, async t => {
  const mono = monoSympiesmena(fantastikoMontelo('dokimi').vasi, 'dokimi');
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document') : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: mono, allagi, query: '?ergo=dokimi&ktirio=T1&orofos=0' });
  try {
    await s.perimene(`window.__s && __s.v3.stoixeia('0').length && __s.v3.stoixeia('kal_T1_0').length && document.getElementById('minima').hidden`, 'όροφος και καλούπι από συμπιεσμένα');
    assert.deepEqual(lipseis(s, 'dokimi'), ['k_0', 'k_index', 'k_kal_T1_0'], 'τα παλιά κλειδιά δεν ζητήθηκαν');
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('άνοιγμα: κτίριο με καλούπι, σκυρόδεμα γκρι, όλο το ύψος χωρίς τομή· η τομή με κουμπί που θυμάται', EPILOGES, async () => {
  const { idx, vasi } = fantastikoMontelo('dokimi'), allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document') : k);
  vasi['montela/dokimi/index'] = JSON.stringify(xorisKaloupi(idx, 'T1'));
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi' });
  const orofos = id => s.perimene(`window.__s && __s.v3.trexonOrofos === '${id}' && __s.v3.stoixeia('${id}').length && document.getElementById('minima').hidden`, `όροφος ${id}`);
  const tomi = () => s.trexe(`return [__s.v3.tomi.katastasi().epipeda.length, document.getElementById('tomi').getAttribute('aria-pressed')];`);
  const pata = q => s.klik(`#${q}`);
  try {
    await orofos('0');
    assert.equal(await s.trexe('return location.search;'), '?ergo=dokimi&ktirio=T2&orofos=0');
    assert.deepEqual(await tomi(), [0, 'false']);
    assert.deepEqual(await s.trexe(`return [...new Set(__s.v3.eswteriko.FL.get('0').meshes.map(o => '#' + o.userData.vasiko.color.getHexString()))];`), [globalThis.PINAKAS_SXEDION.ylika.skyr.gemisma]);
    await monoOrofos(s, '1');
    await orofos('1');
    assert.deepEqual(await tomi(), [0, 'false'], 'άλλος όροφος: πάλι χωρίς τομή');
    await pata('tomi');
    assert.deepEqual(await tomi(), [1, 'true']);
    // ο ρυθμιστής ύψους: όρια του ορόφου, συρόμενο, πεδίο, τιμή έξω από τα όρια
    const ypsos = () => s.trexe(`const y = __s.v3.tomi.katastasi().ypsos, b = __s.v3.euretirio.orofoi.find(o => o.id === __s.v3.trexonOrofos).bbox, r = x => Math.round(x * 100) / 100;
      return { orata: !document.getElementById('ypsos').hidden, oria: [r(y.stathmi + y.min), r(y.stathmi + y.max)], orofou: [r(b[1]), r(b[4])], sxetiko: r(y.sxetiko), pedia: [...document.querySelectorAll('#ypsos [type=text]')].map(x => x.value) };`);
    const arxi = await ypsos();
    assert.deepEqual([arxi.orata, arxi.oria, arxi.sxetiko, arxi.pedia], [true, arxi.orofou, 1, ['+1,00', '+4,00']]);
    await s.trexe(`const x = document.querySelector('#ypsos [type=range]'); x.value = x.max; x.dispatchEvent(new Event('input')); return true;`);
    assert.equal((await ypsos()).sxetiko, 2.6, 'ως το πάνω όριο του ορόφου');
    const grapse = timi => s.trexe(`const x = document.querySelector('#ypsos [type=text]'); x.focus(); x.value = '${timi}'; x.dispatchEvent(new Event('input')); x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return [x.getAttribute('aria-invalid'), !document.querySelector('#ypsos [role=status]').hidden];`);
    assert.deepEqual([await grapse('1,80'), (await ypsos()).pedia], [['false', false], ['+1,80', '+4,80']]);
    assert.deepEqual([await grapse('9'), (await ypsos()).sxetiko], [['true', true], 1.8], 'έξω από τα όρια: μήνυμα, η τομή μένει');
    await pata('ktirio [data-timi="T1"]');
    await orofos('1');
    assert.deepEqual(await tomi(), [1, 'true'], 'άλλο κτίριο: μένει');
    await s.cdp('Page.navigate', { url: await s.trexe('return `${location.origin}${location.pathname}?ergo=dokimi`;') });
    await orofos('0');
    assert.deepEqual(await tomi(), [1, 'true'], 'νέο άνοιγμα: τη θυμάται');
    await pata('tomi');
    assert.deepEqual([await tomi(), (await ypsos()).orata], [[0, 'false'], false]);
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('αργή φόρτωση και γρήγορα κλικ: μένει ο προηγούμενος, κερδίζει το τελευταίο, η κάμερα εστιάζει μόνο σε νέο όροφο ή κτίριο', EPILOGES, async () => {
  const { vasi } = fantastikoMontelo('dokimi');
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document')
    .replace('pigi: piges.pigi', 'pigi: async id => { await window.__argi?.[id]; return piges.pigi(id); }') : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi&ktirio=T1&orofos=0' });
  const argise = id => s.trexe(`(window.__argi ??= {})['${id}'] = new Promise(f => { (window.__dose ??= {})['${id}'] = f; }); return true;`), dose = id => s.trexe(`__dose['${id}'](); return true;`);
  const oratoi = () => s.trexe(`const FL = __s.v3.eswteriko.FL; return [...FL].filter(([, r]) => r.group.visible && r.meshes.length).map(([id]) => id).sort();`);
  const keimena = () => s.trexe(`const t = id => { const e = document.getElementById(id); return e.hidden ? '' : e.textContent; }; return [t('minima'), t('simeioma')];`);
  const telos = (ti = 'τέλος φόρτωσης') => s.perimene(`window.__s && __s.v3.eswteriko.FL.size && document.getElementById('minima').hidden`, ti);
  const kare = async () => { await s.trexe('window.__v3 = __s.v3; return true;'); await iremia3D(s); };
  /** Γωνία, και πόσο μεγάλο και κεντραρισμένο είναι το ορατό στην οθόνη (0 ως 1 ανά πλευρά). */
  const kamera = () => s.trexe(`const v = __s.v3, k = v.kamera.katastasi(), c = v.eswteriko.camera, b = v.euretirio.orofoi.find(o => o.id === v.trexonOrofos).bbox;
    c.updateMatrixWorld();
    const p = [0, 3].flatMap(x => [1, 4].flatMap(y => [2, 5].map(z => c.position.clone().set(b[x], b[y], b[z]).project(c))));
    const e = a => [Math.min(...p.map(q => q[a])), Math.max(...p.map(q => q[a]))], [x, y] = [e('x'), e('y')];
    return { gonia: k.kateythynsi, thesi: k.thesi, mesa: x[0] >= -1 && x[1] <= 1 && y[0] >= -1 && y[1] <= 1, gemizei: Math.max(x[1] - x[0], y[1] - y[0]) / 2, kentro: Math.max(Math.abs(x[0] + x[1]), Math.abs(y[0] + y[1])) / 2 };`);
  const konta = (a, b, ti) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-3, `${ti}: ${a} ≠ ${b}`));
  const estiasmeni = (k, ti) => assert.ok(k.mesa && k.gemizei > 0.5 && k.kentro < 0.3, `${ti}: ${JSON.stringify(k)}`);
  try {
    await telos();
    assert.equal(await s.trexe('return __s.v3.tomi.katastasi().epipeda.length;'), 0, 'από διεύθυνση: χωρίς τομή');
    await s.trexe(`__s.v3.kamera.apo([1, 0.6, 0.4]); return true;`);
    await kare();
    const { gonia } = await kamera();

    // άλλος όροφος, αργός: ο προηγούμενος μένει, κανένα ψευδές μήνυμα
    await argise('1');
    await monoOrofos(s, '1');
    assert.deepEqual([await oratoi(), await keimena()], [['0', 'kal_T1_0'], ['Φορτώνει: 1ος όροφος…', '']]);
    // γρήγορα πίσω και πάλι μπροστά, και άλλο κτίριο: κερδίζει το τελευταίο
    await monoOrofos(s, '0');
    await telos();
    await monoOrofos(s, '1');
    await s.klik('#ktirio [data-timi="T2"]');
    await monoOrofos(s, '0');
    await telos();
    await dose('1');
    await kare();
    assert.deepEqual([await oratoi(), (await keimena())[1], await s.trexe('return location.search;')], [['0', 'kal_T2_0'], '', '?ergo=dokimi&ktirio=T2&orofos=0'], 'ο αργός όροφος δεν σκεπάζει τον τελευταίο');
    assert.equal(await s.trexe(`return document.getElementById('palia');`), null);
    let k = await kamera();
    konta(k.gonia, gonia, 'άλλο κτίριο, ίδια γωνία'); estiasmeni(k, 'άλλο κτίριο');

    // όροφος χωρίς καλούπι: εστίαση στο κτίριο που φαίνεται, όχι σε όλο το οικόπεδο
    await monoOrofos(s, '1');
    await telos(); await kare();
    k = await kamera();
    konta(k.gonia, gonia, 'άλλος όροφος, ίδια γωνία'); estiasmeni(k, 'άλλος όροφος');
    assert.match((await keimena())[1], /καλούπι/);

    // ζουμ του χρήστη στον ίδιο όροφο: δεν πειράζεται
    await s.trexe(`__s.v3.kamera.zoomVima(1); __s.v3.kamera.zoomVima(1); return true;`);
    await kare();
    const { thesi } = await kamera();
    await s.klik('#deixe [data-timi="skyrodema"]'); await telos();
    await monoOrofos(s, '1'); await telos(); await kare();
    konta((await kamera()).thesi, thesi, 'ίδιος όροφος: η κάμερα μένει');
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('όλο το κτίριο: ένας ένας από κάτω, φαίνονται μόλις έρθουν, σκυρόδεμα / καλούπι, τομή, σύνδεσμος', EPILOGES, async () => {
  const { vasi } = fantastikoMontelo('dokimi'), kolona = GID('1', 9);
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document')
    .replace('pigi: piges.pigi', "pigi: async id => { if (id === '1') await new Promise(f => { window.__dose = f; }); return piges.pigi(id); }") : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi&ktirio=T2&orofos=ola' });
  const oratoi = () => s.trexe(`return [...__s.v3.eswteriko.FL].filter(([, r]) => r.group.visible && r.meshes.some(o => o.visible)).map(([id]) => id).sort();`);
  const keimeno = id => s.trexe(`const e = document.getElementById('${id}'); return e.hidden ? '' : e.textContent;`);
  const telos = () => s.perimene(`window.__s && __s.v3.stoixeia('1').length && document.getElementById('minima').hidden`, 'όλοι οι όροφοι');
  try {
    await s.perimene(`window.__dose && window.__s.v3.stoixeia('0').length && document.getElementById('minima').textContent === 'Φορτώνει: 2 από 2'`, 'ο πρώτος ήρθε, ο δεύτερος αργεί');
    assert.deepEqual([await oratoi(), await keimeno('simeioma')], [['0', 'kal_T2_0'], '']);
    await s.trexe('__dose(); return true;');
    await telos();
    assert.deepEqual(await oratoi(), ['0', '1', 'kal_T2_0']);
    assert.equal(await s.trexe(`return document.querySelector('#orofos [aria-pressed=true]').textContent + '|' + document.querySelector('#orofos button').dataset.timi;`), 'Όλο το κτίριο|ola');
    const sim = await keimeno('simeioma');
    assert.match(sim, /για εικόνα\. Στο εργοτάξιο καλουπώνεται ένας όροφος τη φορά\..*Χωρίς καλούπι ακόμη: 1ος όροφος\./);
    assert.equal(await s.trexe('return __s.v3.tomi.katastasi().epipeda.length;'), 0);

    await s.klik('#deixe [data-timi="kaloupi"]'); await telos();
    assert.deepEqual(await oratoi(), ['kal_T2_0']);
    await s.klik('#deixe [data-timi="skyrodema"]'); await telos();
    assert.deepEqual(await oratoi(), ['0', '1']);
    await s.klik('#deixe [data-timi="ola"]'); await telos();

    // τομή: όρια όλου του κτιρίου, ξεκινά στη μέση
    await s.klik('#tomi');
    const y = await s.trexe(`const y = __s.v3.tomi.katastasi().ypsos, l = __s.v3.euretirio.orofoi.filter(o => ['0', '1'].includes(o.id)).map(o => o.bbox); return { oria: [y.stathmi + y.min, y.stathmi + y.max], ktiriou: [Math.min(...l.map(b => b[1])), Math.max(...l.map(b => b[4]))], apolyto: y.apolyto };`);
    y.oria.forEach((v, i) => assert.ok(Math.abs(v - y.ktiriou[i]) < 1e-6, JSON.stringify(y)));
    assert.ok(Math.abs(y.apolyto - (y.oria[0] + y.oria[1]) / 2) < 0.011, JSON.stringify(y));
    // ένας όροφος: πάλι τα δικά του όρια
    await monoOrofos(s, '1'); await telos();
    assert.deepEqual([await oratoi(), await s.trexe(`return Math.round(__s.v3.tomi.katastasi().ypsos.sxetiko * 100);`)], [['1'], 100]);
    await s.klik('#tomi');

    // σύνδεσμος στοιχείου μέσα σε όλο το κτίριο
    await s.cdp('Page.navigate', { url: await s.trexe(`return location.origin + location.pathname + '?ergo=dokimi&ktirio=T2&orofos=ola&x=1#stoixeio=${kolona}';`) });
    await s.perimene('window.__dose', 'νέο άνοιγμα');
    await s.trexe('__dose(); return true;');
    await s.perimene('window.__s && __s.v3.epilogi.epilegmena().length === 1', 'το στοιχείο');
    await s.trexe('await __s.etoimo; return true;');
    assert.deepEqual(await s.trexe(`return [__s.v3.epilogi.epilegmena().map(x => __s.v3.stoixeia(x.orofos)[x.id].gid), new URLSearchParams(location.search).get('orofos')];`), [[kolona], 'ola']);
    assert.deepEqual(await s.trexe(`return __s.v3.oratoiOrofoi().sort();`), ['0', '1', 'kal_T2_0'], 'οι άλλοι όροφοι μένουν');
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('πολλοί όροφοι: κλικ που προσθέτει και βγάζει, ίδιος προβολέας και κάμερα, μόνο ό,τι λείπει, σύνδεσμος, άλλο κτίριο', EPILOGES, async () => {
  const { vasi } = fantastikoMontelo('dokimi', { tritos: true, diakosmitika: ['T1'] });
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document') : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi&ktirio=T1&orofos=0' });
  const telos = () => s.perimene(`window.__s && __s.v3.eswteriko.FL.size && document.getElementById('minima').hidden && document.getElementById('eisodos').hidden`, 'τέλος φόρτωσης');
  const orofoi = () => s.trexe(`return __s.v3.oratoiOrofoi().filter(id => /^\\d$/.test(id)).sort();`);
  const patimenoi = () => s.trexe(`return [...document.querySelectorAll('#orofos [aria-pressed=true]')].map(b => b.dataset.timi);`);
  const diefthynsi = () => s.trexe(`return new URLSearchParams(location.search).get('orofos');`);
  const thesi = async () => { await s.trexe('window.__v3 = __s.v3; return true;'); await iremia3D(s); return s.trexe('return __s.v3.kamera.katastasi().thesi;'); };
  const klik = async id => { await s.klik(`#orofos [data-timi="${id}"]`); await telos(); };
  try {
    await telos();
    await s.trexe('__s.v3.kamera.zoomVima(1); window.__prin = __s.v3; __s.v3.epilogi.polla([{ orofos: "0", id: 0 }], "nea"); return true;');
    const prin = await thesi();
    await klik('1');
    (await thesi()).forEach((v, i) => assert.ok(Math.abs(v - prin[i]) < 1e-3, 'η κάμερα μένει'));
    assert.deepEqual([await orofoi(), await patimenoi(), await diefthynsi()], [['0', '1'], ['0', '1'], '0,1']);
    assert.ok(!lipseis(s, 'dokimi').includes('2'), 'ο τρίτος δεν κατεβαίνει');
    assert.match(await s.trexe(`return document.getElementById('simeioma').textContent;`), /Πολλοί όροφοι μαζί, για εικόνα.*Χωρίς καλούπι ακόμη: 1ος όροφος\./);
    assert.deepEqual(await s.trexe(`return [__s.v3 === __prin, __s.v3.epilogi.epilegmena().length, document.getElementById('proodos').hidden];`), [true, 1, true], 'ίδιος προβολέας, η επιλογή μένει');
    // διακοσμητικά και των δύο
    assert.deepEqual(await s.trexe(`return __s.v3.oratoiOrofoi().filter(id => id.startsWith('diak')).sort();`), ['diak_sk_T1_0', 'diak_sk_T1_1']);
    await klik('2');
    assert.deepEqual([await orofoi(), await patimenoi(), await diefthynsi()], [['0', '1', '2'], ['ola', '0', '1', '2'], 'ola'], 'όλοι: ίδιο με το «Όλο το κτίριο»');
    await klik('0');
    assert.deepEqual([await orofoi(), await diefthynsi()], [['1', '2'], '1,2']);
    // άλλο κτίριο: οι ίδιοι όροφοι
    await s.klik('#ktirio [data-timi="T2"]'); await telos();
    assert.deepEqual([await orofoi(), await diefthynsi()], [['1', '2'], '1,2']);
    await s.klik('#ktirio [data-timi="T1"]'); await telos();
    const neo = await thesi();
    await klik('1'); await klik('2');
    assert.deepEqual([await orofoi(), await patimenoi()], [['2'], ['2']], 'ο τελευταίος δεν βγαίνει');
    await klik('0');
    (await thesi()).forEach((v, i) => assert.ok(Math.abs(v - neo[i]) < 1e-3, 'η κάμερα μένει'));
    assert.equal(s.zitithikan.filter(p => /\/montela\/dokimi\/[012]$/.test(p)).length, 3, 'κάθε όροφος μία φορά');
    // σύνδεσμος με πολλούς, και έναν που δεν υπάρχει
    await s.cdp('Page.navigate', { url: await s.trexe(`return location.origin + location.pathname + '?ergo=dokimi&ktirio=T1&orofos=0,2,9';`) });
    await s.perimene(`window.__s && !window.__prin`, 'νέο άνοιγμα'); await telos();
    assert.deepEqual([await orofoi(), await patimenoi(), await diefthynsi()], [['0', '2'], ['0', '2'], '0,2']);
    await s.trexe('__s.v3.kamera.zoomVima(1); return true;');
    const arxi = await thesi();
    await klik('1');
    (await thesi()).forEach((v, i) => assert.ok(Math.abs(v - arxi[i]) < 1e-3, 'και με όλους η κάμερα μένει'));
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('πρόοδος: μήνυμα από την αρχή ως το τέλος, ποτέ κενή σελίδα', EPILOGES, async () => {
  const { vasi } = fantastikoMontelo('dokimi');
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  if (/argo=1/.test(location.search)) await new Promise(f => { window.__stisimo = f; });\n  window.__s = selidaKataskevis(document')
    .replace('pigi: piges.pigi', "pigi: async id => { if (id === '0' && window.__stisimo) await new Promise(f => { window.__dose = f; }); return piges.pigi(id); }") : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi&ktirio=T1&orofos=0' });
  try {
    // ο βοηθός περιμένει ολόκληρη τη σελίδα: το αργό άνοιγμα είναι το δεύτερο
    await s.cdp('Page.navigate', { url: await s.trexe(`return location.origin + location.pathname + '?ergo=dokimi&ktirio=T1&orofos=0&argo=1';`) });
    await s.perimene('window.__stisimo', 'πριν στηθεί το 3D');
    assert.deepEqual(await s.trexe(`const e = document.getElementById('eisodos'), p = document.getElementById('eisodos-proodos'); return [e.hidden, document.getElementById('eisodos-minima').textContent, p.hidden, p.value, p.max];`),
      [false, 'Φορτώνει: στήσιμο του 3D (4 από 4)…', false, 4, 4]);
    await s.trexe('__stisimo(); return true;');
    await s.perimene(`window.__dose && document.getElementById('proodos').value === 1`, 'ήρθε το καλούπι, ο όροφος αργεί');
    assert.deepEqual(await s.trexe(`const p = document.getElementById('proodos'); return [document.getElementById('eisodos').hidden, document.getElementById('minima').textContent, p.hidden, p.max];`), [true, 'Φορτώνει: Ισόγειο…', false, 2]);
    await s.trexe('__dose(); return true;');
    await s.perimene(`document.getElementById('minima').hidden && document.getElementById('proodos').hidden`, 'τέλος');
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('στήριξη: λατάκια ή μεταλλικά, ποτέ και τα δύο· ίδια κάμερα, σύνδεσμος και προς την άλλη', EPILOGES, async () => {
  const { vasi } = fantastikoMontelo('dokimi', { metallika: ['T2'] }), xylo = GID('kal_T2_0_m', 0);
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document') : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi&ktirio=T2' });
  const telos = () => s.perimene(`window.__s && __s.v3.eswteriko.FL.size && document.getElementById('minima').hidden`, 'τέλος φόρτωσης');
  const kaloupia = () => s.trexe(`return [...__s.v3.eswteriko.FL].filter(([id, r]) => id.startsWith('kal_') && r.group.visible).map(([id]) => id);`);
  const epilogi = () => s.trexe(`const e = document.getElementById('stirixi'); return e.hidden ? null : e.querySelector('[aria-pressed=true]').textContent;`);
  const thesi = async () => { await s.trexe('window.__v3 = __s.v3; return true;'); await iremia3D(s); return s.trexe('return __s.v3.kamera.katastasi().thesi;'); };
  try {
    await telos();
    assert.deepEqual([await kaloupia(), await epilogi(), lipseis(s, 'dokimi')], [['kal_T2_0'], 'Ξύλινα λατάκια', ['0', 'index', 'kal_T2_0']]);
    await s.trexe('__s.v3.kamera.zoomVima(1); return true;');
    const prin = await thesi();
    await s.klik('#stirixi [data-timi="metallika"]'); await telos();
    assert.deepEqual([await kaloupia(), await epilogi(), await s.trexe('return location.search;')], [['kal_T2_0_m'], 'Μεταλλικά', '?ergo=dokimi&ktirio=T2&orofos=0&stirixi=metallika']);
    (await thesi()).forEach((v, i) => assert.ok(Math.abs(v - prin[i]) < 1e-3, 'η κάμερα μένει'));
    await s.klik('#orofos [data-timi="ola"]'); await telos();
    assert.deepEqual([await kaloupia(), await epilogi()], [['kal_T2_0_m'], 'Μεταλλικά']);
    // κτίριο που έχει μόνο λατάκια: τα δείχνει, το γράφει, και δεν ρωτά
    await s.klik('#ktirio [data-timi="T1"]'); await telos();
    assert.deepEqual([await kaloupia(), await epilogi()], [['kal_T1_0'], null]);
    assert.match(await s.trexe(`return document.getElementById('simeioma').textContent;`), /μόνο με: Ξύλινα λατάκια \(Ισόγειο\)/);
    // σύνδεσμος προς ξύλο που υπάρχει μόνο στα μεταλλικά
    await s.cdp('Page.navigate', { url: await s.trexe(`return location.origin + location.pathname + '?ergo=dokimi&ktirio=T2&orofos=0#stoixeio=${xylo}';`) });
    await s.perimene('window.__s && __s.v3.epilogi.epilegmena().length === 1', 'το στοιχείο');
    await s.trexe('await __s.etoimo; return true;');
    assert.deepEqual([await kaloupia(), await epilogi()], [['kal_T2_0_m'], 'Μεταλλικά']);
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('διακοσμητικά όψεων: ανοίγει με τον σκελετό του ορόφου, ο σοβάς κατεβαίνει μόνο όταν ζητηθεί', EPILOGES, async () => {
  const { vasi } = fantastikoMontelo('dokimi', { diakosmitika: ['T2'] });
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document') : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi&ktirio=T2&orofos=0' });
  const telos = o => s.perimene(`window.__s && __s.v3.stoixeia('${o}').length && document.getElementById('minima').hidden`, `όροφος ${o}`);
  const orata = () => s.trexe(`const l = []; for (const [id, r] of __s.v3.eswteriko.FL) if (id.startsWith('diak') && r.group.visible) for (const o of r.meshes) if (o.visible) l.push(id + ' ' + o.userData.ly.split('_')[1]); return l.sort();`);
  const koumpi = () => s.trexe(`const e = document.getElementById('diakosmitika'); return e.hidden ? null : e.querySelector('[aria-pressed=true]').textContent;`);
  const pata = async (q, o) => { await s.klik(q); await telos(o); };
  try {
    await telos('0');
    assert.deepEqual([await koumpi(), await orata()], ['Σκελετός', ['diak_sk_T2_0 ΑΓΚΥΡΙΑ', 'diak_sk_T2_0 ΣΚΕΛΕΤΟΣ']]);
    assert.deepEqual(lipseis(s, 'dokimi'), ['0', 'diak_sk_T2_0', 'index', 'kal_T2_0']);
    await pata('#diakosmitika [data-timi="sanida"]', '0');
    assert.deepEqual(await orata(), ['ΑΓΚΥΡΙΑ', 'ΣΚΕΛΕΤΟΣ', 'ΤΣΙΜΕΝΤΟΣΑΝΙΔΑ'].map(x => `diak_sk_T2_0 ${x}`));
    await pata('#diakosmitika [data-timi="teliki"]', '0');
    assert.deepEqual([await orata(), await s.trexe('return new URLSearchParams(location.search).get("diakosmitika");')], [['diak_T2_0 ΣΟΒΑΣ'], 'teliki']);
    await pata('#deixe [data-timi="skyrodema"]', '0');
    assert.deepEqual(await orata(), ['diak_T2_0 ΣΟΒΑΣ'], 'ανεξάρτητα από το καλούπι');
    await pata('#diakosmitika [data-timi="xoris"]', '0');
    assert.deepEqual(await orata(), []);
    await pata('#diakosmitika [data-timi="skeletos"]', '0');
    await monoOrofos(s, '1'); await telos('1');
    assert.deepEqual(await orata(), ['diak_sk_T2_1 ΑΓΚΥΡΙΑ', 'diak_sk_T2_1 ΣΚΕΛΕΤΟΣ'], 'μόνο του ορόφου');
    await pata('#orofos [data-timi="ola"]', '1');
    assert.deepEqual((await orata()).length, 4);
    await pata('#ktirio [data-timi="T1"]', '1');
    assert.deepEqual([await koumpi(), await orata()], [null, []], 'κτίριο χωρίς διακοσμητικά: ούτε κουμπιά');
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('μενού επιπέδων: ίδια κατάσταση με τα κουμπιά, μένει σε άλλο κτίριο και στήριξη, αναζήτηση, κλειστό σε κινητό', EPILOGES, async () => {
  const { vasi } = fantastikoMontelo('dokimi', { metallika: ['T1'], diakosmitika: ['T1'] });
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document') : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi&ktirio=T1&orofos=0' });
  const telos = pou => s.perimene(`window.__s && __s.v3.stoixeia('0').length && __s.v3.stoixeia('${pou}').length && document.getElementById('minima').hidden`, pou);
  const orata = () => s.trexe(`const l = []; for (const [id, r] of __s.v3.eswteriko.FL) if (r.group.visible) for (const o of r.meshes) if (o.visible) l.push(o.userData.ly); return [...new Set(l)].sort();`);
  const patimena = () => s.trexe(`return ['deixe', 'diakosmitika'].map(id => document.querySelector('#' + id + ' [aria-pressed=true]')?.dataset.timi ?? null);`);
  const grammes = () => s.trexe(`return Object.fromEntries([...document.querySelectorAll('#epipeda-lista [data-l3]')].map(b => [b.dataset.l3, b.getAttribute('aria-checked')]));`);
  const grammi = id => s.trexe(`document.querySelector('#epipeda-lista [data-l3="${id}"]').click(); return true;`);
  const omada = (id, ti = 'omada-ck') => s.trexe(`document.querySelector('#epipeda-lista [data-${ti}="${id}"]').click(); return true;`);
  const KOL = 'ΚΑΛΟΥΠΙ_ΚΟΛΟΝΕΣ', XYLA = 'ΚΑΛΟΥΠΙ_ΚΥΡΙΑ_ΞΥΛΑ', SOVAS = 'ΔΙΑΚΟΣΜΗΤΙΚΑ_ΣΟΒΑΣ';
  try {
    await telos('kal_T1_0');
    assert.deepEqual(await grammes(), { [XYLA]: 'true', [KOL]: 'true', A: 'true', ΔΙΑΚΟΣΜΗΤΙΚΑ_ΣΚΕΛΕΤΟΣ: 'true', ΔΙΑΚΟΣΜΗΤΙΚΑ_ΑΓΚΥΡΙΑ: 'true', ΔΙΑΚΟΣΜΗΤΙΚΑ_ΤΣΙΜΕΝΤΟΣΑΝΙΔΑ: 'false', [SOVAS]: 'false' });
    assert.deepEqual(await patimena(), ['ola', 'skeletos']);
    // λίστα → κουμπιά
    await grammi(XYLA);
    assert.ok(!(await orata()).includes(KYRIA('T1')) && (await orata()).includes(KAL('T1')));
    assert.deepEqual(await patimena(), [null, 'skeletos'], 'ένα είδος κλειστό: κανένα κουμπί δεν το λέει');
    await grammi(KOL);
    assert.deepEqual([await patimena(), await s.trexe('return new URLSearchParams(location.search).get("deixe");')], [['skyrodema', 'skeletos'], 'skyrodema']);
    // κουμπιά → λίστα
    await s.klik('#deixe [data-timi="kaloupi"]'); await telos('kal_T1_0');
    const g = await grammes();
    assert.deepEqual([g[XYLA], g[KOL], g.A], ['true', 'true', 'false']);
    // είδος που δεν έχει κατέβει
    assert.ok(!lipseis(s, 'dokimi').includes('diak_T1_0'));
    await grammi(SOVAS); await telos('diak_T1_0');
    assert.deepEqual([(await orata()).includes(DIAK('ΣΟΒΑΣ', 'T1')), await patimena()], [true, ['kaloupi', null]]);
    await omada('M', 'mono-omada');
    assert.ok((await orata()).every(ly => ly.startsWith('ΔΙΑΚΟΣΜΗΤΙΚΑ_')));
    // η επιλογή μένει με άλλη στήριξη και άλλο κτίριο
    await s.klik('#deixe [data-timi="ola"]'); await telos('kal_T1_0');
    await grammi(XYLA);
    await s.klik('#stirixi [data-timi="metallika"]'); await telos('kal_T1_0_m');
    assert.deepEqual([(await grammes())[XYLA], (await orata()).filter(ly => ly.startsWith('ΚΑΛΟΥΠΙ_'))], ['false', ['ΚΑΛΟΥΠΙ_ΜΕΤΑΛΛΙΚΑ_ΚΟΛΟΝΕΣ_T1']]);
    await s.klik('#ktirio [data-timi="T2"]'); await telos('kal_T2_0');
    assert.deepEqual([await grammes(), await patimena()], [{ [XYLA]: 'false', [KOL]: 'true', A: 'true' }, [null, null]]);
    assert.deepEqual((await orata()).filter(ly => ly.startsWith('ΚΑΛΟΥΠΙ_')), [KAL('T2')]);
    // αναζήτηση: μόνο η λίστα
    const prin = await orata();
    await s.trexe(`const p = document.querySelector('#epipeda [type=search]'); p.value = 'ξυλα'; p.dispatchEvent(new Event('input', { bubbles: true })); return true;`);
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#epipeda-lista [data-l3]')].filter(b => b.getClientRects().length).map(b => b.dataset.l3);`), [XYLA]);
    assert.deepEqual(await orata(), prin);
    // κινητό: κλειστό στο άνοιγμα, ανοίγει με το κουμπί
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 700, deviceScaleFactor: 1, mobile: true });
    await s.cdp('Page.reload', {});
    await telos('kal_T2_0');
    const anoixto = () => s.trexe(`return [!document.getElementById('epipeda').hidden, document.getElementById('epipeda-koumpi').getAttribute('aria-expanded'), document.documentElement.scrollWidth];`);
    assert.deepEqual(await anoixto(), [false, 'false', 360]);
    await s.klik('#epipeda-koumpi');
    assert.deepEqual(await anoixto(), [true, 'true', 360]);
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('υλικά: συνεργείο και εργασία, «λείπει» με τον λόγο, στοιχεία στο 3D· χωρίς αρχεία δεν υπάρχει κουμπί', EPILOGES, async () => {
  const { idx, vasi } = fantastikoMontelo(), arxeia = arxeiaYlikonDokimis();
  for (const [a, json] of Object.entries(arxeia)) vasi[`montela/dokimi/${a.replace('.json', '')}`] = JSON.stringify({ sha: shaYlikon(json), json });
  vasi['montela/dokimi/index'] = JSON.stringify({ ...idx, ylika: { sha256: shaYlikon(arxeia['ylika_index.json']), arxeia: 1 } });
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document') : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi&ktirio=T2' });
  const grammes = () => s.trexe(`return [...document.querySelectorAll('#ylika tbody tr')].map(r => r.dataset.grammi.split('/')[2]);`);
  const dialexe = (id, v) => s.trexe(`const e = document.getElementById('yl-${id}'); e.value = '${v}'; e.dispatchEvent(new Event('change')); return true;`);
  const minima = () => s.trexe(`return document.querySelector('#ylika .yl-minima').textContent;`);
  try {
    await s.perimene(`window.__s && __s.v3.eswteriko.FL.size && document.getElementById('minima').hidden`, 'τέλος φόρτωσης');
    assert.equal(lipseis(s, 'dokimi').some(x => x.startsWith('ylika')), false, 'κανένα αρχείο υλικών πριν ανοίξει ο πίνακας');
    const platos = () => s.trexe(`return document.getElementById('v3').getBoundingClientRect().width;`), prin = await platos();
    await s.klik('#ylika-koumpi');
    await s.perimene(`document.querySelectorAll('#ylika tbody tr').length`, 'οι γραμμές');
    assert.ok(await platos() < prin, 'το 3D δίπλα στον πίνακα, όχι από κάτω του');
    assert.deepEqual(await grammes(), ['panel', 'lataki', 'touvlo', 'kolla', 'mpeto'], 'μία στήριξη, τα λατάκια');
    await dialexe('synergeio', 'xtistis'); await dialexe('ergasia', 'toixos');
    assert.deepEqual(await grammes(), ['touvlo', 'kolla']);
    assert.match(await s.trexe(`return document.querySelector('#ylika tbody tr:nth-child(2)').textContent;`), /Δεν γράφει κατανάλωση.*λείπει/);
    assert.match(await s.trexe('return location.search;'), /ylika=xtistis/);
    // τούβλα: δεν είναι σε αυτή τη σελίδα
    await s.klik('#ylika [data-grammi*="touvlo"] button');
    await s.perimene(`document.querySelector('#ylika .yl-minima a')`, 'σύνδεσμος προς το κανονικό 3D');
    assert.match(await minima(), /δεν είναι στην «3D Κατασκευής»/);
    // καλούπια, από άλλο κτίριο και με κλειστό καλούπι: η σελίδα πάει εκεί, ο πίνακας μένει στη γραμμή
    await dialexe('synergeio', 'kaloupatzis');
    await s.klik('#deixe [data-timi="skyrodema"]');
    await s.klik('#ylika [data-grammi*="panel"] button');
    await s.perimene(`__s.v3.epilogi.epilegmena().length === 2`, 'τα δύο στοιχεία της γραμμής');
    assert.deepEqual([await minima(), await grammes(), await s.trexe(`return document.querySelector('#deixe [aria-pressed=true]').dataset.timi;`)], ['', ['panel', 'lataki'], 'ola']);
    await dialexe('orofos', 'synolo');
    await s.perimene(`document.querySelectorAll('#ylika tbody tr').length === 1`, 'το σύνολο κτιρίου');
    // όροφος χωρίς υλικά
    await monoOrofos(s, '1');
    await s.perimene(`/Δεν έχουν μετρηθεί/.test(document.getElementById('ylika').textContent)`, 'το λέει');
    await s.klik('#ylika-koumpi');
    assert.deepEqual([await s.trexe(`return document.getElementById('ylika').hidden;`), /ylika/.test(await s.trexe('return location.search;'))], [true, false]);
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
  const x = await anoixeSelida({ publicRiza: PUBLIC, vasi: fantastikoMontelo().vasi, allagi, query: '?ergo=dokimi&ylika=xtistis' });
  try {
    await x.perimene(`window.__s && document.getElementById('minima').hidden`, 'η σελίδα');
    assert.deepEqual(await x.trexe(`return ['ylika-koumpi', 'ylika'].map(i => document.getElementById(i).hidden);`), [true, true]);
  } finally { await x.kleise(); }
});

test('υλικά με πολλούς ορόφους: άθροισμα όσων φαίνονται, ο τίτλος λέει ποιοι, και ποιος δεν έχει', EPILOGES, async () => {
  const { idx, vasi } = fantastikoMontelo('dokimi', { tritos: true }), arxeia = arxeiaDyoOrofon();
  for (const [a, json] of Object.entries(arxeia)) vasi[`montela/dokimi/${a.replace('.json', '')}`] = JSON.stringify({ sha: shaYlikon(json), json });
  vasi['montela/dokimi/index'] = JSON.stringify({ ...idx, ylika: { sha256: shaYlikon(arxeia['ylika_index.json']), arxeia: 2 } });
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document') : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi&ktirio=T2&orofos=0,1&ylika=' });
  const titlos = t => s.perimene(`document.querySelector('#ylika h2')?.textContent === '${t}' && document.querySelector('#ylika tbody tr')`, t);
  const kelia = y => s.trexe(`return [...document.querySelectorAll('#ylika [data-grammi*="/${y}/"] td')].slice(1, 3).map(e => e.textContent);`);
  const minima = () => s.trexe(`return document.querySelector('#ylika .yl-minima').textContent;`);
  try {
    await titlos('Υλικά: Ισόγειο, 1ος');
    assert.deepEqual(await kelia('touvlo'), ['2.000 τεμ.', '2.101 τεμ., σε παλέτες, με φύρα 5%']);
    assert.deepEqual(await kelia('kolla'), ['λείπειΜετρημένα: 40 kg (1ος)', 'λείπειΛείπει: Ισόγειο. Οι υπόλοιποι: 2 σακιά, 25 kg.']);
    assert.equal(await minima(), '');
    await s.klik('#orofos [data-timi="2"]');
    await s.perimene(`/Δεν έχουν μετρηθεί υλικά: 2ος/.test(document.querySelector('#ylika .yl-minima').textContent)`, 'ο όροφος χωρίς υλικά');
    await titlos('Υλικά: Ισόγειο, 1ος');
    await s.perimene(`document.getElementById('minima').hidden`, 'τέλος φόρτωσης');
    await s.klik('#ylika [data-grammi*="/panel/"] button');
    await s.perimene(`__s.v3.epilogi.epilegmena().length === 2`, 'τα στοιχεία της αθροισμένης γραμμής');
    await monoOrofos(s, '1');
    await titlos('Υλικά: 1ος');
    assert.deepEqual([(await kelia('touvlo'))[0], await minima()], ['533 τεμ.', '']);
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('υλικά: το κουμπί μένει οριζόντιο, και ο μακρύς λόγος φαίνεται μόνο στο «Πώς μετρήθηκε»', EPILOGES, async () => {
  const logos = 'Από πρόχειρο υπολογισμό δοκιμής, που περιμένει τη μελέτη. '.repeat(8).trim(), paraggelia = { posotita: 1541, monada: 'τεμ.', syskevasia: 'σε παλέτες των διακοσίων πενήντα τεμαχίων', fyra_pct: 5 };
  const { idx, vasi } = fantastikoMontelo(), arxeia = arxeiaYlikonDokimis(GRAMMES.map(g => (g.yliko === 'panel' ? { ...g, onoma: 'Πάνελ δοκιμής με μακρύ όνομα και διάσταση', katastasi: 'endeiktiki', logos, paraggelia } : g)));
  for (const [a, json] of Object.entries(arxeia)) vasi[`montela/dokimi/${a.replace('.json', '')}`] = JSON.stringify({ sha: shaYlikon(json), json });
  vasi['montela/dokimi/index'] = JSON.stringify({ ...idx, ylika: { sha256: shaYlikon(arxeia['ylika_index.json']), arxeia: 1 } });
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k), query: '?ergo=dokimi&ktirio=T2&orofos=0&ylika=' });
  const metra = () => s.trexe(`const tr = document.querySelector('#ylika [data-grammi*="/panel/"]'), b = tr.querySelector('button').getBoundingClientRect(), y = document.getElementById('ylika'), l = [...tr.querySelectorAll('details p')].find(p => p.textContent.includes('πρόχειρο'));
    return { platos: b.width, ypsos: b.height, mesa: y.scrollWidth <= y.clientWidth, leksi: tr.querySelector('small').textContent, logos: l.checkVisibility(), grammi: tr.getBoundingClientRect().height };`);
  try {
    await s.perimene(`document.querySelector('#ylika [data-grammi*="/panel/"]')`, 'η γραμμή');
    const m = await metra();
    assert.ok(m.platos > m.ypsos, `οριζόντιο κουμπί: ${m.platos} x ${m.ypsos}`);
    assert.deepEqual([m.mesa, m.leksi, m.logos], [true, 'Ξαναχρησιμοποιείται · Ενδεικτικό', false]);
    await s.klik('#ylika [data-grammi*="/panel/"] summary');
    const a = await metra();
    assert.deepEqual([a.logos, a.platos > a.ypsos, a.mesa], [true, true, true]);
    assert.ok(a.grammi > m.grammi, 'ο λόγος έπιανε τον χώρο');
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('σύνδεσμος προς στοιχείο: ένα αρχείο ορόφου όταν λέει πού είναι, αλλιώς το ψάχνει και σε άλλο κτίριο και όροφο', EPILOGES, async () => {
  const { vasi } = fantastikoMontelo('dokimi'), allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document') : k);
  const kolona = GID('1', 9), xylo = GID('kal_T1_0', 0), kamia = GID('x', 0);   // κολόνα του T2 στον 1ο, ξύλο του T1 στο ισόγειο, στοιχείο που δεν υπάρχει
  for (const [query, gid, perimeno, arxeia] of [
    ['?ergo=dokimi&ktirio=T2&orofos=1', kolona, ['T2', '1', [kolona]], ['1', 'index']],
    ['?ergo=dokimi', kolona, ['T2', '1', [kolona]], ['0', '1', 'index', 'kal_T1_0', 'kal_T2_0']],
    ['?ergo=dokimi&ktirio=T1&orofos=0', xylo, ['T1', '0', [xylo]], ['0', 'index', 'kal_T1_0']],
    ['?ergo=dokimi', kamia, ['T1', '0', []], ['0', '1', 'index', 'kal_T1_0', 'kal_T2_0']],
  ]) {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: `${query}#stoixeio=${gid}` });
    try {
      await s.perimene(perimeno[2].length ? 'window.__s && __s.v3.epilogi.epilegmena().length === 1' : `/Δεν υπάρχει ακόμη στο 3D/.test(document.getElementById('skini').innerText)`, `${query}: το στοιχείο`);
      await s.trexe('await __s.etoimo; return true;');
      assert.deepEqual(await s.trexe(`return [new URLSearchParams(location.search).get('ktirio'), __s.v3.trexonOrofos, __s.v3.epilogi.epilegmena().map(x => __s.v3.stoixeia(x.orofos)[x.id].gid)];`), perimeno, query);
      assert.deepEqual(lipseis(s, 'dokimi'), arxeia, query);
      assert.deepEqual(s.konsola, [], query);
    } finally { await s.kleise(); }
  }
});

test('σελίδα ελέγχων: τα καλούπια δεν υπάρχουν ούτε στη λίστα ούτε στις λήψεις', EPILOGES, async t => {
  const vasi = pseytikiVasi(), kl = `montela/${PROEPILOGI}`, ix = JSON.parse(vasi[`${kl}/index`]), { idx, vasi: f } = fantastikoMontelo('x');
  for (const id of ['kal_T1_0', 'hm']) { vasi[`${kl}/${id}`] = f[`montela/x/${id}`]; ix.orofoi.push(idx.orofoi.find(o => o.id === id)); }
  const synoda = idx.synoda.filter(s => ['kal_T1_0', 'hm'].includes(s.paketo)).map(s => ({ ...s, me: ['1', '2'] }));
  ix.synoda = synoda; ix.materials.push(...idx.materials.filter(m => synoda.some(s => s.epipeda.includes(m.layer))));
  vasi[`${kl}/index`] = JSON.stringify(ix);
  // «πριν»: ο ίδιος κώδικας με τα καλούπια και στις δύο σελίδες του πίνακα
  for (const prin of [true, false]) {
    const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;")
      : prin && p === '/v3/selides_3d.js' ? k.replace('K: Object.freeze([KATASKEVI])', 'K: Object.freeze([TELEIOMENO, KATASKEVI])') : k);
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d', allagi });
    try {
      await s.perimene(`window.__v3 && __v3.stoixeia('2')?.length > 1 && document.querySelector('#v3layers [data-l3="${HM}"]')${prin ? " && __v3.stoixeia('kal_T1_0').length" : ''}`);
      const ms = await s.trexe('return Math.round(performance.now());'), l = lipseis(s, PROEPILOGI);
      t.diagnostic(`METRISI ελέγχων, ${prin ? 'πριν' : 'μετά'}: ${l.join(' ')} · ${l.reduce((a, id) => a + Buffer.byteLength(vasi[`${kl}/${id}`] ?? ''), 0)} bytes · ${ms} ms`);
      assert.equal(await s.trexe(`return document.querySelectorAll('#v3layers [data-l3^="ΚΑΛΟΥΠΙ_"]').length;`), prin ? 2 : 0);
      assert.equal(l.includes('kal_T1_0'), prin);
    } finally { await s.kleise(); }
  }
});
