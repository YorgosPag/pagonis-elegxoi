// ΜΕΛ-ΕΠΙΛ-02: «Δείξε στο 3D» της μελέτης διαμερίσματος πάνω στον viewer v3, όπως το Revit (Temporary Hide/Isolate →
// «Isolate Element» με τα υπόλοιπα σε halftone) και το Navisworks (Hide Unselected / ghosted): το στοιχείο της στήλης
// φαίνεται έντονο (πορτοκαλί + περίγραμμα), όλα τα άλλα ημιδιάφανα, η κάμερα πάει πάνω του. Επιστροφή με κουμπί ή Esc.
// Το παλιό 3D της σελίδας το έκανε μέσα στο meleti.html (act3d / unIso)· με το v3 η λογική ζει ΕΔΩ (μία πηγή).
// Οι στρώσεις της μελέτης ζουν σε ομάδα του v3 (stroseis_meletis.js) σε εκ. της σελίδας: x = x, y = ύψος, z = −y.
// Υλικά: ΚΑΘΕ αλλαγή γίνεται σε αντίγραφο του υλικού (τα υλικά μοιράζονται ανάμεσα σε στοιχεία)· η επαναφορά βάζει
// πίσω τα αρχικά και πετά τα αντίγραφα. Το IFC γίνεται ημιδιάφανο με τη λειτουργία «xray» του v3 (emfanisi.js) και
// επιστρέφει στην προηγούμενη λειτουργία. Το THREE εγχέεται (ένα three ανά σκηνή).
import { kameraEstiasis, deseEsc } from './estiasi_evrimatos.js';

/** Αδιαφάνεια των άλλων στοιχείων των στρώσεων (ίδια με το παλιό 3D της σελίδας). */
export const ADIAFANEIA_ALLON = 0.12;
/** Αδιαφάνεια των γραμμών (ακμές, περιγράμματα) των άλλων στοιχείων. */
export const ADIAFANEIA_GRAMMON = 0.08;
/** Χρώμα του στοιχείου που δείχνεται, το περίγραμμά του και η λάμψη του (όπως το παλιό 3D). */
export const XROMATA_FANTASMATOS = Object.freeze({ stoxos: 0xff6d00, perigramma: 0x8c2500, lampsi: 0x3a1500 });
/** Γωνία (μοίρες) πάνω από την οποία μια ακμή του στοιχείου μπαίνει στο περίγραμμα. */
export const GONIA_AKMON = 20;
/** Λειτουργία εμφάνισης του v3 για το IFC όσο δείχνεται στοιχείο. */
export const LEITOURGIA_IFC = 'xray';
/** Περιθώριο (εκ.) γύρω από το κουτί του στοιχείου όταν ψάχνονται στοιχεία με τον ίδιο τίτλο. */
export const PERITHORIO_EK = 4;
/** Στρώσεις που δεν μετρούν ως «το στοιχείο» όταν το βρίσκουμε μόνο από το κουτί του (όπως το παλιό 3D). */
export const STROSEIS_XORIS_STOXO = Object.freeze(new Set(['toixoi', 'fer_os', 'zwnes_hm', 'zwnes', 'diadromh', 'dokaria', 'themata_d', 'themata_t', 'exwsths', '']));

/** Ορατό μόνο αν είναι ορατός και κάθε πρόγονός του (τα φίλτρα στρώσεων κρύβουν ομάδες). */
const orato = o => { for (let x = o; x; x = x.parent) if (x.visible === false) return false; return true; };

/** Κουτί του αντικειμένου στο σύστημα της ρίζας (εκ.): [x0, y0, x1, y1, h0, h1], με y = −z. null χωρίς γεωμετρία. */
export function koutiSeRiza(THREE, o, riza) {
  riza.updateMatrixWorld?.(true);
  const b = new THREE.Box3().setFromObject(o);
  if (b.isEmpty()) return null;
  b.applyMatrix4(new THREE.Matrix4().copy(riza.matrixWorld).invert());
  return [b.min.x, -b.max.z, b.max.x, -b.min.z, b.min.y, b.max.y];
}

const mesaSto = (k, g, pad) => {
  if (!g?.bb) return true;
  if (k[2] < g.bb[0] - pad || k[0] > g.bb[2] + pad || k[3] < g.bb[1] - pad || k[1] > g.bb[3] + pad) return false;
  if (g.y0 != null && g.y1 != null && (k[5] < g.y0 - pad || k[4] > g.y1 + pad)) return false;
  return true;
};

/**
 * Τα μέρη των στρώσεων που είναι «το στοιχείο i» της στήλης: ίδιο userData.i, ή ίδιος τίτλος (ή ταιριάζει το geo.mt)
 * μέσα στο κουτί geo.bb. Χωρίς κανένα: ό,τι ορατό μέρος (εκτός τοίχων, ζωνών κ.λπ.) πέφτει μέσα στο κουτί.
 * @param {{THREE, riza, i: number, titlos?: (j: number) => string | undefined, geo?: {bb?, y0?, y1?, pad?, mt?}}} r
 * @returns {object[]} meshes
 */
export function vresStoxous({ THREE, riza, i, titlos = () => undefined, geo = null } = {}) {
  if (!THREE || !riza || i == null) return [];
  const t = titlos(i), pad = geo?.pad ?? PERITHORIO_EK;
  const meroi = [];
  riza.traverse(o => { if (o.isMesh && o.userData?.i != null && orato(o)) meroi.push(o); });
  const mesa = (o, p) => { const k = koutiSeRiza(THREE, o, riza); return !!k && mesaSto(k, geo, p); };
  const stoxoi = meroi.filter(o => {
    const j = o.userData.i;
    if (j === i) return true;
    const tj = titlos(j);
    return tj != null && (tj === t || !!geo?.mt?.(tj)) && mesa(o, pad);
  });
  if (stoxoi.length || !geo?.bb) return stoxoi;
  return meroi.filter(o => !STROSEIS_XORIS_STOXO.has(o.userData.l ?? '') && mesa(o, 2));
}

/**
 * Έντονα οι στόχοι, ημιδιάφανα όλα τα άλλα ορατά μέρη της ρίζας. → {kouti, epanafora()}: το κουτί των στόχων
 * (εκ., [x0, y0, x1, y1, h0, h1], null χωρίς στόχους) και η επαναφορά των υλικών.
 */
export function fantasmaStroseon({ THREE, riza, stoxoi = [], adiafaneia = ADIAFANEIA_ALLON, adiafaneiaGrammon = ADIAFANEIA_GRAMMON } = {}) {
  const allages = [], perigrammata = [], poroi = [];
  const S = new Set(stoxoi);
  const antigrafo = (o, f) => {
    const arxiko = o.material, m = arxiko.clone();
    f(m); poroi.push(m); allages.push([o, arxiko, m]); o.material = m;
  };
  riza?.traverse?.(o => {
    if (S.has(o) || !o.material || Array.isArray(o.material) || !(o.isMesh || o.isLineSegments || o.isLine || o.isSprite)) return;
    if (o.userData?.perigrammaFantasmatos || !orato(o)) return;
    const a = o.isLineSegments || o.isLine ? adiafaneiaGrammon : adiafaneia;
    antigrafo(o, m => { m.transparent = true; m.opacity = Math.min(m.opacity ?? 1, a); m.depthWrite = false; });
  });
  for (const o of S) {
    if (!o.material || Array.isArray(o.material)) continue;
    antigrafo(o, m => {
      m.color?.setHex(XROMATA_FANTASMATOS.stoxos); m.emissive?.setHex(XROMATA_FANTASMATOS.lampsi);
      m.transparent = false; m.opacity = 1; m.depthWrite = true;
    });
    if (!o.geometry) continue;
    const g = new THREE.EdgesGeometry(o.geometry, GONIA_AKMON);
    const ym = new THREE.LineBasicMaterial({ color: XROMATA_FANTASMATOS.perigramma, depthTest: false });
    const ln = new THREE.LineSegments(g, ym);
    ln.renderOrder = 40; ln.raycast = () => {}; ln.userData.perigrammaFantasmatos = true;   // δεν «κλέβει» το κλικ
    poroi.push(g, ym); perigrammata.push(ln); o.add(ln);
  }
  let kouti = null;
  for (const o of S) {
    const k = koutiSeRiza(THREE, o, riza); if (!k) continue;
    kouti = kouti ? [Math.min(kouti[0], k[0]), Math.min(kouti[1], k[1]), Math.max(kouti[2], k[2]), Math.max(kouti[3], k[3]), Math.min(kouti[4], k[4]), Math.max(kouti[5], k[5])] : k;
  }
  let energo = true;
  return {
    kouti,
    epanafora() {
      if (!energo) return; energo = false;
      for (const ln of perigrammata) ln.parent?.remove(ln);
      for (const [o, m, diko] of allages) if (o.material === diko) o.material = m;   // μόνο αν είναι ακόμη το δικό μας
      for (const p of poroi) p.dispose?.();
    },
  };
}

/**
 * «Δείξε στο 3D» πάνω στο v3: deixe({i, titlos, geo}) → πόσα μέρη τονίστηκαν (0 = μόνο εστίαση στο κουτί geo.bb,
 * null = τίποτα να δείξει)· katharise() επαναφέρει υλικά και λειτουργία του IFC. Esc καθαρίζει (εκτός πεδίων φόρμας).
 * otanKatharistei() ειδοποιεί τη σελίδα (π.χ. κρύβει το κουμπί επιστροφής), όποιος κι αν καθάρισε. prin() τρέχει πριν
 * αλλάξει οποιοδήποτε υλικό (δείξιμο ή επαναφορά): σβήνει τους άλλους τονισμούς (κλικ, πέρασμα), ώστε τα υλικά να
 * επιστρέφουν με τη σειρά που μπήκαν.
 * @param {{THREE, v3: {emfanisi?, kamera?, sxediase?}, plaisio: object, omada: object, doc?: Document, otanKatharistei?: () => void, prin?: () => void}} r
 */
export function fantasma3d({ THREE, v3, plaisio, omada, doc = globalThis.document, otanKatharistei = null, prin = null } = {}) {
  let tora = null, proigoumeni = null;
  const elegktis = { get energo() { return tora ? 1 : null; }, katharise: () => katharise() };
  const xeEsc = deseEsc(doc, elegktis);
  function katharise() {
    if (!tora) return false;
    prin?.();
    tora.epanafora(); tora = null;
    if (proigoumeni != null && typeof v3?.emfanisi === 'function') v3.emfanisi(proigoumeni);
    proigoumeni = null;
    v3?.sxediase?.();
    otanKatharistei?.();
    return true;
  }
  function kamera(kouti) {
    const k = kameraEstiasis({ kouti, plaisio, katastasi: v3?.kamera?.katastasi?.() ?? null });
    if (k && v3?.kamera?.orise) v3.kamera.orise(k);
  }
  return {
    deixe({ i, titlos, geo = null } = {}) {
      katharise();
      if (!THREE || !omada) return null;
      const stoxoi = vresStoxous({ THREE, riza: omada, i, titlos, geo });
      if (!stoxoi.length) {
        if (!geo?.bb) return null;
        kamera([geo.bb[0], geo.bb[1], geo.bb[2], geo.bb[3], geo.y0 ?? 0, geo.y1 ?? 100]);
        v3?.sxediase?.();
        return 0;
      }
      prin?.();
      tora = fantasmaStroseon({ THREE, riza: omada, stoxoi });
      if (typeof v3?.emfanisi === 'function') {
        const t = v3.emfanisi();
        if (t !== LEITOURGIA_IFC) { proigoumeni = t; v3.emfanisi(LEITOURGIA_IFC); }
      }
      if (tora.kouti) kamera(tora.kouti);
      v3?.sxediase?.();
      return stoxoi.length;
    },
    katharise,
    get energo() { return !!tora; },
    katastrofi() { katharise(); xeEsc(); },
  };
}
