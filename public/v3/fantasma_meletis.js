// ΜΕΛ-ΕΠΙΛ-02: «Δείξε στο 3D» της μελέτης διαμερίσματος πάνω στον viewer v3, όπως το Revit (Temporary Hide/Isolate →
// «Isolate Element» με τα υπόλοιπα σε halftone) και το Navisworks (Hide Unselected / ghosted): το στοιχείο της στήλης
// φαίνεται έντονο (πορτοκαλί + περίγραμμα), όλα τα άλλα ημιδιάφανα, η κάμερα πάει πάνω του. Επιστροφή με κουμπί ή Esc.
// Το παλιό 3D της σελίδας το έκανε μέσα στο meleti.html (act3d / unIso)· με το v3 η λογική ζει ΕΔΩ (μία πηγή).
// Οι στρώσεις της μελέτης ζουν σε ομάδα του v3 (stroseis_meletis.js) σε εκ. της σελίδας: x = x, y = ύψος, z = −y.
// Υλικά: ΚΑΘΕ αλλαγή γίνεται σε αντίγραφο του υλικού (τα υλικά μοιράζονται ανάμεσα σε στοιχεία)· η επαναφορά βάζει
// πίσω τα αρχικά και πετά τα αντίγραφα. Το IFC γίνεται ημιδιάφανο με τη λειτουργία «xray» του v3 (emfanisi.js) και
// επιστρέφει στην προηγούμενη λειτουργία. Ό,τι ζει μόνο στο IFC (τοίχοι, θερμοπρόσοψη, στηθαία, κουφώματα) βρίσκεται με
// το GlobalId του (geo.gids) ή, όπου η μελέτη δεν έχει GlobalId, με κλάση και υλικό του IFC πάνω στα κουτιά της μελέτης
// (geo.ylika), και τονίζεται με την επιλογή του v3. Ό,τι δεν βρίσκεται το λέει μήνυμα· δεν τονίζεται άσχετο
// στοιχείο που απλώς πέφτει μέσα στο κουτί της γραμμής. Το THREE εγχέεται (ένα three ανά σκηνή).
import { kameraEstiasis, deseEsc } from './estiasi_evrimatos.js';
import { omadaEpipedouTou } from './epipeda_stroseon.js';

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
/** Μέγιστη πλευρά (εκ.) κουτιού που θεωρείται «κουτί ενός στοιχείου»: πάνω από αυτήν το κουτί μόνο του δεν δείχνει τίποτα. */
export const MEGISTO_KOUTI_EK = 300;
/** Περιθώριο (εκ.) όταν το στοιχείο βρίσκεται μόνο από το κουτί του: πρέπει να ΧΩΡΑ σε αυτό, όχι απλώς να το αγγίζει. */
export const PERITHORIO_XORAEI_EK = 2;
/**
 * Υλικά της μελέτης χωρίς GlobalId στα δεδομένα της: ποια στοιχεία του IFC είναι (κλάση, υλικό IfcMaterial) και πόσο (εκ.)
 * πρέπει να πατούν στα κουτιά της μελέτης· αρνητικό perithorio_ek = πραγματική επικάλυψη, όχι επαφή με το διπλανό.
 * xoraei = το στοιχείο πρέπει να χωρά ολόκληρο στο κουτί (όχι η πλάκα ή το πλακάκι όλου του ορόφου).
 */
export const YLIKA_IFC = Object.freeze({
  ETICS: Object.freeze({ klasi: /^IfcCovering\.CLADDING$/, yliko: /ETICS/, perithorio_ek: -1 }),
  ΣΤΗΘΑΙΟ: Object.freeze({ klasi: /^IfcRailing(\.|$)/, oxiYliko: /^ΥΔΡ_|ΥΔΡΟΡΡΟ/, perithorio_ek: 2 }),   // η υδρορροή είναι κι αυτή IfcRailing
  ΕΞΩΣΤΗΣ: Object.freeze({ klasi: /^Ifc(Slab|Covering\.FLOORING)(\.|$)/, perithorio_ek: 5, xoraei: true }),
});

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

/** Ένωση κουτιών [x0, y0, x1, y1, h0, h1]· null χωρίς κανένα. */
const enosi = koutia => koutia.reduce((a, k) => (!k ? a : !a ? [...k] : [0, 1, 2, 3, 4, 5].map(n => (n === 2 || n === 3 || n === 5 ? Math.max : Math.min)(a[n], k[n]))), null);

/** Κουτί στοιχείου του IFC (bb του v3, μ., y πάνω) στο σύστημα της σελίδας (εκ.): [x0, y0, x1, y1, h0, h1]. */
export function koutiStoixeiou(bb, { x0 = 0, y0 = 0, k = 100, stathmi = 0 } = {}) {
  if (!bb) return null;
  return [(bb[0] - x0) * k, (-bb[5] - y0) * k, (bb[3] - x0) * k, (-bb[2] - y0) * k, (bb[1] - stathmi) * k, (bb[4] - stathmi) * k];
}

/** Αν η γραμμή δηλώνει στοιχεία του IFC: με GlobalId (geo.gids) ή με υλικό και κουτιά (geo.ylika). */
const zitaIfc = geo => !!(geo?.gids?.length || geo?.ylika?.length);

/**
 * Τα στοιχεία του IFC που δηλώνει η γραμμή → [{orofos, id}] χωρίς διπλά. Κανένα ταίριασμα με «ό,τι πέφτει στο κουτί».
 * @param {{v3, plaisio: object, orofos?: string, geo?: {gids?: string[], ylika?: {yliko: string, koutia: number[][]}[]}}} r
 */
export function vresStoxousIfc({ v3, plaisio, orofos = v3?.trexonOrofos, geo = null } = {}) {
  const ap = new Map(), vale = k => ap.set(`${k.orofos}#${k.id}`, k);
  for (const gid of geo?.gids ?? []) for (const k of v3?.epilogi?.vres?.(gid) ?? []) vale(k);
  const feats = geo?.ylika?.length && orofos != null ? v3?.stoixeia?.(orofos) ?? [] : [];
  for (const { yliko, koutia } of feats.length ? geo.ylika : []) {
    const kanonas = Object.hasOwn(YLIKA_IFC, yliko) ? YLIKA_IFC[yliko] : null;
    if (!kanonas || !koutia?.length) continue;
    const p = kanonas.perithorio_ek;
    const patei = kanonas.xoraei
      ? (k, q) => k[0] >= q[0] - p && k[1] >= q[1] - p && k[2] <= q[2] + p && k[3] <= q[3] + p
      : (k, q) => k[2] > q[0] - p && k[0] < q[2] + p && k[3] > q[1] - p && k[1] < q[3] + p;
    feats.forEach((f, id) => {
      const mat = String(f?.mat ?? '');
      if (!f?.bb || !kanonas.klasi.test(String(f.ifc ?? '')) || (kanonas.yliko && !kanonas.yliko.test(mat)) || kanonas.oxiYliko?.test(mat)) return;
      const k = koutiStoixeiou(f.bb, plaisio);
      if (koutia.some(q => patei(k, q))) vale({ orofos: String(orofos), id });
    });
  }
  return [...ap.values()];
}

/**
 * Τα μέρη των στρώσεων που είναι «το στοιχείο i» της στήλης: ίδιο userData.i, ή ίδιος τίτλος (ή ταιριάζει το geo.mt)
 * μέσα στο κουτί geo.bb. Χωρίς κανένα, και μόνο όταν η γραμμή δεν λέει ποιο στοιχείο θέλει (ούτε geo.mt ούτε στοιχείο του
 * IFC) και το κουτί έχει μέγεθος ενός στοιχείου: ό,τι ορατό μέρος (εκτός τοίχων, ζωνών κ.λπ.) ΧΩΡΑ μέσα στο κουτί.
 * @param {{THREE, riza, i: number, titlos?: (j: number) => string | undefined, geo?: {bb?, y0?, y1?, pad?, mt?, gids?, ylika?}}} r
 * @returns {object[]} meshes
 */
export function vresStoxous({ THREE, riza, i, titlos = () => undefined, geo = null } = {}) {
  if (!THREE || !riza || i == null) return [];
  const t = titlos(i), pad = geo?.pad ?? PERITHORIO_EK;
  const ola = [];
  riza.traverse(o => { if (o.isMesh && o.userData?.i != null && orato(o)) ola.push(o); });
  // ADR-0024: μόνο στο επίπεδο του στοιχείου· αλλιώς ο ίδιος τίτλος του πάνω ορόφου, στο ίδιο x, y, θα τονιζόταν κι αυτός
  const epipedo = omadaEpipedouTou(ola.find(o => o.userData.i === i));
  const meroi = ola.filter(o => omadaEpipedouTou(o) === epipedo);
  const mesa = (o, p) => { const k = koutiSeRiza(THREE, o, epipedo ?? riza); return !!k && mesaSto(k, geo, p); };
  const stoxoi = meroi.filter(o => {
    const j = o.userData.i;
    if (j === i) return true;
    const tj = titlos(j);
    return tj != null && (tj === t || !!geo?.mt?.(tj)) && mesa(o, pad);
  });
  if (stoxoi.length || !geo?.bb) return stoxoi;
  const { bb } = geo, p = PERITHORIO_XORAEI_EK;
  if (geo.mt || zitaIfc(geo) || Math.max(bb[2] - bb[0], bb[3] - bb[1]) > MEGISTO_KOUTI_EK) return [];
  return meroi.filter(o => {
    if (STROSEIS_XORIS_STOXO.has(o.userData.l ?? '') || !mesa(o, p)) return false;
    const k = koutiSeRiza(THREE, o, epipedo ?? riza);
    return k[0] >= bb[0] - p && k[1] >= bb[1] - p && k[2] <= bb[2] + p && k[3] <= bb[3] + p;
  });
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
    m.onBeforeCompile = arxiko.onBeforeCompile; m.customProgramCacheKey = arxiko.customProgramCacheKey;   // το clone() δεν τα αντιγράφει· κρατούν κρυφά όσα έκρυψε ο θεατής (ylika.js)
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
  const kouti = enosi([...S].map(o => koutiSeRiza(THREE, o, riza)));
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
 * «Δείξε στο 3D» πάνω στο v3: deixe({i, titlos, geo}) → πόσα στοιχεία τονίστηκαν, μέρη των στρώσεων και στοιχεία του IFC
 * μαζί (0 = μόνο εστίαση στο κουτί geo.bb, null = ούτε κουτί)· όταν δεν βρέθηκε κανένα, το λέει μήνυμα του v3.
 * katharise() επαναφέρει υλικά, λειτουργία του IFC και την επιλογή που έβαλε το δείξιμο. Esc καθαρίζει (εκτός πεδίων φόρμας).
 * otanKatharistei() ειδοποιεί τη σελίδα (π.χ. κρύβει το κουμπί επιστροφής), όποιος κι αν καθάρισε.
 * @param {{THREE, v3: {emfanisi?, kamera?, sxediase?, epilogi?, stoixeia?, minima?}, plaisio: object, orofos?: string, omada: object, doc: Document, otanKatharistei?: () => void}} r
 */
export function fantasma3d({ THREE, v3, plaisio, orofos, omada, doc, otanKatharistei = null } = {}) {
  let tora = null, proigoumeni = null, dikaMas = '';
  const kleidia = l => l.map(k => `${k.orofos}#${k.id}`).sort().join();
  const elegktis = { get energo() { return tora ? 1 : null; }, katharise: () => katharise() };
  const xeEsc = deseEsc(doc, elegktis);
  function katharise() {
    if (!tora) return false;
    tora.epanafora(); tora = null;
    if (proigoumeni != null && typeof v3?.emfanisi === 'function') v3.emfanisi(proigoumeni);
    proigoumeni = null;
    if (dikaMas && kleidia(v3?.epilogi?.epilegmena?.() ?? []) === dikaMas) v3.epilogi.katharise?.();   // όχι νεότερη επιλογή του χρήστη
    dikaMas = '';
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
      const ifc = vresStoxousIfc({ v3, plaisio, orofos, geo });
      if (!stoxoi.length && !ifc.length) {
        v3?.minima?.(`«${titlos?.(i) ?? 'Στοιχείο'}»: δεν βρέθηκε στο 3D`);
        if (!geo?.bb) return null;
        kamera([geo.bb[0], geo.bb[1], geo.bb[2], geo.bb[3], geo.y0 ?? 0, geo.y1 ?? 100]);
        v3?.sxediase?.();
        return 0;
      }
      tora = fantasmaStroseon({ THREE, riza: omada, stoxoi });
      if (typeof v3?.emfanisi === 'function') {
        const t = v3.emfanisi();
        if (t !== LEITOURGIA_IFC) { proigoumeni = t; v3.emfanisi(LEITOURGIA_IFC); }
      }
      if (ifc.length) { v3.epilogi?.polla?.(ifc, 'nea', 'meleti'); dikaMas = kleidia(ifc); }
      const kouti = enosi([tora.kouti, ...ifc.map(k => koutiStoixeiou(v3.stoixeia?.(k.orofos)?.[k.id]?.bb, plaisio))]);
      if (kouti) kamera(kouti);
      v3?.sxediase?.();
      return stoxoi.length + ifc.length;
    },
    katharise,
    get energo() { return !!tora; },
    katastrofi() { katharise(); xeEsc(); },
  };
}
