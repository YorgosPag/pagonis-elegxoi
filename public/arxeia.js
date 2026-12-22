// Η ΜΙΑ αντιστοίχιση «όνομα αρχείου -> κλειδί στη βάση -> συνάρτηση του viewer».
// Τη χρησιμοποιούν και η σελίδα (fortotis.js) και το ανέβασμα (scripts/anevasma.mjs).

export const ERGO_ID = /^[a-z0-9_-]{1,40}$/;

/** @returns {{kleidi: string[], synartisi: string}} */
export function antistoixia(arxeio) {
  if (arxeio === 'ergo.js') return { kleidi: ['ergo'], synartisi: 'ergo' };
  if (arxeio === 'katopsi.js') return { kleidi: ['katopsi'], synartisi: 'katopsi' };
  if (arxeio === 'katopsi_montelo.js') return { kleidi: ['katopsi_montelo'], synartisi: 'katopsiMontelou' };
  const m = /^elegxos_([A-Za-z0-9_-]{1,40})\.js$/.exec(arxeio);
  if (m) return { kleidi: ['elegxoi', m[1]], synartisi: 'elegxos' };
  throw new Error(`Άγνωστο αρχείο δεδομένων: ${arxeio}`);
}

export const diavase = (dedomena, kleidi) => kleidi.reduce((d, k) => d?.[k], dedomena);

/**
 * ΚΑΤ-ΜΟΝΤΕΛΟ-01 (#274): αρχεία που ΔΕΝ γράφονται στο `arxeia` του ergo.js (το φτιάχνει η πηγή ΕΛΕΓΧΟΙ) αλλά, όταν
 * υπάρχουν στον φάκελο, ανεβαίνουν μαζί του. Το `katopsi_montelo.js` το γράφει το scripts/katopsi_montelou.mjs από
 * τις κατόψεις DXF του μοντέλου (pagonis_bim katopseis-dxf).
 */
export const PROAIRETIKA_DEDOMENA = Object.freeze(['katopsi_montelo.js']);

/** Λίστα αρχείων + τα προαιρετικά που υπάρχουν (yparxei(όνομα) → boolean) και δεν είναι ήδη μέσα. Νέος πίνακας. */
export function meProairetika(arxeia, yparxei) {
  const lista = [...(arxeia || [])];
  for (const a of PROAIRETIKA_DEDOMENA) if (!lista.includes(a) && yparxei(a)) lista.push(a);
  return lista;
}

// Μελέτες ακινήτων: <κωδικός>.json -> /meletes/<έργο>/<κλειδί>. Τη χρησιμοποιούν και η σελίδα (meleti-fortotis.js)
// και το ανέβασμα (scripts/meletes.mjs).
export const KODIKOS_AKINITOU = /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,59}$/u;

/** Κωδικός ακινήτου -> κλειδί στη βάση: κάθε «.» γίνεται «_», γιατί η Realtime Database δεν δέχεται τελεία σε κλειδί. */
export function kleidiMeletis(kodikos) {
  if (!KODIKOS_AKINITOU.test(kodikos || '')) throw new Error(`μη έγκυρος κωδικός ακινήτου: ${kodikos}`);
  return kodikos.replaceAll('.', '_');
}

/**
 * Βορράς της μελέτης (τοπογραφικό) → γωνία βορρά του viewer, σε μοίρες. ΜΙΑ μετατροπή για βέλος κάτοψης και κύβο.
 * geo.vorras_deg = το αζιμούθιο του «πάνω» (+y) του σχεδίου· εδώ ο βορράς από το +y, δεξιόστροφα ⇒ αντίθετο πρόσημο
 * (όπως το NROT του meleti.html). Χωρίς αριθμό → null: κανένας βορράς, ποτέ «0».
 * Εδώ και όχι στο v3/: η σελίδα τη χρειάζεται πριν (και χωρίς) να φορτωθεί το 3D.
 */
export const gwniaVorra = geo => (Number.isFinite(geo?.vorras_deg) ? 0 - geo.vorras_deg : null);

/**
 * Μία εγγραφή {sha, json} των δεδομένων 3D (ΣΥΓ-Δ) → το αντικείμενο, μόνο αν το sha256 του κειμένου ταιριάζει· αλλιώς σφάλμα.
 * Ίδιος έλεγχος με το v3/dedomena3d.js, εδώ για την κάτοψη, που δεν φορτώνει modules του 3D. Χωρίς crypto.subtle
 * (μη ασφαλές πλαίσιο) ο έλεγχος δεν γίνεται, όπως και στο v3.
 */
export async function eggrafiIfc(e) {
  if (typeof e?.json !== 'string' || !/^[0-9a-f]{64}$/.test(String(e?.sha))) throw new Error('άγνωστη μορφή εγγραφής (θέλει {sha, json})');
  if (globalThis.crypto?.subtle) {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(e.json));
    const sha = [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (sha !== e.sha) throw new Error('το κείμενο δεν ταιριάζει με το αποτύπωμά του (sha256)');
  }
  const d = JSON.parse(e.json);
  if (!d || typeof d !== 'object') throw new Error('όχι αντικείμενο');
  return d;
}

/** ΕΓΣΑ 87 / ΤΜ87 (EPSG:2100): κεντρικός μεσημβρινός 24°. */
const TM87 = /(^|\D)2100(\D|$)|GGRS87|ΕΓΣΑ|TM87/i;
const RAD = Math.PI / 180;

/**
 * ΚΑΤ-ΒΟΡ-IFC (#365, Κ-099): ο βορράς από το IFC, δηλαδή το `voras` του dedomena_3d_index.json (ΣΥΓ-Δ, pagonis-bim
 * dedomena3d). `gonia_moires` = από τον +Y του IFC, ΑΡΙΣΤΕΡΟΣΤΡΟΦΑ· ο viewer θέλει από το +y, ΔΕΞΙΟΣΤΡΟΦΑ ⇒ αντίθετο πρόσημο.
 *   TrueNorth     → ο πραγματικός βορράς του IFC, όπως είναι.
 *   MapConversion → βορράς ΚΑΝΑΒΟΥ· σε ΕΓΣΑ 87 με γεωγραφική θέση του IfcSite προστίθεται η σύγκλιση των μεσημβρινών
 *                   (ΤΜ87, γ = atan(tan(λ − 24°) · sin φ)) ⇒ πραγματικός βορράς. Αλλιώς μένει βορράς κανάβου (`kanavos: true`).
 *   axonas_Y      → το IFC δεν δίνει βορρά: deg = null (κανένα βέλος, ποτέ «0»).
 * → {deg, pigi, kanavos} · null όταν δεν υπάρχει index / πεδίο `voras` (τότε η σελίδα δοκιμάζει τη μεταβατική πηγή).
 */
export function gwniaVorraIfc(index) {
  const v = index?.voras;
  if (!v || typeof v !== 'object') return null;
  const pigi = String(v.pigi ?? '');
  const g = Number(v.gonia_moires);
  if (pigi === 'axonas_Y' || !Number.isFinite(g)) return { deg: null, pigi, kanavos: false };
  const deg = 0 - g;
  if (pigi !== 'MapConversion') return { deg, pigi, kanavos: false };
  const phi = Number(index?.oikopedo?.geo_platos), lam = Number(index?.oikopedo?.geo_mikos);
  if (!TM87.test(String(index?.geoanafora?.crs ?? '')) || !Number.isFinite(phi) || !Number.isFinite(lam) || (phi === 0 && lam === 0)) {
    return { deg, pigi, kanavos: true };
  }
  const sygklisi = Math.atan(Math.tan((lam - 24) * RAD) * Math.sin(phi * RAD)) / RAD;
  return { deg: deg - sygklisi, pigi, kanavos: false };
}

/** ΚΕΛΥΦΟΣ (#117 / #172): όνομα και email για το μενού λογαριασμού, ΜΟΝΟ από τον χρήστη του auth που υπάρχει ήδη
 *  (displayName, email)· τίποτε άλλο (ούτε uid, ούτε φωτογραφία, ούτε τηλέφωνο). Χωρίς χρήστη: null. */
export function stoixeiaXristi(xristis) {
  if (!xristis) return null;
  const keimeno = v => (typeof v === 'string' ? v.trim() : '');
  return Object.freeze({ onoma: keimeno(xristis.displayName), email: keimeno(xristis.email) });
}
