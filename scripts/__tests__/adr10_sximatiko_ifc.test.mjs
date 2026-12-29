// ADR-0010: το «Σχηματικό 3D» είναι στυλ προβολής πάνω στο IFC, όχι δεύτερη γεωμετρία. Το τεστ κοκκινίζει όταν το 3D της
// σελίδας μελέτης φτιάχνει σχήματα από άλλη πηγή:
//   1. module του v3 που φορτώνει η σελίδα και φτιάχνει γεωμετρία three.js έξω από τον κατάλογο GEOMETRIA (αρχείο → λόγος),
//   2. module του καταλόγου που διαβάζει τα πεδία του κτιρίου από το αρχείο της μελέτης (τοίχοι, δοκοί, πλάκες …),
//   3. η ίδια η σελίδα, όταν χτίζει σχήμα 3D από τα ίδια πεδία ή όταν οι στρώσεις της διαβάζουν νέο πεδίο.
// Ό,τι ελέγχεται είναι το κείμενο του κώδικα: γεωμετρία που περνά από ενδιάμεση μεταβλητή άλλου αρχείου δεν φαίνεται εδώ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const PUBLIC = join(import.meta.dirname, '..', '..', 'public');
const SELIDA = join(PUBLIC, 'meleti.html');

/** Κώδικας χωρίς σχόλια· το «//» μέσα σε διεύθυνση (https://) δεν είναι σχόλιο. */
const xorisSxolia = k => k.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

/** Κατάλογος {module: λόγος}. Ο λόγος αρχίζει με μία από τις κατηγορίες της KATIGORIES. */
const GEOMETRIA = Object.freeze({
  'proxeiro_simeia.js': 'το σημείο της αλλαγής πάνω σε στοιχείο του προχείρου: τρίγωνα του IFC από το πακέτο αλλαγών',
  'emfanisi.js': 'IFC: ακμές των πλεγμάτων του GLB',
  'fantasmata.js': 'IFC: ακμές των ορόφων από πάνω, από το GLB τους',
  'gemisma.js': 'IFC: γέμισμα της τομής των πλεγμάτων του GLB',
  'perigramma_tomis.js': 'IFC: περίγραμμα της τομής των πλεγμάτων του GLB',
  'ylika.js': 'IFC: τα τρίγωνα του GLB χωρισμένα ανά υλικό',
  'parathyro_apomonosis.js': 'IFC: αντίγραφο της επιλογής από τα πλέγματα του GLB',
  'rolo_parametriko.js': 'IFC: φυλλαράκια από τις παραμέτρους του Pset του ρολού',
  'kanavos.js': 'IFC: κάναβος και ετικέτες από την εξαγωγή του IfcGrid',
  'fos_aeras_3d.js': 'IFC: περίγραμμα του επιλεγμένου χώρου από τα πλέγματα των IfcSpace του GLB',
  'metakinisi3d.js': 'βοηθητικό: φάντασμα του επιλεγμένου στοιχείου και βέλη μετακίνησης',
  'axones.js': 'βοηθητικό: σύμβολο των αξόνων X / Y / Z στη γωνία',
  'kyvos.js': 'βοηθητικό: κύβος προσανατολισμού και πυξίδα',
  'ploigisi.js': 'βοηθητικό: κουκκίδα στο σημείο περιστροφής',
  'realistiki.js': 'βοηθητικό: ουρανός και δίσκος του ήλιου',
  'tomes.js': 'βοηθητικό: λαβές της τομής',
  'stoxos3d.js': 'βοηθητικό: περίγραμμα γύρω από τη θέση που ζήτησε ένας σύνδεσμος',
  'estiasi_evrimatos.js': 'στρώση: τονισμός των στοιχείων ενός ευρήματος της μελέτης',
  'zones_ui.js': 'στρώση: περίγραμμα των ζωνών που συγκρούονται',
  'fantasma_meletis.js': 'στρώση: μόνο περίγραμμα τονισμού πάνω σε στοιχείο που υπάρχει, όχι νέα γεωμετρία μελέτης',
});
const KATIGORIES = ['IFC', 'βοηθητικό', 'στρώση'];

/** Σχήμα του three.js: κατασκευή γεωμετρίας, με όποιο όνομα κι αν έχει το module (THREE, T, TT, σκέτο). */
const SXIMA = /\bnew\s+(?:[\w$]+\.)?\w*Geometry\b/;
/** Πεδία του κτιρίου στο αρχείο της μελέτης: το αντίγραφο που αντικατέστησε το IFC (Κ-099). */
const KTIRIO = /(?:\.|\[['"])(?:walls3d|walls|beams|etics|lintels|parapets|balc)\b|\bEXO_BOX\b/;
/** Κλήσεις που φτιάχνουν σχήμα 3D μέσα στη σελίδα: το three και οι βοηθοί prism / box3 / box. */
const SXIMA_SELIDAS = /\bnew\s+(?:T|TT|THREE)\.\w*Geometry\b|\b(?:prism|box3|box)\(/;
/** Πεδία της μελέτης που γίνονται στρώσεις πάνω στο μοντέλο (ADR-0010: έπιπλα, Η/Μ, ζώνες). Τα φύλλα των anoigmata μόνο χωρίς v3. */
const PEDIA_STROSEON = ['anoigmata', 'diadromh', 'epipla', 'koufwmata', 'metopes', 'rooms', 'symvola', 'themata', 'zwnes'];
/** Αόρατοι όγκοι σκιάς του εφεδρικού σχηματικού (χωρίς v3)· φεύγουν μαζί του (ΜΕΛ-ΜΙΑ-ΠΗΓΗ). */
const SKIES = 'ensureCasters';

/** Modules που φορτώνει ένα κείμενο με σχετικό import (στατικό, δυναμικό ή export … from). */
const importsTou = kodikas => [...xorisSxolia(kodikas).matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"](\.[^'"]+)['"]/g)].map(m => m[1]);

/** Όλα τα module (διαδρομή → κώδικας) που φτάνει η σελίδα, χωρίς τις βιβλιοθήκες (vendor). */
function fortonei(arxiko, fakelos) {
  const ola = new Map(), oura = importsTou(arxiko).map(p => join(fakelos, p));
  while (oura.length) {
    const f = oura.pop();
    if (ola.has(f) || /[\\/]vendor[\\/]/.test(f) || !f.endsWith('.js')) continue;
    assert.ok(existsSync(f), `λείπει το ${f}`);
    ola.set(f, readFileSync(f, 'utf8'));
    oura.push(...importsTou(ola.get(f)).map(p => join(dirname(f), p)));
  }
  return ola;
}

/** Τα module που φτιάχνουν σχήμα και δεν είναι στον κατάλογο. */
const geometriaEktos = (arxeia, katalogos = GEOMETRIA) => Object.entries(arxeia)
  .filter(([onoma, k]) => !Object.hasOwn(katalogos, onoma) && SXIMA.test(xorisSxolia(k))).map(([onoma]) => onoma).sort();

/** Συναρτήσεις πρώτου επιπέδου της σελίδας που φτιάχνουν σχήμα 3D και διαβάζουν πεδίο του κτιρίου: [όνομα]. */
function sximataKtiriou(html) {
  const vrethikan = new Set();
  let synartisi = '(αρχή)';
  for (const g of xorisSxolia(html).split(/\r?\n/)) {
    const m = g.match(/^(?:const|let|var|(?:async\s+)?function)\s+([\w$]+)/);
    if (m) synartisi = m[1];
    if (SXIMA_SELIDAS.test(g) && KTIRIO.test(g)) vrethikan.add(synartisi);
  }
  return [...vrethikan].sort();
}

/** Το σώμα της stroseisMeletis (ο ένας κώδικας των στρώσεων). */
function somaStroseon(html) {
  const i = html.indexOf('const stroseisMeletis='), t = html.indexOf('\n};', i);
  assert.ok(i >= 0 && t > i, 'βρίσκεται η stroseisMeletis');
  return xorisSxolia(html.slice(i, t));
}
const pediaMeletis = kodikas => [...new Set([...kodikas.matchAll(/\bD\??\.([A-Za-z_]\w*)/g)].map(m => m[1]))].sort();

const html = readFileSync(SELIDA, 'utf8');
const arxeia = Object.fromEntries([...fortonei(html, PUBLIC)].map(([f, k]) => [basename(f), k]));

test('geometriaEktos: πιάνει νέα γεωμετρία, όχι σχόλια ή αρχεία του καταλόγου', () => {
  for (const k of ['new THREE.BoxGeometry(1, 1, 1);', 'new T.ExtrudeGeometry(s, o);', 'new BufferGeometry();'])
    assert.deepEqual(geometriaEktos({ 'neo.js': k }), ['neo.js'], k);
  for (const k of ['// new THREE.BoxGeometry(1, 1, 1);', 'const g = o.geometry;', "if (g.type === 'BoxGeometry') f();"])
    assert.deepEqual(geometriaEktos({ 'neo.js': k }), [], k);
  assert.deepEqual(geometriaEktos({ 'a.js': 'new THREE.BoxGeometry();' }, { 'a.js': 'IFC: δοκιμή' }), []);
});

test('sximataKtiriou: πιάνει κουτί ή πρίσμα από τα πεδία του κτιρίου, όχι την κάτοψη SVG και τις στρώσεις', () => {
  for (const k of ['D.walls3d.forEach(w=>prism(w.p,0,w.y1));', 'D.beams.forEach(q=>box3(g,q[0],q[2]));',
    'D.balc.forEach(q=>new T.BoxGeometry(q[0],1,1));', "D['walls'].forEach(w=>box(w));"])
    assert.deepEqual(sximataKtiriou(`const neo=()=>{\n ${k}\n};`), ['neo'], k);
  for (const k of ["D.beams.forEach(q=>el('rect',{x:q[0]}));", 'D.epipla.forEach(f=>prism(f.p,0,90));', '// D.walls3d.forEach(w=>prism(w.p));'])
    assert.deepEqual(sximataKtiriou(`const neo=()=>{\n ${k}\n};`), [], k);
});

test('η σελίδα μελέτης φορτώνει γεωμετρία μόνο από τα module του καταλόγου', () => {
  assert.ok(Object.hasOwn(arxeia, 'meleti3d_selida.js') && Object.hasOwn(arxeia, 'pyrinas.js'), 'η αναζήτηση φτάνει στον πυρήνα του v3');
  assert.deepEqual(geometriaEktos(arxeia), [],
    'νέα γεωμετρία στο 3D της μελέτης: από το IFC ή στρώση πάνω του· γράψε το αρχείο στο GEOMETRIA με λόγο (ADR-0010)');
});

test('κατάλογος: λόγος σε κάθε γραμμή, κανένα ξεχασμένο αρχείο, κανένα πεδίο του κτιρίου από τη μελέτη', () => {
  for (const [onoma, logos] of Object.entries(GEOMETRIA)) {
    assert.ok(KATIGORIES.some(k => logos.startsWith(`${k}: `) && logos.length >= k.length + 17), `${onoma}: κατηγορία και λόγος`);
    assert.ok(Object.hasOwn(arxeia, onoma), `${onoma}: η σελίδα δεν το φορτώνει πια, βγάλ' το από τον κατάλογο`);
    const k = xorisSxolia(arxeia[onoma]);
    assert.ok(SXIMA.test(k), `${onoma}: δεν φτιάχνει πια γεωμετρία, βγάλ' το από τον κατάλογο`);
    assert.ok(!KTIRIO.test(k), `${onoma}: διαβάζει το κτίριο από το αρχείο της μελέτης, όχι από το IFC`);
  }
});

test('η σελίδα δεν χτίζει σχήμα 3D από τα πεδία του κτιρίου (μόνη εξαίρεση οι αόρατες σκιές του εφεδρικού)', () => {
  assert.deepEqual(sximataKtiriou(html).filter(f => f !== SKIES), [], 'το κτίριο έρχεται από το IFC (ADR-0010, Κ-099)');
});

test('οι στρώσεις διαβάζουν μόνο τα γνωστά πεδία της μελέτης', () => {
  assert.deepEqual(pediaMeletis(somaStroseon(html)).filter(p => !PEDIA_STROSEON.includes(p)), [],
    'νέο πεδίο στις στρώσεις: αν είναι στοιχείο του κτιρίου, έρχεται από το IFC· αλλιώς γράψε το στο PEDIA_STROSEON');
});
