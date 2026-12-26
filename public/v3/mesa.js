// 3D-ΜΕΣΑ-01, φάση 1: «Μπες μέσα» σε χώρο (IfcSpace). Κάμερα σε ύψος ματιού, ματιά με σύρσιμο,
// περπάτημα με WASD / βέλη / ροδέλα / κουμπιά της σελίδας, έξοδος με Esc ή exodos() πίσω στην προηγούμενη όψη.
// Διπλό κλικ: κλείδωμα δείκτη (PointerLockControls), το ποντίκι γυρίζει τη ματιά· Esc ξεκλειδώνει, δεύτερο Esc βγάζει.
// Ένας κώδικας για τη σελίδα ελέγχων και τη μελέτη. Τίποτα καθολικό της σελίδας: ό,τι χρειάζεται από τον browser
// έρχεται από τον canvas που δίνει η σελίδα (ownerDocument / defaultView).
//
//   import { mpesMesa, megistosXoros } from './v3/mesa.js';
//   const m = mpesMesa(v3, { canvas, feats: v3.stoixeia(id), xoros: megistosXoros(feats, xoroi), otanVgei: () => … });
//   m.pata('mpros', true) … m.pata('mpros', false);   m.exodos();
//
// Όριο: το περπάτημα μένει μέσα στα κουτιά (bb) των χώρων του ίδιου δαπέδου, με περιθώριο PERITHORIO. Φάση 3: αν το μοντέλο
// έχει τοίχους (IfcWall…) στο ύψος του σώματος, δεν περνιούνται (ακτίνα 0,2 μ.)· μόνο από τις πόρτες (IfcDoor).

import { zoomPliktrou } from './pliktra.js';

/**
 * Σχεδιαστικές τιμές του περπατήματος (ΠΑΡ-01): παράμετροι με προεπιλογή. Το mpesMesa δέχεται `parametroi` που τις αλλάζει
 * μία-μία· οι παλιές σταθερές (YPSOS_MATIOU, APO_TOIXO …) μένουν ως οι προεπιλογές τους.
 */
export const PROEPILOGES_MESA = Object.freeze({
  ypsosMatiou: 1.7,                  // μ. πάνω από το δάπεδο του χώρου (απόφαση Γιώργου 23/12: 1,70)
  apoToixo: 0.3,                     // μ.: η αρχική θέση ποτέ πιο κοντά στον τοίχο
  perithorio: 0.25,                  // μ.: πόσο βγαίνει το περπάτημα έξω από το κουτί ενός χώρου
  taxytita: 1.4,                     // μ./s (βάδισμα)· Shift ×2
  megistiKlisi: 80 * Math.PI / 180,  // rad: πόσο γέρνει η ματιά πάνω / κάτω
  evaisthisia: 0.004,                // rad ανά pixel συρσίματος
  vimaRodelas: 0.5,                  // μ. ανά «δόντι» ροδέλας
  matia: 2,                          // μ.: ο στόχος της κάμερας μπροστά από το μάτι
  aktinaSomatos: 0.2,                // μ.: το σώμα δεν πλησιάζει τον τοίχο πιο κοντά (φάση 3)
  katoSomatos: 0.2,                  // μ.: τα εμπόδια μετρούν από τόσο πάνω από το δάπεδο (κατώφλι, σοβατεπί δεν σταματούν)
  paxosToixou: 0.6,                  // μ.: κουτί τοίχου με μικρότερη πλευρά πάνω από αυτό (Γ, λοξός) δεν μετρά: θα έκλεινε τον χώρο
});
export const YPSOS_MATIOU = PROEPILOGES_MESA.ypsosMatiou;
/** όρια της ρύθμισης ύψους ματιού (παιδί, αμαξίδιο … ψηλός), όπως το eye elevation του Revit. Παράμετροι. */
export const ORIA_MATIOU = Object.freeze({ min: 0.9, max: 2.0 });
/** Ύψος ματιού κομμένο στα όρια· μη αριθμός ⇒ η προεπιλογή. Δέχεται και «1,70». */
export function kopseYpsos(v, oria = ORIA_MATIOU) {
  const n = typeof v === 'string' ? Number(v.trim().replace(',', '.')) : v;
  if (typeof n !== 'number' || !Number.isFinite(n) || (typeof v === 'string' && !v.trim())) return YPSOS_MATIOU;
  return Math.min(oria.max, Math.max(oria.min, n));
}
/** Το ύψος ματιού από το query του URL (?matia=1.70), κομμένο στα όρια· χωρίς ⇒ YPSOS_MATIOU. */
export function ypsosApoUrl(search, oria = ORIA_MATIOU) {
  const v = new URLSearchParams(search ?? '').get('matia');
  return v == null ? YPSOS_MATIOU : kopseYpsos(v, oria);
}
/** Το query με το νέο ?matia= (δύο δεκαδικά), τα υπόλοιπα ίδια. */
export function urlMeYpsos(search, ypsos) {
  const q = new URLSearchParams(search ?? '');
  q.set('matia', Number(ypsos).toFixed(2));
  return `?${q}`;
}
export const APO_TOIXO = PROEPILOGES_MESA.apoToixo;
export const PERITHORIO = PROEPILOGES_MESA.perithorio;
export const TAXYTITA = PROEPILOGES_MESA.taxytita;
export const MEGISTI_KLISI = PROEPILOGES_MESA.megistiKlisi;
/** ως τόσα px κίνησης το πάτημα είναι κλικ (επιλογή του viewer)· πέρα, σύρσιμο = ματιά. Ίδιο με το KLIK_PX του epilogi.js. */
export const ORIO_KLIK_PX = 5;
/**
 * κλείδωμα του δείκτη, όπως τα PointerLockControls του three.js / το walkthrough του Revit. Διπλό κλικ στον
 * καμβά ⇒ ο δείκτης κρύβεται και το ποντίκι γυρίζει τη ματιά χωρίς σύρσιμο (movementX/Y). Το πρώτο Esc το κρατά ο browser
 * (ξεκλειδώνει)· το επόμενο βγάζει. Αφή / κινητό: μένει το σύρσιμο. kleidoma: false ⇒ καθόλου κλείδωμα.
 * esc_ms: Esc τόσο σύντομα μετά το ξεκλείδωμα είναι το ίδιο πάτημα (κάποιοι browser το στέλνουν και στη σελίδα).
 */
export const KLEIDOMA_DEIKTI = Object.freeze({ esc_ms: 150 });
/**
 * έξοδος με τη ροδέλα (όπως το ξεζουμάρισμα στο Street View). «Δόντι» = ένα βήμα ροδέλας προς τα έξω (≈ 100 px).
 * dontia: τόσα συνεχόμενα δόντια προς τα έξω ⇒ έξοδος· dontiaStoOrio: τόσα όταν το βήμα πίσω δεν προχωρά (τοίχος / όριο)·
 * pausiMs: παύση που μηδενίζει το μέτρημα. Ένα δόντι προς τα μέσα το μηδενίζει επίσης.
 */
export const EXODOS_RODELAS = Object.freeze({ dontia: 8, dontiaStoOrio: 3, pausiMs: 800 });
/** Δόντια ροδέλας ενός γεγονότος wheel (deltaMode 0 = px, 1 = γραμμές, 2 = σελίδες), έως 1 ανά γεγονός. */
export const dontiaRodelas = e => {
  const d = Math.abs(e.deltaY ?? 0), k = e.deltaMode === 1 ? 1 / 3 : e.deltaMode === 2 ? 1 : 1 / 100;
  return Math.min(1, d * k);
};

const PLIKTRA = {
  w: 'mpros', W: 'mpros', ArrowUp: 'mpros', s: 'piso', S: 'piso', ArrowDown: 'piso',
  a: 'aristera', A: 'aristera', ArrowLeft: 'aristera', d: 'dexia', D: 'dexia', ArrowRight: 'dexia',
};

const klasi = f => (Array.isArray(f?.ifc) ? f.ifc : [f?.ifc]);
/** Κλάση IfcSpace ή IfcSpace.<PredefinedType> (η εξαγωγή γράφει π.χ. «IfcSpace.INTERNAL»). */
export const einaiIfcSpace = f => klasi(f).some(k => /^IfcSpace(\.|$)/.test(String(k ?? '')));
/** Χώρος = IfcSpace με κουτί [minX, minY, minZ, maxX, maxY, maxZ] (Y πάνω). */
export function einaiXoros(f) {
  return !!f && einaiIfcSpace(f) && Array.isArray(f.bb) && f.bb.length === 6 && f.bb.every(Number.isFinite);
}

const embado = bb => (bb[3] - bb[0]) * (bb[5] - bb[2]);
/** Ο μεγαλύτερος (σε κάτοψη) χώρος από τους δείκτες xoroi (ή απ' όλους)· null αν δεν υπάρχει κανένας. */
export function megistosXoros(feats, xoroi = null) {
  const lista = xoroi ?? (feats ?? []).map((_, i) => i);
  let kal = null;
  for (const i of lista) if (einaiXoros(feats?.[i]) && (kal === null || embado(feats[i].bb) > embado(feats[kal].bb))) kal = i;
  return kal;
}

/** Το y του ματιού σε χώρο: δάπεδο + ύψος, πάντα κάτω από το ταβάνι (−0,1). */
export const yMatiou = (bb, ypsos) => Math.min(bb[1] + ypsos, Math.max(bb[1] + 0.1, bb[4] - 0.1));
const sfixe = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
/**
 * Θέση και στόχος κάμερας μέσα σε χώρο. Χωρίς σημείο: στην πλευρά του μακριού άξονα, με ματιά προς το κέντρο
 * (βλέπεις όλο τον χώρο). Με σημείο [x, z] (εκεί που άφησες το ανθρωπάκι): εκεί, ματιά προς το κέντρο.
 */
export function simeioMesa({ bb, simeio = null, ypsos = YPSOS_MATIOU, apoToixo = APO_TOIXO }) {
  const [x0, y0, z0, x1, y1, z1] = bb, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const y = yMatiou(bb, ypsos);
  const mesa = (x, z) => [sfixe(x, x0 + apoToixo, x1 - apoToixo), sfixe(z, z0 + apoToixo, z1 - apoToixo)];
  const makrisX = x1 - x0 >= z1 - z0;
  let x, z;
  if (simeio) [x, z] = mesa(simeio[0], simeio[1]);
  else [x, z] = makrisX ? mesa(x0, cz) : mesa(cx, z1);   // από τη «νότια»/δυτική πλευρά προς το κέντρο
  let sx = cx, sz = cz;
  if (Math.hypot(sx - x, sz - z) < 0.5) { if (makrisX) sx = x + 1; else sz = z - 1; }   // πάνω στο κέντρο: κατά τον μακρύ άξονα
  return { thesi: [x, y, z], stoxos: [sx, y, sz] };
}

/** Ο πλησιέστερος χώρος που τέμνει η ακτίνα o + t·d (t ≥ 0): { i, t } ή null. Slab test στα κουτιά. */
export function xorosStinAktina(o, d, feats) {
  let kal = null;
  (feats ?? []).forEach((f, i) => {
    if (!einaiXoros(f)) return;
    let tmin = 0, tmax = Infinity;
    for (let k = 0; k < 3; k++) {
      const a = f.bb[k], b = f.bb[k + 3];
      if (Math.abs(d[k]) < 1e-12) { if (o[k] < a || o[k] > b) return; continue; }
      let t1 = (a - o[k]) / d[k], t2 = (b - o[k]) / d[k];
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) return;
    }
    if (!kal || tmin < kal.t) kal = { i, t: tmin };
  });
  return kal;
}

export const AKTINA_SOMATOS = PROEPILOGES_MESA.aktinaSomatos;
const TOIXOI = ['IfcWall', 'IfcWallStandardCase', 'IfcColumn', 'IfcCurtainWall'];
const bbOk = b => Array.isArray(b) && b.length === 6 && b.every(Number.isFinite);

/**
 * Εμπόδια στο ύψος του σώματος (δάπεδο + katoSomatos … μάτι) από τα features: τοίχοι / κολώνες (κουτιά με λεπτή πλευρά)
 * και πόρτες (IfcDoor), από όπου επιτρέπεται το πέρασμα. { toixoi: [bb], portes: [bb] }· χωρίς τοίχους ⇒ κενά (όριο μόνο οι χώροι).
 */
export function empodiaApoFeats(feats, dapedo, ypsos = YPSOS_MATIOU, { paxosToixou = PROEPILOGES_MESA.paxosToixou, katoSomatos = PROEPILOGES_MESA.katoSomatos } = {}) {
  const apo = dapedo + katoSomatos, mexri = dapedo + ypsos;
  const lista = (feats ?? []).filter(g => bbOk(g?.bb) && g.bb[4] >= apo && g.bb[1] <= mexri);
  const toixoi = lista.filter(g => klasi(g).some(k => TOIXOI.includes(k)) && Math.min(g.bb[3] - g.bb[0], g.bb[5] - g.bb[2]) <= paxosToixou).map(g => g.bb);
  const portes = lista.filter(g => klasi(g).includes('IfcDoor')).map(g => g.bb);
  return { toixoi, portes };
}

const mesaSe = (x, z, b, r) => x >= b[0] - r && x <= b[3] + r && z >= b[2] - r && z <= b[5] + r;
/** Το σημείο (x, z) πέφτει πάνω σε τοίχο (με ακτίνα σώματος r) και όχι σε πόρτα; */
export function stonToixo(x, z, { toixoi = [], portes = [] } = {}, r = AKTINA_SOMATOS) {
  return toixoi.some(b => mesaSe(x, z, b, r)) && !portes.some(b => mesaSe(x, z, b, r));
}

/** Επιτρέπεται το σημείο (x, z); Μέσα σε κάποιο κουτί, μεγαλωμένο κατά perith, και (αν δοθούν εμπόδια) όχι πάνω σε τοίχο (ακτίνα σώματος r). */
export function epitrepetai(x, z, bbs, perith = PERITHORIO, empodia = null, r = AKTINA_SOMATOS) {
  return bbs.some(b => x >= b[0] - perith && x <= b[3] + perith && z >= b[2] - perith && z <= b[5] + perith) && !(empodia && stonToixo(x, z, empodia, r));
}

// αριθμητική ανοχή, όχι σχεδιαστική τιμή: μεγάλο βήμα ελέγχεται κατά τμήματα των 5 cm, να μην πηδά πάνω από λεπτό τοίχο
const VIMA_ELEGXOU = 0.05;
/** Ελεύθερη διαδρομή (x, z) → (x + dx, z + dz); */
function eleftheri(x, z, dx, dz, bbs, perith, empodia, r) {
  const n = empodia ? Math.max(1, Math.ceil(Math.hypot(dx, dz) / VIMA_ELEGXOU)) : 1;
  for (let i = 1; i <= n; i++) if (!epitrepetai(x + dx * i / n, z + dz * i / n, bbs, perith, empodia, r)) return false;
  return true;
}

/** Κίνηση από (x, z) κατά (dx, dz) με ολίσθηση στα όρια: πρώτα ολόκληρη, αλλιώς μόνο Χ, αλλιώς μόνο Ζ, αλλιώς τίποτα. */
export function kinise(x, z, dx, dz, bbs, perith = PERITHORIO, empodia = null, r = AKTINA_SOMATOS) {
  if (eleftheri(x, z, dx, dz, bbs, perith, empodia, r)) return [x + dx, z + dz];
  if (dx && eleftheri(x, z, dx, 0, bbs, perith, empodia, r)) return [x + dx, z];
  if (dz && eleftheri(x, z, 0, dz, bbs, perith, empodia, r)) return [x, z + dz];
  return [x, z];
}

/** Ο χώρος κάτω από το σημείο της οθόνης (x, y σε pixel του canvas, π.χ. όπου άφησες το ανθρωπάκι): { i, simeio:[x, z] } ή null. */
export function xorosApoOthoni(v3, canvas, x, y, feats) {
  const { camera } = v3.eswteriko ?? {};
  const r = canvas?.getBoundingClientRect?.();
  if (!camera || !r || !r.width || !r.height) return null;
  const nx = ((x - r.left) / r.width) * 2 - 1, ny = -((y - r.top) / r.height) * 2 + 1;
  const a = camera.position.clone().set(nx, ny, -1).unproject(camera), b = camera.position.clone().set(nx, ny, 1).unproject(camera);
  const d = b.clone().sub(a).normalize().toArray();
  const h = xorosStinAktina(a.toArray(), d, feats);
  if (!h) return null;
  // το σημείο πάνω στο δάπεδο του χώρου (αν η ακτίνα κατεβαίνει), αλλιώς η είσοδος της ακτίνας στο κουτί
  const dapedo = feats[h.i].bb[1], o = a.toArray();
  const t = d[1] < -1e-9 ? Math.max(h.t, (dapedo - o[1]) / d[1]) : h.t;
  return { i: h.i, simeio: [o[0] + t * d[0], o[2] + t * d[2]] };
}

const energa = new WeakMap();   // μία περιήγηση «μέσα» ανά viewer

/**
 * Μπες μέσα στον χώρο feats[xoros]. Επιστρέφει { exodos, vima, pata, katastasi, energo } ή null αν δεν είναι χώρος.
 * canvas: για σύρσιμο / ροδέλα / πλήκτρα (χωρίς canvas μόνο το api, π.χ. στα τεστ).
 */
export function mpesMesa(v3, {
  canvas = null, feats, xoros, simeio = null, ypsos = YPSOS_MATIOU, otanVgei = null, orioKlik = ORIO_KLIK_PX, exodosRodelas = {},
  kleidoma = true, parametroi = {},
} = {}) {
  const ER = { ...EXODOS_RODELAS, ...exodosRodelas }, P = { ...PROEPILOGES_MESA, ...parametroi };
  const f = feats?.[xoros];
  if (!einaiXoros(f)) return null;
  const palio = energa.get(v3);
  const prin = palio ? palio.prin : v3.kamera.katastasi();
  palio?.exodos({ epanafora: false, sigi: true });

  const arxi = simeioMesa({ bb: f.bb, simeio, ypsos, apoToixo: P.apoToixo });
  const dapedo = f.bb[1];
  const bbs = feats.filter(g => einaiXoros(g) && Math.abs(g.bb[1] - dapedo) < 0.5).map(g => g.bb);
  let empodia = empodiaApoFeats(feats, dapedo, ypsos, P);   // φάση 3: οι τοίχοι σταματούν, από τις πόρτες περνάς
  let [x, y, z] = arxi.thesi;
  const dx0 = arxi.stoxos[0] - x, dz0 = arxi.stoxos[2] - z;
  let yaw = Math.atan2(dx0, dz0), pitch = 0, zontano = true;

  const mpros = () => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  function efarmose(omala = false) {
    const m = mpros();
    v3.kamera.orise({ thesi: [x, y, z], stoxos: [x + P.matia * m[0], y + P.matia * m[1], z + P.matia * m[2]], provoli: 'prooptiki' }, omala);
  }
  /** m μέτρα μπροστά (αρνητικό: πίσω), p μέτρα δεξιά (αρνητικό: αριστερά), οριζόντια. */
  function vima(m = 0, p = 0) {
    if (!zontano) return;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    [x, z] = kinise(x, z, m * fx - p * fz, m * fz + p * fx, bbs, P.perithorio, empodia, P.aktinaSomatos);
    efarmose();
  }
  function kita(dYaw = 0, dPitch = 0) {
    if (!zontano) return;
    yaw += dYaw; pitch = Math.max(-P.megistiKlisi, Math.min(P.megistiKlisi, pitch + dPitch));
    efarmose();
  }

  // --- είσοδος από τη σελίδα: σύρσιμο = ματιά, κλικ = επιλογή του viewer, ροδέλα = βήμα (πολύ προς τα έξω: έξοδος),
  //     πλήκτρα = περπάτημα, Esc = έξοδος
  const ac = new AbortController(), signal = ac.signal;
  const patimena = new Set();
  let raf = null, proigoumeno = null, syrsimo = null, grigora = false;
  const goneas = canvas?.parentElement ?? canvas, egg = canvas?.ownerDocument ?? null, dv = egg?.defaultView ?? null;
  let klidomeno = false, xekleidothike = -Infinity;
  let stayronima = null, ypodeixiEsc = null;   // σταυρόνημα στο κέντρο + υπενθύμιση Esc, όσο είναι κλειδωμένος
  const tora = () => dv?.performance?.now?.() ?? Date.now();

  function vroxos(t) {
    raf = null;
    if (!zontano || !patimena.size) { proigoumeno = null; return; }
    const dt = proigoumeno === null ? 0 : Math.min(0.1, (t - proigoumeno) / 1000);
    proigoumeno = t;
    const s = P.taxytita * (grigora ? 2 : 1) * dt;
    const m = (patimena.has('mpros') ? 1 : 0) - (patimena.has('piso') ? 1 : 0);
    const p = (patimena.has('dexia') ? 1 : 0) - (patimena.has('aristera') ? 1 : 0);
    if (m || p) vima(m * s, p * s);
    raf = dv?.requestAnimationFrame?.(vroxos) ?? null;
  }
  /** Πάτημα / άφημα κατεύθυνσης ('mpros' | 'piso' | 'aristera' | 'dexia'): για τα πλήκτρα και για κουμπιά οθόνης (κινητό). */
  function pata(kat, nai) {
    if (!zontano) return;
    if (nai) patimena.add(kat); else patimena.delete(kat);
    if (patimena.size && raf === null && dv?.requestAnimationFrame) raf = dv.requestAnimationFrame(vroxos);
  }

  if (goneas && dv) {
    const opts = { capture: true, signal };
    const stoCanvas = e => e.target === canvas;
    // το πάτημα και το άφημα φτάνουν στον viewer (epilogi.js: κλικ ≤ 5 px = επιλογή, κάρτα, νέο θέμα BCF με την
    // κάμερα της περιήγησης)· την κίνηση την κρατάμε εμείς, ώστε η πλοήγηση του viewer να μη γυρίζει την κάμερα.
    goneas.addEventListener('pointerdown', e => {
      if (!stoCanvas(e) || (e.button ?? 0) !== 0 || klidomeno) return;   // κλειδωμένο: το κλικ πάει όλο στον viewer
      e.preventDefault?.();
      syrsimo = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, gyrise: false };
      canvas.setPointerCapture?.(e.pointerId);
    }, opts);
    goneas.addEventListener('pointermove', e => {
      if (klidomeno) {   // κλειδωμένος δείκτης ⇒ η σχετική κίνηση του ποντικιού γυρίζει τη ματιά
        e.stopPropagation();
        kita(-(e.movementX ?? 0) * P.evaisthisia, -(e.movementY ?? 0) * P.evaisthisia);
        return;
      }
      if (!syrsimo || e.pointerId !== syrsimo.id) return;
      e.stopPropagation();
      if (!syrsimo.gyrise && Math.hypot(e.clientX - syrsimo.x0, e.clientY - syrsimo.y0) <= orioKlik) return;   // ακόμη κλικ
      syrsimo.gyrise = true;
      kita(-(e.clientX - syrsimo.x) * P.evaisthisia, -(e.clientY - syrsimo.y) * P.evaisthisia);
      syrsimo.x = e.clientX; syrsimo.y = e.clientY;
    }, opts);
    const telos = e => { if (syrsimo && e.pointerId === syrsimo.id) syrsimo = null; };
    goneas.addEventListener('pointerup', telos, opts);
    goneas.addEventListener('pointercancel', telos, opts);
    // ροδέλα: βήμα· αρκετά συνεχόμενα δόντια προς τα έξω (λιγότερα όταν το βήμα πίσω δεν προχωρά) ⇒ έξοδος, όπως το «Έξοδος»
    let exo = 0, exoOrio = 0, rodelaPrin = -Infinity;
    goneas.addEventListener('wheel', e => {
      if (!stoCanvas(e)) return;
      e.stopPropagation(); e.preventDefault?.();
      const t = tora();
      if (t - rodelaPrin > ER.pausiMs) { exo = 0; exoOrio = 0; }
      rodelaPrin = t;
      if (!(e.deltaY > 0)) { exo = 0; exoOrio = 0; if (e.deltaY < 0) vima(P.vimaRodelas); return; }
      const [x0, z0] = [x, z];
      vima(-P.vimaRodelas);
      const d = dontiaRodelas(e);
      exo += d;
      if (Math.hypot(x - x0, z - z0) < 1e-6) exoOrio += d;
      if (exo >= ER.dontia - 1e-9 || exoOrio >= ER.dontiaStoOrio - 1e-9) exodos();
    }, { capture: true, passive: false, signal });
    const pedio = t => /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName ?? '') || t?.isContentEditable;
    dv.addEventListener('keydown', e => {
      if (pedio(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      grigora = e.shiftKey;
      if (e.key === 'Escape') {
        e.stopPropagation(); e.preventDefault?.();
        if (klidomeno) { egg.exitPointerLock?.(); return; }            // πρώτα ξεκλείδωμα, όπως στο three.js
        if (tora() - xekleidothike < KLEIDOMA_DEIKTI.esc_ms) return;  // το ίδιο Esc που ξεκλείδωσε
        exodos(); return;
      }
      const zoom = zoomPliktrou(e);   // + / − μέσα στον χώρο: βήμα, όπως η ροδέλα
      if (zoom) { e.stopPropagation(); e.preventDefault?.(); vima(zoom * P.vimaRodelas); return; }
      const kat = PLIKTRA[e.key];
      if (!kat) return;
      e.stopPropagation(); e.preventDefault?.();
      pata(kat, true);
    }, opts);
    dv.addEventListener('keyup', e => {
      grigora = e.shiftKey;
      const kat = PLIKTRA[e.key];
      if (kat) { e.stopPropagation(); pata(kat, false); }
    }, opts);
    dv.addEventListener('blur', () => patimena.clear(), { signal });
    if (kleidoma && egg?.addEventListener) {
      goneas.addEventListener('dblclick', e => {
        if (!stoCanvas(e) || klidomeno) return;
        e.stopPropagation(); e.preventDefault?.();
        try { const r = canvas.requestPointerLock?.(); r?.catch?.(() => {}); } catch { /* χωρίς άδεια: μένει το σύρσιμο */ }
      }, opts);
      // σταυρόνημα στο κέντρο του καμβά + σύντομη υπενθύμιση, μόνο όσο ο δείκτης είναι κλειδωμένος.
      // ADR-0017 (εισιτήριο 658): το σταυρόνημα μένει --white και στα δύο θέματα (mix-blend-mode: difference, όχι --paper)·
      // η υπενθύμιση έχει το ντύσιμο των σκούρων ετικετών του 3D (--sea/--on-sea).
      if (typeof egg.createElement === 'function' && goneas.append) {
        stayronima = egg.createElement('div');
        stayronima.setAttribute('aria-hidden', 'true');
        Object.assign(stayronima.style, {
          position: 'absolute', left: '50%', top: '50%', width: '22px', height: '22px',
          transform: 'translate(-50%, -50%)', zIndex: '4', pointerEvents: 'none', display: 'none',
        });
        const orizontia = egg.createElement('div');
        Object.assign(orizontia.style, {
          position: 'absolute', left: '0', top: '50%', width: '100%', height: '2px',
          transform: 'translateY(-50%)', background: 'var(--white)', mixBlendMode: 'difference',
        });
        const katheti = egg.createElement('div');
        Object.assign(katheti.style, {
          position: 'absolute', left: '50%', top: '0', width: '2px', height: '100%',
          transform: 'translateX(-50%)', background: 'var(--white)', mixBlendMode: 'difference',
        });
        stayronima.append(orizontia, katheti);
        ypodeixiEsc = egg.createElement('div');
        ypodeixiEsc.textContent = 'Esc: ελευθερώνει τον δείκτη';
        ypodeixiEsc.setAttribute('role', 'status');
        ypodeixiEsc.setAttribute('aria-live', 'polite');
        Object.assign(ypodeixiEsc.style, {
          position: 'absolute', left: '50%', top: '12px', transform: 'translateX(-50%)', zIndex: '4',
          padding: '6px 12px', borderRadius: 'var(--r-sm)', background: 'var(--sea)', color: 'var(--on-sea)',
          font: 'var(--fw-regular) var(--fs-xs)/1.3 var(--font)', textAlign: 'center', pointerEvents: 'none', display: 'none',
        });
        goneas.append(stayronima, ypodeixiEsc);
      }
      egg.addEventListener('pointerlockchange', () => {
        const einai = egg.pointerLockElement === canvas;
        if (klidomeno && !einai) { xekleidothike = tora(); patimena.clear(); }
        klidomeno = einai;
        if (klidomeno) syrsimo = null;
        if (stayronima) stayronima.style.display = einai ? 'block' : 'none';
        if (ypodeixiEsc) ypodeixiEsc.style.display = einai ? 'block' : 'none';
      }, { signal });
    }
  }

  /** Έξοδος: η κάμερα γυρίζει (ομαλά) στην όψη που είχες πριν μπεις. */
  function exodos({ epanafora = true, sigi = false } = {}) {
    if (!zontano) return;
    zontano = false;
    ac.abort(); patimena.clear();
    if (klidomeno) { klidomeno = false; egg?.exitPointerLock?.(); }
    stayronima?.remove(); ypodeixiEsc?.remove();
    if (raf !== null) dv?.cancelAnimationFrame?.(raf);
    raf = null;
    if (energa.get(v3) === api) energa.delete(v3);
    if (epanafora) v3.kamera.orise(prin, true);
    if (!sigi) otanVgei?.(prin);
  }

  /** νέο ύψος ματιού όσο είσαι μέσα: η κάμερα πάει στο νέο ύψος (ίδια θέση και ματιά). Επιστρέφει το y. */
  function orisYpsos(h) {
    if (!zontano || !Number.isFinite(h)) return y;
    ypsos = h; y = yMatiou(f.bb, h);
    empodia = empodiaApoFeats(feats, dapedo, h, P);
    efarmose();
    return y;
  }

  const api = {
    prin, xoros, exodos, vima, kita, pata, orisYpsos,
    katastasi: () => ({ xoros, thesi: [x, y, z], yaw, pitch, ypsos }),
    get energo() { return zontano; },
    get klidomeno() { return klidomeno; },
  };
  energa.set(v3, api);
  efarmose(true);
  return api;
}

/** Η ενεργή περιήγηση «μέσα» του viewer (ή null). */
export const mesaEnergo = v3 => energa.get(v3) ?? null;

/**
 * ΑΝΘΡ-ΣΥΡΣΗ: η ένδειξη του συρσίματος, όπως στο Street View. Όλες οι τιμές είναι παράμετροι
 * (anthropaki(…, { endeixi: { megethos: 48 } })). megethos/perigramma σε pixel, epistrofiMs = η κίνηση πίσω σε άκυρο άφημα.
 */
export const ENDEIXI_SYRSIS = Object.freeze({
  megethos: 44, perigramma: 3, xromaEgkyro: '#1a73e8', fontoEgkyro: 'rgba(26,115,232,.18)',
  xromaAkyro: '#d93025', fontoAkyro: 'rgba(217,48,37,.10)', diafaneiaAkyro: 0.6, epistrofiMs: 180, zIndex: 2147483000,
});

/**
 * Ανθρωπάκι: σύρε το lavi και άφησέ το πάνω στο 3D ⇒ μπες στον χώρο κάτω από το σημείο (otanMpei(api)).
 * Όσο σέρνεις (ποντίκι ή αφή): ένα αντίγραφο του εικονιδίου ακολουθεί τον δείκτη (.v3-mesa-fantasma, data-egkyro true/false),
 * με κύκλο στόχου στο χρώμα «έγκυρο» πάνω από χώρο και «άκυρο» αλλού· δείκτης grabbing. Άκυρο άφημα ⇒ πίσω στη θέση του.
 * feats(): τα στοιχεία του τρέχοντος ορόφου· otanMpei(api) / otanVgei(prin) για τη σελίδα. Επιστρέφει συνάρτηση αποσύνδεσης.
 * ypsos: ύψος ματιού, αριθμός ή συνάρτηση (διαβάζεται τη στιγμή του αφήματος).
 */
export function anthropaki(v3, { lavi, canvas, feats, otanMpei = null, otanVgei = null, ypsos = YPSOS_MATIOU, endeixi = {}, parametroi = {} }) {
  const E = { ...ENDEIXI_SYRSIS, ...endeixi };
  const ac = new AbortController(), signal = ac.signal;
  const egg = canvas?.ownerDocument;
  let pano = null, fantasma = null, kersosPrin = '', kersosEggrafou = '';

  // ο χώρος κάτω από το σημείο της οθόνης, μόνο αν εκεί είναι ο καμβάς (όχι κουμπί, πίνακας κ.λπ.)
  const stoxos = (x, y) => {
    if (egg?.elementFromPoint?.(x, y) !== canvas) return null;
    const fs = feats();
    const h = xorosApoOthoni(v3, canvas, x, y, fs);
    return h ? { h, fs } : null;
  };
  const vafe = egkyro => {
    if (!fantasma) return;
    fantasma.dataset.egkyro = String(egkyro);
    Object.assign(fantasma.style, {
      borderColor: egkyro ? E.xromaEgkyro : E.xromaAkyro, background: egkyro ? E.fontoEgkyro : E.fontoAkyro,
      opacity: egkyro ? '1' : String(E.diafaneiaAkyro),
    });
  };
  // η θέση αλλάζει σε κάθε κίνηση· ο έλεγχος του στόχου (ακτίνα στους χώρους) μία φορά ανά καρέ
  let kare = null, teleytaio = null;
  const elegxe = () => { kare = null; if (fantasma && teleytaio) vafe(!!stoxos(...teleytaio)); };
  const metakinise = (x, y, amesa = false) => {
    if (!fantasma) return;
    fantasma.style.left = `${x - E.megethos / 2}px`; fantasma.style.top = `${y - E.megethos / 2}px`;
    teleytaio = [x, y];
    const raf = egg?.defaultView?.requestAnimationFrame;
    if (amesa || typeof raf !== 'function') elegxe();
    else if (kare === null) kare = raf(elegxe);
  };
  const ftiaxeFantasma = (x, y) => {
    if (typeof egg?.createElement !== 'function') return;   // χωρίς DOM (τεστ): μόνο η λογική του αφήματος
    fantasma = egg.createElement('div');
    fantasma.className = 'v3-mesa-fantasma';
    fantasma.setAttribute?.('aria-hidden', 'true');
    const eik = lavi.querySelector?.('svg');   // το ίδιο σχέδιο με το κουμπί, όσο σέρνεται
    if (eik) fantasma.append(eik.cloneNode(true)); else fantasma.textContent = lavi.textContent ?? '';
    Object.assign(fantasma.style, {
      position: 'fixed', width: `${E.megethos}px`, height: `${E.megethos}px`, boxSizing: 'border-box', borderRadius: '50%',
      border: `${E.perigramma}px solid`, display: 'grid', placeItems: 'center', fontSize: `${Math.round(E.megethos * 0.5)}px`,
      pointerEvents: 'none', zIndex: String(E.zIndex), userSelect: 'none', cursor: 'grabbing',
    });
    (egg.body ?? egg.documentElement)?.append?.(fantasma);
    metakinise(x, y, true);
  };
  const svise = (piso = false) => {
    const f = fantasma;
    fantasma = null; teleytaio = null;
    if (kare !== null) { egg?.defaultView?.cancelAnimationFrame?.(kare); kare = null; }
    if (!f) return;
    const r = piso ? lavi.getBoundingClientRect?.() : null;
    if (!r || !(E.epistrofiMs > 0)) { f.remove?.(); return; }
    // άκυρο άφημα: γυρίζει πίσω στο κουμπί και σβήνει
    Object.assign(f.style, { transition: `left ${E.epistrofiMs}ms ease-in, top ${E.epistrofiMs}ms ease-in, opacity ${E.epistrofiMs}ms` });
    f.offsetWidth;   // reflow, για να ξεκινήσει η μετάβαση
    Object.assign(f.style, { left: `${r.left + r.width / 2 - E.megethos / 2}px`, top: `${r.top + r.height / 2 - E.megethos / 2}px`, opacity: '0' });
    (egg?.defaultView?.setTimeout ?? setTimeout)(() => f.remove?.(), E.epistrofiMs + 20);
  };
  const kersoras = nai => {
    const s = egg?.documentElement?.style;
    if (nai) {
      kersosPrin = lavi.style?.cursor ?? '';
      if (lavi.style) lavi.style.cursor = 'grabbing';
      if (s) { kersosEggrafou = s.cursor; s.cursor = 'grabbing'; }
    } else {
      if (lavi.style && lavi.style.cursor === 'grabbing') lavi.style.cursor = kersosPrin;
      if (s) s.cursor = kersosEggrafou;
    }
  };

  lavi.addEventListener('pointerdown', e => {
    if ((e.button ?? 0) !== 0) return;
    e.preventDefault?.();
    pano = e.pointerId;
    lavi.setPointerCapture?.(e.pointerId);
    lavi.classList?.add('syretai');
    kersoras(true);
    svise();
    ftiaxeFantasma(e.clientX, e.clientY);
  }, { signal });
  const kinisi = e => {
    if (pano === null || e.pointerId !== pano) return;
    metakinise(e.clientX, e.clientY);
  };
  const telos = e => {
    if (pano === null || e.pointerId !== pano) return;
    pano = null;
    lavi.classList?.remove('syretai');
    kersoras(false);
    const s = e.type === 'pointercancel' ? null : stoxos(e.clientX, e.clientY);
    const api = s ? mpesMesa(v3, { canvas, feats: s.fs, xoros: s.h.i, simeio: s.h.simeio, ypsos: typeof ypsos === 'function' ? ypsos() : ypsos, otanVgei, parametroi }) : null;
    svise(!api);
    if (api) otanMpei?.(api);
  };
  lavi.addEventListener('pointermove', kinisi, { signal });
  lavi.addEventListener('pointerup', telos, { signal });
  lavi.addEventListener('pointercancel', telos, { signal });
  // και στο έγγραφο: χωρίς pointer capture (π.χ. Chromium όταν ο δείκτης φεύγει πάνω από τον καμβά) κίνηση και άφημα πάνε στον καμβά
  egg?.addEventListener?.('pointermove', kinisi, { capture: true, signal });
  egg?.addEventListener?.('pointerup', telos, { capture: true, signal });
  egg?.addEventListener?.('pointercancel', telos, { capture: true, signal });
  return () => { ac.abort(); if (pano !== null) { pano = null; kersoras(false); } svise(); };
}
