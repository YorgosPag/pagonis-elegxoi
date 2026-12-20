// ΣΥΓ-ΜΕΛ-01 (#62): σκληρή σύγκρουση (hard clash) σε 3D, όπως Navisworks Clash Detective / Solibri.
// Καθαρή λογική, χωρίς DOM και χωρίς three: κουτιά [x0, y0, z0, x1, y1, z1] σε μέτρα (ίδια μορφή με το `bb` των στοιχείων του GLB).
// Κανόνας: ομάδα S (φέρων οργανισμός: κολόνες, δοκάρια, φέροντες τοίχοι) × ΟΛΑ τα άλλα· S × S εξαιρείται (κόμβος, όχι σύγκρουση).
// Η ομάδα βγαίνει από την ΚΛΑΣΗ IFC (Κ-099), ποτέ από όνομα ή layer. Επαφή ή επικάλυψη ≤ ανοχή δεν μετρά.
// Ο ίδιος κώδικας είναι ο πυρήνας του ΣΥΓ-11 (3D του κτιρίου)· η σελίδα μελέτης και το 3D τον καλούν, δεν τον αντιγράφουν.

export const ANOXI_SYGKROUSIS = 0.01;   // 1 εκ.: ό,τι επικαλύπτεται λιγότερο σε οποιονδήποτε άξονα είναι επαφή
export const KANONAS_S_ALLA = 'S×άλλα';

const KLASEIS_S = new Set(['IFCCOLUMN', 'IFCBEAM', 'IFCMEMBER']);
const KLASEIS_TOIXOU = new Set(['IFCWALL', 'IFCWALLSTANDARDCASE']);

/**
 * Ομάδα στοιχείου από την κλάση IFC: 'S' (φέρον) ή 'A' (οτιδήποτε άλλο). Ο τοίχος είναι S μόνο αν δηλωθεί φέρων
 * (`fero === true`, Pset LoadBearing του IFC)· άγνωστη κλάση → null (τίποτα δεν μαντεύεται).
 */
export function omadaApoIfc(ifc, fero = false) {
  if (!ifc) return null;
  const k = String(ifc).toUpperCase();
  if (KLASEIS_S.has(k)) return 'S';
  if (KLASEIS_TOIXOU.has(k)) return fero === true ? 'S' : 'A';
  return 'A';
}

const egkyroKouti = b => Array.isArray(b) && b.length === 6 && b.every(Number.isFinite) && b[0] <= b[3] && b[1] <= b[4] && b[2] <= b[5];

/**
 * Επικάλυψη δύο κουτιών: { dx, dy, dz, min, max } (μήκη επικάλυψης ανά άξονα, μέτρα) ή null αν σε κάποιον άξονα
 * η επικάλυψη δεν ξεπερνά την ανοχή (επαφή = όχι σύγκρουση).
 */
export function epikalypsiKoution(a, b, anoxi = ANOXI_SYGKROUSIS) {
  if (!egkyroKouti(a) || !egkyroKouti(b)) return null;
  const d = [0, 1, 2].map(i => Math.min(a[i + 3], b[i + 3]) - Math.max(a[i], b[i]));
  if (d.some(x => !(x > anoxi))) return null;
  return {
    dx: d[0], dy: d[1], dz: d[2],
    min: [0, 1, 2].map(i => Math.max(a[i], b[i])),
    max: [0, 1, 2].map(i => Math.min(a[i + 3], b[i + 3])),
  };
}

/**
 * Όλες οι συγκρούσεις μιας λίστας στοιχείων [{ id, omada: 'S'|'A', bb, gid?, ifc? }].
 * Στοιχεία χωρίς έγκυρο κουτί ή χωρίς ομάδα (null) δεν ελέγχονται, και επιστρέφονται στο `paraleifthike` ώστε να φαίνεται το κενό.
 * Αποτέλεσμα: { sygkrouseis: [{ s, alla, kanonas, epikalypsi }], paraleifthike: [id] }, σε σταθερή σειρά (s, μετά alla).
 */
export function vresSygkrouseis(stoixeia, { anoxi = ANOXI_SYGKROUSIS } = {}) {
  const lista = Array.isArray(stoixeia) ? stoixeia : [];
  const paraleifthike = [], ok = [];
  for (const s of lista) (s && egkyroKouti(s.bb) && (s.omada === 'S' || s.omada === 'A') ? ok : paraleifthike).push(s);
  const S = ok.filter(s => s.omada === 'S'), A = ok.filter(s => s.omada === 'A');
  const sygkrouseis = [];
  for (const s of S) for (const a of A) {
    const e = epikalypsiKoution(s.bb, a.bb, anoxi);
    if (e) sygkrouseis.push({ s: s.id, alla: a.id, kanonas: KANONAS_S_ALLA, epikalypsi: e });
  }
  return { sygkrouseis, paraleifthike: paraleifthike.map(s => s?.id ?? null) };
}
