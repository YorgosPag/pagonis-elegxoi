// Προστασία της κίνησης στα αργά μηχανήματα και λογική του μετρητή καρέ (3D-ΕΛΑΦ-01, ADR-0036). Καθαρή λογική, χωρίς σκηνή
// και χωρίς renderer: τη συνδέουν το apodosi.js (πότε κρύβονται ακμές, κουφώματα, κάγκελα) και το pyrinas.js (καρέ, ανάλυση).
// Ό,τι φαίνεται στη στάση δεν αλλάζει. Ίδια ιδέα με το FastNavPlugin του xeokit και την «Adaptive Degradation» του Navisworks:
// όσο κινείται η κάμερα φεύγει η λεπτομέρεια, όταν σταματά γυρίζει.

/** Σχεδιαστικές τιμές (ADR-0003): αλλάζουν ανά σελίδα με `parametroi` στις ρυθμίσεις του viewer. */
export const PROEPILOGES_PROSTASIAS = Object.freeze({
  argoKareMs: 66,        // ms: πάνω από τόσο ένα καρέ είναι «πολύ αργό» (15 καρέ/″). Χωρίς εξωτερική πηγή: κάτω από εκεί δεν προλαβαίνουν να ανάψουν οι κανόνες των 50 και 30 καρέ/″
  argaKare: 3,           // τόσα ΣΥΝΕΧΟΜΕΝΑ πολύ αργά καρέ ανάβουν την προστασία. Χωρίς εξωτερική πηγή: ένα ή δύο κολλήματα δεν φτάνουν
  anamoniKare: 2,        // το «σταμάτησε» περιμένει τουλάχιστον τόσες φορές το τελευταίο καρέ. Χωρίς εξωτερική πηγή
  kratimaMs: 3000,       // ms χωρίς κανένα καρέ: γυρίζει η πλήρης εικόνα ακόμη κι αν το κουμπί του ποντικιού φαίνεται πατημένο. Χωρίς εξωτερική πηγή
  analysiKinisi: 1,      // pixel ratio όσο είναι ελαφριά η εικόνα (όπως ήταν πάντα)
  klimakaDokimis: 0.5,   // μισή ανάλυση στη δοκιμή «pixel ή τρίγωνα» της μέτρησης
});

/** Ίδιο όριο με το OrbitControls του three.js (EPS): κάτω από 1 mm ή 0,001 rad η κάμερα θεωρείται ακίνητη (υπόλοιπο απόσβεσης). */
export const EPS_KINISIS = 1e-6;

/**
 * Κινήθηκε η κάμερα από το προηγούμενο καρέ; Πιάνει μαζί περιστροφή, μετατόπιση, ροδέλα, πλήκτρα και ομαλή μετάβαση, χωρίς να
 * ρωτά ποιος την κούνησε. → () => true | false | null (null: δεν υπάρχει κάμερα, δεν ξέρουμε). Το πρώτο καρέ και η αλλαγή
 * κάμερας (προοπτική ↔ ορθογραφική) δεν είναι κίνηση. Κοντινό / μακρινό επίπεδο και μέγεθος καμβά δεν μετρούν.
 */
export function kinisiKameras(kamera) {
  let prin = null;
  return () => {
    const c = kamera();
    if (!c?.position || !c.quaternion) return null;
    const { x, y, z } = c.position, q = c.quaternion, a = prin;
    prin = { c, x, y, z, qx: q.x, qy: q.y, qz: q.z, qw: q.w, zoom: c.zoom };
    if (!a || a.c !== c) return false;
    if ((x - a.x) ** 2 + (y - a.y) ** 2 + (z - a.z) ** 2 > EPS_KINISIS) return true;
    if (8 * (1 - Math.abs(q.x * a.qx + q.y * a.qy + q.z * a.qz + q.w * a.qw)) > EPS_KINISIS) return true;
    return Math.abs(c.zoom / a.zoom - 1) > EPS_KINISIS;
  };
}

/** Καρέ/″ χωρίς το χειρότερο καρέ: ένα μόνο κόλλημα (φόρτωση, άλλο πρόγραμμα) δεν κάνει αργό ένα γρήγορο μηχάνημα. */
export function fpsXorisKollima(diastimata) {
  const d = diastimata.length > 1 ? diastimata.slice() : [...diastimata, ...diastimata];
  if (!d.length) return 0;
  d.splice(d.indexOf(Math.max(...d)), 1);
  return Math.round(10_000 * d.length / d.reduce((a, b) => a + b, 0)) / 10;
}

/** Pixel ratio του καρέ: η ελαφριά εικόνα δεν έχει ποτέ πιο πολλά pixel από την κανονική. klimaka < 1: δοκιμή της μέτρησης. */
export const analysiKare = ({ elafry, pixelRatio, analysiKinisi = PROEPILOGES_PROSTASIAS.analysiKinisi, klimaka = 1 }) =>
  (elafry ? Math.min(pixelRatio, analysiKinisi) : pixelRatio) * klimaka;

/**
 * Γιατί είναι αργό το μηχάνημα: η ίδια κίνηση σε κανονική ανάλυση (st) και σε `klimaka` (misi), {mesos_ms, fps}.
 * Αν όλος ο χρόνος πήγαινε στα pixel, θα έπεφτε κατά 1 − klimaka². meridio_pixel = πόσο μέρος αυτού φάνηκε (0…1).
 * aitia: 'pixel' (τουλάχιστον ο μισός χρόνος) | 'trigwna' | 'kamia' (προλαβαίνει την οθόνη, από `orioFps` και πάνω: και οι δύο χρόνοι
 * είναι του συγχρονισμού της, δεν λένε τίποτα).
 */
export function aitiaArgis(st, misi, klimaka, orioFps = 50) {
  if (!(st?.mesos_ms > 0) || !(misi?.mesos_ms > 0) || st.fps >= orioFps) return { aitia: 'kamia', meridio_pixel: null };
  const m = Math.min(1, Math.max(0, (1 - misi.mesos_ms / st.mesos_ms) / (1 - klimaka * klimaka)));
  return { aitia: m >= 0.5 ? 'pixel' : 'trigwna', meridio_pixel: Math.round(m * 100) / 100 };
}
