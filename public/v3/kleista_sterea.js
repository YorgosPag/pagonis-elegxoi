// Ποιο στερεό κλείνει πραγματικά, και πώς κλείνει στην τομή ό,τι δεν κλείνει. Χωρίς three.js και χωρίς DOM (ελέγχεται στη node).
// Το stencil του gemisma.js μετρά πόσες όψεις μπαίνουν και βγαίνουν: είναι σωστό σε όλη την οθόνη μόνο όταν ΚΑΘΕ ακμή έχει τόσα
// τρίγωνα προς τη μία φορά όσα και προς την άλλη. Αλλιώς το υπόλοιπο βάφει έξω από το επίπεδο της τομής, πάνω στις όψεις.
import { emvado2d, provoli2d } from './tomi_iso.js';

/** μ.· μέσο πάχος πολυγώνου (2 × εμβαδό / περίμετρος) ως το οποίο συμπληρώνεται μία πλευρά που λείπει. Σχεδιαστική τιμή: τοίχοι, πλάκες, κολόνες ναι, δωμάτιο όχι. */
export const MEGISTO_PAXOS_KLEISIMATOS = 0.5;
/** Συνημίτονο: η πλευρά που λείπει είναι κάθετη (±5°) στις δύο γειτονικές της. Σχεδιαστική τιμή. */
const ANOXI_KATHETOTITAS = Math.sin(5 * Math.PI / 180);

const anakatepse = (h, x) => { h = Math.imul(h ^ x, 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h, 0x85EBCA77); return (h ^ (h >>> 13)) >>> 0; };

/**
 * Τα στοιχεία που ΔΕΝ είναι κλειστά στερεά: κάποια ακμή δεν ισορροπεί (λείπει όψη, ή γειτονικά τρίγωνα έχουν αντίθετη φορά).
 * Στερεό ολόκληρο ανάποδο ισορροπεί. Χωρίς πίνακα ακμών: κάθε ακμή α→β μετρά +h, η β→α −h, και το άθροισμα είναι 0 όταν ισορροπούν όλες
 * (h 32 bit, άρα λάθος «κλειστό» με πιθανότητα περίπου 1 στα 4 δισ.). Ίδιο σημείο = ίδιες συντεταγμένες.
 * thesi: x, y, z ανά σημείο · deiktes: 3 ανά τρίγωνο · fid: στοιχείο ανά σημείο → Set.
 */
export function denKleinoun(thesi, deiktes, fid) {
  const n = fid.length, h = new Uint32Array(n), dekadikos = new Float32Array(1), bits = new Uint32Array(dekadikos.buffer), ypoloipo = new Map();
  for (let i = 0; i < n; i++) {
    let x = 1;
    for (let k = 0; k < 3; k++) { dekadikos[0] = thesi[i * 3 + k] + 0; x = anakatepse(x, bits[0]); }   // + 0: το −0 γίνεται 0
    h[i] = x;
  }
  for (let t = 0; t + 2 < deiktes.length; t += 3) {
    let s = 0;
    for (let k = 0; k < 3; k++) {
      const a = h[deiktes[t + k]], b = h[deiktes[t + (k + 1) % 3]];
      if (a !== b) s += a < b ? anakatepse(anakatepse(2, a), b) : -anakatepse(anakatepse(2, b), a);
    }
    const id = fid[deiktes[t]];
    ypoloipo.set(id, (ypoloipo.get(id) ?? 0) + s);
  }
  return new Set([...ypoloipo].filter(([, s]) => s !== 0).map(([id]) => id));
}

const temnontai = (a, b, c, d) => {
  const f = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return f(a, b, c) * f(a, b, d) < 0 && f(c, d, a) * f(c, d, b) < 0;
};

/**
 * Ανοιχτή αλυσίδα της τομής που της λείπει ΜΙΑ πλευρά (π.χ. πλάκα εξώστη χωρίς κάτω όψη, κομμάτι χωρίς σόκορο): τα δύο άκρα ενώνονται
 * με ευθεία; Ναι μόνο όταν η ευθεία είναι κάθετη στις γειτονικές πλευρές, δεν κόβει καμία άλλη, και το πολύγωνο είναι λεπτό.
 */
export function leipeiMiaPlevra(simeia, normal, megistoPaxos = MEGISTO_PAXOS_KLEISIMATOS) {
  if (simeia.length < 4) return false;
  const p = provoli2d(simeia, normal), n = p.length, d = (a, b) => [b[0] - a[0], b[1] - a[1]], m = v => Math.hypot(...v);
  const xordi = d(p[n - 1], p[0]);
  for (const akri of [d(p[0], p[1]), d(p[n - 2], p[n - 1])]) if (!(Math.abs(xordi[0] * akri[0] + xordi[1] * akri[1]) <= ANOXI_KATHETOTITAS * m(xordi) * m(akri))) return false;
  let perimetros = m(xordi);
  for (let i = 0; i + 1 < n; i++) { perimetros += m(d(p[i], p[i + 1])); if (temnontai(p[n - 1], p[0], p[i], p[i + 1])) return false; }
  return perimetros > 0 && 2 * Math.abs(emvado2d(p)) / perimetros <= megistoPaxos;
}
