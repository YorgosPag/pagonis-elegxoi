// Προστασία της κίνησης στα αργά μηχανήματα και λογική του μετρητή καρέ (3D-ΕΛΑΦ-01, ADR-0036). Καθαρή λογική, χωρίς σκηνή
// και χωρίς renderer: τη συνδέουν το apodosi.js (πότε κρύβονται ακμές, κουφώματα, κάγκελα) και το pyrinas.js (καρέ, ανάλυση).
// Ό,τι φαίνεται στη στάση δεν αλλάζει. Ίδια ιδέα με το FastNavPlugin του xeokit και την «Adaptive Degradation» του Navisworks:
// όσο κινείται η κάμερα φεύγει η λεπτομέρεια, όταν σταματά γυρίζει.

/** Σχεδιαστικές τιμές (ADR-0003): αλλάζουν ανά σελίδα με `parametroi` στις ρυθμίσεις του viewer. */
export const PROEPILOGES_PROSTASIAS = Object.freeze({
  argoKareMs: 66,        // ms: πάνω από τόσο ένα καρέ είναι «πολύ αργό» (15 καρέ/″). Χωρίς εξωτερική πηγή: κάτω από εκεί δεν προλαβαίνουν να ανάψουν οι κανόνες των 50 και 30 καρέ/″
  argaKare: 3,           // τόσα πολύ αργά καρέ, μέσα στα τελευταία argaSeKare, ανάβουν την προστασία. Χωρίς εξωτερική πηγή: ένα ή δύο κολλήματα δεν φτάνουν
  argaSeKare: 6,         // και όχι μόνο συνεχόμενα: πιάνει και μηχάνημα που εναλλάσσει γρήγορο και αργό καρέ. Χωρίς εξωτερική πηγή
  meridioKollimaton: 0.25, // ως τόσο μέρος των καρέ μένει έξω από τον μέσο όρο ως μεμονωμένα κολλήματα (πάντα τουλάχιστον ένα). Χωρίς εξωτερική πηγή
  deigmaMs: 1000,        // ms κίνησης που φτάνουν για μέτρηση, όσα καρέ κι αν χωρούν. Ίδιο με τον κανόνα των 30 καρέ/″ που υπήρχε· χωρίς εξωτερική πηγή
  epsKinisis: 1e-6,      // κάτω από 1 mm ή 0,001 rad η κάμερα θεωρείται ακίνητη (υπόλοιπο απόσβεσης). Πηγή: OrbitControls του three.js (EPS)
  dokimiMeta: 1,         // μετά από τόσες γρήγορες κινήσεις ο αργός όροφος ξαναδοκιμάζεται με πλήρη εικόνα· διπλασιάζεται σε κάθε αποτυχία (όπως η κατάσταση «half-open» του Circuit Breaker με exponential backoff). Η τιμή χωρίς εξωτερική πηγή
  kareDokimis: 20,       // τόσα καρέ με γρήγορο μέσο όρο κάνουν μια κίνηση «γρήγορη». Χωρίς εξωτερική πηγή: όσο το δείγμα του μετρητή
  anamoniKare: 2,        // το «σταμάτησε» περιμένει τουλάχιστον τόσες φορές το τελευταίο καρέ. Χωρίς εξωτερική πηγή
  kratimaMs: 3000,       // ms χωρίς κανένα καρέ: γυρίζει η πλήρης εικόνα ακόμη κι αν το κουμπί του ποντικιού φαίνεται πατημένο. Χωρίς εξωτερική πηγή
  analysiKinisi: 1,      // pixel ratio όσο είναι ελαφριά η εικόνα (όπως ήταν πάντα)
  klimakaDokimis: 0.5,   // μισή ανάλυση στη δοκιμή «pixel ή τρίγωνα» της μέτρησης. Χωρίς εξωτερική πηγή: το ένα τέταρτο των pixel φαίνεται καθαρά
  orioPixel: 0.5,        // από τόσο μέρος του χρόνου και πάνω η δοκιμή λέει «pixel», αλλιώς «τρίγωνα». Χωρίς εξωτερική πηγή: το μισό
});

/**
 * Κινήθηκε η κάμερα από το προηγούμενο καρέ; Πιάνει μαζί περιστροφή, μετατόπιση, ροδέλα, πλήκτρα και ομαλή μετάβαση, χωρίς να
 * ρωτά ποιος την κούνησε. → () => true | false | null (null: δεν υπάρχει κάμερα, δεν ξέρουμε). Το πρώτο καρέ και η αλλαγή
 * κάμερας (προοπτική ↔ ορθογραφική) δεν είναι κίνηση. Κοντινό / μακρινό επίπεδο και μέγεθος καμβά δεν μετρούν.
 */
export function kinisiKameras(kamera, eps = PROEPILOGES_PROSTASIAS.epsKinisis) {
  let prin = null;
  return () => {
    const c = kamera();
    if (!c?.position || !c.quaternion) return null;
    const { x, y, z } = c.position, q = c.quaternion, a = prin;
    prin = { c, x, y, z, qx: q.x, qy: q.y, qz: q.z, qw: q.w, zoom: c.zoom };
    if (!a || a.c !== c) return false;
    if ((x - a.x) ** 2 + (y - a.y) ** 2 + (z - a.z) ** 2 > eps) return true;
    if (8 * (1 - Math.abs(q.x * a.qx + q.y * a.qy + q.z * a.qz + q.w * a.qw)) > eps) return true;
    return Math.abs(c.zoom / a.zoom - 1) > eps;
  };
}

/**
 * Καρέ/″ χωρίς τα μεμονωμένα κολλήματα (φόρτωση, άλλο πρόγραμμα): δεν κάνουν αργό ένα γρήγορο μηχάνημα. Φεύγει πάντα το χειρότερο
 * καρέ, και όσα ακόμη είναι πολύ αργά, ως το meridioKollimaton του δείγματος. Περισσότερα δεν είναι κολλήματα: μετρούν.
 */
export function fpsXorisKollima(diastimata, { argoKareMs, meridioKollimaton } = PROEPILOGES_PROSTASIAS) {
  const d = diastimata.length > 1 ? diastimata.slice() : [...diastimata, ...diastimata];
  if (!d.length) return 0;
  const arga = d.filter(x => x > argoKareMs).length;
  d.sort((a, b) => a - b).length -= Math.min(d.length - 1, Math.max(1, Math.min(arga, Math.floor(d.length * meridioKollimaton))));
  return Math.round(10_000 * d.length / d.reduce((a, b) => a + b, 0)) / 10;
}

/** Pixel ratio του καρέ: η ελαφριά εικόνα δεν έχει ποτέ πιο πολλά pixel από την κανονική. klimaka < 1: δοκιμή της μέτρησης· klimakaKinisis: kinisi_elafria.js. */
export const analysiKare = ({ elafry, pixelRatio, analysiKinisi = PROEPILOGES_PROSTASIAS.analysiKinisi, klimaka = 1, klimakaKinisis = 1 }) =>
  (elafry ? Math.min(pixelRatio, analysiKinisi) * klimakaKinisis : pixelRatio) * klimaka;

/**
 * Γιατί είναι αργό το μηχάνημα: η ίδια κίνηση σε κανονική ανάλυση (st) και σε `klimaka` (misi), {mesos_ms, fps}.
 * Αν όλος ο χρόνος πήγαινε στα pixel, θα έπεφτε κατά 1 − klimaka². meridio_pixel = πόσο μέρος αυτού φάνηκε (0…1).
 * aitia: 'pixel' (μερίδιο από orioPixel και πάνω) | 'trigwna' | 'kamia' (προλαβαίνει την οθόνη, από `orioFps` και πάνω: και οι δύο χρόνοι
 * είναι του συγχρονισμού της, δεν λένε τίποτα).
 */
export function aitiaArgis(st, misi, klimaka, orioFps = 50, orioPixel = PROEPILOGES_PROSTASIAS.orioPixel) {
  if (!(st?.mesos_ms > 0) || !(misi?.mesos_ms > 0) || st.fps >= orioFps) return { aitia: 'kamia', meridio_pixel: null };
  const m = Math.min(1, Math.max(0, (1 - misi.mesos_ms / st.mesos_ms) / (1 - klimaka * klimaka)));
  return { aitia: m >= orioPixel ? 'pixel' : 'trigwna', meridio_pixel: Math.round(m * 100) / 100 };
}

/**
 * Ποιες εικόνες (κλειδί: όροφος, λειτουργία, προβολή, τομή) αποδείχτηκαν αργές, όσο είναι ανοιχτή η σελίδα: εκεί η επόμενη κίνηση
 * ξεκινά ελαφριά. Δεν είναι ισόβια: ένα παροδικό βάρος δεν σημαδεύει γρήγορο μηχάνημα. Η ελαφριά εικόνα που τρέχει γρήγορα δεν λέει
 * τίποτα για την πλήρη, άρα μετά από `dokimiMeta` τέτοιες κινήσεις η επόμενη ξεκινά πλήρης (δοκιμή). Γρήγορη: ξεχνιέται. Αργή:
 * η προστασία ανάβει πάλι, και η επόμενη δοκιμή αργεί τα διπλά.
 */
export function mnimiArgon(P, orioFps) {
  const eggrafes = new Map(), nea = () => ({ grigora: 0, argi: false, argoKare: false });
  let kinisi = nea();
  return {
    /** Τι κρύβεται από την αρχή της κίνησης: null = τίποτα, αλλιώς οι ακμές, και με koufomata: true όλα. */
    krybei(kleidi) { const e = eggrafes.get(kleidi); return e && !e.dokimi ? e : null; },
    /** Η κίνηση αποδείχτηκε αργή. */
    argo(kleidi, koufomata) {
      let e = eggrafes.get(kleidi);
      if (!e) eggrafes.set(kleidi, e = { koufomata: false, dokimi: false, grigores: 0, meta: P.dokimiMeta });
      kinisi.argi = true;
      if (koufomata) e.koufomata = true;
      if (e.dokimi) apotyxe(e);
    },
    /** Ένα καρέ της κίνησης: πόσο κράτησε, και ο μέσος όρος των τελευταίων (null: δεν φτάνουν ακόμη). */
    kare(ms, fps) {
      if (ms > P.argoKareMs) kinisi.argoKare = true;
      if (fps !== null) { if (fps < orioFps) kinisi.argi = true; else kinisi.grigora++; }
    },
    /** Σταμάτησε η κίνηση. */
    telos(kleidi) {
      const e = eggrafes.get(kleidi), k = kinisi;
      kinisi = nea();
      if (!e) return;
      if (!k.argi && k.grigora >= P.kareDokimis) { if (e.dokimi) eggrafes.delete(kleidi); else if (++e.grigores >= e.meta) e.dokimi = true; }
      else if (e.dokimi && k.argoKare) apotyxe(e);   // σύντομη δοκιμή με αργό καρέ: δεν ξαναπληρώνει το βάρος σε κάθε μικρή κίνηση
    },
    /** Άλλη εικόνα ή μέτρηση: ό,τι μετρήθηκε ως τώρα δεν ανήκει στην επόμενη. */
    xana() { kinisi = nea(); },
  };
  function apotyxe(e) { e.dokimi = false; e.grigores = 0; e.meta *= 2; }
}
