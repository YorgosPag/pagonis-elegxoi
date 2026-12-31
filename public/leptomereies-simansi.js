// Η σήμανση κατάστασης ΠΑΝΩ στο φύλλο: μπαίνει μέσα στο SVG πριν γίνει εικόνα, άρα είναι ίδια στην οθόνη, στην εκτύπωση και
// στο PDF, και δεν χάνεται όταν το αρχείο φύγει από τη σελίδα. Πάντα από το ευρετήριο, ποτέ γραμμένη με το χέρι στο σχέδιο.
// Καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο.
import { KATASTASEIS_KATASKEVIS, imerominiaKeimeno, katastasiKataskevis, neaMontela, onomataMontelon } from './leptomereies-koina.js';
import { diastaseisSvg, rizaSvg, TELOS_RIZAS, viewBoxSvg } from './sxedia-koina.js';
import { pigiKtiriou } from './v3/stroseis_meletis.js';

/** Τι ισχύει για το μοντέλο από το οποίο βγήκε το σχέδιο (βλ. elegxosMontelou). */
export const KATASTASEIS_MONTELOU = Object.freeze({
  idio: Object.freeze({ etiketa: 'Τρέχον μοντέλο', sima: 'ok', fyllo: null }),
  allaxe: Object.freeze({ etiketa: 'Το μοντέλο άλλαξε', sima: 'sfalma', fyllo: 'ΤΟ ΜΟΝΤΕΛΟ ΑΛΛΑΞΕ ΜΕΤΑ ΤΟ ΣΧΕΔΙΟ: μη δοθεί σε συνεργείο χωρίς έλεγχο' }),
  agnosto: Object.freeze({ etiketa: 'Μοντέλο: δεν επιβεβαιώνεται', sima: 'prosoxi', fyllo: 'Δεν επιβεβαιώνεται ότι το σχέδιο βγήκε από το τρέχον μοντέλο' }),
});

/**
 * Βγήκε το σχέδιο από το μοντέλο που ισχύει τώρα; Σύγκριση sha256 ανά κτίριο με το pigi.ktiria του 3D (ADR-0026).
 * → 'idio' | 'allaxe' (έστω ένα άλλο IFC) | 'agnosto' (κτίριο του σχεδίου χωρίς IFC, κτίριο εκτός ευρετηρίου ή ευρετήριο που δεν
 * διαβάστηκε). Ποτέ «ίδιο» με αμφιβολία.
 */
export function elegxosMontelou({ ktiria, montela }, ktiria3d) {
  const tora = montela.map(m => [m.sha256, pigiKtiriou(ktiria3d, m.ktirio)?.sha256 ?? null]);
  if (tora.some(([a, b]) => b && a !== b)) return 'allaxe';
  return tora.length && tora.every(([, b]) => b) && ktiria.every(x => pigiKtiriou(montela, x)) ? 'idio' : 'agnosto';
}

/** Τι φαίνεται σε κάθε σχέδιο, σε οθόνη, χαρτί, αρχείο και λίστα: ό,τι λέει το ευρετήριο, και η έγκριση που δεν στέκει με το τρέχον μοντέλο. */
export const KATASTASEIS_FYLLOU = Object.freeze({
  ...KATASTASEIS_KATASKEVIS,
  egkrisi_palio: Object.freeze({ etiketa: 'ΕΓΚΡΙΣΗ ΓΙΑ ΠΑΛΙΟ ΜΟΝΤΕΛΟ, όχι για κατασκευή', sima: 'sfalma' }),
  egkrisi_agnosto: Object.freeze({ etiketa: 'ΕΓΚΡΙΣΗ ΠΟΥ ΔΕΝ ΕΠΙΒΕΒΑΙΩΝΕΤΑΙ, όχι για κατασκευή', sima: 'sfalma' }),
  egkrisi_elegxetai: Object.freeze({ etiketa: 'Έγκριση: ελέγχεται το μοντέλο', sima: 'prosoxi' }),
});
const EGKRISI_ME_MONTELO = Object.freeze({ idio: 'egkrithike', allaxe: 'egkrisi_palio', agnosto: 'egkrisi_agnosto' });

/**
 * Η κατάσταση ενός σχεδίου όπως φαίνεται. «egkrithike» μόνο όταν ισχύει η έγκριση ΚΑΙ το μοντέλο είναι το τρέχον· αλλιώς δεν δίνεται
 * για κατασκευή, και δεν μετρά στα εγκεκριμένα. montelo: από το elegxosMontelou· null = δεν διαβάστηκε ακόμη.
 */
export function katastasiFyllou(s, montelo) {
  const k = katastasiKataskevis(s);
  return k === 'egkrithike' ? EGKRISI_ME_MONTELO[montelo] ?? 'egkrisi_elegxetai' : k;
}

/** «Ίδιο σχέδιο, βγήκε από νέο μοντέλο», με έκδοση και ημερομηνία, όταν η έγκριση κρατά από προηγούμενο μοντέλο· αλλιώς null. */
export function simeiosiMontelou(s, montelo) {
  const nea = katastasiFyllou(s, montelo) === 'egkrithike' ? neaMontela(s) : [];
  return nea.length ? `Ίδιο σχέδιο, βγήκε από νέο μοντέλο: ${onomataMontelon(nea)}, ${imerominiaKeimeno(s.imerominia)}` : null;
}

const XROMA = Object.freeze({ prasino: '#14682f', kokkino: '#b00020', portokali: '#8a4b00', mavro: '#222' });   // σκούρα, για λευκό χαρτί (αντίθεση ≥ 4,5)
// mm χαρτιού: η σήμανση μένει στα 6 έως 10 mm από την άκρη. Πιο έξω την κόβουν οι εκτυπωτές, πιο μέσα καλύπτει το σχέδιο
const ZONI = Object.freeze({ akri: 6.2, ypsos: 3.5, aristera: 20, dexia: 10, grammata: 3.2, mikra: 2.7, esoxi: 2, grammi: 0.3 });
const PLATOS_GRAMMATOS = 0.6;       // μέσο πλάτος έντονου γράμματος Arial ως μέρος του ύψους, για να χωρά η γραμμή
const YDATOGRAFIMA = Object.freeze({ platos: 0.72, adiafaneia: 0.1 });   // μέρος της διαγωνίου που πιάνει η λέξη

// Ό,τι θα κληρονομούσε η σήμανση από τη ρίζα του σχεδίου (π.χ. fill-opacity="0") και θα την έκρυβε ή θα την αλλοίωνε. Κανόνες
// <style> δεν υπάρχουν σε αυτά τα φύλλα (aitiaArnisisKataskevis)· το !important τους νικά και αν ποτέ περάσουν.
const ANEXARTITI = Object.entries({ display: 'inline', visibility: 'visible', opacity: 1, 'fill-opacity': 1, 'stroke-opacity': 1, stroke: 'none', 'stroke-dasharray': 'none',
  'letter-spacing': 'normal', 'word-spacing': 'normal', 'writing-mode': 'horizontal-tb', direction: 'ltr', 'dominant-baseline': 'auto', 'font-style': 'normal', 'font-stretch': 'normal', 'text-decoration': 'none', 'paint-order': 'normal' }).map(([k, v]) => `${k}:${v}!important`).join(';');

const xml = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const n = v => String(Number(v.toFixed(3)));

const MH_EPIVEVAIOMENO = 'ΔΕΝ ΕΠΙΒΕΒΑΙΩΝΕΤΑΙ';
const YDATOGRAFIMATA = Object.freeze({ proxeiro: 'ΠΡΟΧΕΙΡΟ', pros_egkrisi: 'ΠΡΟΣ ΕΓΚΡΙΣΗ', egkrisi_palio: 'ΠΑΛΙΟ ΜΟΝΤΕΛΟ', egkrisi_agnosto: MH_EPIVEVAIOMENO, egkrisi_elegxetai: MH_EPIVEVAIOMENO });

/** Τα κείμενα της σήμανσης για ένα σχέδιο. montelo: κλειδί του KATASTASEIS_MONTELOU. ora: πότε έγινε ο έλεγχος, ως κείμενο. */
export function keimenaSimansis(s, montelo, ora = '') {
  const k = katastasiFyllou(s, montelo), egkr = k === 'egkrithike', { onoma, imerominia: imEgkr } = s.kataskevi?.egkrisi ?? {};
  return {
    kyrio: KATASTASEIS_FYLLOU[k].etiketa + (egkr ? ` · ${onoma}, ${imerominiaKeimeno(imEgkr)}` : ''),
    taftotita: [s.kodikos, s.anatheorisi, s.klimaka, imerominiaKeimeno(s.imerominia), ora && `έλεγχος ${ora}`].filter(Boolean).join(' · '),
    montelo: KATASTASEIS_MONTELOU[montelo].fyllo ?? simeiosiMontelou(s, montelo),
    ydatografima: YDATOGRAFIMATA[k] ?? null,
    egkrithike: egkr,
  };
}

/** Μια ζώνη σε όλο το πλάτος του πλαισίου, στο ύψος y (mm): κείμενο αριστερά και, αν υπάρχει, δεξιά. Στενό φύλλο: μικραίνουν μαζί. */
function zoni(W, y, xroma, aristera, dexia = '') {
  const { ypsos, esoxi, grammi } = ZONI, x = ZONI.aristera, w = W - x - ZONI.dexia;
  const xreiazetai = PLATOS_GRAMMATOS * (aristera.length * ZONI.grammata + dexia.length * ZONI.mikra) + 4 * esoxi;
  const k = Math.min(1, w / xreiazetai), vasi = y + ypsos / 2 + 0.36 * ZONI.grammata * k;
  const t = (keimeno, xi, megethos, agkyra) => `<text x="${n(xi)}" y="${n(vasi)}" font-size="${n(megethos * k)}" text-anchor="${agkyra}">${xml(keimeno)}</text>`;
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${ypsos}" fill="#fff" stroke="${xroma}" stroke-width="${grammi}"/>`
    + `<g fill="${xroma}">${t(aristera, x + esoxi, ZONI.grammata, 'start')}${dexia ? t(dexia, x + w - esoxi, ZONI.mikra, 'end') : ''}</g>`;
}

/** Το SVG με τη σήμανση μέσα του, πάνω από όλα. Οι συντεταγμένες του σχεδίου δεν αλλάζουν, άρα ούτε η κλίμακα. */
export function meSimansi(svg, s, montelo, ora) {
  const f = diastaseisSvg(svg), telos = svg.search(TELOS_RIZAS);
  if (!f?.mm) throw new Error('το φύλλο δεν δηλώνει μέγεθος σε χιλιοστά: δεν μπαίνει σήμανση');
  if (telos < 0) throw new Error('το φύλλο δεν τελειώνει με </svg>: δεν μπαίνει σήμανση');
  const [W, H] = f.mm, k = keimenaSimansis(s, montelo, ora);
  const [x, y, w, h] = viewBoxSvg(rizaSvg(svg)) ?? [0, 0, W * 96 / 25.4, H * 96 / 25.4];
  let soma = '';
  if (k.ydatografima) {
    const diagonios = Math.hypot(W, H), megethos = YDATOGRAFIMA.platos * diagonios / (k.ydatografima.length * PLATOS_GRAMMATOS * 1.15);
    soma += `<text transform="translate(${n(W / 2)} ${n(H / 2)}) rotate(${n(-Math.atan2(H, W) * 180 / Math.PI)})" y="${n(megethos * 0.36)}" font-size="${n(megethos)}"`
      + ` text-anchor="middle" fill="${XROMA.kokkino}" fill-opacity="${YDATOGRAFIMA.adiafaneia}">${xml(k.ydatografima)}</text>`;
  }
  soma += zoni(W, ZONI.akri, k.egkrithike ? XROMA.prasino : XROMA.kokkino, k.kyrio, k.taftotita);
  if (k.montelo) soma += zoni(W, H - ZONI.akri - ZONI.ypsos, { allaxe: XROMA.kokkino, agnosto: XROMA.portokali }[montelo] ?? XROMA.mavro, k.montelo);
  const simansi = `<svg xmlns="http://www.w3.org/2000/svg" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" viewBox="0 0 ${n(W)} ${n(H)}"`
    + ` preserveAspectRatio="none" font-family="Arial, Helvetica, sans-serif" font-weight="600"><g style="${ANEXARTITI}">${soma}</g></svg>`;
  return svg.slice(0, telos) + simansi + svg.slice(telos);
}
