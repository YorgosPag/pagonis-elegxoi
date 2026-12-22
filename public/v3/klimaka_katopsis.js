// ΚΑΤ-ΚΛΙΜ (#434, Γιώργος 22/12/2026 «Πιάσε και το ΚΑΤ-ΚΛΙΜ»): η ΚΛΙΜΑΚΑ της κάτοψης ακολουθεί το ζουμ. Τρία μέρη:
//  1. Γραφική κλίμακα: ράβδος με «στρογγυλό» μήκος 1-2-5 × 10ⁿ μέτρα (όπως η κλίμακα του ArcGIS / Google Maps και το
//     Graphic Scale του Revit), που αλλάζει με το ζουμ ώστε να πιάνει ~60–150 px.
//  2. Ένδειξη «≈ 1:100»: η κλίμακα της οθόνης με βάση το CSS px (1/96 ίντσας, CSS Values 4 §6.2)· η πραγματική πυκνότητα
//     της οθόνης δεν είναι γνωστή στη σελίδα, γι' αυτό «≈» (όπως η ένδειξη κλίμακας / ζουμ στην κάτω γραμμή του ArchiCAD).
//  3. Κούμπωμα στις τυπικές κλίμακες του ISO 5455:1979 (σμίκρυνσης 1:2, 1:5, 1:10 … 1:10000 και 1:1): η ένδειξη δείχνει την
//     πλησιέστερη τυπική (λογαριθμικά) και η λίστα κλιμάκων (όπως η λίστα κλιμάκων του AutoCAD / το View Scale του Revit)
//     ζουμάρει ΑΚΡΙΒΩΣ στην κλίμακα που διαλέγεις.
// ΚΑΘΑΡΗ λογική χωρίς DOM· η σελίδα δίνει τα «μέτρα ανά px οθόνης» (1 / getScreenCTM().a) και ζωγραφίζει.

const arithmos = v => typeof v === 'number' && Number.isFinite(v);

/** mm ανά CSS px: 1 px = 1/96 ίντσας = 25,4 / 96 mm. */
export const MM_ANA_PX = 25.4 / 96;

/** Τυπικές κλίμακες ISO 5455 (παρονομαστές), από 1:1 ως 1:10000. */
export const ISO5455 = Object.freeze([1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]);

/** Όρια μήκους της ράβδου σε px οθόνης. */
export const RAVDOS_MIN_PX = 60;
export const RAVDOS_MAX_PX = 150;

/** Παρονομαστής της κλίμακας της οθόνης (1:N) από τα μέτρα ανά CSS px. 0 όταν δεν υπάρχει μέγεθος. */
export function paronomastis(metraAnaPx) {
  if (!arithmos(metraAnaPx) || metraAnaPx <= 0) return 0;
  return (metraAnaPx * 1000) / MM_ANA_PX;
}

/** Μέτρα ανά CSS px για κλίμακα 1:N (το αντίστροφο του paronomastis). */
export function metraAnaPxGia(N) {
  if (!arithmos(N) || N <= 0) return 0;
  return (N * MM_ANA_PX) / 1000;
}

/** Η πλησιέστερη τυπική κλίμακα ISO 5455 (λογαριθμική απόσταση: 1:70 → 1:50, 1:75 → 1:100). 0 όταν δεν υπάρχει. */
export function koubomaIso(N, lista = ISO5455) {
  if (!arithmos(N) || N <= 0 || !lista.length) return 0;
  let kaliteri = lista[0], d = Infinity;
  for (const s of lista) {
    const ds = Math.abs(Math.log(N / s));
    if (ds < d - 1e-12) { d = ds; kaliteri = s; }
  }
  return kaliteri;
}

/** Ο παρονομαστής με διαχωριστικό χιλιάδων όπως στα ελληνικά σχέδια (1:1.000). */
export function morfiParonomasti(N) {
  return String(Math.round(N)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Σχετική ανοχή για «ακριβώς 1:N» (μετά από ζουμ σε κλίμακα: μόνο σφάλματα στρογγυλέματος). */
export const ANOXI_AKRIVOUS = 0.005;

/** Αληθές όταν η κλίμακα της οθόνης είναι ακριβώς 1:N (μέσα στην ANOXI_AKRIVOUS). */
export function akrivis(metraAnaPx, N) {
  const p = paronomastis(metraAnaPx);
  return p > 0 && arithmos(N) && N > 0 && Math.abs(p / N - 1) <= ANOXI_AKRIVOUS;
}

/**
 * Το κείμενο της ένδειξης: «≈ 1:100» (η πλησιέστερη τυπική ISO 5455), ή «1:100» χωρίς «≈» όταν η κλίμακα είναι
 * ακριβώς αυτή (μετά από επιλογή στη λίστα). Κενό όταν δεν υπάρχει κλίμακα.
 */
export function endeixi(metraAnaPx) {
  const s = koubomaIso(paronomastis(metraAnaPx));
  if (!s) return '';
  return `${akrivis(metraAnaPx, s) ? '' : '≈ '}1:${morfiParonomasti(s)}`;
}

/** Ετικέτα μήκους: εκατοστά κάτω από 1 μ., χιλιόμετρα από 1000 μ. (με ελληνικό δεκαδικό κόμμα). */
export function etiketaMikous(m) {
  if (!arithmos(m) || m <= 0) return '';
  const n = v => String(+v.toFixed(3)).replace('.', ',');
  if (m < 1) return `${n(m * 100)} cm`;
  if (m >= 1000) return `${n(m / 1000)} km`;
  return `${n(m)} m`;
}

/** Υποδιαιρέσεις της ράβδου ανά πρώτο ψηφίο του μήκους: 1 → 5 × 0,2 · 2 → 4 × 0,5 · 5 → 5 × 1 (× 10ⁿ). */
function ypodiaireseis(psifio) { return psifio === 2 ? 4 : 5; }

/**
 * Γραφική κλίμακα: το μεγαλύτερο «στρογγυλό» μήκος 1-2-5 × 10ⁿ μέτρων που χωρά σε maxPx (και, αν γίνεται, ≥ minPx).
 * Επιστρέφει {metra, px, tmimata, etiketa} ή null όταν δεν υπάρχει κλίμακα.
 */
export function ravdos(metraAnaPx, { minPx = RAVDOS_MIN_PX, maxPx = RAVDOS_MAX_PX } = {}) {
  if (!arithmos(metraAnaPx) || metraAnaPx <= 0 || !(maxPx > 0)) return null;
  const maxM = maxPx * metraAnaPx;
  const ekth = Math.floor(Math.log10(maxM) + 1e-12);   // 1 × 10^ekth ≤ maxM πάντα
  const psifio = [5, 2, 1].find(p => p * 10 ** ekth <= maxM * (1 + 1e-9));
  const metra = +(psifio * 10 ** ekth).toPrecision(12);
  const px = metra / metraAnaPx;
  if (!(px > 0)) return null;
  const n = ypodiaireseis(psifio);
  return { metra, px, tmimata: n, etiketa: etiketaMikous(metra), mikri: px < minPx };
}

/**
 * Το SVG της ράβδου (εναλλάξ σκούρα / ανοιχτά τμήματα, «0» αριστερά, μήκος δεξιά), σε px οθόνης.
 * Πλάτος = r.px + περιθώρια· ύψος 26.
 */
export function svgRavdou(r, { ypsos = 6, peri = 8 } = {}) {
  if (!r) return '';
  const w = Math.round(r.px + 2 * peri + 30), y0 = 16, dx = r.px / r.tmimata;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="26" viewBox="0 0 ${w} 26" aria-hidden="true">`;
  for (let i = 0; i < r.tmimata; i++) {
    s += `<rect x="${+(peri + i * dx).toFixed(2)}" y="${y0}" width="${+dx.toFixed(2)}" height="${ypsos}" fill="${i % 2 ? '#ffffff' : '#0a2540'}" stroke="#0a2540" stroke-width="1"/>`;
  }
  s += `<text x="${peri}" y="${y0 - 4}" text-anchor="middle" font-size="10" fill="#0a2540">0</text>`;
  s += `<text x="${+(peri + r.px).toFixed(2)}" y="${y0 - 4}" text-anchor="middle" font-size="10" font-weight="700" fill="#0a2540">${r.etiketa}</text>`;
  return s + '</svg>';
}

/**
 * Νέο viewBox για ζουμ ΑΚΡΙΒΩΣ σε κλίμακα 1:N γύρω από το κέντρο του τωρινού vb = [x, y, w, h], όταν η κάτοψη πιάνει
 * pxW × pxH CSS px. Με preserveAspectRatio «meet» η κλίμακα του SVG = max(w / pxW, h / pxH)· κρατάμε τον λόγο w:h του vb.
 */
export function vbGiaKlimaka(vb, pxW, pxH, N) {
  if (!Array.isArray(vb) || vb.length < 4 || !vb.every(arithmos) || !(pxW > 0) || !(pxH > 0)) return null;
  const mpp = metraAnaPxGia(N);
  if (!(mpp > 0)) return null;
  const [x, y, w, h] = vb;
  if (!(w > 0) || !(h > 0)) return null;
  const tora = Math.max(w / pxW, h / pxH), k = mpp / tora;
  const cx = x + w / 2, cy = y + h / 2, nw = w * k, nh = h * k;
  return [cx - nw / 2, cy - nh / 2, nw, nh];
}
