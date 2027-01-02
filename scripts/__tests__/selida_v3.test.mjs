// 3D-v3: η ζωντανή σελίδα (index.html + fortotis.js) με το 3D των modules public/v3, σε Chromium, με ψεύτικα δεδομένα.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, iremia3D, vresChromium, klasiko3D, neesProepiloges } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { PROEPILOGI } from '../../public/proepilogi.js';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const HTML = readFileSync(join(PUBLIC, 'index.html'), 'utf8');
const SIMAIA = 'const NEO = true;';
const LIB = '/elegxoi3d_three-0.170.0.js';
// Modules της κάτοψης που φορτώνει η σελίδα από την αρχή (καρφίτσες, θέματα, πέρασμα, διάταξη…): κανένα δεν φέρνει 3D.
// Οτιδήποτε άλλο του /v3/ πριν ζητηθεί το 3D = αποτυχία (απόφαση συντονιστή, PR τεστ σελίδας).
const KATOPSI = new Set(['anazitisi_epipedon', 'morfopoiisi', 'ypovathro', 'ypodeixi', 'diataxi', 'ergaleia_katopsis', 'themata_katopsis', 'apotypoma_3d', 'grigoro_thema',
  'oratotita_karfitson', 'diaxoristis', 'filtro_thematon', 'omades_karfitson', 'perasma_katopsis', 'themata_bcf', 'karfitses',
  'syndesi_opseon', 'themata', 'logiki', 'plaisio_thematos', 'arithmoi_thematon',
  // ΚΑΤ-ΒΟΡ-IFC: ο βορράς της κάτοψης έρχεται από το IFC μέσω του κοινού φορτωτή του fortotis (dedomena3d + έλεγχος ορόφου).
  // Μόνο δεδομένα και sha256, χωρίς γεωμετρία: δεν φέρνουν 3D.
  'dedomena3d', 'idiotites_ifc',
  // ΣΧΕΔ-ΕΝΙΑΙΟ-34: το δέντρο «Επίπεδα» της κάτοψης, κοινό με το 3D και τη μελέτη· ονόματα και εικονίδια, χωρίς 3D.
  'lista_epipedon', 'eikonidia_ifc', 'taxinomisi_epipedon', 'prothemata_epipedon',
  // ΟΜΑΔ-08: ο κατάλογος χρωμάτων των δικτύων (import από το taxinomisi_epipedon)· τιμές και αντίθεση, χωρίς 3D.
  'xromata_diktyon', 'fonto_kamva', 'sxediasi',
  // ΔΙΑΓ-02: οι κανόνες της εντολής «Διαγραφή» (import από το themata_bcf)· καθαρή λογική, χωρίς 3D.
  'entoles',
  // ΜΕΤ-ΣΕΛ: οι κανόνες της «Μετακίνησης» (import από το entoles)· καθαρή λογική, χωρίς 3D.
  'metakinisi',
  // ΚΑΤ-ΚΛΙΜ: η κλίμακα της κάτοψης (ράβδος, «≈ 1:100», ISO 5455)· καθαρή λογική, χωρίς 3D.
  'klimaka_katopsis',
  // 3D-ZOOM-01: το κοινό ζουμ της κάτοψης (ροδέλα, όρια, παράθυρο)· καθαρές συναρτήσεις, χωρίς 3D.
  'zoom_katopsis',
  // ΕΙΚ-01: η κοινή γραμμή εργαλείων (εικονίδια, tooltip, μητρώο εντολών)· καθαρό UI/λογική, χωρίς 3D.
  'grammi_ergaleion', 'mitroo_entolon', 'eikonidia/sprite',
  // ADR-0017 (σημεία 9, 10): το «⋯» του κινητού πάνω στα ίδια κουμπιά· καθαρό UI, χωρίς 3D.
  'ergaleia_kinitou',
  // ΠΛΟΗΓ-ΑΚΙΝ-01: η μορφή του κωδικού ακινήτου (import από το arxeia.js)· μία regex, χωρίς 3D.
  'kodikos_akinitou',
  // Το κουτί στοιχείου όπως γράφτηκε στο μοντέλο (import από το karfitses)· καθαρή λογική, χωρίς 3D.
  'koutia_modelou',
  // 3D-ΟΡΟΦ-05: το ύψος τομής ενός ορόφου από το ευρετήριο (import από το karfitses)· δύο συναρτήσεις αριθμών, χωρίς 3D.
  'ypsos_orofou'].map(m => `/v3/${m}.js`));
// 3D και βαριά λήψη: ποτέ πριν το ζητήσει ο χρήστης· ο κατάλογος montela/<έργο>/index επιτρέπεται (fortotis.js: δείχνει ή κρύβει το «Προβολή»),
// οι όροφοι (montela/<έργο>/<id>) και κάθε GLB όχι
const VARY = p => /three/i.test(p) || /^\/v3\/(pyrinas|kamera|ploigisi|tomes|emfanisi|realistiki)\.js/.test(p) || (p.includes('/montela/') && !/\/montela\/[^/]+\/(index|xartis)$/.test(p)) || /\.glb$/i.test(p);
const ektosKatopsis = z => z.filter(p => p.startsWith('/v3/') && !KATOPSI.has(p));
// στο CI το Chromium είναι υποχρεωτικό (αλλιώς το τεστ θα «περνούσε» χωρίς να τρέξει)
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

const keimeno = (s, e) => s.trexe(`return document.querySelector(${JSON.stringify(e)}).textContent;`);
const pata = (s, e) => s.trexe(`return document.querySelector(${JSON.stringify(e)}).getAttribute('aria-pressed');`);
const FORTOSE = `document.querySelector('#v3msg').hidden && document.querySelector('#v3name').textContent`;
/** Κέντρο του canvas κοιτώντας από πάνω, χωρίς τομή = η κολώνα (μέση του κουτιού του ορόφου). */
async function klikKolona(s) {
  await s.klik('#v3modes [data-m=one]');
  if (await pata(s, '#v3cuts [data-c=h]') === 'true') await s.klik('#v3cuts [data-c=h]');
  await s.klik('#v3top');
  await new Promise(r => setTimeout(r, 1200));   // ομαλή μετάβαση της κάμερας (450 ms, αργή σχεδίαση χωρίς GPU)
  await s.klik('#v3');
}

// Τα modules δεδομένων του IFC που φορτώνει η κάτοψη (KATOPSI) δεν φέρνουν ποτέ 3D: κανένα import του three
// (στατικό ή δυναμικό, άμεσα ή μέσω άλλου module του v3) και καμία βιβλιοθήκη 3D. Αλλιώς ο κανόνας χαλαρώνει στα κρυφά.
const DEDOMENA_KATOPSIS = ['anazitisi_epipedon', 'morfopoiisi', 'dedomena3d', 'idiotites_ifc', 'kodikos_akinitou', 'koutia_modelou', 'ypsos_orofou', 'lista_epipedon', 'eikonidia_ifc', 'taxinomisi_epipedon', 'prothemata_epipedon', 'xromata_diktyon'];
function grafimaImport(arxi) {
  const eidame = new Map(), oura = [arxi];
  while (oura.length) {
    const f = oura.pop();
    if (eidame.has(f)) continue;
    const kodikas = readFileSync(f, 'utf8');
    const prodiagrafes = [...kodikas.matchAll(/(?:\bimport\s*(?:[\w*{}\s,]+\s*from\s*)?|\bexport\s*[\w*{}\s,]+\s*from\s*|\bimport\s*\(\s*)['"]([^'"]+)['"]/g)].map(m => m[1]);
    eidame.set(f, prodiagrafes);
    // και ό,τι μοιάζει με import μέσα σε σχόλιο μετρά για το three (αυστηρά)· στο γράφημα μπαίνουν μόνο αρχεία που υπάρχουν
    for (const p of prodiagrafes) if (p.startsWith('.') && existsSync(resolve(dirname(f), p))) oura.push(resolve(dirname(f), p));
  }
  return eidame;
}
test('KATOPSI: όσα γράφει το DEDOMENA_KATOPSIS δεν κάνουν import το three, ούτε έμμεσα', () => {
  for (const m of DEDOMENA_KATOPSIS) {
    assert.ok(KATOPSI.has(`/v3/${m}.js`), `${m} στη λίστα της κάτοψης`);
    const g = grafimaImport(join(PUBLIC, 'v3', `${m}.js`));
    for (const [f, pp] of g) {
      for (const p of pp) {
        assert.ok(!/three|gltf/i.test(p), `${m}: το ${f} κάνει import το ${p}`);
      }
    }
  }
  // η μετάλλαξη πιάνεται: ένα module με import 'three' δίνει γράφημα με το three
  assert.ok([...grafimaImport(join(PUBLIC, 'v3', 'pyrinas.js')).values()].flat().some(p => /three/.test(p)), 'ο έλεγχος βλέπει το three στον πυρήνα');
});

test('index.html: import map προς αρχεία που υπάρχουν, πριν από κάθε module· μία σημαία για το παλιό 3D', () => {
  const m = /<script type="importmap">([\s\S]*?)<\/script>/.exec(HTML), map = JSON.parse(m[1]).imports;
  assert.ok(existsSync(join(PUBLIC, map.three)));
  assert.ok(existsSync(join(PUBLIC, map['three/addons/'], 'controls/OrbitControls.js')));
  assert.ok(m.index < HTML.indexOf('type="module"'));
  assert.equal(HTML.split(SIMAIA).length, 2);
});

test('3D με τα v3: κουμπιά, όροφος, τομές, επίπεδα, κλικ → κωδικός / όνομα / layer, Κάτοψη + 3D, δέντρο', EPILOGES, async () => {
  const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), allagi });
  try {
    await s.perimene(`!document.querySelector('#prov').hidden`);
    assert.deepEqual(ektosKatopsis(s.zitithikan), [], 'μόνο τα modules της κάτοψης πριν ζητηθεί το 3D');
    assert.deepEqual(s.zitithikan.filter(VARY), [], 'τίποτα από το 3D (three, πυρήνας, κάμερα, τομές, εμφάνιση, ρεαλιστική, μοντέλα) πριν το ζητήσει ο χρήστης');
    const prin = await s.trexe(`return ['#g', '#ftab', '#ovt', '#find'].map(e => document.querySelector(e).innerHTML);`);

    await s.klik('#prov [data-p="3d"]');
    await s.perimene(FORTOSE);
    assert.ok(s.zitithikan.includes('/v3/pyrinas.js') && !s.zitithikan.includes(LIB), 'τα v3, όχι η παλιά βιβλιοθήκη');
    // V3-ΠΡΟΕΠ-01: με «Όλο» (νέα προεπιλογή) φορτώνουν όλοι οι όροφοι· με «Ως εδώ» μόνο ο όροφος που φαίνεται
    const neo = await neesProepiloges(s);
    assert.ok(s.zitithikan.includes(`/__vasi/montela/${PROEPILOGI}/1`) && (neo || !s.zitithikan.includes(`/__vasi/montela/${PROEPILOGI}/2`)), 'μόνο ο όροφος που φαίνεται');
    assert.equal(await keimeno(s, '#v3name'), '1ος όροφος');
    assert.equal(new URL(await s.trexe('return location.href;')).searchParams.get('provoli'), '3d');
    await klasiko3D(s);   // V3-ΠΡΟΕΠ-01: Ως εδώ · Επίπεδα · Ορθογραφική, όπως το μετρά το τεστ

    await klikKolona(s);
    assert.equal(await keimeno(s, '#info .kod'), 'K1.1');
    assert.equal(await keimeno(s, '#info .knm'), 'ΚΟΛΩΝΑ_1_1');
    // οι ιδιότητες σε ομάδες (Βασικά / Άλλες…): όλες οι λίστες της κάρτας
    assert.match(await s.trexe(`return [...document.querySelectorAll('#info dl')].map(d => d.textContent).join('');`), /Επίπεδο\s*ΦΕΡΩΝ.*Υλικό\s*ΣΚΥΡΟΔΕΜΑ.*Όροφος\s*1ος όροφος.*PGH_ID\s*pgh-1-1/);

    // η εικόνα αλλάζει: χρώματα υλικών ≠ χρώματα επιπέδων, σβηστό επίπεδο ≠ αναμμένο
    const a = await s.eikona();
    await s.klik('#v3cols [data-k=yliko]');
    assert.equal(await pata(s, '#v3cols [data-k=yliko]'), 'true');
    await new Promise(r => setTimeout(r, 400));
    assert.notDeepEqual(await s.eikona(), a);
    await s.klik('#v3layers [data-l3="ΦΕΡΩΝ"]');
    assert.equal(await s.trexe(`return document.querySelector('#v3layers [data-l3="ΦΕΡΩΝ"]').getAttribute('aria-checked');`), 'false');
    await s.klik('#v3');
    assert.match(await keimeno(s, '#info'), /^Επιλογή/, 'κρυφό επίπεδο δεν επιλέγεται');
    await s.klik('#v3layers [data-l3="ΦΕΡΩΝ"]');

    // τομές: Χ και Υ αποκλείονται, η θέση φαίνεται μόνο με κατακόρυφη
    await s.klik('#v3cuts [data-c=x]');
    assert.deepEqual([await pata(s, '#v3cuts [data-c=x]'), await s.trexe(`return document.querySelector('#v3sl').hidden;`)], ['true', false]);
    await s.klik('#v3cuts [data-c=y]');
    assert.deepEqual([await pata(s, '#v3cuts [data-c=x]'), await pata(s, '#v3cuts [data-c=y]')], ['false', 'true']);
    await s.klik('#v3flip');
    await s.klik('#v3cuts [data-c=y]');
    assert.equal(await s.trexe(`return document.querySelector('#v3sl').hidden;`), true);

    // Κάτοψη + 3D, ίδιος όροφος· κλικ στην κάτοψη → το στοιχείο και στο 3D, η περιοχή ελέγχου κρατά την κάρτα της
    await s.klik('#prov [data-p=dipla]');
    await s.klik('#floors [data-f="2"]');
    await s.perimene(`${FORTOSE} === '2ος όροφος'`);
    await s.klik('#plan');
    assert.equal(await keimeno(s, '#info .kod'), 'K2.1');
    const p = await s.trexe(`const m = document.querySelector('#plan').getScreenCTM(); const q = new DOMPoint(-4.85, -5).matrixTransform(m); return [q.x, q.y];`);
    await s.klikSe(...p);
    assert.match(await keimeno(s, '#info'), /^Δόμηση 2/, 'στο ίδιο σημείο υπάρχει και τοίχος του 3D: η κάρτα μένει στον έλεγχο');

    // δέντρο: αναζήτηση, τα πλήκτρα δεν αλλάζουν όροφο, κλικ → κάρτα· επιλογή στο 3D δεν κυλά τη σελίδα
    // (η επιλογή από την κάτοψη το έχει ήδη ανοίξει μόνο του· 3D-ΔΕΝΤΡΟ-02)
    await s.perimene(`document.querySelector('#v3tree').open && document.querySelector('.v3-dentro-anaz input')`);
    await s.klik('.v3-dentro-anaz input');
    for (const k of '1δ') await s.pliktro(k);
    assert.equal(await pata(s, '#floors [data-f="2"]'), 'true');
    await s.trexe(`const i = document.querySelector('.v3-dentro-anaz input'); i.value = 'τζαμι'; i.dispatchEvent(new Event('input', {bubbles: true}));`);
    await s.perimene(`document.querySelectorAll('.v3-dentro-st').length === 1`, 'ένα τζάμι: λειτουργία «Μόνο»');
    await s.klik('.v3-dentro-st');
    await s.perimene(`/ΤΖΑΜΙ_2_3/.test(document.querySelector('#info').textContent)`);

    await s.trexe(`const i = document.querySelector('.v3-dentro-anaz input'); i.value = ''; i.dispatchEvent(new Event('input', {bubbles: true}));`);
    await s.perimene(`document.querySelector('.v3-dentro-orofos')`);
    await s.trexe(`document.querySelector('#v3p').scrollIntoView({block: 'start'});`);
    await s.klik('#v3top'); await iremia3D(s);   // η κάμερα ξανά από πάνω στον όροφο: το κέντρο του καμβά = η κολώνα, όπως στο klikKolona
    // σε «Κάτοψη + 3D» με ανοιχτό πάνελ ο καμβάς είναι στενός: η γραμμή «Επιλογή» ψηλώνει ως το κέντρο του και, ανάλογα με τα γράμματα, έπαιρνε εκείνη το κλικ
    await s.trexe(`document.querySelector('.v3-grammi-epilogis').style.visibility = 'hidden';`);
    const y = await s.trexe('return scrollY;');
    await s.klikSe(...await s.trexe(`const b = document.querySelector('#v3').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`));
    assert.equal(await s.trexe(`return document.querySelector('.v3-dentro-st[aria-current=true]').textContent;`), 'K2.1', 'το 3D σημαδεύει το στοιχείο στο δέντρο');
    assert.equal(await s.trexe('return scrollY;'), y);

    // 3D-ΔΕΝΤΡΟ-02: το χειροκίνητο κλείσιμο δεν ξανανοίγει με την ίδια επιλογή· νέα επιλογή → ανοίγει μόνο του και δείχνει τη γραμμή
    const kentro = `const b = document.querySelector('#v3').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`;
    await s.klik('#v3tree summary');
    assert.equal(await s.trexe(`return document.querySelector('#v3tree').open;`), false);
    await s.klikSe(...await s.trexe(kentro));
    assert.equal(await s.trexe(`return document.querySelector('#v3tree').open;`), false, 'ίδια επιλογή → μένει κλειστό');
    await s.trexe(`document.querySelector('#plan').scrollIntoView({block: 'center'});`);
    await s.klikSe(...await s.trexe(`const m = document.querySelector('#plan').getScreenCTM(); const q = new DOMPoint(-4.85, -5).matrixTransform(m); return [q.x, q.y];`));   // άλλο στοιχείο (τοίχος) από την κάτοψη = νέα επιλογή
    await s.perimene(`document.querySelector('#v3tree').open && document.querySelector('.v3-dentro-st[aria-current=true]')`, 'το δέντρο άνοιξε και σημάδεψε το στοιχείο');
    assert.equal(await s.trexe(`const g = document.querySelector('.v3-dentro-st[aria-current=true]'); let a = g.parentElement;
      while (a && !/auto|scroll/.test(getComputedStyle(a).overflowY)) a = a.parentElement;
      if (!a) return true; const rg = g.getBoundingClientRect(), ra = a.getBoundingClientRect(); return rg.top >= ra.top - 1 && rg.bottom <= ra.bottom + 1;`), true, 'η γραμμή μέσα στο ορατό πλαίσιο του δέντρου');

    // τα νούμερα και η κάτοψη μένουν ίδια
    await s.klik('#prov [data-p=katopsi]');
    await s.klik('#floors [data-f="1"]');
    const meta = await s.trexe(`return ['#g', '#ftab', '#ovt', '#find'].map(e => document.querySelector(e).innerHTML);`);
    assert.deepEqual(meta, prin);
    assert.equal(await s.trexe(`return document.querySelector('#v3tcard').hidden;`), true);
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver/.test(k)), []);
  } finally { await s.kleise(); }
});

test('όροφος που δεν ταιριάζει με το αποτύπωμά του (sha256) → μήνυμα, όχι εμφάνιση', EPILOGES, async () => {
  const vasi = pseytikiVasi(), d = JSON.parse(vasi[`montela/${PROEPILOGI}/1`]);
  vasi[`montela/${PROEPILOGI}/1`] = JSON.stringify({ ...d, sha: '0'.repeat(64) });
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d' });
  try {
    await s.perimene(`/δεν ταιριάζει με το αποτύπωμά του/.test(document.querySelector('#v3msg').textContent) && !document.querySelector('#v3msg').hidden`);
  } finally { await s.kleise(); }
});

test('επιστροφή με ΜΙΑ αλλαγή: NEO = false → το παλιό 3D, χωρίς κανένα module 3D του v3', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi: (p, k) => (p === '/index.html' ? k.replace(SIMAIA, 'const NEO = false;') : k) });
  try {
    await s.perimene(FORTOSE);
    assert.ok(s.zitithikan.includes(LIB), 'η παλιά βιβλιοθήκη');
    assert.deepEqual(ektosKatopsis(s.zitithikan), [], 'κανένα module 3D του v3, μόνο της κάτοψης');
    assert.deepEqual(s.zitithikan.filter(p => p.startsWith('/v3/') && VARY(p)), []);
    assert.equal(await s.trexe(`return document.querySelector('#v3tcard').hidden;`), true);
    await klikKolona(s);
    assert.equal(await keimeno(s, '#info .kod'), 'K1.1');
  } finally { await s.kleise(); }
});
