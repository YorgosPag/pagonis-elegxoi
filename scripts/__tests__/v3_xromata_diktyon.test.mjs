// ΟΜΑΔ-08: κάθε γνωστό δίκτυο και κάθε εκσκαφή έχει δικό του χρώμα στα «Επίπεδα» (xromata_diktyon.js), που φαίνεται πάνω στο
// φόντο και ξεχωρίζει από τα άλλα της ομάδας του· στα «Υλικά» κανένα στοιχείο δικτύου δεν χάνεται στο χαρτί.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FONTO_KAMVA, FONTO_KAMVA_SKOTEINO } from '../../public/v3/fonto_kamva.js';
import { PROTHEMATA } from '../../public/v3/prothemata_epipedon.js';
import { ORIO_GRAFIKON, antithesi } from '../../public/v3/sxediasi.js';
import { analysiEpipedou, xromaEpipedou } from '../../public/v3/taxinomisi_epipedon.js';
import { XROMATA_DIKTYON, meAntithesi, xromaYlikouDiktyou } from '../../public/v3/xromata_diktyon.js';

const XARTI = /--paper:light-dark\((#[0-9a-f]{6}),(#[0-9a-f]{6})\)/.exec(readFileSync(new URL('../../public/koino.css', import.meta.url), 'utf8')).slice(1, 3);
/** Κάθε φόντο που μπορεί να έχει το 3D (η σελίδα δίνει το --paper, αλλιώς FONTO_KAMVA). */
const FONTA = [...XARTI, FONTO_KAMVA, FONTO_KAMVA_SKOTEINO];

// Διαφορά χρωμάτων στο OKLab (Ottosson 2020)· περίπου 0,02 είναι η μικρότερη που ξεχωρίζει το μάτι. Αχρωματοψία: Machado κ.ά. 2009.
const grammiko = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const pollaplasio = (M, v) => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const oklab = rgb => pollaplasio([[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]],
  pollaplasio([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]], rgb).map(Math.cbrt));
const KANONIKI = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const DEYTERANOPIA = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]];
const PROTANOPIA = [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]];
const diafora = (a, b, orasi = KANONIKI) => {
  const [x, y] = [a, b].map(h => oklab(pollaplasio(orasi, grammiko(h)).map(v => Math.min(1, Math.max(0, v)))));
  return Math.hypot(...x.map((v, i) => v - y[i]));
};
const ORIO_OMADAS = 0.06, ORIO_GEITONA = 0.1, ORIO_ENTONIS = 0.3, ORIO_AXROMATOPSIAS = 0.15;

const DIKTYA = PROTHEMATA.filter(p => p.omada === 'D' || p.omada === 'E');
const GNOSTA = DIKTYA.flatMap(p => Object.keys(p.eidi).map(e => p.prothema + e));
/** Όσα φαίνονται μαζί στη λίστα: η υποομάδα του δικτύου· οι εκσκαφές, οι στρώσεις και οι επιχώσεις ενός κτιρίου μαζί. */
const OMADES_LISTAS = Map.groupBy([...GNOSTA, 'ΕΚΣΚΑΦΗ_'], k => DIKTYA.filter(p => k.startsWith(p.prothema)).sort((a, b) => b.prothema.length - a.prothema.length)[0].ypo ?? 'Εκσκαφές');

test('κάθε γνωστό επίπεδο δικτύου και εκσκαφής έχει χρώμα στον κατάλογο, και ο κατάλογος δεν έχει άγνωστα', () => {
  assert.ok(GNOSTA.length > 70, `${GNOSTA.length} γνωστά επίπεδα`);
  assert.deepEqual(GNOSTA.filter(k => !/^#[0-9a-f]{6}$/.test(XROMATA_DIKTYON[k] ?? '')), []);
  assert.deepEqual(Object.keys(XROMATA_DIKTYON).filter(k => !GNOSTA.includes(k)), ['ΕΚΣΚΑΦΗ_']);
});

test('κανένα χρώμα κοντά στο φόντο: ≥ 3:1 στο φωτεινό και στο σκοτεινό θέμα (WCAG 2.2, 1.4.11)', () => {
  const xamila = Object.entries(XROMATA_DIKTYON).flatMap(([k, x]) => FONTA.filter(f => antithesi(x, f) < ORIO_GRAFIKON).map(f => `${k} ${x} σε ${f}: ${antithesi(x, f).toFixed(2)}`));
  assert.deepEqual(xamila, []);
});

test('κανένα χρώμα δύο φορές, κανένα ζευγάρι της ίδιας ομάδας όμοιο, και τα γειτονικά ξεχωρίζουν περισσότερο', () => {
  assert.equal(new Set(Object.values(XROMATA_DIKTYON)).size, Object.keys(XROMATA_DIKTYON).length);
  assert.ok(OMADES_LISTAS.size >= 9, [...OMADES_LISTAS.keys()].join(', '));
  const omoia = [];
  for (const kk of OMADES_LISTAS.values()) kk.forEach((a, i) => kk.slice(i + 1).forEach((b, j) => {
    const d = diafora(XROMATA_DIKTYON[a], XROMATA_DIKTYON[b]);
    if (d < (j === 0 ? ORIO_GEITONA : ORIO_OMADAS)) omoia.push(`${a} / ${b}: ${d.toFixed(3)}`);
  }));
  assert.deepEqual(omoia, []);
});

test('πρίζες και διακόπτες: δύο έντονα διαφορετικά, και με αχρωματοψία', () => {
  const [p, d] = ['ΠΡΙΖΕΣ', 'ΔΙΑΚΟΠΤΕΣ'].map(e => XROMATA_DIKTYON[`ΗΜ_ΙΣΧΥΡΑ_${e}`]);
  assert.ok(diafora(p, d) >= ORIO_ENTONIS, diafora(p, d).toFixed(3));
  for (const orasi of [DEYTERANOPIA, PROTANOPIA]) assert.ok(diafora(p, d, orasi) >= ORIO_AXROMATOPSIAS, diafora(p, d, orasi).toFixed(3));
});

test('οι οικογένειες της συνήθειας: απόχρωση του κύριου είδους κάθε δικτύου', () => {
  const apoxrosi = k => { const [, a, b] = oklab(grammiko(XROMATA_DIKTYON[k])); return (Math.atan2(b, a) * 180 / Math.PI + 360) % 360; };
  const ORIA = { ΗΜ_ΟΜΒΡΙΑ_ΣΩΛΗΝΕΣ: [220, 250], ΗΜ_ΑΠΟΧΕΤΕΥΣΗ_ΑΚΑΘΑΡΤΑ: [45, 70], ΗΜ_ΑΠΟΧΕΤΕΥΣΗ_ΑΕΡΙΣΜΟΣ: [130, 160], ΗΜ_ΑΕΡΙΣΜΟΣ_ΚΟΥΖΙΝΑ: [130, 160],
    ΗΜ_ΙΣΧΥΡΑ_ΚΑΛΩΔΙΑ: [20, 40], ΗΜ_ΙΣΧΥΡΑ_ΣΧΑΡΕΣ_ΚΑΝΑΛΙΑ: [40, 65], ΗΜ_ΑΣΘΕΝΗ_ΚΑΛΩΔΙΑ: [245, 270], ΗΜ_ΑΣΘΕΝΗ_ΘΥΡΟΤΗΛΕΟΡΑΣΗ: [290, 315],
    ΗΜ_ΥΔΡΕΥΣΗ_ΚΡΥΟ: [245, 270], ΗΜ_ΥΔΡΕΥΣΗ_ΖΕΣΤΟ: [15, 35] };
  assert.deepEqual(Object.entries(ORIA).filter(([k, [a, b]]) => apoxrosi(k) < a || apoxrosi(k) > b).map(([k]) => `${k}: ${apoxrosi(k).toFixed(0)}`), []);
});

test('η λίστα, το δέντρο και το 3D παίρνουν το χρώμα του καταλόγου, όποιο κι αν γράφει το μοντέλο, ίδιο σε κάθε κτίριο', () => {
  const PRIZES = 'ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ', x = XROMATA_DIKTYON;
  assert.equal(xromaEpipedou(PRIZES, { [PRIZES]: '#f8f8f0' }), x[PRIZES]);
  assert.equal(xromaEpipedou(PRIZES), x[PRIZES]);
  assert.deepEqual(['ΕΚΣΚΑΦΗ_ΥΠΟΓΕΙΟ_Α', 'ΕΚΣΚΑΦΗ_ΥΠΟΓΕΙΟ_Β'].map(k => xromaEpipedou(k, { [k]: '#ffffff' })), Array(2).fill(x.ΕΚΣΚΑΦΗ_ΥΠΟΓΕΙΟ));
  assert.equal(xromaEpipedou('ΕΚΣΚΑΦΗ_ΑΡΜΟΣ_ΑΒ'), x.ΕΚΣΚΑΦΗ_);
  assert.equal(xromaEpipedou('ΕΚΣΚΑΦΗ_ΔΙΚΤΥΩΝ_ΟΜΒΡΙΑ'), x.ΕΚΣΚΑΦΗ_ΔΙΚΤΥΩΝ_ΟΜΒΡΙΑ);
});

test('νέο είδος χωρίς γραμμή στον κατάλογο: το χρώμα του μοντέλου, φερμένο εκεί που φαίνεται και στα δύο θέματα', () => {
  for (const [k, montelou] of [['ΗΜ_ΙΣΧΥΡΑ_ΔΟΚΙΜΗ', '#ffffff'], ['ΗΜ_ΔΟΚΙΜΗ', '#000000'], ['ΣΤΡΩΣΗ_ΔΟΚΙΜΗ_Α', '#fdf6b0'], ['ΗΜ_ΟΜΒΡΙΑ', undefined]]) {
    const x = xromaEpipedou(k, { [k]: montelou });
    for (const f of FONTA) assert.ok(antithesi(x, f) >= ORIO_GRAFIKON, `${k}: ${x} σε ${f}`);
    assert.equal(xromaEpipedou(k, { [k]: x }), x, 'δεύτερο πέρασμα (πυρήνας, μετά λίστα): ίδιο χρώμα');
  }
  assert.equal(xromaEpipedou('ΗΜ_ΙΣΧΥΡΑ_ΔΟΚΙΜΗ', { ΗΜ_ΙΣΧΥΡΑ_ΔΟΚΙΜΗ: '#c44848' }), '#c44848', 'όσο φαίνεται, μένει');
});

test('ό,τι δεν είναι δίκτυο ή εκσκαφή κρατά το χρώμα του μοντέλου', () => {
  for (const k of ['ΦΕΡΩΝ', 'ΦΩΤΙΣΤΙΚΑ', 'ΕΔΑΦΟΣ_ΦΥΣΙΚΟ', 'ΣΤΑΘΜΕΥΣΗ_ΔΙΑΓΡΑΜΜΙΣΗ', 'ΠΕΡΙΦΡΑΞΗ_ΠΥΛΕΣ', 'ΑΓΝΩΣΤΟ']) assert.equal(xromaEpipedou(k, { [k]: '#fafafa' }), '#fafafa', k);
});

test('«Υλικά»: η άσπρη πρίζα γίνεται γκρι στο άσπρο χαρτί, μένει άσπρη στο σκοτεινό, και ο άσπρος τοίχος δεν αλλάζει', () => {
  const PRIZA = analysiEpipedou('ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ'), ASPRO = '#f8f8f8';
  const gkri = xromaYlikouDiktyou(PRIZA, ASPRO, () => 'rgb(255, 255, 255)');   // έτσι το δίνει το getComputedStyle της σελίδας
  assert.ok(antithesi(gkri, '#ffffff') >= ORIO_GRAFIKON, gkri);
  assert.match(gkri, /^#(..)\1\1$/, 'ουδέτερο γκρι');
  assert.equal(xromaYlikouDiktyou(PRIZA, ASPRO, () => FONTO_KAMVA_SKOTEINO), ASPRO);
  assert.equal(xromaYlikouDiktyou(analysiEpipedou('ΤΟΙΧΟΠΟΙΙΕΣ'), ASPRO, () => assert.fail('το φόντο δεν χρειάζεται')), ASPRO);
});

test('meAntithesi: σκουραίνει σε φωτεινό, ανοίγει σε σκούρο, αφήνει ό,τι φαίνεται και ό,τι δεν διαβάζεται', () => {
  assert.equal(meAntithesi('#1a73d9', '#ffffff'), '#1a73d9');
  assert.ok(antithesi(meAntithesi('#101020', '#0b1d30'), '#0b1d30') >= ORIO_GRAFIKON);
  assert.equal(meAntithesi('red', '#ffffff'), 'red');
  assert.ok(antithesi(meAntithesi('#ffffff', ''), FONTO_KAMVA) >= ORIO_GRAFIKON, 'χωρίς φόντο: το κοινό του καμβά');
});
