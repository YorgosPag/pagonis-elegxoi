// ΜΕΛ-ΕΞΩΣΤ-02: η σελίδα μελέτης (public/meleti.html) παίρνει το σχήμα του εξώστη από μία συνάρτηση,
// με το πολύγωνο balc_p όταν υπάρχει (π.χ. εξώστης σε σχήμα Γ από δύο πλάκες) και το ορθογώνιο balc αλλιώς.
// Μόνο συνθετικά δεδομένα.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const selida = readFileSync(new URL('../../public/meleti.html', import.meta.url), 'utf8');

/** Η γραμμή `const <onoma>=...;` της σελίδας (μία φορά). */
function orismos(onoma) {
  const re = new RegExp(`^const ${onoma}=.*;$`, 'gm');
  const vrethikan = selida.match(re) || [];
  assert.equal(vrethikan.length, 1, `ένας ορισμός του ${onoma}`);
  return vrethikan[0];
}

/** Οι ορισμοί του εξώστη της σελίδας, για μια συνθετική μελέτη D. */
function exostis(D) {
  const kodikas = ['sximaExosti', 'EXO', 'EXO_ALLOI', 'EXO_BOX', 'embPoly', 'EXO_EMB', 'mesaSto', 'kentroExosti', 'RQP', 'BALCP'].map(orismos).join('\n');
  return new Function('D', `${kodikas}\nreturn { sximaExosti, EXO, HASB, EXO_ALLOI, embPoly, EXO_BOX, EXO_EMB, mesaSto, kentroExosti, BALCP };`)(D);
}

const ORTH = [100, 50, 400, 230]; // 300 × 180 εκ. = 5,40 τ.μ.
// σχήμα Γ: 400 × 100 κατά μήκος της πρόσοψης + 150 × 200 στη μία άκρη = 4,00 + 3,00 = 7,00 τ.μ.
const GAMMA = [[0, 0], [400, 0], [400, 300], [250, 300], [250, 100], [0, 100]];

test('ορθογώνιο χωρίς balc_p: ίδιες κορυφές με το RQ, ίδιο εμβαδόν και όρια με πριν', () => {
  const e = exostis({ balc: ORTH, parapets: [] });
  assert.equal(e.HASB, true);
  assert.deepEqual(e.EXO, [[100, 50], [400, 50], [400, 230], [100, 230]]);
  assert.deepEqual(e.EXO_BOX, ORTH);
  assert.equal(e.EXO_EMB.toFixed(2), (((ORTH[2] - ORTH[0]) * (ORTH[3] - ORTH[1])) / 1e4).toFixed(2));
  assert.deepEqual(e.BALCP(), [{ polys: [e.EXO], y0: -2, y1: 0 }]);
});

test('ορθογώνιο και ως balc_p: ίδιο αποτέλεσμα με το balc', () => {
  const p = [[100, 50], [400, 50], [400, 230], [100, 230]];
  const e = exostis({ balc: ORTH, balc_p: p, parapets: [] });
  assert.deepEqual(e.EXO, p);
  assert.equal(e.EXO_EMB.toFixed(2), '5.40');
});

test('σχήμα Γ: το πολύγωνο balc_p, εμβαδόν της επιφάνειας και όχι του κουτιού', () => {
  const e = exostis({ balc: [0, 0, 400, 100], balc_p: GAMMA, parapets: [[0, 90, 400, 100]] });
  assert.deepEqual(e.EXO, GAMMA);
  assert.equal(e.EXO_EMB.toFixed(2), '7.00');
  assert.deepEqual(e.EXO_BOX, [0, 0, 400, 300]);
  const iso = e.BALCP();
  assert.deepEqual(iso[0], { polys: [GAMMA], y0: -2, y1: 0 });
  assert.equal(iso.length, 2, 'και το στηθαίο');
});

test('σχήμα Γ: η ετικέτα μένει μέσα στο πολύγωνο', () => {
  const e = exostis({ balc_p: GAMMA, parapets: [] });
  const b = e.EXO_BOX;
  // το κέντρο του κουτιού κοντά στην πάνω πλευρά πέφτει στο κενό του Γ
  assert.equal(e.mesaSto((b[0] + b[2]) / 2, b[3] - 35, GAMMA), false);
  const [x, y] = e.kentroExosti(GAMMA);
  assert.equal(e.mesaSto(x, y, GAMMA), true);
});

test('στενό Γ: το κέντρο βάρους πέφτει έξω, η ετικέτα παίρνει σημείο μέσα στο σχήμα', () => {
  // δύο λεπτοί βραχίονες 1000 × 50 και 50 × 950: το κέντρο βάρους (~732, ~268) είναι στο κενό του Γ
  const STENO = [[0, 0], [1000, 0], [1000, 1000], [950, 1000], [950, 50], [0, 50]];
  const e = exostis({ balc_p: STENO, parapets: [] });
  const [x, y] = e.kentroExosti(STENO);
  assert.equal(e.mesaSto(x, y, STENO), true);
  assert.deepEqual([x, y], [975, 500]);
});

test('παλιά μελέτη χωρίς balc_p, ή άκυρο balc_p: το ορθογώνιο balc', () => {
  for (const balc_p of [undefined, [], [[0, 0], [1, 1]], [[0, 0], [1, 'α'], [2, 2]], 'όχι']) {
    const e = exostis({ balc: ORTH, balc_p, parapets: [] });
    assert.deepEqual(e.EXO_BOX, ORTH);
  }
});

test('χωρίς εξώστη: τίποτα για σχέδιο και απομόνωση', () => {
  const e = exostis({ parapets: [] });
  assert.equal(e.HASB, false);
  assert.equal(e.EXO, null);
  assert.equal(e.EXO_EMB, 0);
  assert.deepEqual(e.BALCP(), []);
});

test('σελίδα: πολύγωνο στην κάτοψη και εμβαδόν του πίνακα από το σχήμα, όχι γραμμένο', () => {
  assert.match(selida, /el\('polygon',\{points:EXO\.map/);
  assert.doesNotMatch(selida, /const b=D\.balc/);
  assert.doesNotMatch(selida, /\['Εμβαδόν','10,62 τ\.μ\.'\]/);
  assert.doesNotMatch(selida, /<td>10,62<\/td>/);
  assert.match(selida, /if\(HASB\)snAdd\(SNP,PP\(EXO\)\)/);
});

test('περισσότεροι εξώστες: ο δεύτερος σχεδιάζεται με δικό του εμβαδόν', () => {
  const b = [[500, 0], [600, 0], [600, 200], [500, 200]];
  const e = exostis({ balc_p: GAMMA, exostes: [{ p: GAMMA, area: 7 }, { p: b, area: 2 }], parapets: [] });
  assert.deepEqual(e.EXO_ALLOI, [b]);
  assert.equal(e.embPoly(b).toFixed(2), '2.00');
  assert.deepEqual(e.BALCP().map(x => x.polys[0]), [GAMMA, b]);
});

test('εξώστης χωρίς εμβαδόν ή null: κανένας εξώστης', () => {
  for (const balc of [[0, 0, 0, 0], null]) {
    const e = exostis({ balc, parapets: [] });
    assert.equal(e.HASB, false);
    assert.deepEqual(e.BALCP(), []);
  }
});

test('#1080 κουτί στήλης και προτοίχιο: δική τους στρώση, έξω από τον πίνακα επίπλων', () => {
  const kod = ['SYSK', 'KATASKEVI', 'FKEY'].map(orismos).join('\n');
  const FKEY = new Function(`${kod}\nreturn FKEY;`)();
  assert.equal(FKEY({ n: 'ΚΟΥΤΙ_ΣΤΗΛΗΣ', kwd: 'ΗΜ02', perigrafh: 'Κουτί 20×20' }), 'kataskeves');
  assert.equal(FKEY({ n: 'ΠΡΟΤΟΙΧΙΟ', kwd: 'ΗΜ03' }), 'kataskeves');
  assert.equal(FKEY({ n: 'ΚΑΝΑΠΕΣ', kwd: 'Ε01' }), 'epipla_e');
  assert.match(selida, /\['kataskeves','Κουτιά στηλών, προτοίχια'/);
  assert.match(selida, /'Έπιπλα':\(\)=>\{[^\n]*KATASKEVI\(f\)\)return/);
});
