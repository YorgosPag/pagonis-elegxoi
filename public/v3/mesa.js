// 3D-ΜΕΣΑ-01 (#44), φάση 1: «Μπες μέσα» σε χώρο (IfcSpace). Κάμερα σε ύψος ματιού, ματιά με σύρσιμο,
// περπάτημα με WASD / βέλη / ροδέλα / κουμπιά της σελίδας, έξοδος με Esc ή exodos() πίσω στην προηγούμενη όψη.
// Ένας κώδικας για τη σελίδα ελέγχων και τη μελέτη. Τίποτα καθολικό της σελίδας: ό,τι χρειάζεται από τον browser
// έρχεται από τον canvas που δίνει η σελίδα (ownerDocument / defaultView).
//
//   import { mpesMesa, megistosXoros } from './v3/mesa.js';
//   const m = mpesMesa(v3, { canvas, feats: v3.stoixeia(id), xoros: megistosXoros(feats, xoroi), otanVgei: () => … });
//   m.pata('mpros', true) … m.pata('mpros', false);   m.exodos();
//
// Όριο: το περπάτημα μένει μέσα στα κουτιά (bb) των χώρων του ίδιου δαπέδου, με περιθώριο PERITHORIO. Φάση 3: αν το μοντέλο
// έχει τοίχους (IfcWall…) στο ύψος του σώματος, δεν περνιούνται (ακτίνα 0,2 μ.)· μόνο από τις πόρτες (IfcDoor).

export const YPSOS_MATIOU = 1.6;    // μ. πάνω από το δάπεδο του χώρου
export const APO_TOIXO = 0.3;       // μ.: η αρχική θέση ποτέ πιο κοντά στον τοίχο
export const PERITHORIO = 0.25;     // μ.: πόσο βγαίνει το περπάτημα έξω από το κουτί ενός χώρου
export const TAXYTITA = 1.4;        // μ./s (βάδισμα)· Shift ×2
export const MEGISTI_KLISI = 80 * Math.PI / 180;
const EVAISTHISIA = 0.004;          // rad ανά pixel συρσίματος
const VIMA_RODELAS = 0.5;           // μ. ανά «δόντι» ροδέλας
const MATIA = 2;                    // μ.: ο στόχος της κάμερας μπροστά από το μάτι

const PLIKTRA = {
  w: 'mpros', W: 'mpros', ArrowUp: 'mpros', s: 'piso', S: 'piso', ArrowDown: 'piso',
  a: 'aristera', A: 'aristera', ArrowLeft: 'aristera', d: 'dexia', D: 'dexia', ArrowRight: 'dexia',
};

const klasi = f => (Array.isArray(f?.ifc) ? f.ifc : [f?.ifc]);
/** Κλάση IfcSpace ή IfcSpace.<PredefinedType> (η εξαγωγή γράφει π.χ. «IfcSpace.INTERNAL», σχόλιο 7968791958 στο #44). */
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

const sfixe = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
/**
 * Θέση και στόχος κάμερας μέσα σε χώρο. Χωρίς σημείο: στην πλευρά του μακριού άξονα, με ματιά προς το κέντρο
 * (βλέπεις όλο τον χώρο). Με σημείο [x, z] (εκεί που άφησες το ανθρωπάκι): εκεί, ματιά προς το κέντρο.
 */
export function simeioMesa({ bb, simeio = null, ypsos = YPSOS_MATIOU }) {
  const [x0, y0, z0, x1, y1, z1] = bb, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const y = Math.min(y0 + ypsos, Math.max(y0 + 0.1, y1 - 0.1));
  const mesa = (x, z) => [sfixe(x, x0 + APO_TOIXO, x1 - APO_TOIXO), sfixe(z, z0 + APO_TOIXO, z1 - APO_TOIXO)];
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

export const AKTINA_SOMATOS = 0.2;  // μ.: το σώμα δεν πλησιάζει τον τοίχο πιο κοντά (φάση 3)
const PAXOS_TOIXOU = 0.6;           // μ.: κουτί τοίχου με μικρότερη πλευρά πάνω από αυτό (Γ, λοξός) δεν μετρά: θα έκλεινε τον χώρο
const TOIXOI = ['IfcWall', 'IfcWallStandardCase', 'IfcColumn', 'IfcCurtainWall'];
const bbOk = b => Array.isArray(b) && b.length === 6 && b.every(Number.isFinite);

/**
 * Φάση 3 (#44): εμπόδια στο ύψος του σώματος (δάπεδο + 0,2 … μάτι) από τα features: τοίχοι / κολώνες (κουτιά με λεπτή πλευρά)
 * και πόρτες (IfcDoor), από όπου επιτρέπεται το πέρασμα. { toixoi: [bb], portes: [bb] }· χωρίς τοίχους ⇒ κενά (όριο μόνο οι χώροι).
 */
export function empodiaApoFeats(feats, dapedo, ypsos = YPSOS_MATIOU) {
  const apo = dapedo + 0.2, mexri = dapedo + ypsos;
  const lista = (feats ?? []).filter(g => bbOk(g?.bb) && g.bb[4] >= apo && g.bb[1] <= mexri);
  const toixoi = lista.filter(g => klasi(g).some(k => TOIXOI.includes(k)) && Math.min(g.bb[3] - g.bb[0], g.bb[5] - g.bb[2]) <= PAXOS_TOIXOU).map(g => g.bb);
  const portes = lista.filter(g => klasi(g).includes('IfcDoor')).map(g => g.bb);
  return { toixoi, portes };
}

const mesaSe = (x, z, b, r) => x >= b[0] - r && x <= b[3] + r && z >= b[2] - r && z <= b[5] + r;
/** Το σημείο (x, z) πέφτει πάνω σε τοίχο (με ακτίνα σώματος r) και όχι σε πόρτα; */
export function stonToixo(x, z, { toixoi = [], portes = [] } = {}, r = AKTINA_SOMATOS) {
  return toixoi.some(b => mesaSe(x, z, b, r)) && !portes.some(b => mesaSe(x, z, b, r));
}

/** Επιτρέπεται το σημείο (x, z); Μέσα σε κάποιο κουτί, μεγαλωμένο κατά perith, και (αν δοθούν εμπόδια) όχι πάνω σε τοίχο. */
export function epitrepetai(x, z, bbs, perith = PERITHORIO, empodia = null) {
  return bbs.some(b => x >= b[0] - perith && x <= b[3] + perith && z >= b[2] - perith && z <= b[5] + perith) && !(empodia && stonToixo(x, z, empodia));
}

const VIMA_ELEGXOU = 0.05;   // μ.: μεγάλο βήμα ελέγχεται κατά τμήματα, να μην πηδά πάνω από λεπτό τοίχο
/** Ελεύθερη διαδρομή (x, z) → (x + dx, z + dz); */
function eleftheri(x, z, dx, dz, bbs, perith, empodia) {
  const n = empodia ? Math.max(1, Math.ceil(Math.hypot(dx, dz) / VIMA_ELEGXOU)) : 1;
  for (let i = 1; i <= n; i++) if (!epitrepetai(x + dx * i / n, z + dz * i / n, bbs, perith, empodia)) return false;
  return true;
}

/** Κίνηση από (x, z) κατά (dx, dz) με ολίσθηση στα όρια: πρώτα ολόκληρη, αλλιώς μόνο Χ, αλλιώς μόνο Ζ, αλλιώς τίποτα. */
export function kinise(x, z, dx, dz, bbs, perith = PERITHORIO, empodia = null) {
  if (eleftheri(x, z, dx, dz, bbs, perith, empodia)) return [x + dx, z + dz];
  if (dx && eleftheri(x, z, dx, 0, bbs, perith, empodia)) return [x + dx, z];
  if (dz && eleftheri(x, z, 0, dz, bbs, perith, empodia)) return [x, z + dz];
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
export function mpesMesa(v3, { canvas = null, feats, xoros, simeio = null, ypsos = YPSOS_MATIOU, otanVgei = null } = {}) {
  const f = feats?.[xoros];
  if (!einaiXoros(f)) return null;
  const palio = energa.get(v3);
  const prin = palio ? palio.prin : v3.kamera.katastasi();
  palio?.exodos({ epanafora: false, sigi: true });

  const arxi = simeioMesa({ bb: f.bb, simeio, ypsos });
  const dapedo = f.bb[1];
  const bbs = feats.filter(g => einaiXoros(g) && Math.abs(g.bb[1] - dapedo) < 0.5).map(g => g.bb);
  const empodia = empodiaApoFeats(feats, dapedo, ypsos);   // φάση 3: οι τοίχοι σταματούν, από τις πόρτες περνάς
  let [x, y, z] = arxi.thesi;
  const dx0 = arxi.stoxos[0] - x, dz0 = arxi.stoxos[2] - z;
  let yaw = Math.atan2(dx0, dz0), pitch = 0, zontano = true;

  const mpros = () => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  function efarmose(omala = false) {
    const m = mpros();
    v3.kamera.orise({ thesi: [x, y, z], stoxos: [x + MATIA * m[0], y + MATIA * m[1], z + MATIA * m[2]], provoli: 'prooptiki' }, omala);
  }
  /** m μέτρα μπροστά (αρνητικό: πίσω), p μέτρα δεξιά (αρνητικό: αριστερά), οριζόντια. */
  function vima(m = 0, p = 0) {
    if (!zontano) return;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    [x, z] = kinise(x, z, m * fx - p * fz, m * fz + p * fx, bbs, PERITHORIO, empodia);
    efarmose();
  }
  function kita(dYaw = 0, dPitch = 0) {
    if (!zontano) return;
    yaw += dYaw; pitch = Math.max(-MEGISTI_KLISI, Math.min(MEGISTI_KLISI, pitch + dPitch));
    efarmose();
  }

  // --- είσοδος από τη σελίδα: σύρσιμο = ματιά, ροδέλα = βήμα, πλήκτρα = περπάτημα, Esc = έξοδος
  const ac = new AbortController(), signal = ac.signal;
  const patimena = new Set();
  let raf = null, proigoumeno = null, syrsimo = null, grigora = false;
  const goneas = canvas?.parentElement ?? canvas, dv = canvas?.ownerDocument?.defaultView ?? null;

  function vroxos(t) {
    raf = null;
    if (!zontano || !patimena.size) { proigoumeno = null; return; }
    const dt = proigoumeno === null ? 0 : Math.min(0.1, (t - proigoumeno) / 1000);
    proigoumeno = t;
    const s = TAXYTITA * (grigora ? 2 : 1) * dt;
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
    goneas.addEventListener('pointerdown', e => {
      if (!stoCanvas(e) || (e.button ?? 0) !== 0) return;
      e.stopPropagation(); e.preventDefault?.();
      syrsimo = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture?.(e.pointerId);
    }, opts);
    goneas.addEventListener('pointermove', e => {
      if (!syrsimo || e.pointerId !== syrsimo.id) return;
      e.stopPropagation();
      kita(-(e.clientX - syrsimo.x) * EVAISTHISIA, -(e.clientY - syrsimo.y) * EVAISTHISIA);
      syrsimo.x = e.clientX; syrsimo.y = e.clientY;
    }, opts);
    const telos = e => { if (syrsimo && e.pointerId === syrsimo.id) { e.stopPropagation(); syrsimo = null; } };
    goneas.addEventListener('pointerup', telos, opts);
    goneas.addEventListener('pointercancel', telos, opts);
    goneas.addEventListener('wheel', e => {
      if (!stoCanvas(e)) return;
      e.stopPropagation(); e.preventDefault?.();
      vima(-Math.sign(e.deltaY) * VIMA_RODELAS);
    }, { capture: true, passive: false, signal });
    const pedio = t => /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName ?? '') || t?.isContentEditable;
    dv.addEventListener('keydown', e => {
      if (pedio(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      grigora = e.shiftKey;
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault?.(); exodos(); return; }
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
  }

  /** Έξοδος: η κάμερα γυρίζει (ομαλά) στην όψη που είχες πριν μπεις. */
  function exodos({ epanafora = true, sigi = false } = {}) {
    if (!zontano) return;
    zontano = false;
    ac.abort(); patimena.clear();
    if (raf !== null) dv?.cancelAnimationFrame?.(raf);
    raf = null;
    if (energa.get(v3) === api) energa.delete(v3);
    if (epanafora) v3.kamera.orise(prin, true);
    if (!sigi) otanVgei?.(prin);
  }

  const api = {
    prin, xoros, exodos, vima, kita, pata,
    katastasi: () => ({ xoros, thesi: [x, y, z], yaw, pitch }),
    get energo() { return zontano; },
  };
  energa.set(v3, api);
  efarmose(true);
  return api;
}

/** Η ενεργή περιήγηση «μέσα» του viewer (ή null). */
export const mesaEnergo = v3 => energa.get(v3) ?? null;

/**
 * Ανθρωπάκι: το στοιχείο `lavi` (κουμπί της σελίδας) σέρνεται και αφήνεται πάνω στο 3D ⇒ «Μπες μέσα» στον χώρο κάτω
 * από το σημείο, εκεί που το άφησες. Αφημένο αλλού ή χωρίς χώρο: τίποτα. Επιστρέφει συνάρτηση αποσύνδεσης.
 * feats(): τα στοιχεία του τρέχοντος ορόφου τη στιγμή του αφήματος· otanMpei(api) / otanVgei(prin) για τη σελίδα.
 */
export function anthropaki(v3, { lavi, canvas, feats, otanMpei = null, otanVgei = null, ypsos = YPSOS_MATIOU }) {
  const ac = new AbortController(), signal = ac.signal;
  let pano = null;
  lavi.addEventListener('pointerdown', e => {
    if ((e.button ?? 0) !== 0) return;
    e.preventDefault?.();
    pano = e.pointerId;
    lavi.setPointerCapture?.(e.pointerId);
    lavi.classList?.add('syretai');
  }, { signal });
  const telos = e => {
    if (pano === null || e.pointerId !== pano) return;
    pano = null;
    lavi.classList?.remove('syretai');
    if (e.type === 'pointercancel') return;
    const pou = canvas.ownerDocument?.elementFromPoint?.(e.clientX, e.clientY);
    if (pou !== canvas) return;
    const fs = feats(), h = xorosApoOthoni(v3, canvas, e.clientX, e.clientY, fs);
    if (!h) return;
    const api = mpesMesa(v3, { canvas, feats: fs, xoros: h.i, simeio: h.simeio, ypsos, otanVgei });
    if (api) otanMpei?.(api);
  };
  lavi.addEventListener('pointerup', telos, { signal });
  lavi.addEventListener('pointercancel', telos, { signal });
  // και στο έγγραφο: χωρίς pointer capture (π.χ. Chromium όταν ο δείκτης φεύγει πάνω από τον καμβά) το άφημα πάει στον καμβά
  const egg = canvas?.ownerDocument;
  egg?.addEventListener?.('pointerup', telos, { capture: true, signal });
  egg?.addEventListener?.('pointercancel', telos, { capture: true, signal });
  return () => ac.abort();
}
