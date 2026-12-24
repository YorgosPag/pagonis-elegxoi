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

/** Οι παραβάσεις ενός αρχείου: hardcoded hex (3/4/6/8 ψηφία) σε ιδιότητα «ντυσίματος», ή literal px σε border-radius/font-size. */
function parabaseis(keimeno, arxeio) {
  const vr = [];
  const anaArxeio = EIDIKOTITON_ANA_ARXEIO[arxeio];
  const hexRe = /\b(?:background(?:-color)?|border(?:-color)?|color|box-shadow)\s*:\s*[^;]*?#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b/g;
  let m;
  while ((m = hexRe.exec(keimeno))) {
    const hex = m[1].toLowerCase();
    if (hex.length === 6 && (EIDIKOTITON.has(hex) || SYMVASI_EPILOGIS.has(hex) || anaArxeio?.has(hex))) continue;
    vr.push(`hex #${hex}`);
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

test('ADR-0017: η εξαίρεση EIDIKOTITON_ANA_ARXEIO είναι ανά αρχείο, όχι global', () => {
  assert.deepEqual(parabaseis('color: #999999;', 'v3/koufomata3d.js'), []);
  assert.deepEqual(parabaseis('color: #5aa0e6;', 'v3/xoroi3d.js'), []);
  // το ίδιο hex σε άλλο αρχείο ΔΕΝ εξαιρείται — παραμένει παράβαση (ντύσιμο διεπαφής, όχι δεδομένο 3D).
  assert.deepEqual(parabaseis('color: #999999;', 'v3/kapoio_allo.js'), ['hex #999999']);
  assert.deepEqual(parabaseis('color: #5aa0e6;', 'v3/kapoio_allo.js'), ['hex #5aa0e6']);
});
