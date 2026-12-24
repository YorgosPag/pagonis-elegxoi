// ADR-0017: κάθε στοιχείο διεπαφής στα public/*.js και public/v3/*.js χρησιμοποιεί τα tokens/κλάσεις
// του koino.css — καμία νέα hardcoded τιμή χρώματος, γωνίας ή μεγέθους γραμματοσειράς. Μέχρι να ολοκληρωθεί
// η σταδιακή μετάβαση, τα αρχεία που ακόμη δεν έχουν μεταφερθεί μένουν σε μία λίστα-όριο (scripts/koino_palia.json)
// που ΜΟΝΟ μικραίνει: το τεστ κοκκινίζει σε κάθε νέα παράβαση εκτός λίστας, και σε κάθε αρχείο της λίστας που
// δεν έχει πια καμία παράβαση (πρέπει να βγει από τη λίστα).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PUBLIC = fileURLToPath(new URL('../../public/', import.meta.url));
const BASELINE_PATH = fileURLToPath(new URL('../koino_palia.json', import.meta.url));

// Χρώματα ειδικοτήτων/δεδομένων (S/A/I/Q/F/P/M/E/T, παλέτα Okabe–Ito για αχρωματοψία): εξαιρούνται ρητά
// (ADR-0017, όπως και το ίδιο το koino.css λέει στην κεφαλίδα του) — ζουν στη λογική των ελέγχων/δεδομένων,
// όχι στο ντύσιμο της διεπαφής.
const EIDIKOTITON = new Set([
  '0072b2', '009e73', '0aa5c8', '117733', '2e9d4f', '332288', '44aa99', '56b4e9',
  '661100', '882255', '999933', 'aa4499', 'cc79a7', 'd55e00', 'd4a106', 'd62d20',
]);

// Χρώματα σύμβασης επιλογής με παράθυρο (window/crossing/zoom): ίδια σύμβαση με AutoCAD/Revit (ADR-0017, «μεγάλοι
// παίκτες») — μπλε/πράσινο/πορτοκαλί είναι το ίδιο το νόημα (τρόπος επιλογής), όχι ντύσιμο· εξαιρούνται όπως τα
// χρώματα ειδικοτήτων (EIDIKOTITON).
const SYMVASI_EPILOGIS = new Set(['1f6fd6', '1a9a4a', 'd9822b']);

// public/v3/vendor/: κώδικας τρίτων (three.js, MIT) — δεν είναι δικός μας κώδικας διεπαφής, εξαιρείται.
const EKTOS_FAKELOU = new Set(['vendor']);

function vresJs(dir, prefix, out) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    if (name.isDirectory()) {
      if (EKTOS_FAKELOU.has(name.name)) continue;
      vresJs(path.join(dir, name.name), `${prefix}${name.name}/`, out);
    } else if (name.name.endsWith('.js')) {
      out.push(prefix + name.name);
    }
  }
}

function olaTaArxeia() {
  const out = [];
  vresJs(PUBLIC, '', out);
  return out.sort();
}

/** Το κλείσιμο της παρένθεσης / αγκύλης που ανοίγει στη θέση i (ή το τέλος του κειμένου). */
function kleisimo(k, i) {
  const anoigma = k[i], kleisimo = anoigma === '(' ? ')' : '}';
  let vathos = 0;
  for (let j = i; j < k.length; j++) {
    if (k[j] === anoigma) vathos++;
    else if (k[j] === kleisimo && --vathos === 0) return j;
  }
  return k.length;
}

/**
 * ADR-0017, σημείο 1 (εισιτήριο 659): το χρώμα υλικού του three.js είναι γεωμετρία στον καμβά, όχι ντύσιμο διεπαφής, και
 * το three.js δεν διαβάζει var(--…). ΣΤΕΝΗ εξαίρεση: μόνο hex μέσα σε `new THREE.Color(…)` ή στην ιδιότητα `color` ενός
 * `new THREE.…Material({…})`. Όχι εξαίρεση ολόκληρου αρχείου: ένα `color:'#…'` ή `style.color = '#…'` σε DOM κοκκινίζει.
 */
function perioxesThree(k) {
  const xromata = [], ylika = [];
  let m;
  const xromaRe = /new THREE\.Color\(/g;
  while ((m = xromaRe.exec(k))) xromata.push([m.index, kleisimo(k, m.index + m[0].length - 1)]);
  const ylikoRe = /new THREE\.\w*Material\(\s*\{/g;
  while ((m = ylikoRe.exec(k))) ylika.push([m.index, kleisimo(k, m.index + m[0].length - 1)]);
  return { xromata, ylika };
}
const mesa = (perioxes, i) => perioxes.some(([a, b]) => i > a && i < b);

/**
 * Οι παραβάσεις ενός αρχείου: hardcoded hex (3/4/6/8 ψηφία) σε ιδιότητα «ντυσίματος» (CSS `ιδιότητα:` ή
 * `style.ιδιότητα =`), ή literal px σε border-radius/font-size. Η τιμή δεν περνά `;` ούτε `{` (εισιτήριο 659: ένα
 * `color: Object.freeze({ … })` κλειδί αντικειμένου δεν είναι δήλωση CSS).
 */
function parabaseis(keimeno) {
  const vr = [];
  const three = perioxesThree(keimeno);
  const hex = '#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\\b';
  const hexRe = new RegExp(`\\b(background(?:-color)?|border(?:-color)?|color|box-shadow)\\s*:\\s*[^;{]*?${hex}`, 'g');
  const domRe = new RegExp(`\\.style\\.(?:color|background(?:Color)?|border(?:Color)?|boxShadow)\\s*=\\s*[^;{\\n]*?${hex}`, 'g');
  let m;
  while ((m = hexRe.exec(keimeno))) {
    const h = m[2].toLowerCase(), thesi = m.index + m[0].length - m[2].length;
    if (h.length === 6 && (EIDIKOTITON.has(h) || SYMVASI_EPILOGIS.has(h))) continue;
    if (mesa(three.xromata, thesi) || (m[1] === 'color' && mesa(three.ylika, m.index))) continue;
    vr.push(`hex #${h}`);
  }
  while ((m = domRe.exec(keimeno))) {
    const h = m[1].toLowerCase();
    if (h.length === 6 && (EIDIKOTITON.has(h) || SYMVASI_EPILOGIS.has(h))) continue;
    vr.push(`hex #${h}`);
  }
  const pxRe = /\b(border-radius|font-size)\s*:\s*([0-9.]+px)\b/g;
  while ((m = pxRe.exec(keimeno))) vr.push(`${m[1]}:${m[2]}`);
  return vr;
}

test('ADR-0017: η λίστα-όριο του koino.css μόνο μικραίνει', () => {
  const baseline = new Set(JSON.parse(readFileSync(BASELINE_PATH, 'utf8')));
  const arxeia = olaTaArxeia();
  const arxeioSet = new Set(arxeia);

  for (const f of baseline) {
    assert.ok(arxeioSet.has(f), `scripts/koino_palia.json αναφέρει ανύπαρκτο αρχείο: ${f}`);
  }

  const neesParabaseis = [];
  const xorisPiaParabasi = [];
  for (const f of arxeia) {
    const vr = parabaseis(readFileSync(path.join(PUBLIC, f), 'utf8'));
    if (vr.length && !baseline.has(f)) neesParabaseis.push(`${f}: ${vr.slice(0, 4).join(', ')}`);
    if (!vr.length && baseline.has(f)) xorisPiaParabasi.push(f);
  }

  assert.deepEqual(
    neesParabaseis, [],
    `Νέα παράβαση του κοινού συστήματος σχεδίασης (ADR-0017), εκτός scripts/koino_palia.json:\n${neesParabaseis.join('\n')}`,
  );
  assert.deepEqual(
    xorisPiaParabasi, [],
    `Αρχεία χωρίς πια καμία παράβαση — βγάλτε τα από scripts/koino_palia.json (η λίστα μόνο μικραίνει):\n${xorisPiaParabasi.join('\n')}`,
  );
});

test('ADR-0017 (εισιτήριο 659): στενή εξαίρεση μόνο για χρώμα υλικού του three.js', () => {
  assert.deepEqual(parabaseis("const c = new THREE.Color('#999999');"), []);
  assert.deepEqual(parabaseis("new THREE.MeshLambertMaterial({ flatShading: true, color: x || '#999999', side: 2 })"), []);
  assert.deepEqual(parabaseis("new THREE.MeshBasicMaterial({ color: new THREE.Color(xr || '#5aa0e6'), transparent: true })"), []);
  // στο ίδιο αρχείο, ό,τι είναι DOM κοκκινίζει
  const arxeio = "const c = new THREE.Color('#999999');\nObject.assign(el.style, { color: '#999999' });";
  assert.deepEqual(parabaseis(arxeio), ['hex #999999']);
  assert.deepEqual(parabaseis("el.style.color = '#999999';"), ['hex #999999']);
  assert.deepEqual(parabaseis("el.style.backgroundColor = `#fff`;"), ['hex #fff']);
  // ιδιότητα άλλη από color μέσα σε υλικό δεν εξαιρείται (π.χ. CSS σε κείμενο μέσα στο ίδιο μπλοκ)
  assert.deepEqual(parabaseis("new THREE.MeshBasicMaterial({ name: 'background:#123456' })"), ['hex #123456']);
  // κλειδί αντικειμένου με όνομα color δεν είναι δήλωση CSS
  assert.deepEqual(parabaseis("export const T = { color: Object.freeze({ a: t('color', '#14202c') }) };"), []);
});
