// ADR-0010: η επισήμανση ανοίγματος της σελίδας μελέτης (public/meleti.html) δεν φτιάχνει δικό της όγκο 3D από τα
// ανοίγματα ή τα υπέρθυρα της μελέτης· στο 3D του IFC επιλέγει το στοιχείο του μοντέλου με το GlobalId (v3.epilogi).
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

/** Ψεύτικο document με μόνο τη γραμμή υποδείξεων (#hint) του 3D. */
function pseftikoDocument() {
  const hint = { hidden: true, textContent: '', attr: {}, setAttribute(k, v) { this.attr[k] = v; } };
  return { hint, document: { getElementById: (id) => (id === 'hint' ? hint : null) } };
}

/** Οι συναρτήσεις της επισήμανσης, με ψεύτικο v3 (V3S) για την επιλογή και ψεύτικο document για το μήνυμα. */
function synartiseis(V3S, document = pseftikoDocument().document) {
  const kodikas = ['gidsRefs', 'epilogiIfc', 'MHN_IFC', 'anoigmaIfc', 'oxiOgkos'].map(orismos).join('\n');
  return new Function('V3S', 'document', `${kodikas}\nreturn { gidsRefs, epilogiIfc, MHN_IFC, anoigmaIfc, oxiOgkos };`)(V3S, document);
}

/** Ψεύτικο v3.epilogi: το vres βρίσκει στοιχεία από χάρτη GlobalId → [{orofos, id}]. */
function pseftikoV3(xartis) {
  const kliseis = [];
  const epilogi = {
    vres: (g) => xartis[g] || [],
    polla: (lista, tropos, apo) => kliseis.push(['polla', lista, tropos, apo]),
    estiasi: () => kliseis.push(['estiasi']),
  };
  return { V3S: { epilogi }, kliseis };
}

test('gidsRefs: μαζεύει τα GlobalId από gid και gids, χωρίς διπλά και κενά', () => {
  const { gidsRefs } = synartiseis(null);
  assert.deepEqual(gidsRefs([{ gid: 'G1' }, { gids: ['G2', 'G1'] }, { gid: undefined }, {}]), ['G1', 'G2']);
  assert.deepEqual(gidsRefs(null), []);
});

test('epilogiIfc: επιλέγει τα στοιχεία του μοντέλου και εστιάζει', () => {
  const { V3S, kliseis } = pseftikoV3({ G1: [{ orofos: '1', id: 7 }], G2: [{ orofos: '1', id: 9 }] });
  const { epilogiIfc } = synartiseis(V3S);
  assert.equal(epilogiIfc(['G1', 'G2']), 'ok');
  assert.deepEqual(kliseis, [['polla', [{ orofos: '1', id: 7 }, { orofos: '1', id: 9 }], 'nea', 'meleti'], ['estiasi']]);
});

test('epilogiIfc: χωρίς GlobalId, χωρίς στοιχείο στο μοντέλο ή χωρίς v3 δεν αλλάζει την επιλογή', () => {
  const { V3S, kliseis } = pseftikoV3({});
  assert.equal(synartiseis(V3S).epilogiIfc(['G9']), 'den');
  assert.equal(synartiseis(V3S).epilogiIfc([]), 'xoris');
  assert.deepEqual(kliseis, []);
  assert.equal(synartiseis(null).epilogiIfc(['G1']), 'fortosi');
});

test('anoigmaIfc: όταν δεν επισημαίνεται, ο χρήστης βλέπει μήνυμα (όχι σιωπηλά τίποτα)', () => {
  for (const [V3S, gids, kodikos] of [[pseftikoV3({}).V3S, [], 'xoris'], [pseftikoV3({}).V3S, ['G9'], 'den'], [null, ['G1'], 'fortosi']]) {
    const { hint, document } = pseftikoDocument();
    const f = synartiseis(V3S, document);
    assert.equal(f.anoigmaIfc(gids), kodikos);
    assert.equal(hint.hidden, false);
    assert.equal(hint.textContent, f.MHN_IFC[kodikos]);
    assert.ok(hint.textContent.length > 10);
    assert.equal(hint.attr.role, 'status');
  }
  const { V3S } = pseftikoV3({ G1: [{ orofos: '1', id: 7 }] });
  const { hint, document } = pseftikoDocument();
  assert.equal(synartiseis(V3S, document).anoigmaIfc(['G1']), 'ok');
  assert.equal(hint.hidden, true, 'χωρίς μήνυμα όταν βρέθηκε');
  assert.equal(hint.textContent, '');
});

test('oxiOgkos: ανοίγματα και υπέρθυρα της μελέτης δεν παίρνουν όγκο 3D, οι ζώνες ναι', () => {
  const { oxiOgkos } = synartiseis(null);
  assert.equal(oxiOgkos({ gid: 'G1' }), false);
  assert.equal(oxiOgkos({ t: 'a' }), false);
  assert.equal(oxiOgkos({ p2: 1 }), false);
  assert.equal(oxiOgkos({ t: 'z' }), true);
});

test('ο όγκος επισήμανσης (hl3) περνά από το oxiOgkos πριν από το ExtrudeGeometry', () => {
  const hl3 = selida.match(/^const hl3=.*$\n.*$/m)[0];
  assert.match(hl3, /\]\)\.filter\(oxiOgkos\)\.forEach\(r=>r\.polys\.forEach/);
  assert.ok(hl3.indexOf('.filter(oxiOgkos)') < hl3.indexOf('ExtrudeGeometry'));
});

test('οι αναφορές ανοιγμάτων κρατούν το GlobalId και τα υπέρθυρα μένουν μόνο στην κάτοψη', () => {
  assert.match(selida, /D\.anoigmata\.forEach\(a=>addN\(a\.n,'a',a\.sec,0,\(a\.hl\|\|220\),a\.global_id\)\)/);
  assert.match(selida, /y1:a\.hl\|\|220,t:'a',gid:a\.global_id\}\)\)/);
  assert.match(selida, /D\.lintels\.filter\(q=>q\[5\]===r\[0\]\)\.map\(q=>\(\{polys:\[RQP\(q\)\],y0:0,y1:q\[4\],p2:1\}\)\)/);
  assert.match(selida, /mt:s\.m,pad:s\.pad,gids:gidsRefs\(s\.P\),ano:s\.P\.some\(r=>r\.t==='a'\),/);
});

test('στο 3D του IFC η γραμμή και το εύρημα επιλέγουν το στοιχείο του μοντέλου', () => {
  assert.match(selida, /function act3d\(i\)\{if\(i==null\)return;const g=GEO\[i\];if\(g&&g\.ano&&anoigma3d\(g\)!==null\)return;/);
  assert.match(selida, /if\(mode3\)\{if\(naiV3\(\)\)\{if\(f\.refs\.some\(r=>r\.t==='a'\)\)anoigmaIfc\(gidsRefs\(f\.refs\)\);return\}/);
  assert.match(selida, /if\(g&&g\.bb\)\{if\(!g\.ano\)hl3\(/);
});

/** Η πρώτη γραμμή της act3d (κλάδοι ανοίγματος και «φύλλου»), κλεισμένη ως συνάρτηση. */
function act3dGrammi() {
  const grammi = selida.match(/^function act3d\(i\)\{.*$/m)[0];
  return `${grammi}}`;
}

/** Ο ορισμός `const <onoma>=...;` μέσα σε γραμμή με πολλούς ορισμούς (π.χ. neo3, naiV3). */
function esoterikos(onoma) {
  const vrethikan = selida.match(new RegExp(`const ${onoma}=[^;]*;`, 'g')) || [];
  assert.equal(vrethikan.length, 1, `ένας ορισμός του ${onoma}`);
  return vrethikan[0];
}

/**
 * Η act3d της σελίδας σε ψεύτικο περιβάλλον: ξεκινά από την κάτοψη (mode3=false). Η ψεύτικη setMode(true) «φορτώνει»
 * το 3D του IFC (V3P) και επιστρέφει υπόσχεση, όπως η setMode της σελίδας. `fortonei`: false = καμία βιβλιοθήκη 3D
 * του IFC (window.MELETI3D), 'xoris-v3s' = φορτώνει το πλαίσιο αλλά όχι ακόμη η επιλογή (V3S).
 */
function act3dPerivallon({ GEO, xartis = {}, fortonei = true }) {
  const { hint, document } = pseftikoDocument();
  const { V3S, kliseis } = pseftikoV3(xartis);
  const katastasi = { mode3: false, V3P: null, SXHM: false, setMode: [], hl3: 0 };
  const window = { MELETI3D: fortonei ? {} : undefined };
  const kodikas = [esoterikos('neo3'), esoterikos('naiV3'), ...['gidsRefs', 'epilogiIfc', 'MHN_IFC', 'anoigmaIfc', 'anoigma3d'].map(orismos), act3dGrammi()].join('\n');
  const ftiakse = new Function('k', 'window', 'document', 'GEO', 'V3Sarxiko', `
    let mode3 = false, V3P = null, SXHM = false, V3S = null, R = null;
    const setMode = (m) => { k.setMode.push(m); mode3 = m; k.mode3 = m;
      if (!(m && window.MELETI3D && !SXHM)) return undefined;
      return Promise.resolve().then(() => { V3P = {}; k.V3P = V3P; if (k.meV3S) V3S = V3Sarxiko; });
    };
    const clrHL = () => {}, hl3 = () => { k.hl3++; }, fly3 = () => {};
    ${kodikas}
    return { act3d, anoigma3d };`);
  katastasi.meV3S = fortonei !== 'xoris-v3s';
  const f = ftiakse(katastasi, window, document, GEO, V3S);
  return { ...f, hint, kliseis, katastasi };
}

test('act3d από την κάτοψη: ανοίγει το 3D του IFC και επιλέγει το άνοιγμα μόλις φορτώσει', async () => {
  const GEO = { 4: { ano: true, gids: ['G1'], f: { refs: [{ t: 'a', gid: 'G1' }] } } };
  const p = act3dPerivallon({ GEO, xartis: { G1: [{ orofos: '1', id: 7 }] } });
  assert.equal(p.katastasi.mode3, false);
  p.act3d(4);
  assert.deepEqual(p.katastasi.setMode, [true], 'πρώτα ανοίγει το 3D');
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(p.kliseis, [['polla', [{ orofos: '1', id: 7 }], 'nea', 'meleti'], ['estiasi']]);
  assert.equal(p.hint.textContent, '');
  assert.equal(p.katastasi.hl3, 0, 'κανένας όγκος της μελέτης για το άνοιγμα');
});

test('act3d από την κάτοψη: αν η επιλογή του 3D δεν είναι έτοιμη, μήνυμα «φορτώνει ακόμη» (όχι σιωπή)', async () => {
  const GEO = { 4: { ano: true, gids: ['G1'], f: { refs: [{ t: 'a', gid: 'G1' }] } } };
  const p = act3dPerivallon({ GEO, xartis: { G1: [{ orofos: '1', id: 7 }] }, fortonei: 'xoris-v3s' });
  const apotelesma = p.act3d(4);
  assert.equal(apotelesma, undefined);
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(p.kliseis, []);
  assert.equal(p.hint.hidden, false);
  assert.match(p.hint.textContent, /φορτώνει ακόμη/);
});

test('act3d από την κάτοψη: χωρίς GlobalId ή χωρίς στοιχείο στο μοντέλο, μήνυμα μετά τη φόρτωση', async () => {
  for (const [gids, kodikos] of [[[], /δεν έχει GlobalId/], [['G9'], /δεν βρέθηκε/]]) {
    const p = act3dPerivallon({ GEO: { 4: { ano: true, gids, f: { refs: [{ t: 'a' }] } } } });
    p.act3d(4);
    await new Promise((r) => setTimeout(r, 0));
    assert.match(p.hint.textContent, kodikos);
    assert.deepEqual(p.kliseis, []);
  }
});

test('act3d: χωρίς 3D του IFC το άνοιγμα ακολουθεί τον παλιό δρόμο (σχηματικό), χωρίς επιλογή IFC', async () => {
  const GEO = { 4: { ano: true, gids: ['G1'], f: { refs: [{ t: 'a', gid: 'G1' }] } } };
  const p = act3dPerivallon({ GEO, xartis: { G1: [{ orofos: '1', id: 7 }] }, fortonei: false });
  assert.equal(p.anoigma3d(GEO[4]), null);
  p.act3d(4);
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(p.kliseis, []);
  assert.deepEqual(p.katastasi.setMode, [true], 'μόνο ο κλάδος «φύλλου» της act3d');
});

test('act3d: όταν το 3D του IFC είναι ήδη ανοιχτό, επιλέγει αμέσως χωρίς νέο setMode', () => {
  const GEO = { 4: { ano: true, gids: ['G1'], f: { refs: [{ t: 'a', gid: 'G1' }] } } };
  const p = act3dPerivallon({ GEO, xartis: { G1: [{ orofos: '1', id: 7 }] } });
  p.act3d(4);
  return new Promise((r) => setTimeout(r, 0)).then(() => {
    p.kliseis.length = 0;
    p.act3d(4);
    assert.deepEqual(p.katastasi.setMode, [true], 'κανένα δεύτερο setMode');
    assert.equal(p.kliseis.length, 2, 'polla και estiasi αμέσως');
  });
});

test('anoigmaIfc: το μήνυμα αποτυχίας φεύγει με την επόμενη επιτυχημένη επιλογή, άλλο κείμενο μένει', () => {
  const { V3S } = pseftikoV3({ G1: [{ orofos: '1', id: 7 }] });
  const { hint, document } = pseftikoDocument();
  const f = synartiseis(V3S, document);
  assert.equal(f.anoigmaIfc(['G9']), 'den');
  assert.equal(hint.textContent, f.MHN_IFC.den);
  assert.equal(f.anoigmaIfc(['G1']), 'ok');
  assert.equal(hint.textContent, '');
  hint.textContent = 'άλλη υπόδειξη';
  f.anoigmaIfc(['G1']);
  assert.equal(hint.textContent, 'άλλη υπόδειξη');
});

test('setMode και v3Meletis επιστρέφουν την υπόσχεση φόρτωσης του 3D του IFC', () => {
  assert.match(selida, /^const v3Meletis=on=>\{if\(!on\)\{if\(V3P\)V3P\.deixe\(false\);return\}return\(V3P\?Promise\.resolve\(V3P\):import\(/m);
  assert.match(orismos('setMode'), /if\(neo3\(m\)\)\{document\.getElementById\('three'\)\.hidden=true;return v3Meletis\(true\)\}/);
});
