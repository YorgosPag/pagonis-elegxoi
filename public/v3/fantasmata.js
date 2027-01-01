// 3D-ΟΡΟΦ-01 (απόφαση Γιώργου 21/12/2026): όταν το 3D δείχνει έναν όροφο («ως εδώ» / «μόνο ο όροφος»), οι όροφοι ΑΠΟ
// ΠΑΝΩ φαίνονται μόνο ως λεπτές αχνές ακμές στις ΠΙΣΩ πλευρές τους (ως προς την κάμερα), χωρίς γέμισμα. Με το ποντίκι από
// πάνω η ακμή φωτίζεται και φαίνεται το όνομα του ορόφου· με κλικ η προβολή πηγαίνει σε εκείνον τον όροφο.
// Όπως οι μεγάλοι: ArchiCAD «Ghost Story», Revit «Underlay» / ghosting του section box, Navisworks / ACC ghosting, Dalux
// (επιλογή επιπέδου από το 3D). Δεν υπάρχει επίσημο πρότυπο· είναι καθιερωμένη πρακτική.
//
// Το περίγραμμα κάθε ορόφου (κάτοψη x, y· στο 3D x, −z) βγαίνει μία φορά και μένει στη μνήμη, με σειρά προτίμησης:
//   1. fo.perigramma του ευρετηρίου (κάτοψη [[x, y], …]), όταν το δώσει το pagonis-bim από το IFC (Κ-099: μία πηγή)·
//   2. το κυρτό περίβλημα των κουτιών (bb) των στοιχείων του ορόφου, αν ο όροφος έχει ήδη φορτωθεί (δεδομένα του GLB)·
//   3. το κουτί του ορόφου στο ευρετήριο (bbox).
// Το περίγραμμα δεν χρειάζεται κατέβασμα του ορόφου (το Ghost Story πιο κάτω χρειάζεται). Σε κάθε καρέ ξαναβρίσκονται μόνο οι πίσω πλευρές (λίγες δεκάδες ακμές):
// καμία επίπτωση στον ρυθμό καρέ. Σε καθαρή κάτοψη από πάνω δεν υπάρχουν πίσω πλευρές, άρα τίποτα δεν σχεδιάζεται.
//
// 3D-ΟΡΟΦ-02 (απόφαση Γιώργου 22/12/2026, «Ghost Story» του ArchiCAD / Underlay του Revit): όταν ο όροφος από πάνω
// έχει φορτωθεί, σχεδιάζεται με ΟΛΕΣ τις πραγματικές ακμές του (παράθυρα, ποδιές, κορδόνια, κάγκελα…), αχνές σαν όψη σε
// διαφάνεια: οι πίσω φαίνονται μέσα από τις μπροστινές, οι μπροστινές λίγο πιο έντονες, πολύ αχνό γέμισμα. Οι ακμές είναι
// οι ίδιες με της προβολής (emfanisi.akmesOrofou, μία φορά ανά όροφο, κοινή γεωμετρία). Όροφος που δεν έχει φορτωθεί (και
// η ελαφριά λειτουργία) κρατά το περίγραμμα που περιγράφεται παραπάνω. Προφόρτωση των ορόφων από πάνω (ένας ένας όταν
// ηρεμεί η εικόνα, ctx.otanIremei, κρυφοί) ΜΟΝΟ με `fantasmataFortosi: true`: κλειστή από προεπιλογή, καμία επιπλέον
// κίνηση από τη βάση (πλάνο Spark).
//
// 3D-ΟΡΟΦ-03 (απόφαση Γιώργου 22/12/2026: «αυτό το σύννεφο δεν μ' αρέσει εκεί πέρα πάνω»): όπως το Ghost Story του
// ArchiCAD (ένας όροφος, ο από πάνω ή ο από κάτω) και το Underlay του Revit (ένα επίπεδο, αχνό, «halftone»): φάντασμα ΜΟΝΟ
// για τον ΕΝΑΝ όροφο ακριβώς από πάνω (ρυθμίζεται: 'panw' / 'kato' / 'off', `fantasmataTropos`, προεπιλογή 'panw')· οι
// υπόλοιποι όροφοι από πάνω δεν φαίνονται καθόλου. Πολύ αχνό (γραμμές ~15%, ανοιχτό γκρι, χωρίς γέμισμα, χωρίς εγγραφή
// βάθους) και μόνο οι ΚΥΡΙΕΣ ακμές (kyriesAkmes: γωνία ≥ 30°, όχι μικρά στοιχεία, όχι πυκνές παράλληλες λεπτομέρειες
// όπως κάγκελα / περσίδες / στρώσεις). Ο τρέχων όροφος μένει κανονικός και κυρίαρχος.
//
// 3D-ΟΡΟΦ-04 (απόφαση Γιώργου 22/12/2026: «γεμίζει πάλι από πάνω… βάλε κουμπί»): όπως στο Revit, όπου η απομόνωση
// δεν δείχνει τίποτε άλλο, ο αχνός όροφος είναι ΚΛΕΙΣΤΟΣ από προεπιλογή ('off'). Τον ανοίγει το κουμπί «Αχνός όροφος»
// (axnos_orofos.js, Πάνω / Κάτω, θυμάται την επιλογή) μέσω του tropos().
//
// Οι καθαρές συναρτήσεις (χωρίς three.js / DOM) ελέγχονται με `node --test`· το three.js έρχεται από το ctx (ctx.THREE).
import { kyrtoPerivlima, apoKouti } from './apotypoma_3d.js';
import { xorisSynoda } from './synodeutika.js';
import { idioPlegma } from './rolo_parametriko.js';

/**
 * Προεπιλογές του αχνού ορόφου (σχεδιαστικές τιμές· αλλάζουν με ctx.parametroi ή με την επιλογή της pisoAkmes).
 * orioKatopsis: κάτω από αυτό το οριζόντιο μέρος της κατεύθυνσης της κάμερας (ημίτονο ~10°) η όψη θεωρείται κάτοψη: κανένα φάντασμα.
 * adiafaneia / adiafaneiaFotos: αδιαφάνεια των ακμών του φαντάσματος / του περιγράμματος.
 */
export const PROEPILOGES_FANTASMATON = Object.freeze({ orioKatopsis: 0.17, adiafaneia: 0.2, adiafaneiaFotos: 0.8 });
export const ORIO_KATOPSIS = PROEPILOGES_FANTASMATON.orioKatopsis;
/** Απόσταση από την ακμή (px) που μετρά ως «πάνω στο φάντασμα»: ποντίκι / δάχτυλο. */
export const KLIK_PX = { mouse: 6, pen: 8, touch: 14 };

const arithmos = v => typeof v === 'number' && Number.isFinite(v);
const simeio = q => Array.isArray(q) && q.length >= 2 && arithmos(q[0]) && arithmos(q[1]);

/** Οι όροφοι πάνω από τον τρέχοντα που ΔΕΝ φαίνονται (με τη σειρά του ευρετηρίου, από κάτω προς τα πάνω). «all»: κανένας. */
export function yperkeimenoi(seira, orofos, leitourgia) {
  if (leitourgia === 'all') return [];
  const i = seira.indexOf(String(orofos));
  return i < 0 ? [] : seira.slice(i + 1);
}

/** Προσημασμένο εμβαδό πολυγώνου της κάτοψης (θετικό = αριστερόστροφο). */
/** Τρόποι του φαντάσματος (3D-ΟΡΟΦ-03): ο όροφος ακριβώς από πάνω (προεπιλογή), ο ακριβώς από κάτω, κανένας. */
export const TROPOI_FANTASMATOS = ['panw', 'kato', 'off'];

/**
 * 3D-ΟΡΟΦ-03: ποιος όροφος δείχνεται ως φάντασμα: ΕΝΑΣ το πολύ, όπως το Ghost Story του ArchiCAD. 'panw': ο ακριβώς από πάνω·
 * 'kato': ο ακριβώς από κάτω, μόνο όταν δεν φαίνεται ήδη («μόνο ο όροφος»· με «ως εδώ» φαίνεται)· 'off' ή «all»: κανένας.
 */
export function orofoiFantasmatos(seira, orofos, leitourgia, tropos = 'panw') {
  if (leitourgia === 'all' || !TROPOI_FANTASMATOS.includes(tropos) || tropos === 'off') return [];
  const i = seira.indexOf(String(orofos));
  if (i < 0) return [];
  if (tropos === 'panw') return i + 1 < seira.length ? [seira[i + 1]] : [];
  return leitourgia === 'one' && i > 0 ? [seira[i - 1]] : [];
}

export function embado(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }
  return a / 2;
}

/** Το περίγραμμα αριστερόστροφα, χωρίς άκυρα σημεία· null αν δεν σχηματίζει επιφάνεια. */
export function katharoPerigramma(p) {
  const k = (Array.isArray(p) ? p : []).filter(simeio).map(q => [q[0], q[1]]);
  if (k.length < 3 || Math.abs(embado(k)) < 1e-6) return null;
  return embado(k) < 0 ? k.reverse() : k;
}

/**
 * Το περίγραμμα του ορόφου στην κάτοψη ([[x, y], …], αριστερόστροφα) και από πού βγήκε: 'ifc' | 'stoixeia' | 'bbox'.
 * @param fo όροφος του ευρετηρίου  @param feats τα χαρακτηριστικά του φορτωμένου GLB ({bb}) ή null
 */
export function perigrammaOrofou(fo, feats = null) {
  const ifc = katharoPerigramma(fo?.perigramma);
  if (ifc) return { poly: ifc, apo: 'ifc' };
  if (Array.isArray(feats) && feats.length) {
    const s = [];
    for (const f of feats) { const k = apoKouti(f?.bb); if (k) s.push(...k); }
    const h = katharoPerigramma(kyrtoPerivlima(s));
    if (h) return { poly: h, apo: 'stoixeia' };
  }
  const b = katharoPerigramma(apoKouti(fo?.bbox));
  return b ? { poly: b, apo: 'bbox' } : null;
}

/** Στάθμες του φαντάσματος (y του 3D): κάτω = η στάθμη του ορόφου, πάνω = η κορυφή του κουτιού του. null αν λείπουν. */
export function stathmesOrofou(fo) {
  const y0 = arithmos(fo?.stathmes?.L) ? fo.stathmes.L : fo?.bbox?.[1];
  let y1 = fo?.bbox?.[4];
  if (!arithmos(y0)) return null;
  if (!arithmos(y1) || y1 <= y0) y1 = y0 + 3;
  return { y0, y1 };
}

/**
 * Ποιες ακμές του περιγράμματος (ακμή i: poly[i] → poly[i+1]) είναι ΠΙΣΩ πλευρές: η εξωτερική κάθετός τους κοιτά μακριά από την
 * κάμερα. opsi = {kateythynsi: [x, y, z] η κατεύθυνση της κάμερας στο 3D (μοναδιαία), thesi: [x, y] θέση της κάμερας στην
 * κάτοψη για προοπτική, null για ορθογραφική}. Σε κάτοψη από πάνω (σχεδόν κατακόρυφη ματιά): καμία.
 */
export function pisoAkmes(poly, opsi, { orioKatopsis = PROEPILOGES_FANTASMATON.orioKatopsis } = {}) {
  const n = poly?.length || 0, ap = new Array(n).fill(false);
  const k = opsi?.kateythynsi;
  if (!n || !Array.isArray(k)) return ap;
  const ox = k[0], oy = -k[2], oriz = Math.hypot(ox, oy);   // στην κάτοψη: x = x, y = −z
  if (oriz < orioKatopsis) return ap;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy);
    if (m < 1e-9) continue;
    const nx = dy / m, ny = -dx / m;   // εξωτερική κάθετος σε αριστερόστροφο πολύγωνο
    let vx = ox, vy = oy;
    if (simeio(opsi.thesi)) { vx = (a[0] + b[0]) / 2 - opsi.thesi[0]; vy = (a[1] + b[1]) / 2 - opsi.thesi[1]; }
    const vm = Math.hypot(vx, vy);
    ap[i] = vm > 1e-9 && (nx * vx + ny * vy) / vm > 0.02;
  }
  return ap;
}

/**
 * Τμήματα γραμμών του φαντάσματος στο 3D ([x, y, z, x, y, z, …]): οι πίσω ακμές στη στάθμη y0 (και στην y1 αν pano), και
 * κατακόρυφες στις κορυφές τους. Ένα πέρασμα, χωρίς διπλές κατακόρυφες.
 */
export function grammesFantasmatos(poly, piso, y0, y1, { pano = false } = {}) {
  const ap = [], n = poly.length, korifes = new Set();
  for (let i = 0; i < n; i++) {
    if (!piso[i]) continue;
    const a = poly[i], b = poly[(i + 1) % n];
    ap.push(a[0], y0, -a[1] + 0, b[0], y0, -b[1] + 0);
    if (pano) ap.push(a[0], y1, -a[1] + 0, b[0], y1, -b[1] + 0);
    korifes.add(i); korifes.add((i + 1) % n);
  }
  for (const i of korifes) { const a = poly[i]; ap.push(a[0], y0, -a[1] + 0, a[0], y1, -a[1] + 0); }
  return ap;
}

/** Απόσταση σημείου από ευθύγραμμο τμήμα (2D, px). */
export function apostasiTmimatos(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/** Το κοντινότερο τμήμα της οθόνης ({id, a, b}) σε απόσταση ≤ px → {id, d}· αλλιώς null. */
export function kontinotero(tmimata, p, px) {
  let ap = null;
  for (const t of tmimata || []) {
    const d = apostasiTmimatos(p, t.a, t.b);
    if (d <= px && (!ap || d < ap.d)) ap = { id: t.id, d };
  }
  return ap;
}

/**
 * 3D-ΟΡΟΦ-02: οι όροφοι-φαντάσματα που λείπουν από τη μνήμη, με τη σειρά που θα προφορτωθούν (ο κοντινότερος πρώτα).
 * @param panw yperkeimenoi(…)  @param FL οι όροφοι που υπάρχουν ήδη (φορτωμένοι ή σε φόρτωση)  @param apetyxan όσοι απέτυχαν
 */
export function giaProfortosi(panw, FL, apetyxan = new Set()) {
  return (panw || []).filter(id => !FL.has(id) && !apetyxan.has(id));
}

/**
 * 3D-ΟΡΟΦ-02: πώς σχεδιάζεται ο όροφος-φάντασμα σε αυτό το καρέ: 'akmes' (όλες οι πραγματικές ακμές, Ghost Story) όταν ο
 * όροφος έχει φορτωθεί και οι ακμές του είναι έτοιμες· αλλιώς (ή στην ελαφριά λειτουργία / σε κίνηση χωρίς ακμές) 'perigramma'.
 */
export function eidosFantasmatos({ fortomenos = false, etoimo = false, elafry = false } = {}) {
  return fortomenos && etoimo && !elafry ? 'akmes' : 'perigramma';
}

/** Διαφάνειες του Ghost Story (3D-ΟΡΟΦ-03): πολύ αχνές ακμές, χωρίς γέμισμα· πιο έντονες μόνο με το ποντίκι από πάνω. */
export const GHOST = { akmes: 0.15, fotos: 0.45 };

/** Όρια των κύριων ακμών του φαντάσματος: γωνία όψεων (μοίρες), ελάχιστο μέγεθος στοιχείου (μ.), ελάχιστη απόσταση παράλληλων (μ.). */
export const KYRIES = { gonia: 30, megethos: 0.6, pyknotita: 0.1 };

/**
 * 3D-ΟΡΟΦ-03: μόνο οι ΚΥΡΙΕΣ ακμές από τις ακμές της προβολής (emfanisi / akmes.js: thesi, k1, k2, megethos, pyknotita, 2 σημεία
 * ανά ακμή). Μένει η ακμή που (α) είναι άκρο φύλλου (k2 = 0) ή χωρίζει όψεις με γωνία ≥ gonia, (β) ανήκει σε στοιχείο τουλάχιστον
 * `megethos` μ. (όχι πόμολα, μικρά τεμάχια κουφωμάτων) και (γ) δεν είναι μέσα σε πυκνή σειρά παράλληλων (κάγκελα, περσίδες,
 * στρώσεις): απόσταση ≥ `pyknotita`. Όπως το EdgesGeometry του three.js με όριο γωνίας, αλλά ανά στοιχείο. Ό,τι πεδίο λείπει
 * δεν φιλτράρει. Επιστρέφει νέο Float32Array (x, y, z, 2 σημεία ανά ακμή).
 */
export function kyriesAkmes({ thesi, k1 = null, k2 = null, megethos = null, pyknotita = null }, oria = KYRIES) {
  const { gonia = KYRIES.gonia, megethos: elMeg = KYRIES.megethos, pyknotita: elPykn = KYRIES.pyknotita } = oria || {};
  const n = Math.floor((thesi?.length || 0) / 6), orio = Math.cos(gonia * Math.PI / 180), ap = new Float32Array(n * 6);
  let m = 0;
  for (let e = 0; e < n; e++) {
    const v = e * 2;
    if (megethos && megethos[v] < elMeg) continue;
    if (pyknotita && pyknotita[v] < elPykn) continue;
    if (k1 && k2) {
      const a = [k1[v * 4], k1[v * 4 + 1], k1[v * 4 + 2]], b = [k2[v * 4], k2[v * 4 + 1], k2[v * 4 + 2]];
      const la = Math.hypot(...a), lb = Math.hypot(...b);
      if (la && lb && (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb) > orio) continue;   // σχεδόν ίδιο επίπεδο / καμπύλη
    }
    ap.set(thesi.subarray(e * 6, e * 6 + 6), m * 6); m++;
  }
  return ap.slice(0, m * 6);
}

/**
 * Το module του viewer. Μία σκηνή ακμών, σχεδιάζεται μετά το μοντέλο και χωρίς τα επίπεδα τομής: οι ΚΥΡΙΕΣ ακμές του ενός
 * ορόφου-φαντάσματος (kyriesAkmes από τις ακμές της προβολής, emfanisi.akmesOrofou, μία φορά ανά όροφο), πολύ αχνές, χωρίς
 * γέμισμα και χωρίς εγγραφή βάθους. Όροφος που δεν έχει φορτωθεί ακόμη (ή ελαφριά λειτουργία) δείχνει μόνο το περίγραμμα
 * (3D-ΟΡΟΦ-01). Κανένα από αυτά δεν το βλέπει η ακτίνα επιλογής (ctx.aktina ψάχνει μόνο ορατούς ορόφους)· το κλικ στο φάντασμα
 * έχει δική του ακτίνα, σε αόρατα αντίγραφα των πλεγμάτων του ορόφου (δεν σχεδιάζονται ποτέ).
 */
export function fantasmata(ctx) {
  const { THREE, canvas, ev, signal } = ctx;
  const skini = new THREE.Scene(), skiniPiso = new THREE.Scene();
  const P = { ...PROEPILOGES_FANTASMATON, ...ctx.parametroi };
  const yliko = new THREE.LineBasicMaterial({ color: 0x8b95a1, transparent: true, opacity: P.adiafaneia, depthWrite: false });
  const ylikoFotos = new THREE.LineBasicMaterial({ color: 0x141821, transparent: true, opacity: P.adiafaneiaFotos, depthWrite: false });
  const ylikoAkmon = new THREE.LineBasicMaterial({ color: 0x8b95a1, transparent: true, opacity: GHOST.akmes, depthWrite: false });
  const ylikoFotosAkmon = new THREE.LineBasicMaterial({ color: 0x141821, transparent: true, opacity: GHOST.fotos, depthWrite: false });
  const ylikoAktinas = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });   // μόνο για το κλικ: δεν σχεδιάζεται
  const ylika = [yliko, ylikoFotos, ylikoAkmon, ylikoFotosAkmon, ylikoAktinas];
  const grammes = new THREE.LineSegments(new THREE.BufferGeometry(), yliko);
  const fotos = new THREE.LineSegments(new THREE.BufferGeometry(), ylikoFotos);
  grammes.frustumCulled = fotos.frustumCulled = false;   // αλλάζουν κάθε καρέ· το κουτί τους δεν ξαναϋπολογίζεται
  fotos.renderOrder = 1;
  skini.add(grammes, fotos);

  let tropos = TROPOI_FANTASMATOS.includes(ctx.r?.fantasmataTropos) ? ctx.r.fantasmataTropos : 'off';   // 3D-ΟΡΟΦ-04: κλειστό
  let energo = ctx.r?.fantasmata !== false, fotismeno = null, tmimata3d = [], akmesTora = [], katastrafike = false;   // tmimata3d: [{id, a, b}] του τελευταίου καρέ
  const perigrammata = new Map();   // id → {poly, apo} | null (μία φορά ανά όροφο· ξανά όταν φορτωθεί ο όροφος)
  const ghost = new Map();          // id → {rec, geo, piso, gemismata, kouti}: μία φορά ανά όροφο (3D-ΟΡΟΦ-02 / 03)
  const seAnamoni = new Set(), profortomenoi = new Set(), apetyxan = new Set();
  const dir = new THREE.Vector3(), pa = new THREE.Vector3(), pb = new THREE.Vector3(), kt = new THREE.Box3();
  const aktina = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const otanIremei = f => (ctx.otanIremei || (g => setTimeout(g, 0)))(f);   // το ctx.otanIremei μπαίνει από τον pyrinas

  function perigramma(id) {
    if (!perigrammata.has(id)) perigrammata.set(id, perigrammaOrofou(ctx.flo(id), ctx.FL.get(id)?.feats || null));
    return perigrammata.get(id);
  }
  ctx.anaFortosi.push(rec => {
    if (perigrammata.get(rec.id)?.apo === 'bbox') perigrammata.delete(rec.id);
    // όροφος που φορτώθηκε μόνο για το φάντασμα: κρυφός ως το επόμενο enimerosi (τρέχει πριν από κάθε καρέ: δεν αναβοσβήνει)
    if (profortomenoi.has(rec.id) && !ctx.oratoi?.().includes(rec.id)) rec.group.visible = false;
    ctx.zitaSxediasi();
  });

  // --- Ghost Story: οι κύριες ακμές του ορόφου (από τις ακμές της προβολής) και αόρατα πλέγματα μόνο για το κλικ
  const pinakas = (g, n) => g.getAttribute?.(n)?.array || null;
  function ftiaxeGhost(rec) {
    const pigi = ctx.emfanisi?.akmesOrofou?.(rec), thesi = pinakas(pigi || {}, 'position');
    if (!thesi) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(kyriesAkmes({ thesi, k1: pinakas(pigi, 'k1'), k2: pinakas(pigi, 'k2'),
      megethos: pinakas(pigi, 'megethos'), pyknotita: pinakas(pigi, 'pykn') }), 3));   // ένα πέρασμα στους αριθμούς, μία φορά ανά όροφο
    const piso = new THREE.LineSegments(geo, ylikoAkmon);
    const kouti = new THREE.Box3(), gemismata = [];
    for (const o of rec.meshes) {
      if (o.userData?.tzami) continue;   // κλικ μέσα από τα τζάμια: όχι
      const m = idioPlegma(THREE, o, ylikoAktinas);
      m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.matrixWorld.copy(o.matrixWorld);
      m.userData.apo = o;
      const me = o.isInstancedMesh ? o : o.geometry;   // στοίβα: το κουτί όλων των αντιτύπων
      if (!me.boundingBox) me.computeBoundingBox();
      kouti.union(kt.copy(me.boundingBox).applyMatrix4(o.matrixWorld));
      gemismata.push(m);
    }
    for (const x of [piso, ...gemismata]) { x.visible = false; x.renderOrder = 2; }
    skiniPiso.add(piso);   // τα πλέγματα του κλικ δεν μπαίνουν σε σκηνή: δεν σχεδιάζονται ποτέ
    return { rec, akmes: pigi, geo, piso, gemismata, kouti };
  }

  function petaGhost(id) {
    const e = ghost.get(id); if (!e) return;
    skiniPiso.remove(e.piso);
    e.geo.dispose();   // μόνο η δική μας BufferGeometry· τα πλέγματα του ορόφου και οι ακμές της προβολής μένουν
    ghost.delete(id);
  }

  /** Το φάντασμα του ορόφου αν είναι έτοιμο· αλλιώς ζητά να φτιαχτεί όταν ηρεμήσει η εικόνα (όχι μέσα σε καρέ). */
  function ghostOrofou(id) {
    const rec = ctx.FL.get(id);
    const e = ghost.get(id);
    if (e && e.rec === rec && (!rec.akmes || e.akmes === rec.akmes.geometry)) return e;
    if (e) petaGhost(id);   // άλλαξε το μοντέλο, ή οι ακμές ανανεώθηκαν μετά από κίνηση (emfanisi.ananeosi)
    if (!rec?.kat || !ctx.emfanisi?.akmesOrofou) return null;
    if (rec.akmes) { const n = ftiaxeGhost(rec); if (n) ghost.set(id, n); return n; }   // οι ακμές υπάρχουν ήδη: φτηνό
    if (!seAnamoni.has(id)) {
      seAnamoni.add(id);
      otanIremei(() => {
        seAnamoni.delete(id);
        if (katastrafike || ctx.FL.get(id) !== rec || ghost.has(id)) return;
        const n = ftiaxeGhost(rec); if (n) { ghost.set(id, n); ctx.zitaSxediasi(); }
      });
    }
    return null;
  }

  // --- προφόρτωση των ορόφων από πάνω (μία κάθε φορά, όταν ηρεμεί η εικόνα): χωρίς αυτούς δεν υπάρχουν πραγματικές ακμές
  let fortonei = false;
  function profortose() {
    if (fortonei || katastrafike || !ctx.fortoseOrofo || ctx.r?.fantasmataFortosi !== true) return;   // κλειστή από προεπιλογή (Spark)
    if (!giaProfortosi(panw(), ctx.FL, apetyxan).length) return;
    fortonei = true;
    otanIremei(() => {
      const id = katastrafike ? null : giaProfortosi(panw(), ctx.FL, apetyxan)[0];
      if (id == null) { fortonei = false; return; }
      profortomenoi.add(id);
      let p; try { p = ctx.fortoseOrofo(id); } catch (e) { p = Promise.reject(e); }
      Promise.resolve(p).catch(() => { apetyxan.add(id); })
        .finally(() => { fortonei = false; if (!katastrafike) { ctx.zitaSxediasi(); profortose(); } });
    });
  }

  function valeGeometria(obj, arr) {
    const g = obj.geometry, a = g.getAttribute('position');
    if (!a || a.array.length < arr.length) {
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(arr.length, 96) * 2), 3).setUsage(THREE.DynamicDrawUsage));
    }
    const p = g.getAttribute('position');
    p.array.set(arr); p.needsUpdate = true;
    g.setDrawRange(0, arr.length / 3);
    obj.visible = arr.length > 0;
  }

  // όροφος που φαίνεται ήδη (επίπεδα μεζονέτας μαζί, ADR-0023) δεν δείχνεται και ως φάντασμα
  const panw = () => (energo ? orofoiFantasmatos(xorisSynoda(ctx.SEIRA, ctx.synoda), ctx.orofos, ctx.leitourgia, tropos).filter(id => !ctx.mazi?.length || !ctx.oratoi().includes(id)) : []);

  /**
   * Ποιοι όροφοι δείχνονται με όλες τις ακμές (akmesTora) και, για τους υπόλοιπους, οι πίσω πλευρές του περιγράμματος για
   * την τωρινή κάμερα (λίγες δεκάδες ακμές). Επιστρέφει {akmes, perigramma}: τι έχει να σχεδιαστεί.
   */
  function ypologise() {
    const ids = panw(), cam = ctx.camera;
    tmimata3d = []; akmesTora = [];
    for (const e of ghost.values()) for (const x of [e.piso, ...e.gemismata]) x.visible = false;
    for (const id of ghost.keys()) if (!ctx.FL.has(id)) petaGhost(id);
    if (!ids.length) { grammes.visible = fotos.visible = false; return { akmes: false, perigramma: false }; }
    cam.getWorldDirection(dir);
    const katopsi = Math.hypot(dir.x, dir.z) < P.orioKatopsis;   // καθαρή κάτοψη από πάνω: κανένα φάντασμα (όπως στο 3D-ΟΡΟΦ-01)
    const opsi = { kateythynsi: [dir.x, dir.y, dir.z], thesi: cam.isOrthographicCamera ? null : [cam.position.x, -cam.position.z] };
    const elafry = !!(ctx.elafry || ctx.xorisAkmes || ctx.poiotita3d?.xorisAkmes());
    const ola = [];
    let fotArr = [];
    for (const id of ids) {
      const rec = ctx.FL.get(id), e = rec?.kat && !elafry ? ghostOrofou(id) : null;
      if (eidosFantasmatos({ fortomenos: !!rec?.kat, etoimo: !!e, elafry }) === 'akmes') {
        if (katopsi) continue;
        akmesTora.push(id);
        e.piso.material = id === fotismeno ? ylikoFotosAkmon : ylikoAkmon;
        e.piso.visible = true;
        for (const m of e.gemismata) m.visible = m.userData.apo.visible !== false;   // κρυφά επίπεδα: ούτε στο φάντασμα
        continue;
      }
      const p = perigramma(id), st = stathmesOrofou(ctx.flo(id));
      if (!p || !st) continue;
      const piso = pisoAkmes(p.poly, opsi, P);
      const arr = grammesFantasmatos(p.poly, piso, st.y0, st.y1);
      for (let i = 0; i < arr.length; i += 6) tmimata3d.push({ id, a: [arr[i], arr[i + 1], arr[i + 2]], b: [arr[i + 3], arr[i + 4], arr[i + 5]] });
      for (const v of arr) ola.push(v);
      if (id === fotismeno) fotArr = grammesFantasmatos(p.poly, piso, st.y0, st.y1, { pano: true });
    }
    valeGeometria(grammes, ola);
    valeGeometria(fotos, fotArr);
    return { akmes: akmesTora.length > 0, perigramma: ola.length > 0 || fotArr.length > 0 };
  }

  ctx.metaSxediasi.push(rr => {
    const ti = ypologise();
    if (!ti.akmes && !ti.perigramma) return;
    const plana = rr.clippingPlanes, ac = rr.autoClear;
    rr.clippingPlanes = []; rr.autoClear = false;   // τα φαντάσματα είναι ΠΑΝΩ από την οριζόντια τομή: δεν κόβονται
    if (ti.akmes) rr.render(skiniPiso, ctx.camera);
    if (ti.perigramma) rr.render(skini, ctx.camera);
    rr.clippingPlanes = plana; rr.autoClear = ac;
  });

  // --- ετικέτα «4ος όροφος» δίπλα στον δείκτη
  const goneas = canvas.parentElement, egg = canvas.ownerDocument;
  let etiketa = null;
  if (goneas && egg?.createElement) {
    etiketa = egg.createElement('div');
    etiketa.className = 'v3-fantasma';
    etiketa.hidden = true;
    if (etiketa.style) Object.assign(etiketa.style, { position: 'absolute', zIndex: '3', pointerEvents: 'none', padding: '2px 8px', borderRadius: '4px', font: 'var(--fw-semibold) var(--fs-xs)/1.4 var(--font)', whiteSpace: 'nowrap', boxShadow: '0 1px 3px rgba(0,0,0,.25)' });
    goneas.append?.(etiketa);
  }
  const onoma = id => ctx.flo(id)?.onoma || `Όροφος ${id}`;

  /** Ο όροφος-φάντασμα με ακμές που χτυπά η ακτίνα του δείκτη (στα αόρατα πλέγματά του), ο κοντινότερος· αλλιώς null. */
  function stoGhost(clientX, clientY, b) {
    if (!akmesTora.length || !(b.width > 0 && b.height > 0)) return null;
    ndc.set((clientX - b.left) / b.width * 2 - 1, -((clientY - b.top) / b.height) * 2 + 1);
    aktina.setFromCamera(ndc, ctx.camera);
    let ap = null;
    for (const id of akmesTora) {
      const e = ghost.get(id);
      if (!e || !aktina.ray.intersectsBox(e.kouti)) continue;   // φτηνός έλεγχος πρώτα: το κουτί του ορόφου
      const h = aktina.intersectObjects(e.gemismata.filter(m => m.visible), false)[0];
      if (h && (!ap || h.distance < ap.d)) ap = { id, d: h.distance };
    }
    return ap?.id ?? null;
  }

  /** Ο όροφος-φάντασμα κάτω από σημείο της οθόνης (clientX, clientY) ή null. */
  function ston(clientX, clientY, px = KLIK_PX.mouse) {
    if (!tmimata3d.length && !akmesTora.length) return null;
    const b = canvas.getBoundingClientRect(), cam = ctx.camera, scr = [];
    let id = stoGhost(clientX, clientY, b);
    if (!id && tmimata3d.length) {
      const seOthoni = v => [(v.x + 1) / 2 * b.width, (1 - v.y) / 2 * b.height];
      for (const t of tmimata3d) {
        pa.set(...t.a).project(cam); pb.set(...t.b).project(cam);
        if (Math.abs(pa.z) > 1 && Math.abs(pb.z) > 1) continue;   // πίσω από την κάμερα / έξω από το βάθος
        scr.push({ id: t.id, a: seOthoni(pa), b: seOthoni(pb) });
      }
      id = kontinotero(scr, [clientX - b.left, clientY - b.top], px)?.id ?? null;
    }
    // Το στοιχείο του μοντέλου κάτω από τον δείκτη έχει προτεραιότητα (όπως το Underlay του Revit, που δεν επιλέγεται
    // πάνω από ορατή γεωμετρία). Η ακτίνα ρίχνεται μόνο όταν υπάρχει υποψήφιο φάντασμα, άρα σπάνια.
    if (id && ctx.aktina && ctx.ndc && ctx.aktina(ctx.ndc(clientX, clientY)).length) return null;
    return id;
  }

  function fotise(id, e = null) {
    if (id !== fotismeno) { fotismeno = id; canvas.style.cursor = id ? 'pointer' : ''; ctx.zitaSxediasi(); }
    if (!etiketa) return;
    etiketa.hidden = !id;
    if (!id) return;
    etiketa.textContent = onoma(id);
    if (e && goneas.getBoundingClientRect) {
      const g = goneas.getBoundingClientRect();
      etiketa.style.left = `${e.clientX - g.left + 12}px`; etiketa.style.top = `${e.clientY - g.top + 12}px`;
    }
  }

  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons || ctx.ploigisi?.kineitai) { if (fotismeno) fotise(null); return; }
    fotise(ston(e.clientX, e.clientY), e);
  }, { signal });
  canvas.addEventListener('pointerleave', () => { if (fotismeno) fotise(null); }, { signal });
  const off = [ev.on('orofoi', () => { fotise(null); ctx.zitaSxediasi(); profortose(); })];

  function thema(x = ctx.xromata()) {
    const f = x.fantasma || '#8b95a1', m = x.melani || '#141821';
    for (const y of [yliko, ylikoAkmon]) y.color.set(f);
    for (const y of [ylikoFotos, ylikoFotosAkmon]) y.color.set(m);
    if (etiketa?.style) { etiketa.style.background = m; etiketa.style.color = x.fonto || 'var(--plan)'; }   // ADR-0017 (εισιτήριο 659): το «χαρτί» της κάτοψης, ανοιχτό και στα δύο θέματα (το φόντο είναι το --plan-ink της μελάνης)
    ctx.zitaSxediasi();
  }

  return {
    thema,
    ston,
    /** Κλικ (από το epilogi.js, ΠΡΙΝ από την επιλογή στοιχείου): πάνω σε φάντασμα → μετάβαση σε εκείνον τον όροφο, true. */
    klik(clientX, clientY, pointerType = 'mouse') {
      const id = ston(clientX, clientY, KLIK_PX[pointerType] ?? KLIK_PX.mouse);
      if (!id) return false;
      fotise(null);
      ev.emit('fantasma', { orofos: id });
      ctx.valeOrofo(id, ctx.leitourgia);
      return true;
    },
    /** true / false: φαίνονται τα φαντάσματα· χωρίς όρισμα η κατάσταση. */
    api(nai) {
      if (nai === undefined) return energo;
      energo = !!nai; if (!energo) fotise(null); else profortose();
      ctx.zitaSxediasi();
      return energo;
    },
    /** 'panw' / 'kato' / 'off' (3D-ΟΡΟΦ-03): ποιος όροφος γίνεται φάντασμα· χωρίς όρισμα ο τωρινός τρόπος. */
    tropos(t) {
      if (t === undefined) return tropos;
      if (TROPOI_FANTASMATOS.includes(t) && t !== tropos) { tropos = t; fotise(null); profortose(); ctx.zitaSxediasi(); }
      return tropos;
    },
    get tmimata() { return tmimata3d; },
    /** Οι όροφοι που σχεδιάστηκαν στο τελευταίο καρέ με τις ακμές τους (Ghost Story). */
    get meAkmes() { return akmesTora; },
    katastrofi() {
      katastrafike = true;
      off.forEach(f => f()); etiketa?.remove?.();
      for (const id of [...ghost.keys()]) petaGhost(id);
      grammes.geometry.dispose(); fotos.geometry.dispose(); ylika.forEach(y => y.dispose());
    },
  };
}
