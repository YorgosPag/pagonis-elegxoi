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

// Χρώματα υλικού/επιπέδου IFC του 3D (three.js) όταν λείπει η τιμή του ευρετηρίου — εφεδρικά δεδομένα, όχι ντύσιμο.
// Ανά αρχείο (όχι global σαν το EIDIKOTITON): ένα #999999/#5aa0e6 σε άλλο αρχείο είναι ντύσιμο διεπαφής κανονικό,
// και πρέπει να παραμείνει παράβαση εκεί.
const EIDIKOTITON_ANA_ARXEIO = {
  'v3/koufomata3d.js': new Set(['999999']), // γκρι κουφώματος χωρίς layer_rgb/yliko_rgb
  'v3/xoroi3d.js': new Set(['5aa0e6']), // μπλε χώρου χωρίς καταχωρημένο χρώμα επιπέδου
};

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

const ORIO_SAROSIS = 4000;   // όριο σάρωσης μιας κλήσης THREE (χαρακτήρες): χωρίς κλείσιμο ως εκεί ⇒ καμία εξαίρεση

/** Το τέλος του string που ανοίγει στη θέση j (', ", `), με τις αποδράσεις \x. */
function telosString(k, j) {
  const q = k[j];
  for (let t = j + 1; t < k.length; t++) {
    if (k[t] === '\\') t++;
    else if (k[t] === q) return t;
  }
  return k.length;
}

/**
 * Σάρωση από την αγκύλη / παρένθεση της θέσης i ως το ζευγάρι της, αγνοώντας ό,τι είναι μέσα σε strings.
 * `stoBatos1(t)` καλείται για κάθε θέση σε βάθος 1. → θέση κλεισίματος, ή -1 αν δεν κλείνει μέσα στο όριο.
 */
function sarosi(k, i, stoBatos1 = () => {}) {
  let vathos = 0;
  const telos = Math.min(k.length, i + ORIO_SAROSIS);
  for (let t = i; t < telos; t++) {
    const c = k[t];
    if (c === '\'' || c === '"' || c === '`') { t = telosString(k, t); continue; }
    if (c === '(' || c === '{' || c === '[') { vathos++; continue; }
    if (c === ')' || c === '}' || c === ']') { if (--vathos === 0) return t; continue; }
    if (vathos === 1) stoBatos1(t);
  }
  return -1;
}

/**
 * ADR-0017, σημείο 1 (εισιτήριο 659): το χρώμα υλικού του three.js είναι γεωμετρία στον καμβά, όχι ντύσιμο διεπαφής, και
 * το three.js δεν διαβάζει var(--…). ΣΤΕΝΗ εξαίρεση: μόνο hex μέσα σε `new THREE.Color(…)` ή στην τιμή της ιδιότητας
 * `color` του ΠΡΩΤΟΥ επιπέδου ενός `new THREE.…Material({…})`. Τα strings δεν μετρούν στις αγκύλες, ένθετο αντικείμενο
 * μέσα στο υλικό δεν εξαιρείται, και κλήση που δεν κλείνει μέσα στο όριο δεν εξαιρεί τίποτα. Όχι εξαίρεση ολόκληρου
 * αρχείου: ένα `color:'#…'` ή `style.color = '#…'` σε DOM κοκκινίζει.
 */
function perioxesThree(k) {
  const perioxes = [];
  let m;
  const xromaRe = /new THREE\.Color\(/g;
  while ((m = xromaRe.exec(k))) {
    const a = m.index + m[0].length - 1, b = sarosi(k, a);
    if (b > 0) perioxes.push([a + 1, b]);
  }
  const ylikoRe = /new THREE\.\w*Material\(\s*\{/g;
  while ((m = ylikoRe.exec(k))) {
    const a = m.index + m[0].length - 1, kleidia = [];
    let arxi = null;
    const b = sarosi(k, a, t => {
      if (arxi === null && /[{,\s]/.test(k[t - 1]) && /^color\s*:/.test(k.slice(t, t + 12))) arxi = t;
      else if (arxi !== null && k[t] === ',') { kleidia.push([arxi, t]); arxi = null; }
    });
    if (b < 0) continue;
    if (arxi !== null) kleidia.push([arxi, b]);
    perioxes.push(...kleidia);
  }
  return perioxes;
}
/** Βρίσκεται η θέση i μέσα σε ένθετη αγκύλη / παρένθεση (από την αρχή a); ό,τι είναι μέσα σε ένθετη κλήση δεν εξαιρείται. */
function entheto(k, a, i) {
  let vathos = 0;
  for (let t = a; t < i; t++) {
    const c = k[t];
    if (c === '\'' || c === '"' || c === '`') { const e = telosString(k, t); if (e >= i) return vathos > 0; t = e; continue; }
    if (c === '(' || c === '{' || c === '[') vathos++;
    else if (c === ')' || c === '}' || c === ']') vathos--;
  }
  return vathos > 0;
}
const mesa = (k, perioxes, i) => perioxes.some(([a, b]) => i >= a && i < b && !entheto(k, a, i));

/**
 * Οι παραβάσεις ενός αρχείου: hardcoded hex (3/4/6/8 ψηφία) σε ιδιότητα «ντυσίματος» (CSS `ιδιότητα:` ή, εισιτήριο 659,
 * `style.ιδιότητα =`), ή literal px σε border-radius/font-size. Η τιμή δεν περνά `;` (περνά `${…}` σε template literal).
 */
function parabaseis(keimeno, arxeio) {
  const vr = [];
  const anaArxeio = EIDIKOTITON_ANA_ARXEIO[arxeio];
  const three = perioxesThree(keimeno);
  const hex = '#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\\b';
  // εισιτήριο 658: ΟΛΑ τα hex της τιμής ως το `;`, όχι μόνο το πρώτο (μία φορά το καθένα, ακόμα κι αν το πιάνουν δύο ιδιότητες)
  const hexRe = /\b(?:background(?:-color)?|border(?:-color)?|color|box-shadow)\s*:/g, hexTimis = new RegExp(hex, 'g'), eidomena = new Set();
  const domRe = new RegExp(`\\.style\\.(?:color|background(?:Color)?|border(?:Color)?|boxShadow)\\s*=\\s*[^;\\n]*?${hex}`, 'g');
  let m;
  while ((m = hexRe.exec(keimeno))) {
    const arxi = m.index + m[0].length, telos = keimeno.indexOf(';', arxi);
    const timi = keimeno.slice(arxi, telos < 0 ? keimeno.length : telos);
    let x;
    hexTimis.lastIndex = 0;
    while ((x = hexTimis.exec(timi))) {
      const thesi = arxi + x.index + 1, h = x[1].toLowerCase();
      if (eidomena.has(thesi)) continue;
      eidomena.add(thesi);
      if (h.length === 6 && (EIDIKOTITON.has(h) || SYMVASI_EPILOGIS.has(h) || anaArxeio?.has(h))) continue;
      if (mesa(keimeno, three, thesi)) continue;
      vr.push(`hex #${h}`);
    }
  }
  while ((m = domRe.exec(keimeno))) {
    const h = m[1].toLowerCase();
    if (h.length === 6 && (EIDIKOTITON.has(h) || SYMVASI_EPILOGIS.has(h) || anaArxeio?.has(h))) continue;
    vr.push(`hex #${h}`);
  }
  const pxRe = /\b(border-radius|font-size)\s*:\s*([0-9.]+px)\b/g;
  while ((m = pxRe.exec(keimeno))) vr.push(`${m[1]}:${m[2]}`);
  // εισιτήριο 658: και το μέγεθος μέσα στη συντομογραφία `font:` (όχι το ύψος γραμμής μετά το `/`)
  const fontRe = /\bfont\s*:\s*['"`]?\s*(?:\d00\s+|var\(--fw-[a-z]+\)\s+)?([0-9.]+px)/g;
  while ((m = fontRe.exec(keimeno))) vr.push(`font:${m[1]}`);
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
    const vr = parabaseis(readFileSync(path.join(PUBLIC, f), 'utf8'), f);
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
  // ένθετο αντικείμενο μέσα στο υλικό δεν εξαιρείται
  assert.deepEqual(parabaseis("new THREE.MeshBasicMaterial({ userData: { style: { color: '#123456' } } })"), ['hex #123456']);
  // αγκύλη μέσα σε string δεν χαλά το ταίριασμα: ό,τι ακολουθεί το υλικό κοκκινίζει
  assert.deepEqual(parabaseis("new THREE.MeshBasicMaterial({ name: '{(', color: '#999999' });\nel.style.cssText = 'color:#123456';"), ['hex #123456']);
  // κλήση που δεν κλείνει δεν εξαιρεί τίποτα
  assert.deepEqual(parabaseis("new THREE.MeshBasicMaterial({ color: '#999999'"), ['hex #999999']);
});

test('ADR-0017 (εισιτήριο 659): hex μετά από ${…} σε template literal πιάνεται', () => {
  assert.deepEqual(parabaseis("el.style.cssText = `background:${x || '#123456'}`;"), ['hex #123456']);
  assert.deepEqual(parabaseis("const s = `color:${ok ? '#fff' : '#000'}`;"), ['hex #fff', 'hex #000']);   // εισιτήριο 658: και το 2ο
  assert.deepEqual(parabaseis("el.style.color = `${ok ? '#fff' : 'red'}`;"), ['hex #fff']);
});

test('ADR-0017 (εισιτήριο 658): px στο μέγεθος της συντομογραφίας font: πιάνεται, όχι στο ύψος γραμμής', () => {
  assert.deepEqual(parabaseis("el.style.font = 'x'; const s = { font: '600 13px/1.3 system-ui, sans-serif' };"), ['font:13px']);
  assert.deepEqual(parabaseis('.a{font:12.5px/1.35 system-ui,sans-serif}'), ['font:12.5px']);
  assert.deepEqual(parabaseis('.a{font:var(--fw-bold) 11px var(--font)}'), ['font:11px']);
  assert.deepEqual(parabaseis('.a{font:var(--fw-regular) var(--fs-xs)/18px var(--font)}'), []);
  assert.deepEqual(parabaseis('.a{font-size:var(--fs-xs);font-weight:600}'), []);
});

test('ADR-0017 (εισιτήριο 658): η εξαίρεση THREE δεν καλύπτει ένθετη κλήση, ούτε τα επόμενα hex της ίδιας τιμής', () => {
  // hex μέσα σε κλήση ΜΕΣΑ στην τιμή του color του υλικού: δεν είναι το χρώμα του υλικού
  assert.deepEqual(parabaseis("new THREE.MeshBasicMaterial({ color: f({ background: '#123456' }) });"), ['hex #123456']);
  assert.deepEqual(parabaseis("new THREE.Color(f({ background: '#abcdef' }));"), ['hex #abcdef']);
  // η ίδια η τιμή του χρώματος (και με τελεστή ?:) μένει εξαιρεμένη
  assert.deepEqual(parabaseis("new THREE.MeshBasicMaterial({ color: ok ? '#123456' : '#654321' });"), []);
  assert.deepEqual(parabaseis("const c = new THREE.Color(ok ? '#123456' : '#654321');"), []);
  // μετά από εξαίρεση, το επόμενο hex της ίδιας τιμής (εκτός υλικού) πιάνεται
  assert.deepEqual(parabaseis("new THREE.MeshBasicMaterial({ color: '#123456' }), el.dataset.x = { color: '#abcdef' };"), ['hex #abcdef']);
});

test('ADR-0017: η εξαίρεση EIDIKOTITON_ANA_ARXEIO είναι ανά αρχείο, όχι global', () => {
  assert.deepEqual(parabaseis('color: #999999;', 'v3/koufomata3d.js'), []);
  assert.deepEqual(parabaseis('color: #5aa0e6;', 'v3/xoroi3d.js'), []);
  // το ίδιο hex σε άλλο αρχείο ΔΕΝ εξαιρείται — παραμένει παράβαση (ντύσιμο διεπαφής, όχι δεδομένο 3D).
  assert.deepEqual(parabaseis('color: #999999;', 'v3/kapoio_allo.js'), ['hex #999999']);
  assert.deepEqual(parabaseis('color: #5aa0e6;', 'v3/kapoio_allo.js'), ['hex #5aa0e6']);
});
