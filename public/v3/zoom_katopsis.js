// 3D-ZOOM-01 (#47, κατόψεις 2D): ΚΟΙΝΗ λογική ζουμ για τις κατόψεις SVG της σελίδας ελέγχων και της «Κάτοψης μελέτης»
// (Γιώργος 17/12/2026: «και στις κατόψεις, ίδια εργαλεία με το 3D, με κοινό κώδικα»). Όπως το AutoCAD και το Revit στις
// κατόψεις: ζουμ με τη ροδέλα ΠΡΟΣ τον δείκτη (το σημείο κάτω από τον δείκτη μένει ακίνητο) με βήμα ανάλογο της κίνησης της
// ροδέλας (μικρά βήματα από touchpad, ένα «δόντι» ποντικιού ≈ 15 %)· «Παράθυρο ζουμ» (ZOOM Window / Zoom in Region)· όρια
// κοντινού και μακρινού ζουμ, ώστε η κάτοψη να μη «χάνεται» με ένα βήμα. Μόνο καθαρές συναρτήσεις (χωρίς DOM): η σελίδα δίνει
// το viewBox [x, y, w, h], το σημείο σε συντεταγμένες SVG και την αναλογία της προβολής, και γράφει το αποτέλεσμα.
//
// Μονάδες: όποιες έχει το SVG της σελίδας (μ. στη σελίδα ελέγχων, εκ. στη μελέτη)· γι' αυτό τα όρια είναι ΠΑΡΑΜΕΤΡΟΙ.

const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const vbOk = vb => Array.isArray(vb) && vb.length === 4 && vb.every(arithmos) && vb[2] > 0 && vb[3] > 0;

/** Ζουμ ροδέλας: συντελεστής ανά 100 μονάδες deltaY (ένα «δόντι» ποντικιού) = e^0.15 ≈ 1,16· μέγιστο ένα δόντι ανά γεγονός. */
export const RODELA = Object.freeze({ vima: 0.15, anaDonti: 100, megistaDontia: 1 });

/** Όρια πλάτους του viewBox σε ΜΕΤΡΑ (σελίδα ελέγχων): από 10 εκ. (λεπτομέρεια κουφώματος) ως 5 χλμ. Η μελέτη (εκ.) δίνει δικά της. */
export const ORIA_ZOOM_2D = Object.freeze({ elaxisto: 0.1, megisto: 5000 });

/** Ελάχιστη πλευρά (px οθόνης) του ορθογωνίου για «Παράθυρο ζουμ»· μικρότερο = απλό κλικ (ίδιο με το 3D, ploigisi.js). */
export const PARATHYRO_PX = 6;

/**
 * Συντελεστής κλίμακας για ένα γεγονός ροδέλας: < 1 = πλησιάζει (deltaY < 0), > 1 = απομακρύνεται. Ανάλογος του deltaY
 * (deltaMode 1 = γραμμές ×33, 2 = σελίδες ×100 px), κομμένος σε ένα δόντι, ώστε ένα γρήγορο touchpad να μην κάνει άλμα.
 */
export function syntelestisRodelas(deltaY, deltaMode = 0, r = RODELA) {
  if (!arithmos(deltaY) || deltaY === 0) return 1;
  const px = deltaY * (deltaMode === 1 ? 33 : deltaMode === 2 ? 100 : 1);
  const d = Math.max(-r.megistaDontia, Math.min(r.megistaDontia, px / r.anaDonti));
  return Math.exp(d * r.vima);
}

/**
 * Ζουμ με κλίμακα k γύρω από το σημείο p = [x, y] (συντεταγμένες SVG): το p μένει στην ίδια θέση της οθόνης. Το k κόβεται
 * ώστε το πλάτος να μένει μέσα στα όρια (στο όριο το ζουμ απλώς σταματά, χωρίς άλμα). → νέο viewBox, ή το ίδιο (αντίγραφο)
 * αν το k είναι άκυρο ή το viewBox είναι ήδη στο όριο προς εκείνη την κατεύθυνση.
 */
export function zoomSeSimeio(vb, p, k, oria = ORIA_ZOOM_2D) {
  if (!vbOk(vb)) return vb;
  if (!arithmos(k) || k <= 0) return vb.slice();
  const [x, y, w, h] = vb;
  const px = Array.isArray(p) && arithmos(p[0]) ? p[0] : x + w / 2, py = Array.isArray(p) && arithmos(p[1]) ? p[1] : y + h / 2;
  const min = arithmos(oria?.elaxisto) ? oria.elaxisto : 0, max = arithmos(oria?.megisto) ? oria.megisto : Infinity;
  let kk = k;
  // κάθε όριο μόνο προς την κατεύθυνση της κίνησης: μια όψη ήδη έξω από τα όρια δεν πηδά πίσω και μπορεί να γυρίσει μέσα
  if (kk < 1 && w * kk < min) kk = Math.min(1, min / w);
  if (kk > 1 && w * kk > max) kk = Math.max(1, max / w);
  if (kk === 1) return vb.slice();
  return [px - (px - x) * kk, py - (py - y) * kk, w * kk, h * kk];
}

/**
 * «Παράθυρο ζουμ»: το ορθογώνιο a–b (γωνίες σε συντεταγμένες SVG, με οποιαδήποτε σειρά) γεμίζει την προβολή με αναλογία
 * analogia = πλάτος / ύψος της οθόνης: ίδιο κέντρο, η μεγάλη πλευρά του χωρά ολόκληρη. Τηρεί το ελάχιστο πλάτος. → [x, y, w, h]
 * ή null για άκυρη είσοδο.
 */
export function parathyroZoom(a, b, analogia, oria = ORIA_ZOOM_2D) {
  if (!Array.isArray(a) || !Array.isArray(b) || ![a[0], a[1], b[0], b[1], analogia].every(arithmos) || !(analogia > 0)) return null;
  const bw = Math.abs(b[0] - a[0]), bh = Math.abs(b[1] - a[1]);
  const min = arithmos(oria?.elaxisto) ? oria.elaxisto : 0, max = arithmos(oria?.megisto) ? oria.megisto : Infinity;
  const W = Math.min(max, Math.max(bw, bh * analogia, min)), H = W / analogia;
  const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
  return [cx - W / 2, cy - H / 2, W, H];
}

/** Περιθώριο «Εστίασης» (κλάσμα της πλευράς του στοιχείου ανά πλευρά): λίγος αέρας γύρω του, όπως το F των Revit / Navisworks. */
export const PERITHORIO_ESTIASIS = 0.15;

/**
 * «Εστίαση» (F) στο επιλεγμένο στοιχείο ή χώρο της κάτοψης (όπως το 3D, ploigisi.js): το πλαίσιο κουτί = [x, y, w, h]
 * (συντεταγμένες SVG, π.χ. getBBox) γεμίζει την προβολή με αναλογία analogia = πλάτος / ύψος της οθόνης, με περιθώριο ανά
 * πλευρά. Ίδιο κέντρο· τηρεί τα όρια του ζουμ (ένα σημείο, w = h = 0, δίνει το ελάχιστο πλάτος). → [x, y, w, h] ή null.
 */
export function estiasiSeKouti(kouti, analogia, perithorio = PERITHORIO_ESTIASIS, oria = ORIA_ZOOM_2D) {
  if (!Array.isArray(kouti) || kouti.length !== 4 || !kouti.every(arithmos) || kouti[2] < 0 || kouti[3] < 0) return null;
  const m = arithmos(perithorio) && perithorio > 0 ? perithorio : 0;
  const [x, y, w, h] = kouti, dx = w * m, dy = h * m;
  return parathyroZoom([x - dx, y - dy], [x + w + dx, y + h + dy], analogia, oria);
}

/** Αρκετά μεγάλο το ορθογώνιο (px οθόνης) για «Παράθυρο ζουμ»; Μικρότερο = απλό κλικ. */
export const einaiParathyro = (dx, dy, orio = PARATHYRO_PX) => Math.abs(dx) > orio && Math.abs(dy) > orio;
