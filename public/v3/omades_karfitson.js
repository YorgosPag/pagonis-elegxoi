// ΘΕΜ-ΚΑΡΦ-ΟΜΑΔΕΣ (Γιώργος 22/12/2026, όπως ACC Issues / BIMcollab / Revizto): ΟΜΑΔΟΠΟΙΗΣΗ (clustering) των καρφίτσων σε
// συντεταγμένες ΟΘΟΝΗΣ. Καρφίτσες που απέχουν λιγότερο από ~28 px γίνονται ΕΝΑΣ κύκλος με τον αριθμό τους· το χρώμα του κύκλου
// είναι η πιο «επείγουσα» κατάσταση της ομάδας (Ανοιχτό > Σε εξέλιξη > Προς έλεγχο > Κλειστό, η σειρά του ΣΥΝ-01).
// Καθαρή λογική, χωρίς DOM: η ίδια για 2D (κάτοψη, themata_katopsis.js) και 3D (karfitses.js).
// Αλγόριθμος: greedy με πλέγμα (κελί = ακτίνα), ΝΤΕΤΕΡΜΙΝΙΣΤΙΚΟΣ: η σειρά είναι πάντα (y, x, κλειδί), ανεξάρτητη από τη
// σειρά εισόδου. Κάθε σημείο χωρίς ομάδα γίνεται «σπόρος» και παίρνει όσα σημεία χωρίς ομάδα απέχουν < ακτίνα από αυτόν.
import { KATASTASEIS } from './themata.js';

/** px οθόνης: κάτω από αυτή την απόσταση δύο καρφίτσες γίνονται μία ομάδα. */
export const AKTINA_OMADAS = 28;
/** ms: ο υπολογισμός των ομάδων ξαναγίνεται το πολύ τόσο συχνά όσο κινείται η κάμερα / το ζουμ (throttle). */
export const DIASTIMA_OMADON = 120;

/** Η πιο επείγουσα κατάσταση μιας λίστας καταστάσεων (σειρά του ΣΥΝ-01)· null χωρίς καμία γνωστή. */
export function epeigousaKatastasi(katastaseis) {
  let i = Infinity;
  for (const k of katastaseis || []) { const j = KATASTASEIS.indexOf(k); if (j >= 0 && j < i) i = j; }
  return Number.isFinite(i) ? KATASTASEIS[i] : null;
}

/** «12 θέματα» / «1 θέμα»: το aria-label και το tooltip του κύκλου. */
export const etiketaOmadas = n => (n === 1 ? '1 θέμα' : `${n} θέματα`);

const sygkrine = (a, b) => a.y - b.y || a.x - b.x || (a.kleidi < b.kleidi ? -1 : a.kleidi > b.kleidi ? 1 : a.i - b.i);

/**
 * Ομάδες από σημεία οθόνης. simeia = [{x, y, ...}] (px)· kleidi(σημείο) → string για σταθερή σειρά (προεπιλογή: guid).
 * Επιστρέφει [{x, y, n, meli: [σημεία]}]: x, y = μέσος όρος των μελών. Σημεία με μη πεπερασμένες συντεταγμένες αγνοούνται.
 */
export function omadopoiisi(simeia, { aktina = AKTINA_OMADAS, kleidi = s => String(s?.guid ?? '') } = {}) {
  const s = (simeia || []).map((p, i) => ({ p, i, x: +p?.x, y: +p?.y, kleidi: kleidi(p) }))
    .filter(q => Number.isFinite(q.x) && Number.isFinite(q.y)).sort(sygkrine);
  if (!(aktina > 0)) return s.map(q => ({ x: q.x, y: q.y, n: 1, meli: [q.p] }));
  const keli = v => Math.floor(v / aktina), plegma = new Map(), r2 = aktina * aktina;
  for (const q of s) {
    const kl = `${keli(q.x)},${keli(q.y)}`;
    if (!plegma.has(kl)) plegma.set(kl, []);
    plegma.get(kl).push(q);
  }
  const pairnei = new Set(), omades = [];
  for (const q of s) {
    if (pairnei.has(q)) continue;
    const meli = [q]; pairnei.add(q);
    const kx = keli(q.x), ky = keli(q.y);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const o of plegma.get(`${kx + dx},${ky + dy}`) || []) {
        if (pairnei.has(o)) continue;
        const ax = o.x - q.x, ay = o.y - q.y;
        if (ax * ax + ay * ay < r2) { meli.push(o); pairnei.add(o); }
      }
    }
    meli.sort(sygkrine);
    omades.push({ x: meli.reduce((a, m) => a + m.x, 0) / meli.length, y: meli.reduce((a, m) => a + m.y, 0) / meli.length, n: meli.length, meli: meli.map(m => m.p) });
  }
  return omades;
}

/**
 * Throttle με τελική κλήση: fn τρέχει αμέσως, και μετά το πολύ μία φορά ανά ms· η τελευταία κλήση μέσα στο διάστημα δεν
 * χάνεται (τρέχει στο τέλος του), ώστε η τελική θέση της κάμερας / του ζουμ να έχει πάντα σωστές ομάδες.
 * Επιστρέφει συνάρτηση με .akyrosi() (για την καταστροφή).
 */
export function periorismos(fn, ms = DIASTIMA_OMADON, { xronos = () => Date.now(), xronometro = setTimeout, akyrosi = clearTimeout } = {}) {
  let teleytaio = -Infinity, anamoni = null;
  const trexe = () => { anamoni = null; teleytaio = xronos(); fn(); };
  const f = () => {
    const meine = teleytaio + ms - xronos();
    if (meine <= 0) { if (anamoni) { akyrosi(anamoni); anamoni = null; } trexe(); return; }
    if (!anamoni) anamoni = xronometro(trexe, meine);
  };
  f.akyrosi = () => { if (anamoni) akyrosi(anamoni); anamoni = null; };
  return f;
}
