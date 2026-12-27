// Η σήμανση κατάστασης ΠΑΝΩ στο φύλλο: μπαίνει μέσα στο SVG πριν γίνει εικόνα, άρα είναι ίδια στην οθόνη, στην εκτύπωση και
// στο PDF, και δεν χάνεται όταν το αρχείο φύγει από τη σελίδα. Πάντα από το ευρετήριο, ποτέ γραμμένη με το χέρι στο σχέδιο.
// Καθαρές συναρτήσεις: χωρίς DOM, χωρίς δίκτυο.
import { KATASTASEIS_KATASKEVIS, katastasiKataskevis } from './leptomereies-koina.js';
import { diastaseisSvg, rizaSvg, viewBoxSvg } from './sxedia-koina.js';

/** Τι ισχύει για το μοντέλο από το οποίο βγήκε το σχέδιο (βλ. elegxosMontelou του leptomereies.js). */
export const KATASTASEIS_MONTELOU = Object.freeze({
  idio: Object.freeze({ etiketa: 'Τρέχον μοντέλο', sima: 'ok', fyllo: null }),
  allaxe: Object.freeze({ etiketa: 'Το μοντέλο άλλαξε', sima: 'sfalma', fyllo: 'ΤΟ ΜΟΝΤΕΛΟ ΑΛΛΑΞΕ ΜΕΤΑ ΤΟ ΣΧΕΔΙΟ: μη δοθεί σε συνεργείο χωρίς έλεγχο' }),
  agnosto: Object.freeze({ etiketa: 'Μοντέλο: δεν επιβεβαιώνεται', sima: 'prosoxi', fyllo: 'Δεν επιβεβαιώνεται ότι το σχέδιο βγήκε από το τρέχον μοντέλο' }),
});

const XROMA = Object.freeze({ prasino: '#14682f', kokkino: '#b00020', portokali: '#8a4b00' });   // σκούρα, για λευκό χαρτί (αντίθεση ≥ 4,5)
// mm χαρτιού: η σήμανση μένει μέσα στο περιθώριο των 10 mm έξω από το πλαίσιο, ώστε να μην καλύπτει σχέδιο
const ZONI = Object.freeze({ akri: 1.4, ypsos: 7, aristera: 20, dexia: 10, grammata: 3.9, mikra: 3.1, esoxi: 2, grammi: 0.4 });
const PLATOS_GRAMMATOS = 0.6;       // μέσο πλάτος έντονου γράμματος Arial ως μέρος του ύψους, για να χωρά η γραμμή
const YDATOGRAFIMA = Object.freeze({ platos: 0.72, adiafaneia: 0.1 });   // μέρος της διαγωνίου που πιάνει η λέξη

const xml = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const n = v => String(Number(v.toFixed(3)));
const imerominia = s => (s ? s.split('-').reverse().join('/') : '');

/** Τα κείμενα της σήμανσης για ένα σχέδιο. montelo: κλειδί του KATASTASEIS_MONTELOU. */
export function keimenaSimansis(s, montelo) {
  const k = katastasiKataskevis(s), egkr = k === 'egkrithike', { onoma, imerominia: imEgkr } = s.kataskevi?.egkrisi ?? {};
  return {
    kyrio: KATASTASEIS_KATASKEVIS[k].etiketa + (egkr ? ` · ${onoma}, ${imerominia(imEgkr)}` : ''),
    taftotita: [s.kodikos, s.anatheorisi, s.klimaka, imerominia(s.imerominia)].filter(Boolean).join(' · '),
    montelo: KATASTASEIS_MONTELOU[montelo].fyllo,
    ydatografima: egkr ? (montelo === 'allaxe' ? 'ΠΑΛΙΟ ΜΟΝΤΕΛΟ' : null) : 'ΠΡΟΧΕΙΡΟ',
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
export function meSimansi(svg, s, montelo) {
  const f = diastaseisSvg(svg), telos = svg.lastIndexOf('</svg');
  if (!f?.mm || telos < 0) throw new Error('το φύλλο δεν δηλώνει μέγεθος σε χιλιοστά: δεν μπαίνει σήμανση');
  const [W, H] = f.mm, k = keimenaSimansis(s, montelo);
  const [x, y, w, h] = viewBoxSvg(rizaSvg(svg)) ?? [0, 0, W * 96 / 25.4, H * 96 / 25.4];
  let soma = '';
  if (k.ydatografima) {
    const diagonios = Math.hypot(W, H), megethos = YDATOGRAFIMA.platos * diagonios / (k.ydatografima.length * PLATOS_GRAMMATOS * 1.15);
    soma += `<text transform="translate(${n(W / 2)} ${n(H / 2)}) rotate(${n(-Math.atan2(H, W) * 180 / Math.PI)})" y="${n(megethos * 0.36)}" font-size="${n(megethos)}"`
      + ` text-anchor="middle" fill="${XROMA.kokkino}" fill-opacity="${YDATOGRAFIMA.adiafaneia}">${xml(k.ydatografima)}</text>`;
  }
  soma += zoni(W, ZONI.akri, k.egkrithike ? XROMA.prasino : XROMA.kokkino, k.kyrio, k.taftotita);
  if (k.montelo) soma += zoni(W, H - ZONI.akri - ZONI.ypsos, montelo === 'allaxe' ? XROMA.kokkino : XROMA.portokali, k.montelo);
  const simansi = `<svg xmlns="http://www.w3.org/2000/svg" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" viewBox="0 0 ${n(W)} ${n(H)}"`
    + ` preserveAspectRatio="none" font-family="Arial, Helvetica, sans-serif" font-weight="600">${soma}</svg>`;
  return svg.slice(0, telos) + simansi + svg.slice(telos);
}
