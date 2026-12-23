// ΚΑΤ-ΕΡΓ-01 (Γιώργος 21/12/2026): ΓΡΗΓΟΡΟ ΘΕΜΑ από την επιλογή, όπως το ACC και το BIMcollab: μικρό κουμπί «+ Θέμα» δίπλα
// στην επιλογή (3D ή κάτοψη) και δικό μας μενού στο δεξί κλικ (μόνο πάνω στον καμβά 3D και στο SVG της κάτοψης), με «Νέο θέμα».
// Η φόρμα και η αποθήκευση είναι ΜΙΑ, του πάνελ «Θέματα» (#v3thn, themata_bcf.themaDiorthosis)· εδώ μόνο η καθαρή λογική:
// κουτί της επιλογής στην οθόνη, θέση κουμπιού / μενού / αναδυόμενου, στοιχεία και πλοήγηση του μενού. Χωρίς DOM, χωρίς three.
import { seNdc } from './syndesi_opseon.js';

const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const bbOk = bb => Array.isArray(bb) && bb.length === 6 && bb.every(arithmos);
const orthOk = r => !!r && [r.left, r.top, r.right, r.bottom].every(arithmos) && r.right >= r.left && r.bottom >= r.top;
/** Απόσταση του κουμπιού από την επιλογή, και από την άκρη της όψης (px). */
export const KENO = 6;

/**
 * Το κουτί bb = [minx, miny, minz, maxx, maxy, maxz] του 3D στην οθόνη: {left, top, right, bottom} σε px του παραθύρου
 * (clientX / clientY), από τις 8 γωνίες του. view / proj = camera.matrixWorldInverse / projectionMatrix (.elements),
 * plaisio = getBoundingClientRect() του καμβά. Γωνίες πίσω από την κάμερα δεν μετρούν· καμία μπροστά → null.
 */
export function koutiOthonis(bb, view, proj, plaisio) {
  if (!bbOk(bb) || !plaisio || ![plaisio.left, plaisio.top, plaisio.width, plaisio.height].every(arithmos)) return null;
  const s = [];
  for (const x of [bb[0], bb[3]]) for (const y of [bb[1], bb[4]]) for (const z of [bb[2], bb[5]]) {
    const n = seNdc([x, y, z], view, proj);
    if (n) s.push([plaisio.left + (n.x + 1) / 2 * plaisio.width, plaisio.top + (1 - n.y) / 2 * plaisio.height]);
  }
  if (!s.length) return null;
  return { left: Math.min(...s.map(p => p[0])), top: Math.min(...s.map(p => p[1])), right: Math.max(...s.map(p => p[0])), bottom: Math.max(...s.map(p => p[1])) };
}

/** Ένωση ορθογωνίων {left, top, right, bottom} (π.χ. getBoundingClientRect των επιλεγμένων της κάτοψης), ή null. */
export function enosiOrthogonion(rs) {
  const ok = (rs || []).filter(orthOk);
  if (!ok.length) return null;
  return { left: Math.min(...ok.map(r => r.left)), top: Math.min(...ok.map(r => r.top)), right: Math.max(...ok.map(r => r.right)), bottom: Math.max(...ok.map(r => r.bottom)) };
}

/**
 * Θέση (left, top px) του κουμπιού «+ Θέμα» μεγέθους {w, h}: πάνω δεξιά από την επιλογή (όπως το ACC), μέσα στο πλαίσιο της
 * όψης (orio). Αν δεν χωρά από πάνω, μπαίνει κάτω· αν δεν χωρά δεξιά, αριστερά. null αν η επιλογή είναι όλη έξω από την όψη.
 */
export function thesiKoumpiou(kouti, { w, h }, orio, keno = KENO) {
  if (!orthOk(kouti) || !orthOk(orio) || !(w >= 0) || !(h >= 0)) return null;
  if (kouti.right < orio.left || kouti.left > orio.right || kouti.bottom < orio.top || kouti.top > orio.bottom) return null;
  let left = kouti.right + keno, top = kouti.top - h - keno;
  if (left + w > orio.right - keno) left = kouti.left - w - keno;
  if (top < orio.top + keno) top = kouti.bottom + keno;
  left = Math.max(orio.left + keno, Math.min(left, orio.right - keno - w));
  top = Math.max(orio.top + keno, Math.min(top, orio.bottom - keno - h));
  return { left: Math.round(left), top: Math.round(top) };
}

/**
 * Θέση μενού / αναδυόμενου μεγέθους {w, h} στο σημείο {x, y} μέσα σε παράθυρο {vw, vh}: κάτω δεξιά από το σημείο, αλλιώς
 * από την άλλη μεριά, πάντα μέσα στο παράθυρο (όπως τα μενού του λειτουργικού).
 */
export function thesiMenou({ x, y }, { w, h }, { vw, vh }, akri = 4) {
  let left = x, top = y;
  if (left + w > vw - akri) left = x - w;
  if (top + h > vh - akri) top = y - h;
  left = Math.max(akri, Math.min(left, vw - akri - w));
  top = Math.max(akri, Math.min(top, vh - akri - h));
  return { left: Math.round(left), top: Math.round(top) };
}

/**
 * Τα στοιχεία του μενού του δεξιού κλικ. stoxos = υπάρχει αντικείμενο κάτω από τον δείκτη (αλλιώς «Νέο θέμα» ανενεργό:
 * το μενού φαίνεται, ώστε ο χρήστης να βλέπει τι υπάρχει). «Εστίαση» πάντα: στην επιλογή ή, χωρίς επιλογή, σε όλα.
 * ΘΕΜ-ΠΙΝΕΖΑ (#231): simeio = το κλικ έγινε σε σημείο της κάτοψης 2D (έχει συντεταγμένες έργου). Τότε το θέμα μπαίνει ΚΑΙ
 * χωρίς στοιχείο από κάτω (κενό, γραμμή DWG), όπως οι πινέζες του ACC / BIMcollab: «Νέο θέμα εδώ» (ένα σημείο) και
 * «Νέο θέμα από εδώ ως…» (Α→Β, δεύτερο κλικ). Με στοιχείο από κάτω μένει και το «Νέο θέμα» του στοιχείου, πρώτο.
 */
export function stoixeiaMenou({ stoxos = false, simeio = false } = {}) {
  return [
    ...(stoxos || !simeio ? [{ id: 'neo-thema', etiketa: 'Νέο θέμα', energo: !!stoxos }] : []),
    ...(simeio ? [
      { id: 'neo-thema-edo', etiketa: 'Νέο θέμα εδώ', energo: true },
      { id: 'neo-thema-grammi', etiketa: 'Νέο θέμα από εδώ ως…', energo: true },
    ] : []),
    { id: 'estiasi', etiketa: stoxos ? 'Εστίαση στην επιλογή' : 'Εστίαση σε όλα', energo: true },
  ];
}

/** ΘΕΜ-ΠΙΝΕΖΑ (#231): «N στοιχεία» της φόρμας νέου θέματος από τα GlobalId της επιλογής (μοναδικά)· κανένα = ''. */
export function keimenoStoixeion(gids) {
  const n = new Set((gids || []).filter(g => typeof g === 'string' && g)).size;
  return n === 0 ? '' : n === 1 ? '1 στοιχείο' : `${n} στοιχεία`;
}

/** Πλοήγηση με βέλη (WAI-ARIA menu): το επόμενο ΕΝΕΡΓΟ στοιχείο από το i προς τα vima (±1), κυκλικά· −1 αν κανένα. */
export function epomenoEnergo(stoixeia, i, vima = 1) {
  const n = (stoixeia || []).length;
  if (!n) return -1;
  for (let k = 1; k <= n; k++) {
    const j = (((i + vima * k) % n) + n) % n;
    if (stoixeia[j]?.energo) return j;
  }
  return -1;
}

/** Το δεξί κλικ ήταν σύρσιμο (μετακίνηση της όψης με το δεξί κουμπί) και όχι κλικ: τότε κανένα μενού. */
export const syrsimoDexiou = (kato, pano, px = 5) => !!kato && !!pano && Math.hypot(pano.x - kato.x, pano.y - kato.y) > px;

/**
 * ΘΕΜ-ΕΠΙΛ-01: η συντόμευση «Νέο θέμα από την επιλογή». N (New), όπως τα μονά πλήκτρα του 3D (pliktra.js): χωρίς Ctrl / Alt / ⌘
 * / Shift και χωρίς κρατημένο πλήκτρο, με τον κωδικό του πλήκτρου ώστε να δουλεύει και με ελληνικό πληκτρολόγιο (ν).
 * Δεν συγκρούεται με τα F, Z, H, I, G, Esc, Tab, ? του 3D ούτε με πλήκτρα του φυλλομετρητή (WCAG 2.1.4: μόνο όσο η εστίαση
 * είναι μέσα στο 3D, το ελέγχει όποιος ακούει).
 */
export const PLIKTRO_NEOU_THEMATOS = Object.freeze({ pliktra: 'N', aria: 'N', keimeno: 'Νέο θέμα από την επιλογή (και δεξί κλικ → «Νέο θέμα»)' });
export function einaiPliktroNeouThematos({ key, code = '', shiftKey = false, ctrlKey = false, altKey = false, metaKey = false, repeat = false } = {}) {
  if (ctrlKey || altKey || metaKey || shiftKey || repeat) return false;
  return code === 'KeyN' || key === 'n' || key === 'N' || key === 'ν' || key === 'Ν';
}
