// 3D-ΜΕΣΑ-01 (#44), φάση 4: «Μπες μέσα» ανά ακίνητο (γραμμή του πίνακα «Δόμηση ανά διαμέρισμα», σελίδα μελέτης).
// Ταίριασμα με τον κωδικό του χώρου του ακινήτου (#383, επιλογή 1· διόρθωση μετά τον έλεγχο με αληθινό μοντέλο, σχόλιο
// 7968791958 στο #44, απόφαση συντονιστή (α)): στο GLB ο κωδικός «K-QQ-1.01» είναι στο πεδίο `kod` (το `n` είναι
// περιγραφή, π.χ. «Διαμέρισμα Κ1.1») και η κλάση είναι «IfcSpace» ή «IfcSpace.<υποτύπος>» (INTERNAL, USERDEFINED…).
// ΑΚΡΙΒΗΣ ισότητα (μετά από trim): το «K-QQ-1.01» δεν πιάνει το «K-QQ-1.010», ούτε τα δωμάτια «K-QQ-1.01-03», ούτε τον
// ημιυπαίθριο «K-QQ-1.01 ΗΜ-1». Καμία αντιστοίχιση με θέση (επιλογή 2: όχι).
// Κωδικός χωρίς χώρο στο μοντέλο ⇒ κουμπί ανενεργό με tooltip. Καθαρή λογική + ένα κουμπί DOM· καμία αναφορά σε
// καθολικά της σελίδας (η σύνδεση στη σελίδα ανήκει στον συντονιστή, οδηγίες στο PR).
import { eikonidioSvg } from './grammi_ergaleion.js';
import { einaiIfcSpace, einaiXoros, megistosXoros } from './mesa.js';

export const KEIMENA = Object.freeze({
  koumpi: 'Μπες μέσα',
  koumpiT: kwd => `Μπες μέσα στο ${kwd}: περπάτημα στο ύψος ματιού (Esc για έξοδο)`,
  xoris: 'Ο χώρος του ακινήτου δεν υπάρχει στο μοντέλο',
});

const kodikos = k => (k == null ? '' : String(k).trim());

/** Κριτήριο: ο χώρος (IfcSpace) του ακινήτου με κωδικό kwd· ακριβής ισότητα με το πεδίο `kod`. Κενός κωδικός: τίποτα. */
export function einaiTouAkinitou(kwd) {
  const k = kodikos(kwd);
  return f => k !== '' && einaiIfcSpace(f) && f?.kod != null && String(f.kod).trim() === k;
}

/**
 * ΚΟΥΤΙ-ΑΚΙΝ-01 (#533): ΟΛΟΙ οι χώροι (IfcSpace) του ακινήτου με κωδικό kwd, εσωτερικοί και εξωτερικοί (ημιυπαίθριοι,
 * εξώστες με Pset_SpaceCommon.IsExternal): ο ίδιος ο χώρος του ακινήτου (`kod`) και κάθε χώρος της ζώνης του (IfcZone,
 * πεδίο `zoni` του GLB), όπως ο «K-QQ-1.01 ΗΜ-1». Μόνο από το IFC (Κ-099)· καμία αντιστοίχιση με θέση. Για το κουτί τομής.
 */
export function einaiXorosTouAkinitou(kwd) {
  const k = kodikos(kwd);
  return f => k !== '' && einaiIfcSpace(f) && (kodikos(f?.kod) === k || kodikos(f?.zoni) === k);
}

/** Ο δείκτης του χώρου του ακινήτου (IfcSpace με κουτί) στα feats, ή null. Αν υπάρχουν πολλοί, ο μεγαλύτερος. */
export function xorosAkinitou(feats, kwd) {
  if (!Array.isArray(feats)) return null;
  const tou = einaiTouAkinitou(kwd), lista = [];
  feats.forEach((f, i) => { if (einaiXoros(f) && tou(f)) lista.push(i); });
  return megistosXoros(feats, lista);
}

/**
 * Το στοιχείο f είναι μέσα στο κουτί B: κέντρο x/z μέσα (με ανοχή `anoxi` μ.) και κέντρο y ανάμεσα σε δάπεδο και οροφή του
 * κουτιού (±0,5 μ.). ΜΙΑ συνάρτηση (#690) για το «Μπες μέσα» και την προ-επισήμανση των πινάκων (sel_diat.js).
 */
export function mesaStoKouti(f, B, anoxi = 0) {
  const ok = b => Array.isArray(b) && b.length >= 6 && b.slice(0, 6).every(Number.isFinite);
  if (!ok(f?.bb) || !ok(B)) return false;
  const cx = (f.bb[0] + f.bb[3]) / 2, cy = (f.bb[1] + f.bb[4]) / 2, cz = (f.bb[2] + f.bb[5]) / 2;
  return cx >= B[0] - anoxi && cx <= B[3] + anoxi && cz >= B[2] - anoxi && cz <= B[5] + anoxi && cy >= B[1] - 0.5 && cy <= B[4] + 0.5;
}

/** Ανοχή (μ.) για «ίδιο δάπεδο»: δωμάτιο και ακίνητο με κάτω πλευρά κουτιού στην ίδια στάθμη. */
export const STO_IDIO_DAPEDO = 0.5;
const stoIdioDapedo = (f, B) => Math.abs(f.bb[1] - B[1]) < STO_IDIO_DAPEDO;

/**
 * Ο χώρος όπου μπαίνεις: ο μεγαλύτερος χώρος (δωμάτιο, π.χ. ΣΑΛΟΝΙ–ΚΟΥΖΙΝΑ) με κέντρο μέσα στο κουτί του ακινήτου
 * (mesaStoKouti) ΚΑΙ δάπεδο στο δάπεδο του ακινήτου (±0,5 μ., STO_IDIO_DAPEDO)· χωρίς δωμάτια, ο ίδιος ο χώρος του ακινήτου.
 * Μεζονέτα (#696): το κουτί πιάνει δύο στάθμες· μπαίνεις στην ΚΑΤΩ (είσοδος), όχι σε μεγαλύτερο δωμάτιο του πάνω επιπέδου.
 * null αν ο κωδικός δεν βρίσκει χώρο.
 */
export function xorosEisodou(feats, kwd) {
  const a = xorosAkinitou(feats, kwd);
  if (a === null) return null;
  const B = feats[a].bb, tou = einaiTouAkinitou(kwd), domatia = [];
  // Δωμάτιο: χώρος χωρίς δικό του κωδικό ή με κωδικό «<ακίνητο>-…»· ποτέ άλλο ακίνητο ή ημιυπαίθριος («… ΗΜ-1»).
  const k = kodikos(kwd), domatio = f => { const d = kodikos(f?.kod); return d === '' || d.startsWith(`${k}-`); };
  feats.forEach((f, i) => { if (einaiXoros(f) && !tou(f) && domatio(f) && mesaStoKouti(f, B) && stoIdioDapedo(f, B)) domatia.push(i); });
  return megistosXoros(feats, domatia) ?? a;
}

/**
 * Αναζήτηση σε πολλούς ορόφους: orofoi = Iterable από [id, feats] (π.χ. ctx.FL με rec.feats, ή Map id → feats).
 * → { orofos, akinito, xoros } (δείκτες στα feats του ορόφου) ή null. Πρώτος ο όροφος `protos`, αν δοθεί.
 */
export function vresAkinito(orofoi, kwd, protos = null) {
  const l = [...(orofoi ?? [])].map(([id, v]) => [String(id), Array.isArray(v) ? v : (v?.feats ?? [])]);
  if (protos != null) l.sort((x, y) => (y[0] === String(protos)) - (x[0] === String(protos)));
  for (const [orofos, feats] of l) {
    const akinito = xorosAkinitou(feats, kwd);
    if (akinito !== null) return { orofos, akinito, xoros: xorosEisodou(feats, kwd) };
  }
  return null;
}

/** Κατάσταση του κουμπιού μιας γραμμής: { energo, title }. */
export const katastasiKoumpiou = (kwd, vrethike) =>
  (vrethike ? { energo: true, title: KEIMENA.koumpiT(kodikos(kwd)) } : { energo: false, title: KEIMENA.xoris });

/**
 * Κουμπί «Μπες μέσα» για μια γραμμή του πίνακα. vrethike: αν ο χώρος του ακινήτου υπάρχει στο μοντέλο.
 * Ανενεργό = aria-disabled (όχι disabled), ώστε το tooltip να φαίνεται και να εστιάζεται (όπως το ανθρωπάκι).
 * otanPatithei(kwd) καλείται μόνο όταν είναι ενεργό. → { stoixeio, enimerose(vrethike) }.
 */
export function koumpiMpesMesa(doc, { kwd, vrethike = false, otanPatithei = null } = {}) {
  const b = doc.createElement('button');
  b.type = 'button'; b.className = 'v3-mesa-akinito'; b.textContent = KEIMENA.koumpi;
  if (doc.createElementNS) {   // ένα κουμπί ανά γραμμή, με δικό του όνομα: δεν είναι εντολή του μητρώου, παίρνει μόνο το ίδιο εικονίδιο
    const eik = eikonidioSvg(doc, 'walk');
    Object.assign(eik.style, { verticalAlign: '-3px', marginInlineEnd: '4px' });
    b.prepend(eik);
  }
  b.dataset.akinito = kodikos(kwd);
  let energo = false;
  function enimerose(v) {
    const k = katastasiKoumpiou(kwd, v);
    energo = k.energo;
    b.title = k.title; b.setAttribute('aria-label', `${KEIMENA.koumpi}: ${kodikos(kwd)}`);
    b.setAttribute('aria-disabled', String(!energo));
    b.style.opacity = energo ? '' : '0.5'; b.style.cursor = energo ? 'pointer' : 'not-allowed';
  }
  b.addEventListener('click', e => { e.stopPropagation?.(); if (energo) otanPatithei?.(kodikos(kwd)); });
  enimerose(vrethike);
  return { stoixeio: b, enimerose };
}
