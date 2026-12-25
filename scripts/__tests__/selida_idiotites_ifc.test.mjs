// ΣΥΓ-Δ (#377) · ΣΥΓ-03 (#378) · ΣΥΓ-05 (#364) · ΣΥΓ-01 (#361), στην αληθινή σελίδα σε Chromium: τα δεδομένα 3D από το IFC
// (/dedomena3d/<έργο>) στη σελίδα. Πίνακας Pset / Qto του επιλεγμένου στοιχείου (Autodesk Viewer Properties), εύρεση κατά
// ιδιότητα που επιλέγει στο 3D και στο δέντρο (Navisworks Find Items), «δεν υπάρχουν ιδιότητες IFC» χωρίς δεδομένα,
// ετικέτες κανάβου από το index, κουμπί «Μέτρηση» στο 3D, μενού «Χρωματισμός» με υπόμνημα (ΣΥΓ-02, #381).
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium, anoixeDentro } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { PROEPILOGI } from '../../public/proepilogi.js';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const MINYMA = 'δεν υπάρχουν ιδιότητες IFC';

/** Επιλογή ενός στοιχείου όπως από το 3D (ίδιο γεγονός με το κλικ): η κάρτα του #info ξαναγράφεται. */
const epilexe = (s, orofos, id) => s.trexe(`__v3.epilogi.polla([{ orofos: '${orofos}', id: ${id} }], 'nea'); return true;`);
const omades = s => s.trexe(`return [...document.querySelectorAll('#info .k5-ifc details > summary')].map(e => e.textContent);`);
const grammes = s => s.trexe(`return [...document.querySelectorAll('#info .k5-ifc dt')].map(dt => dt.textContent + '=' + dt.nextElementSibling.textContent);`);
/** Άνοιγμα της φόρμας εύρεσης και αναζήτηση: ιδιότητα · τελεστής · τιμή → το μήνυμα της φόρμας. */
async function vres(s, idiotita, telestis, timi = '') {
  await s.trexe(`const b = document.querySelector('#k5anaz'); if (!b.open) b.open = true; return true;`);
  await s.perimene(`document.querySelector('#k5anaz-id').options.length > 1 || document.querySelector('#k5anaz-id').disabled`);
  await s.trexe(`const id = document.querySelector('#k5anaz-id'), t = document.querySelector('#k5anaz-tel'), v = document.querySelector('#k5anaz-timi');
    id.value = ${JSON.stringify(idiotita)}; t.value = ${JSON.stringify(telestis)}; t.dispatchEvent(new Event('change')); v.value = ${JSON.stringify(timi)};
    const vr = document.querySelector('#k5anaz-vres'); if (!vr.disabled) { document.querySelector('#k5anaz-msg').textContent = ''; vr.click(); } return true;`);
  await s.perimene(`/στοιχ|Κανένα|Διάλεξε|Σφάλμα|ιδιότητες IFC/.test(document.querySelector('#k5anaz-msg').textContent)`);
  return s.trexe(`return document.querySelector('#k5anaz-msg').textContent;`);
}

test('ιδιότητες IFC: πίνακας Pset / Qto · εύρεση κατά ιδιότητα (3D + δέντρο) · κάναβος · Μέτρηση', EPILOGES, async () => {
  // #400: ονόματα ορόφων αλφαβητικά ανάποδα από τη στάθμη (ο 1 λέγεται «Β», ο 2 «Α»)
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true, dedomena3d: true, onomaOrofou: f => (f === 1 ? 'Όροφος Β' : 'Όροφος Α') }), query: '?provoli=3d', allagi });
  const epilegmena = () => s.trexe(`return __v3.epilogi.epilegmena().map(k => __v3.stoixeia(k.orofos)[k.id].n).sort().join();`);
  try {
    await s.perimene(FORTOSE);

    // κάναβος (#364): οι άξονες του index (Α, Β, 1) γίνονται ετικέτες πάνω στο 3D, χωρίς τίποτα χειροποίητο
    await s.perimene(`document.querySelectorAll('.v3-kanavos-eti[data-eidos=kanavos]').length > 0`);
    const etiketes = await s.trexe(`return [...document.querySelectorAll('.v3-kanavos-eti[data-eidos=kanavos]')].map(e => e.textContent).sort();`);
    // ένας κοινός φορτωτής (fortotis ELEGXOI3D.d3) για βορρά, κάναβο και ιδιότητες: το index ζητείται από τη βάση ΜΙΑ φορά
    assert.equal(await s.trexe(`return performance.getEntriesByType('resource').filter(r => decodeURIComponent(r.name).includes('dedomena3d/${PROEPILOGI}/index')).length;`), 1);
    assert.ok(etiketes.length && etiketes.every(e => ['1', 'Α', 'Β'].includes(e)), `ετικέτες κανάβου: ${etiketes}`);
    // οι 4 άξονες (και ο χωρίς AxisTag) ως διακεκομμένες γραμμές στη σκηνή· ετικέτες ορόφων με όνομα από το ευρετήριο των GLB (το ΣΥΓ-Δ δεν έχει bbox)
    await s.perimene(`__v3.kanavos.grammes() === 4`);
    await s.perimene(`document.querySelectorAll('.v3-kanavos-eti[data-eidos=orofos]').length > 0`);
    assert.ok((await s.trexe(`return [...document.querySelectorAll('.v3-kanavos-eti[data-eidos=orofos]')].map(e => e.textContent);`)).every(t => ['Όροφος Α', 'Όροφος Β'].includes(t)));   // το όνομα του ευρετηρίου των GLB (#400), όχι το id

    // κουμπί «Κάναβος» (koumpia_viewer.json) και πλήκτρο G: ΜΙΑ εντολή, aria-pressed, «?kanavos=0» στο URL, όλα κλειστά / ανοιχτά
    const kk = () => s.trexe(`const b = document.querySelector('#v3kanavos'); return { orato: !!b && !b.hidden && b.offsetWidth > 0, pressed: b?.getAttribute('aria-pressed'), keys: b?.getAttribute('aria-keyshortcuts'), url: new URLSearchParams(location.search).get('kanavos'), grammes: __v3.kanavos.grammes(), etiketes: document.querySelectorAll('.v3-kanavos-eti').length > 0 };`);
    assert.deepEqual(await kk(), { orato: true, pressed: 'true', keys: 'G', url: null, grammes: 4, etiketes: true });
    await s.trexe(`document.querySelector('#v3kanavos').click(); return true;`);
    await s.perimene(`document.querySelectorAll('.v3-kanavos-eti').length === 0`);
    assert.deepEqual(await kk(), { orato: true, pressed: 'false', keys: 'G', url: '0', grammes: 0, etiketes: false });
    await s.trexe(`document.querySelector('#v3').focus(); return true;`);
    for (const type of ['rawKeyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'g', code: 'KeyG', windowsVirtualKeyCode: 71 });
    await s.perimene(`__v3.kanavos.grammes() === 4 && document.querySelectorAll('.v3-kanavos-eti').length > 0`);
    assert.deepEqual(await kk(), { orato: true, pressed: 'true', keys: 'G', url: null, grammes: 4, etiketes: true }, 'G: ξανά ανοιχτό, χωρίς παράμετρο στο URL');

    // πίνακας ιδιοτήτων: ο τοίχος του 1ου ορόφου (id 1) → Βασικά, Pset_WallCommon, Qto_WallBaseQuantities, με τιμές από το IFC
    await epilexe(s, 1, 1);
    await s.perimene(`document.querySelectorAll('#info .k5-ifc details').length === 3`);
    // ΙΔΙΟΤ-ΟΝΟΜΑΤΑ-01 (#400): ελληνικά ονόματα ομάδων / ιδιοτήτων, το όνομα του IFC στο tooltip
    assert.deepEqual(await omades(s), ['Βασικά (3)', 'Τοίχοι · Pset_WallCommon (2)', 'Τοίχοι · Qto_WallBaseQuantities (2)']);
    const g = await grammes(s);
    for (const x of ['Κλάση IFC=Τοίχος', 'Εξωτερικό=Ναι', 'Πυραντίσταση=REI 90', 'Καθαρή πλευρική επιφάνεια (m²)=29,4']) assert.ok(g.includes(x), `γραμμή ${x} στο ${g}`);
    assert.equal(await s.trexe(`return [...document.querySelectorAll('#info .k5-ifc dt')].find(e => e.textContent === 'Πυραντίσταση').title;`), 'Pset_WallCommon · FireRating');
    assert.equal(await s.trexe(`return [...document.querySelectorAll('#info .k5-ifc summary')][1].title;`), 'Pset_WallCommon');
    // «Τεχνικά πεδία»: η κάρτα ξαναζωγραφίζεται στη θέση της (μία ενότητα) και δείχνει και τα τεχνικά πεδία· ξανά κλικ → όπως πριν
    const tex = () => s.trexe(`document.querySelector('#k5anaz-tex input').click(); return true;`);
    await tex();
    assert.equal(await s.trexe(`return document.querySelectorAll('#info .k5-ifc').length;`), 1, 'μία ενότητα «Ιδιότητες IFC»');
    const gt = await grammes(s);
    assert.ok(gt.length >= g.length && g.every(x => gt.includes(x)), `τεχνικά: προσθέτει γραμμές, δεν κρύβει: ${gt}`);
    await tex();
    assert.deepEqual(await grammes(s), g);
    // η κάρτα του GLB: «Κλάση» ελληνικά (βασική ιδιότητα, πριν το «Υλικό»), η κλάση IFC στο tooltip
    assert.deepEqual(await s.trexe(`const dt = [...document.querySelectorAll('#info dt')].find(e => !e.closest('.k5-ifc') && e.textContent === 'Κλάση');
      return dt ? [dt.nextElementSibling.textContent, dt.nextElementSibling.title, dt.nextElementSibling.nextElementSibling.textContent] : null;`), ['Τοίχος', 'IfcWall', 'Υλικό']);
    assert.equal(await s.trexe(`return document.querySelectorAll('#info .k5-ifc details[open]').length;`), 1, 'μόνο η πρώτη ομάδα ανοιχτή');
    // άλλη επιλογή: ο πίνακας αλλάζει (κολώνα), όχι διπλός
    await epilexe(s, 1, 0);
    await s.perimene(`[...document.querySelectorAll('#info .k5-ifc summary')].some(e => e.textContent.includes('Pset_ColumnCommon'))`);
    assert.equal(await s.trexe(`return document.querySelectorAll('#info .k5-ifc').length;`), 1);
    // το φίλτρο του πάνελ πιάνει και τις ιδιότητες IFC
    await s.trexe(`const p = document.querySelector('#k5psaxe'); p.value = 'Φέρων'; p.dispatchEvent(new Event('input')); return true;`);
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#info .k5-ifc dt')].filter(e => !e.hidden).map(e => e.textContent);`), ['Φέρων']);
    await s.trexe(`const p = document.querySelector('#k5psaxe'); p.value = ''; p.dispatchEvent(new Event('input')); return true;`);

    // εύρεση: «Pset_WallCommon.IsExternal υπάρχει» → οι 2 τοίχοι (το τζάμι έχει IsExternal σε άλλο Pset, το Pset_WindowCommon)
    await anoixeDentro(s);
    const m = await vres(s, 'Pset_WallCommon.IsExternal', 'yparxei');
    assert.match(m, /^2 στοιχεία/);
    assert.equal(await epilegmena(), 'ΤΟΙΧΟΣ_1_2,ΤΟΙΧΟΣ_2_2', 'επιλογή στο 3D');
    assert.equal(await s.trexe(`return document.querySelector('#k5anaz-timi').disabled;`), true, '«υπάρχει» χωρίς τιμή');
    await s.perimene(`document.querySelectorAll('.v3-dentro-lista [data-k][aria-selected=true]').length > 0`);
    const dentro = await s.trexe(`return [...document.querySelectorAll('.v3-dentro-lista [data-k][aria-selected=true]')].map(e => e.dataset.k);`);
    assert.ok(dentro.every(k => ['1#1', '2#1'].includes(k)), `σήμανση στο δέντρο: ${dentro}`);
    // με τιμή: κείμενο που περιέχει «REI» → πάλι οι 2 τοίχοι · κάτι που δεν ταιριάζει → κανένα, η επιλογή δεν αλλάζει
    assert.match(await vres(s, 'Pset_WallCommon.FireRating', 'periexei', 'REI'), /^2 στοιχεία/);
    assert.match(await vres(s, 'Pset_WallCommon.FireRating', 'isa', 'EI 30'), /^Κανένα/);
    // #400: η λίστα ανά κατηγορία (optgroup), ελληνικά, το IFC στο tooltip· «Τεχνικά πεδία» ξαναφτιάχνει λίστα και κάρτα
    const lista = () => s.trexe(`return [...document.querySelectorAll('#k5anaz-id optgroup')].map(g => g.label + ': ' + [...g.children].map(o => o.textContent).join(' ; '));`);
    const l1 = await lista();
    assert.ok(l1.includes('Τοίχοι: Εξωτερικό (2) ; Καθαρή πλευρική επιφάνεια (m²) (2) ; Πλάτος (m) (2) ; Πυραντίσταση (2)'), l1.join(' | '));
    assert.equal(await s.trexe(`return document.querySelector('#k5anaz-id option[value="Pset_WallCommon.FireRating"]').title;`), 'Pset_WallCommon · FireRating');
    assert.equal(await s.trexe(`return document.querySelector('#k5anaz-id').value;`), 'Pset_WallCommon.FireRating', 'η επιλογή μένει');
    assert.equal(await s.trexe(`const t = document.querySelector('#k5anaz-tex'); if (t.hidden) return 'κρυφό'; t.querySelector('input').click(); return 'ok';`), 'ok');
    assert.equal(await s.trexe(`return document.querySelector('#k5anaz-id').value;`), 'Pset_WallCommon.FireRating', 'η επιλογή μένει μετά το «Τεχνικά πεδία»');
    assert.ok((await lista()).length >= l1.length);
    assert.ok(await s.trexe(`return document.querySelectorAll('#info .k5-ifc').length;`) <= 1, 'καμία διπλή ενότητα «Ιδιότητες IFC»');
    await s.trexe(`document.querySelector('#k5anaz-tex input').click(); return true;`);
    assert.equal(await epilegmena(), 'ΤΟΙΧΟΣ_1_2,ΤΟΙΧΟΣ_2_2');

    // Μέτρηση (#361): κουμπί στη μπάρα του 3D, ανοίγει / κλείνει το εργαλείο, το aria-pressed ακολουθεί
    assert.equal(await s.trexe(`return !document.querySelector('#v3metk').hidden && document.querySelectorAll('#v3met [data-t]').length;`), 6);
    await s.trexe(`document.querySelector('#v3met [data-t=apostasi]').click(); return true;`);
    await s.perimene(`document.querySelector('#v3met [data-t=apostasi]').getAttribute('aria-pressed') === 'true'`);
    assert.equal(await s.trexe(`return __v3.metrisi.ergaleio() && __v3.metrisi.eidos();`), 'apostasi');
    await s.trexe(`document.querySelector('#v3met [data-t=gonia]').click(); return true;`);
    await s.perimene(`document.querySelector('#v3met [data-t=gonia]').getAttribute('aria-pressed') === 'true'`);
    assert.equal(await s.trexe(`return document.querySelector('#v3met [data-t=apostasi]').getAttribute('aria-pressed');`), 'false');
    await s.trexe(`document.querySelector('#v3met [data-t=gonia]').click(); return true;`);
    await s.perimene(`document.querySelector('#v3met [data-t=gonia]').getAttribute('aria-pressed') === 'false'`);
    assert.equal(await s.trexe(`return !!__v3.metrisi.ergaleio();`), false);

    // Χρωματισμός (ΣΥΓ-02, #381): μενού της μπάρας με το υπόμνημα· έτοιμα μόνο τα σύνολα «Μοντέλο» (από το GLB)
    assert.equal(await s.trexe(`return !document.querySelector('#v3xrm').hidden && !document.querySelector('#v3xrk').hidden;`), true);
    await s.trexe(`document.querySelector('#v3xrk').click(); return true;`);
    assert.deepEqual(await s.trexe(`return [...document.querySelector('#v3xr .v3-ypomnima-synolo').options].map(o => o.value);`),
      ['', 'e:klasi', 'e:orofos', 'e:epipedo', 'e:yliko']);
    await s.trexe(`const e = document.querySelector('#v3xr .v3-ypomnima-synolo'); e.value = 'e:klasi'; e.dispatchEvent(new Event('change')); return true;`);
    await s.perimene(`document.querySelectorAll('#v3xr .v3-ypomnima-kanonas').length >= 3`);
    const ypomnima = await s.trexe(`return [...document.querySelectorAll('#v3xr .v3-ypomnima-keimeno')].map(e => e.textContent);`);
    for (const k of ['Υποστύλωμα', 'Τοίχος', 'Παράθυρο']) assert.ok(ypomnima.includes(k), `υπόμνημα: ${k} σε ${ypomnima}`);
    assert.equal(await s.trexe(`return __v3.kanones.synolo().onoma;`), 'Κλάση IFC');
    // #400: «Όροφος» με τα ονόματα ορόφων του πυρήνα (όχι «[object Object]»), κατά στάθμη
    await s.trexe(`const e = document.querySelector('#v3xr .v3-ypomnima-synolo'); e.value = 'e:orofos'; e.dispatchEvent(new Event('change')); return true;`);
    await s.perimene(`__v3.kanones.synolo() && __v3.kanones.synolo().onoma === 'Όροφος'`);
    assert.deepEqual(await s.trexe(`return __v3.kanones.synolo().kanones.map(k => k.etiketa);`), ['Όροφος Β', 'Όροφος Α'], 'κατά στάθμη, όχι αλφαβητικά');
    await s.trexe(`const e = document.querySelector('#v3xr .v3-ypomnima-synolo'); e.value = 'e:klasi'; e.dispatchEvent(new Event('change')); return true;`);
    await s.perimene(`__v3.kanones.synolo() && __v3.kanones.synolo().onoma === 'Κλάση IFC'`);
    // γραμμή του υπομνήματος → επιλογή των στοιχείων του κανόνα
    await s.trexe(`[...document.querySelectorAll('#v3xr .v3-ypomnima-kanonas')].find(b => b.textContent.startsWith('Τοίχος')).click(); return true;`);
    await s.perimene(`__v3.epilogi.epilegmena().length > 0`);
    assert.ok((await epilegmena()).split(',').every(n => n.startsWith('ΤΟΙΧΟΣ_')), 'μόνο τοίχοι');
    // αποθήκευση: στο localStorage της σελίδας και στη λίστα «Αποθηκευμένα»
    assert.equal(await s.trexe(`return document.querySelector('#v3xr-apoth').disabled;`), true, 'χωρίς όνομα δεν αποθηκεύει');
    await s.trexe(`const o = document.querySelector('#v3xr-onoma'); o.value = 'Κλάσεις δοκιμής'; o.dispatchEvent(new Event('input'));
      document.querySelector('#v3xr-apoth').click(); return true;`);
    await s.perimene(`/Αποθηκεύτηκε/.test(document.querySelector('#v3xr-msg').textContent)`);
    assert.deepEqual(await s.trexe(`return JSON.parse(localStorage.getItem('v3-synola-kanonon')).map(x => x.onoma);`), ['Κλάσεις δοκιμής']);
    assert.ok(await s.trexe(`return [...document.querySelector('#v3xr .v3-ypomnima-synolo').options].some(o => o.value === 's:Κλάσεις δοκιμής');`));
    // «Καθάρισε»: κανένας κανόνας, άδειο υπόμνημα
    await s.trexe(`document.querySelector('#v3xr .v3-ypomnima-katharise').click(); return true;`);
    await s.perimene(`!document.querySelector('#v3xr .v3-ypomnima-kanonas')`);
    assert.equal(await s.trexe(`return __v3.kanones.synolo();`), null);
  } finally { await s.kleise(); }
});

test('χωρίς δεδομένα IFC: «δεν υπάρχουν ιδιότητες IFC» στην κάρτα και στην εύρεση · κανένας κάναβος · η σελίδα δουλεύει', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    await epilexe(s, 1, 1);
    await s.perimene(`document.querySelector('#info .k5-ifc .k5-ifc-keno')?.textContent === ${JSON.stringify(MINYMA)}`);
    assert.ok(await s.trexe(`return /ΤΟΙΧΟΣ_1_2/.test(document.querySelector('#info').textContent);`), 'η κάρτα του GLB μένει');
    assert.equal(await vres(s, 'Pset_WallCommon.IsExternal', 'yparxei'), MINYMA);
    assert.equal(await s.trexe(`return document.querySelector('#k5anaz-vres').disabled;`), true);
    assert.equal(await s.trexe(`return document.querySelectorAll('.v3-kanavos-eti').length;`), 0);
    assert.equal(await s.trexe(`return __v3.kanavos.grammes();`), 0, 'καμία γραμμή κανάβου χωρίς δεδομένα');
    assert.equal(await s.trexe(`return document.querySelector('#v3kanavos').hidden;`), true, 'χωρίς δεδομένα: κανένα κουμπί «Κάναβος»');
    // η απουσία δεδομένων 3D είναι κανονική κατάσταση: καμία προειδοποίηση ή σφάλμα στην κονσόλα
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});

test('«?kanavos=0»: η σελίδα ανοίγει με κλειστό κάναβο (κουμπί όχι πατημένο, καμία γραμμή / ετικέτα)', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true, dedomena3d: true }), query: '?provoli=3d&kanavos=0', allagi });
  try {
    await s.perimene(FORTOSE);
    await s.perimene(`!document.querySelector('#v3kanavos').hidden`);
    assert.equal(await s.trexe(`return document.querySelector('#v3kanavos').getAttribute('aria-pressed');`), 'false');
    assert.equal(await s.trexe(`return __v3.kanavos.grammes();`), 0);
    assert.equal(await s.trexe(`return document.querySelectorAll('.v3-kanavos-eti').length;`), 0);
  } finally { await s.kleise(); }
});
