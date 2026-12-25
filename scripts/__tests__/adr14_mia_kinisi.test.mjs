// ADR-0014: ΕΝΑΣ μηχανισμός κίνησης για τα κινητά του κτιρίου, το `public/v3/arthroseis.js`. Το τεστ κοκκινίζει όταν ένα
// module του v3 γράφει δική του κίνηση (περιστροφή γύρω από άξονα, γωνία, quaternion, θέση ή πίνακας αντικειμένου, εγγραφή
// κορυφών) έξω από το arthroseis.js. Εξαιρούνται μόνο τα αρχεία του καταλόγου EXAIRESEIS, το καθένα με λόγο: κάμερα, φως,
// βοηθητική γεωμετρία (όχι στοιχεία του IFC), στατική θέση (μία φορά, χωρίς κίνηση) ή μεταβατικό.
// Όπως κάνουν οι μεγάλες ομάδες με τα allowlists των linters (π.χ. ESLint no-restricted-imports με εξαιρέσεις ανά αρχείο): η εξαίρεση γράφεται ρητά, με λόγο, και φεύγει όταν λείψει η αιτία της.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const V3 = join(import.meta.dirname, '..', '..', 'public', 'v3');
const MONADIKO = 'arthroseis.js';

/** Πρωτογενείς κινήσεις του three.js: άξονας-γωνία, γωνία / quaternion / θέση / πίνακας αντικειμένου, εγγραφή θέσεων κορυφών.
 *  Δεν πιάνει applyQuaternion / applyMatrix4 / lookAt: πάνω σε Vector3 και κάμερα είναι νόμιμα, και το κείμενο δεν δείχνει τον τύπο. */
const KINISI = /makeRotationAxis|rotateOnAxis|rotateOnWorldAxis|setFromAxisAngle|applyAxisAngle|\.rotation\.[xyz]\s*[-+*]?=(?!=)|\.rotation\.set\(|\.quaternion\.(?:set|copy|slerp|multiply|premultiply)\(|\.setXYZ\(|\.position\.array\s*\[|\.position\.(?:set|copy|add|sub|lerp|addScaledVector|applyMatrix4)\(|\.position\.[xyz]\s*[-+*]?=(?!=)|\.matrix\.(?:set|copy|fromArray|compose|multiply|premultiply)\(|\.decompose\(|\.translate(?:X|Y|Z|OnAxis)\(|\.rotate[XYZ]\(|\.setRotationFrom\w+\(|\.quaternion\.setFrom\w+\(|\.rotation\.copy\(|\.makeRotation(?:[XYZ]|From\w+)\(/;

/** Κατάλογος εξαιρέσεων {αρχείο: λόγος}. Ο λόγος αρχίζει με μία από τις κατηγορίες της KATIGORIES. */
export const EXAIRESEIS = Object.freeze({
  'apodosi.js': 'κάμερα: τροχιά της κάμερας γύρω από τον στόχο στην εξαγωγή εικόνων',
  'gwnia.js': 'κάμερα: ο κύβος της γωνίας ακολουθεί τον προσανατολισμό της κάμερας',
  'ploigisi.js': 'κάμερα: περιστροφή και πλοήγηση της κάμερας',
  'mikros_xartis.js': 'κάμερα: η κάμερα του μικρού χάρτη πάνω από τον όροφο',
  'ilios_ui.js': 'φως: θέση των φωτιστικών της νυχτερινής όψης',
  'parathyro_apomonosis.js': 'φως: τα φώτα της σκηνής του παραθύρου απομόνωσης',
  'pyrinas.js': 'φως: τα σταθερά φώτα της σκηνής',
  'realistiki.js': 'φως: ο ήλιος, ο στόχος του και ο δίσκος του',
  'metakinisi3d.js': 'βοηθητική γεωμετρία: φάντασμα και βέλη της πρότασης μετακίνησης, το στοιχείο μένει στη θέση του',
  'gemisma.js': 'βοηθητική γεωμετρία: το φύλλο που γεμίζει την τομή στρέφεται κάθετα στο επίπεδό της',
  'tomes.js': 'βοηθητική γεωμετρία: λαβές και ετικέτες της τομής',
  'emfanisi.js': 'στατική θέση: αντίγραφα των κρυμμένων πάνω στα αρχικά πλέγματα',
  'fantasmata.js': 'στατική θέση: αντίγραφα για το κλικ πάνω στα αρχικά πλέγματα',
  'koufomata3d.js': 'στατική θέση: αντίγραφα κουφωμάτων πάνω στα αρχικά πλέγματα',
  'stroseis_meletis.js': 'στατική θέση: η ομάδα της μελέτης μπαίνει μία φορά στο πλαίσιο του κτιρίου',
  'axones.js': 'βοηθητική γεωμετρία: γραμμές του καννάβου αξόνων',
  'estiasi_evrimatos.js': 'βοηθητική γεωμετρία: σημάδια εστίασης ξαπλωμένα στο δάπεδο',
  'kyvos.js': 'βοηθητική γεωμετρία: κύβος προσανατολισμού και πυξίδα',
});
const KATIGORIES = ['κάμερα', 'φως', 'βοηθητική γεωμετρία', 'στατική θέση', 'μεταβατικό'];
/** Ανώτατο μέγεθος καταλόγου και ανώτατα μεταβατικά: αλλάζουν μόνο με απόφαση, όχι μαζί με το νέο module. */
const ANOTATO_EXAIRESEON = 18;
const ANOTATO_METAVATIKON = 0;

/** Σβήνει σχόλια (block και γραμμής), ώστε κείμενο σχολίου να μη μετρά ως κίνηση. Τα `//` μέσα σε url δεν πειράζονται. */
export const xorisSxolia = kodikas => kodikas
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

/** Τα module (όνομα → κώδικας) που γράφουν κίνηση εκτός του arthroseis.js και εκτός καταλόγου. */
export function kinisiEktos(arxeia, exaireseis = EXAIRESEIS) {
  return Object.entries(arxeia)
    .filter(([onoma]) => onoma !== MONADIKO && !Object.hasOwn(exaireseis, onoma))
    .filter(([, kodikas]) => KINISI.test(xorisSxolia(kodikas)))
    .map(([onoma]) => onoma).sort();
}

const pragmatika = () => Object.fromEntries(readdirSync(V3).filter(f => f.endsWith('.js'))
  .map(f => [f, readFileSync(join(V3, f), 'utf8')]));

test('kinisiEktos: πιάνει κάθε πρωτογενή κίνηση σε νέο module', () => {
  for (const k of [
    'o.rotation.y = 1;', 'o.rotation.x += a;', 'o.rotation.set(0, 1, 0);', 'q.setFromAxisAngle(Y, a);',
    'v.applyAxisAngle(Y, a);', 'm.makeRotationAxis(Y, a);', 'o.rotateOnAxis(Y, a);', 'o.rotateOnWorldAxis(Y, a);',
    'o.quaternion.slerp(q, t);', 'o.quaternion.copy(q);', 'pos.setXYZ(i, x, y, z);', 'g.attributes.position.array[i] = x;',
    'o.position.set(1, 0, 0);', 'o.position.x += d;', 'o.position.addScaledVector(k, d);', 'o.matrix.premultiply(M);',
    'o.matrix.decompose(p, q, s);', 'o.translateX(1);', 'o.rotateY(1);',
    'o.setRotationFromAxisAngle(Y, a);', 'o.setRotationFromEuler(e);', 'o.setRotationFromQuaternion(q);', 'o.setRotationFromMatrix(m);',
    'o.quaternion.setFromEuler(e);', 'o.quaternion.setFromUnitVectors(a, b);', 'o.quaternion.setFromRotationMatrix(m);',
    'o.rotation.copy(e);', 'o.matrix.makeRotationY(a);', 'm.makeRotationX(a);', 'm.makeRotationFromEuler(e);',
    'm.makeRotationFromQuaternion(q);',
    "const u = 'https://example.org/x'; o.rotation.y = 1;",
  ]) assert.deepEqual(kinisiEktos({ 'neo.js': k }), ['neo.js'], k);
});

test('kinisiEktos: δεν πιάνει ανάγνωση, σύγκριση, σχόλια, το arthroseis.js και τις εξαιρέσεις', () => {
  for (const k of [
    'const a = o.rotation.y;', 'if (o.rotation.y === 0) f();', 'const x = o.position.x;', 'if (o.position.x === 0) f();', 'm.copy(o.matrix);',
    'e.copy(o.rotation);', 'v.applyQuaternion(q);',
    '// o.rotation.y = 1;', '/* pos.setXYZ(i, 0, 0, 0); */',
    "const u = 'https://example.org/x'; const a = o.rotation.y;",
  ]) assert.deepEqual(kinisiEktos({ 'neo.js': k }), [], k);
  assert.deepEqual(kinisiEktos({ [MONADIKO]: 'pos.setXYZ(i, x, y, z);' }), []);
  assert.deepEqual(kinisiEktos({ 'k.js': 'o.rotation.y = 1;' }, { 'k.js': 'κάμερα: δοκιμή' }), []);
  assert.deepEqual(kinisiEktos({ 'b.js': 'o.rotation.y = 1;', 'a.js': 'q.setFromAxisAngle(Y, 1);', 'c.js': 'x = 1;' }),
    ['a.js', 'b.js'], 'ταξινομημένα, μόνο όσα κινούν');
});

test('public/v3: καμία κίνηση εκτός του arthroseis.js και του καταλόγου εξαιρέσεων', () => {
  const arxeia = pragmatika();
  assert.ok(Object.hasOwn(arxeia, MONADIKO), 'υπάρχει το arthroseis.js');
  assert.ok(KINISI.test(xorisSxolia(arxeia[MONADIKO])), 'το arthroseis.js κινεί (αλλιώς το μοτίβο έχει χαλάσει)');
  assert.deepEqual(kinisiEktos(arxeia), [],
    'νέα κίνηση: πέρνα την από το arthroseis.js ή γράψε το αρχείο στο EXAIRESEIS με λόγο');
});

test('κατάλογος εξαιρέσεων: λόγος σε κάθε γραμμή, κανένα ξεχασμένο αρχείο, δεν μεγαλώνει χωρίς απόφαση', () => {
  const arxeia = pragmatika();
  for (const [onoma, logos] of Object.entries(EXAIRESEIS)) {
    const kat = KATIGORIES.find(k => logos.startsWith(`${k}: `));
    assert.ok(kat, `${onoma}: ο λόγος αρχίζει με «${KATIGORIES.join('» / «')}: »`);
    assert.ok(logos.length - kat.length - 2 >= 15, `${onoma}: ο λόγος εξηγεί (τουλάχιστον 15 χαρακτήρες)`);
    assert.ok(Object.hasOwn(arxeia, onoma), `${onoma}: δεν υπάρχει πια, βγάλ' το από τον κατάλογο`);
    assert.ok(KINISI.test(xorisSxolia(arxeia[onoma])), `${onoma}: δεν κινεί πια τίποτα, βγάλ' το από τον κατάλογο`);
  }
  assert.ok(Object.keys(EXAIRESEIS).length <= ANOTATO_EXAIRESEON, 'ο κατάλογος μεγάλωσε: θέλει απόφαση (ADR-0014)');
  assert.ok(Object.values(EXAIRESEIS).filter(l => l.startsWith('μεταβατικό: ')).length <= ANOTATO_METAVATIKON,
    'νέα μεταβατική εξαίρεση: θέλει απόφαση και εισιτήριο που την παρακολουθεί');
});
