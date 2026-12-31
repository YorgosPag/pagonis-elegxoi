// ΣΥΓ-06: μικρός χάρτης (Autodesk Viewer «Mini-map»). Η κάτοψη του τρέχοντος ορόφου σε μια γωνία του 3D, με τη θέση και
// την κατεύθυνση της κάμερας· κλικ = μετακίνηση εκεί. Χρήσιμος κυρίως στην περιήγηση «μέσα» (σημ. 27): ανοίγει μόνος του
// όταν μπαίνεις και κλείνει όταν βγαίνεις (αν δεν τον άνοιξες εσύ). Πληκτρολόγιο (WCAG 2.1.1): βέλη = 1 μ., Shift = 5 μ., Esc.
//
// Η εικόνα της κάτοψης βγαίνει από το ΙΔΙΟ μοντέλο (μία πηγή αλήθειας): ορθογραφική κάμερα από πάνω, κομμένη στο ύψος της
// τομής του ορόφου (stathmes.tomi), με τα κομμένα στοιχεία σκούρα (poche) όπως στο γέμισμα τομής. Σχεδιάζεται ΜΟΝΟ όταν αλλάζει
// κάτι (όροφος, φόρτωση, ορατότητα, θέμα, επιλογή)· ανά καρέ μόνο ο δείκτης, και μόνο όταν κουνήθηκε η κάμερα.
// Τα κρυφά στοιχεία λείπουν και από τον χάρτη (ίδια υφή κατάστασης με το 3D: meKatastasi).
// Φτιάχνεται από τον viewer (καμία αλλαγή στη σελίδα). Τέλος με το ctx.signal (katastrofi του viewer).
import * as THREE from 'three';
import { meKatastasi } from './ylika.js';
import { valeStiGonia } from './gonia_elegxon.js';

export const KEIMENA = Object.freeze({
  koumpi: 'Μικρός χάρτης',
  koumpiT: 'Μικρός χάρτης: η κάτοψη του ορόφου με τη θέση της κάμερας· κλικ = μετακίνηση εκεί',
  xartis: 'Μικρός χάρτης του ορόφου. Κλικ = μετακίνηση εκεί · βέλη = 1 μ. (Shift: 5 μ.) · Esc = κλείσιμο',
});

/**
 * Σχεδιαστικές τιμές του μικρού χάρτη (ΠΑΡ-01): παράμετροι με προεπιλογή. Το mikrosXartis τις δέχεται ως `ctx.parametroi`·
 * οι παλιές σταθερές (MEGETHOS, EIKONA, PERITHORIO, VIMA) μένουν ως οι προεπιλογές τους.
 */
export const PROEPILOGES_XARTI = Object.freeze({
  megethos: 160,          // CSS px, τετράγωνος
  eikona: 256,            // px της εικόνας της κάτοψης (render target)
  perithorio: 0.06,       // κλάσμα της πλευράς γύρω από τον όροφο
  vima: 1,                // μ. ανά βέλος
  epiShift: 5,            // το βήμα με Shift: ×5
  katoApoTomi: 1.2,       // μ. πάνω από το δάπεδο, όταν ο όροφος δεν έχει stathmes.tomi
  elaxisto: 1,            // μ.: ελάχιστη πλευρά (όροφος-σημείο)
});
export const MEGETHOS = PROEPILOGES_XARTI.megethos;
export const EIKONA = PROEPILOGES_XARTI.eikona;
export const PERITHORIO = PROEPILOGES_XARTI.perithorio;
export const VIMA = PROEPILOGES_XARTI.vima;

/**
 * Αντιστοίχιση κάτοψης ↔ χάρτη. bbox = [minX, minY, minZ, maxX, maxY, maxZ] (3D, Y πάνω)· πλευρά n px.
 * Βορράς (+y της κάτοψης = −z του 3D) πάνω, +x δεξιά. Ίδια κλίμακα και στους δύο άξονες. null χωρίς κουτί.
 */
export function oriaXarti(bbox, n = MEGETHOS, perithorio = PERITHORIO, elaxisto = PROEPILOGES_XARTI.elaxisto) {
  if (!Array.isArray(bbox) || bbox.length !== 6 || !bbox.every(Number.isFinite)) return null;
  const dx = Math.max(elaxisto, bbox[3] - bbox[0]), dz = Math.max(elaxisto, bbox[5] - bbox[2]);
  return { cx: (bbox[0] + bbox[3]) / 2, cz: (bbox[2] + bbox[5]) / 2, s: Math.max(dx, dz) / (n * (1 - 2 * perithorio)), n };
}
/** Σημείο του 3D (x, z) → εικονοστοιχείο του χάρτη [u, v] (από πάνω αριστερά). */
export const seXarti = (o, x, z) => [(x - o.cx) / o.s + o.n / 2, (z - o.cz) / o.s + o.n / 2];
/** Εικονοστοιχείο του χάρτη → σημείο του 3D [x, z]. */
export const apoXarti = (o, u, v) => [o.cx + (u - o.n / 2) * o.s, o.cz + (v - o.n / 2) * o.s];

/**
 * Ο δείκτης της κάμερας στον χάρτη, από το katastasi() της πλοήγησης. Θέση: το μάτι στην προοπτική, ο στόχος στην
 * ορθογραφική (εκεί το «μάτι» είναι μακριά, πάνω στον άξονα). Έξω από τον χάρτη: στην άκρη, κούφιος (mesa = false).
 * gwnia: κατεύθυνση της ματιάς στον χάρτη (rad, Canvas: 0 = δεξιά, +π/2 = κάτω)· null όταν κοιτά σχεδόν κατακόρυφα.
 * anoigma: το μισό οριζόντιο άνοιγμα της προοπτικής (rad)· null στην ορθογραφική.
 */
export function deiktis(o, k, akri = 5) {
  const p = k.provoli === 'prooptiki' ? k.thesi : k.stoxos;
  let [u, v] = seXarti(o, p[0], p[2]);
  const mesa = u >= akri && u <= o.n - akri && v >= akri && v <= o.n - akri;
  u = Math.min(o.n - akri, Math.max(akri, u)); v = Math.min(o.n - akri, Math.max(akri, v));
  const d = k.kateythynsi || [0, -1, 0], oriz = Math.hypot(d[0], d[2]);
  const gwnia = oriz < 0.15 ? null : Math.atan2(d[2], d[0]);
  const anoigma = k.provoli === 'prooptiki' && Number.isFinite(k.fov)
    ? Math.min(1.4, Math.atan(Math.tan((k.fov * Math.PI) / 360) * (k.aspect || 1))) : null;
  return { u, v, mesa, gwnia, anoigma };
}

/** Νέα θέση / στόχος ώστε ο στόχος να πάει στο σημείο [x, z] του χάρτη: ίδια απόσταση, ίδια ματιά, ίδιο ύψος. */
export function metakinisi(k, [x, z]) {
  const dx = x - k.stoxos[0], dz = z - k.stoxos[2];
  return { thesi: [k.thesi[0] + dx, k.thesi[1], k.thesi[2] + dz], stoxos: [x, k.stoxos[1], z] };
}

/** Ύψος της τομής του χάρτη για τον όροφο fo (στάθμη τομής, αλλιώς δάπεδο + 1,20). */
export const ypsosTomis = (fo, katoApoTomi = PROEPILOGES_XARTI.katoApoTomi) =>
  (Number.isFinite(fo?.stathmes?.tomi) ? fo.stathmes.tomi : (fo?.bbox?.[1] ?? 0) + katoApoTomi);

/** Το πλήκτρο → μετατόπιση [dx, dz] σε μέτρα (βέλος πάνω = βορράς = −z). null για άλλα πλήκτρα. */
export function vimaPliktrou(e, { vima = VIMA, epiShift = PROEPILOGES_XARTI.epiShift } = {}) {
  const m = (e.shiftKey ? epiShift : 1) * vima;
  return { ArrowUp: [0, -m], ArrowDown: [0, m], ArrowLeft: [-m, 0], ArrowRight: [m, 0] }[e.key] ?? null;
}

export function mikrosXartis(ctx) {
  const par = { ...PROEPILOGES_XARTI, ...ctx.parametroi }, MEGETHOS = par.megethos, EIKONA = par.eikona;
  const { canvas, ev, signal } = ctx, goneas = canvas?.parentElement, egg = canvas?.ownerDocument;
  const keno = { katastrofi() {}, thema() {}, api: { anoixe: () => false, katastasi: () => ({ anoixtos: false, orofos: null, oria: null, deiktis: null }), metakinise: () => false } };
  if (!goneas || !egg) return keno;
  const el = (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // κάτω αριστερά, πάνω από τους άξονες: στη ροή του κοινού κοντέινερ (ΕΠΙΚ-3D-01, gonia_elegxon.js), όχι σε σταθερή θέση
  const riza = el('div', 'v3-xartis');
  Object.assign(riza.style, { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' });
  const koumpi = el('button', 'v3-xartis-koumpi k-btn k-btn--pykno', '🗺');
  koumpi.type = 'button'; koumpi.title = KEIMENA.koumpiT;
  koumpi.setAttribute('aria-label', KEIMENA.koumpi); koumpi.setAttribute('aria-pressed', 'false');
  Object.assign(koumpi.style, { fontSize: 'var(--fs-h2)' });
  const plaisio = el('div', 'v3-xartis-plaisio'); plaisio.hidden = true;
  Object.assign(plaisio.style, { display: 'none', flexDirection: 'column', borderRadius: '6px', overflow: 'hidden', boxShadow: '0 1px 6px rgba(0,0,0,.3)' });
  const titlos = el('div', 'v3-xartis-titlos', '');
  Object.assign(titlos.style, { font: 'var(--fw-semibold) var(--fs-xs)/1.6 var(--font)', padding: '0 6px' });
  const kamvas = el('canvas', 'v3-xartis-kamvas');
  kamvas.tabIndex = 0;
  kamvas.setAttribute('role', 'application'); kamvas.setAttribute('aria-roledescription', 'χάρτης'); kamvas.setAttribute('aria-label', KEIMENA.xartis);
  Object.assign(kamvas.style, { display: 'block', width: `${MEGETHOS}px`, height: `${MEGETHOS}px`, cursor: 'crosshair', touchAction: 'none' });
  plaisio.append(titlos, kamvas);
  riza.append(plaisio, koumpi);
  // τα κλικ / σύρματα / ροδέλα του χάρτη δεν περνούν στην πλοήγηση του 3D
  for (const t of ['pointerdown', 'wheel', 'click', 'dblclick']) riza.addEventListener(t, e => e.stopPropagation(), { signal });
  valeStiGonia(goneas, riza, 'xartis');

  // --- η εικόνα της κάτοψης (μόνο όταν αλλάζει κάτι)
  let rt = null, eikona = null, ylika = new WeakMap(), vromiki = true, teleytaio = '', oria = null, orofosEikonas = null;
  const xroma = c => new THREE.Color(c);
  function yl(rec) {
    let m = ylika.get(rec);
    if (!m) {
      const v = side => meKatastasi(new THREE.MeshBasicMaterial({ side, ...(side === THREE.BackSide ? { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 } : {}) }), rec.kat, ctx.xromaEpilogis);
      m = { brosta: v(THREE.FrontSide), piso: v(THREE.BackSide) };
      ylika.set(rec, m);
    }
    return m;
  }
  function ftiaxeEikona() {
    const { renderer, scene } = ctx, rec = ctx.FL.get(String(ctx.orofos)), fo = ctx.flo?.(ctx.orofos);
    oria = oriaXarti(fo?.bbox, EIKONA, par.perithorio, par.elaxisto); orofosEikonas = ctx.orofos ?? null; titlos.textContent = fo?.onoma ?? '';
    if (!oria || !rec?.kat || !rec.group || !renderer?.setRenderTarget) return false;
    rt ??= new THREE.WebGLRenderTarget(EIKONA, EIKONA, { depthBuffer: true });
    const x = ctx.xromata(), mis = (EIKONA / 2) * oria.s, ypsos = fo.bbox[4] + 10, tomi = ypsosTomis(fo, par.katoApoTomi);
    const kam = new THREE.OrthographicCamera(-mis, mis, mis, -mis, Math.max(0.01, ypsos - tomi), ypsos - fo.bbox[1] + 2);
    kam.up.set(0, 0, -1); kam.position.set(oria.cx, ypsos, oria.cz); kam.lookAt(oria.cx, fo.bbox[1], oria.cz); kam.updateMatrixWorld();
    const m = yl(rec);
    m.brosta.color.copy(xroma(x.fonto).lerp(xroma(x.melani), 0.1)); m.piso.color.set(x.poche);
    // μόνο τα πλέγματα του ορόφου (όχι ακμές, γέμισμα, άλλοι όροφοι, φαντάσματα)· όλα επιστρέφουν όπως ήταν
    const krymmena = [], dika = new Set(rec.meshes);
    for (const o of scene.children) if (o !== rec.group && o.visible) { o.visible = false; krymmena.push(o); }
    const gv = rec.group.visible; rec.group.visible = true;
    // κουφώματα και κάγκελα που λείπουν μόνο όσο κινείται η εικόνα (apodosi.js): ο χάρτης μένει και μετά, άρα τα δείχνει
    const elafria = rec.meshes.filter(o => !o.visible && o.userData?.elafry && !o.userData.keno);
    for (const o of elafria) o.visible = true;
    rec.group.traverse(o => { if (o !== rec.group && o.visible && !dika.has(o) && (o.isMesh || o.isLine || o.isPoints || o.isSprite)) { o.visible = false; krymmena.push(o); } });
    const prin = { rt: renderer.getRenderTarget(), clear: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(),
      plana: renderer.clippingPlanes, auto: renderer.autoClear, override: scene.overrideMaterial };
    try {
      renderer.clippingPlanes = [];
      renderer.setRenderTarget(rt); renderer.setClearColor(xroma(x.fonto), 1);
      renderer.autoClear = true; scene.overrideMaterial = m.brosta; renderer.render(scene, kam);
      renderer.autoClear = false; scene.overrideMaterial = m.piso; renderer.render(scene, kam);   // κομμένα: εσωτερικό τους = poche
      const buf = new Uint8Array(EIKONA * EIKONA * 4);
      renderer.readRenderTargetPixels(rt, 0, 0, EIKONA, EIKONA, buf);
      eikona ??= egg.createElement('canvas');
      eikona.width = EIKONA; eikona.height = EIKONA;
      const c2 = eikona.getContext('2d'), img = c2.createImageData(EIKONA, EIKONA), seira = EIKONA * 4;
      for (let y = 0; y < EIKONA; y++) img.data.set(buf.subarray((EIKONA - 1 - y) * seira, (EIKONA - y) * seira), y * seira);   // το WebGL γράφει από κάτω
      c2.putImageData(img, 0, 0);
    } finally {
      scene.overrideMaterial = prin.override; renderer.autoClear = prin.auto; renderer.clippingPlanes = prin.plana;
      renderer.setClearColor(prin.clear, prin.alpha); renderer.setRenderTarget(prin.rt);
      rec.group.visible = gv; for (const o of krymmena) o.visible = true; for (const o of elafria) o.visible = false;
    }
    return true;
  }

  // --- ανά καρέ: μόνο όταν ανοιχτός και κάτι άλλαξε (κάμερα ή εικόνα)
  let anoixtos = false, aytomata = false, tora = null;
  function sxediase() {
    if (!anoixtos) return;
    const k = ctx.ploigisi.api.katastasi();
    const kleidi = JSON.stringify([k.provoli, k.thesi, k.stoxos, k.kateythynsi, k.fov, k.aspect]);
    if (!vromiki && kleidi === teleytaio) return;
    // όροφος που δεν έχει φορτώσει: καμία εικόνα (όχι η κάτοψη του προηγούμενου με τα όρια του νέου) και ο χάρτης
    // μένει «βρόμικος», ώστε να ξαναδοκιμάσει στο επόμενο καρέ / στη φόρτωση (anaFortosi → lerose)
    if (vromiki) { vromiki = false; if (!ftiaxeEikona()) { eikona = null; vromiki = true; } }
    teleytaio = kleidi;
    const pr = ctx.pixelRatio?.() ?? 1, n = Math.round(MEGETHOS * pr);
    if (kamvas.width !== n) { kamvas.width = n; kamvas.height = n; }
    const c = kamvas.getContext?.('2d'), x = ctx.xromata();
    if (!oria) { tora = null; }
    else tora = { o: { ...oria, s: (oria.s * EIKONA) / MEGETHOS, n: MEGETHOS }, d: null };
    if (tora) tora.d = deiktis(tora.o, k);
    if (!c) return;
    c.setTransform(pr, 0, 0, pr, 0, 0);
    c.fillStyle = x.fonto; c.fillRect(0, 0, MEGETHOS, MEGETHOS);
    if (!tora) return;
    if (eikona) c.drawImage(eikona, 0, 0, MEGETHOS, MEGETHOS);
    const { u, v, mesa, gwnia, anoigma } = tora.d;
    if (gwnia !== null) {   // σφήνα: η ματιά (στην ορθογραφική, στενή σαν βέλος)
      const a = anoigma ?? 0.22, r = 26;
      c.beginPath(); c.moveTo(u, v); c.arc(u, v, r, gwnia - a, gwnia + a); c.closePath();
      c.globalAlpha = 0.35; c.fillStyle = x.epilogi; c.fill(); c.globalAlpha = 1;
    }
    c.beginPath(); c.arc(u, v, 5, 0, Math.PI * 2);
    c.lineWidth = 2; c.strokeStyle = x.melani;
    if (mesa) { c.fillStyle = x.epilogi; c.fill(); }
    c.stroke();
  }
  ctx.metaSxediasi.push(sxediase);

  // --- μετακίνηση: στην περιήγηση «μέσα» περπατάς εκεί (ανθρωπάκι), αλλιώς ο στόχος πάει εκεί, ίδια ματιά
  function metakinise(P) {
    if (!Array.isArray(P) || P.length !== 2 || !P.every(Number.isFinite)) return false;
    if (ctx.anthropaki?.mesa) return !!ctx.anthropaki.metakinise?.(P);
    const k = ctx.ploigisi.api.katastasi();
    ctx.ploigisi.api.orise({ ...metakinisi(k, P), ypsos: k.ypsos }, true);
    return true;
  }
  const simeioKlik = e => {
    if (!tora) return null;
    const r = kamvas.getBoundingClientRect?.() ?? { left: 0, top: 0, width: MEGETHOS, height: MEGETHOS };
    const u = ((e.clientX - r.left) / (r.width || MEGETHOS)) * MEGETHOS, v = ((e.clientY - r.top) / (r.height || MEGETHOS)) * MEGETHOS;
    return apoXarti(tora.o, u, v);
  };
  kamvas.addEventListener('click', e => { const P = simeioKlik(e); if (P) metakinise(P); }, { signal });
  kamvas.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault?.(); anoixe(false); koumpi.focus?.({ preventScroll: true }); return; }
    const d = vimaPliktrou(e, par);
    if (!d) return;
    e.stopPropagation(); e.preventDefault?.();
    const k = ctx.ploigisi.api.katastasi(), p = ctx.anthropaki?.mesa ? k.thesi : k.stoxos;   // μέσα: από τα μάτια
    metakinise([p[0] + d[0], p[2] + d[1]]);
  }, { signal });

  // --- άνοιγμα / κλείσιμο
  function anoixe(nai = !anoixtos, { apoXristi = true } = {}) {
    nai = !!nai;
    if (apoXristi) aytomata = false;
    if (nai === anoixtos) return anoixtos;
    anoixtos = nai;
    plaisio.hidden = !nai; plaisio.style.display = nai ? 'flex' : 'none';
    koumpi.setAttribute('aria-pressed', String(nai));
    if (nai) { vromiki = true; teleytaio = ''; ctx.zitaSxediasi?.(); }
    else tora = null;
    return anoixtos;
  }
  koumpi.addEventListener('click', () => anoixe(), { signal });

  const lerose = () => { vromiki = true; if (anoixtos) ctx.zitaSxediasi?.(); };
  const xoris = [
    ev.on('orofoi', lerose), ev.on('oratotita', lerose), ev.on('kryfike', lerose), ev.on('epilogi', lerose),
    ev.on('mesa', ({ energo } = {}) => {   // στην περιήγηση ανοίγει μόνος του· στην έξοδο κλείνει, αν δεν τον άνοιξες εσύ
      if (energo && !anoixtos) { anoixe(true, { apoXristi: false }); aytomata = true; } else if (!energo && aytomata) { anoixe(false, { apoXristi: false }); aytomata = false; }
    }),
  ];
  ctx.anaFortosi?.push(rec => { if (String(rec?.id) === String(ctx.orofos)) lerose(); });

  function thema(x = ctx.xromata()) {
    Object.assign(plaisio.style, { background: x.fonto, border: `1px solid ${x.melani}` });
    titlos.style.color = x.melani;
    lerose();
  }
  thema();

  function katastrofi() {
    xoris.forEach(f => f?.());
    const i = ctx.metaSxediasi.indexOf(sxediase); if (i >= 0) ctx.metaSxediasi.splice(i, 1);
    rt?.dispose(); rt = null; ylika = new WeakMap(); riza.remove();
  }
  signal?.addEventListener('abort', katastrofi, { once: true });

  const api = {
    /** true / false· χωρίς όρισμα εναλλαγή. Επιστρέφει αν είναι ανοιχτός. */
    anoixe: nai => anoixe(nai),
    /** {anoixtos, orofos, oria: {cx, cz, s, n} | null (σε CSS px του χάρτη), deiktis: {u, v, mesa, gwnia, anoigma} | null}. */
    katastasi: () => ({ anoixtos, orofos: orofosEikonas, oria: tora ? { ...tora.o } : null, deiktis: tora?.d ? { ...tora.d } : null }),
    /** Μετακίνηση στο σημείο [x, z] του 3D (όπως το κλικ). */
    metakinise,
  };
  return { katastrofi, thema, api, get anoixtos() { return anoixtos; } };
}
