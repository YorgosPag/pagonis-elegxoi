// ΣΥΓ-05 (#364): κάναβος (IfcGrid) και ετικέτες ορόφων / χώρων πάνω στο 3D (Revit: Grids · BIMcollab: Property stamps).
// Δεδομένα ΜΟΝΟ από την εξαγωγή ΣΥΓ-Δ (Κ-099): index.kanavos, index.orofoi, και προαιρετικά χώροι (IfcSpace) από τα φορτωμένα στοιχεία.
// Τίποτα δεν φτιάχνεται με το χέρι· χωρίς index δεν σχεδιάζεται τίποτα. Τα δεδομένα μπαίνουν με v3.kanavos.vale(index).
//
// Σχήμα: pagonis-bim dedomena_3d_index.schema.json (ΣΥΓ-Δ). Συντεταγμένες ΗΔΗ της σελίδας, σε μέτρα (x = x_ifc, y = z_ifc, z = −y_ifc):
//   kanavos: [{global_id, onoma, orofos | null, axones: [{etiketa | null, omada: U|V|W, kampyli, arxi: [x, y, z] | null, telos | null}]}]
//   orofoi:  [{id, onoma | null, perigrafi | null, stathmi_m, ...}]: χωρίς bbox· το bbox (και το όνομα, αν λείπει) από το ευρετήριο των GLB
//   xoroi:   [{guid, onoma, thesi: [x, y, z] (άξονες 3D), orofos}]: όχι στο σχήμα ακόμη· μπαίνουν με v3.kanavos.xoroi(lista) (Φ4)
// Προτεραιότητα ετικετών (πυκνότητα): κάναβος → όροφοι → χώροι· καμία ετικέτα δεν επικαλύπτει άλλη.
import { FONTO_KAMVA } from './fonto_kamva.js';
import { antithesi } from './karfitses.js';

/** Προεπιλογές των ετικετών του καμβά: ελάχιστη αντίθεση μελανιού / φόντου (WCAG 1.4.3· 7 για το AAA). */
export const PROEPILOGES_KANAVOU = Object.freeze({ elaxistiAntithesi: 4.5 });
export const ELAXISTI_ANTITHESI = PROEPILOGES_KANAVOU.elaxistiAntithesi;

/** Η αρχική κατάσταση από το URL: «?kanavos=0» = κλειστό· κάθε άλλο (ή τίποτα) = ανοιχτό. Καθαρή λογική. */
export function kanavosApoUrl(search) {
  try { return new URLSearchParams(search || '').get('kanavos') !== '0'; } catch (e) { return true; }
}

/** Το URL με την κατάσταση: ανοιχτό = χωρίς παράμετρο (το προεπιλεγμένο), κλειστό = «kanavos=0». Οι άλλες παράμετροι μένουν. */
export function urlMeKanavo(href, anoixto) {
  const u = new URL(href);
  if (anoixto) u.searchParams.delete('kanavos'); else u.searchParams.set('kanavos', '0');
  return u.toString();
}
export const PROTERAIOTITA = Object.freeze({ kanavos: 0, orofos: 1, xoros: 2 });
const HORIZ = 6, VERT = 3;   // px: ο χώρος γύρω από το κείμενο της ετικέτας
/**
 * Μέτρηση ετικέτας (ΠΑΡ-01), σε px: πλάτος ανά χαρακτήρα όταν δεν υπάρχει canvas για measureText, ύψος του κουτιού,
 * και πρόσθετο πλάτος = padding 6 + 6 και περίγραμμα 1 + 1 του .v3-kanavos-eti.
 */
export const METRO_ETIKETAS = Object.freeze({ pxAnaXaraktira: 7, ypsos: 18, prosthetoPlatos: 14 });
/** Ανοχή (μονάδες σκηνής) ώστε σημείο ακριβώς πάνω στο επίπεδο τομής να μη θεωρείται κρυμμένο. */
const ANOXI_TOMIS = 1e-4;

const arithmoi = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);

const lista = x => (Array.isArray(x) ? x : []);
const kouti6 = b => Array.isArray(b) && b.length === 6 && b.every(Number.isFinite);

/**
 * Υποψήφιες ετικέτες από το index. orato(id): ο όροφος φαίνεται· ένας κάναβος με όροφο που δεν φαίνεται, ή ένας άξονας με arxi / telos = null
 * (καμπύλη που δεν είναι ευθεία), δεν σχεδιάζεται. Άξονας χωρίς etiketa: μόνο γραμμή. orofosGlb(id) → {onoma, bbox} του ευρετηρίου των GLB.
 */
export function ypopsifies(index, { orato = () => true, orofosGlb = () => null } = {}) {
  const ap = [];
  if (!index || typeof index !== 'object') return ap;
  for (const k of lista(index.kanavos)) {
    if (!k || (k.orofos != null && !orato(String(k.orofos)))) continue;
    for (const a of lista(k.axones)) {
      if (!a || !arithmoi(a.arxi) || !arithmoi(a.telos)) continue;
      const p = [...a.arxi], q = [...a.telos], et = a.etiketa == null || a.etiketa === '' ? null : String(a.etiketa);
      ap.push({ eidos: 'kanavos', onoma: et ?? '', keimeno: et ?? '', grammi: [p, q], theseis: et == null ? [] : [p, q] });
    }
  }
  for (const o of lista(index.orofoi)) {
    if (!o || o.id == null || !orato(String(o.id))) continue;
    const glb = orofosGlb(String(o.id)) || {}, b = kouti6(o.bbox) ? o.bbox : glb.bbox;
    if (!kouti6(b)) continue;
    const onoma = String(o.onoma ?? glb.onoma ?? o.id);
    ap.push({ eidos: 'orofos', onoma, keimeno: o.perigrafi ? `${onoma} · ${o.perigrafi}` : onoma, theseis: [[b[0], b[1], (b[2] + b[5]) / 2]] });
  }
  for (const x of Array.isArray(index.xoroi) ? index.xoroi : []) {
    if (!x || x.onoma == null || !arithmoi(x.thesi) || (x.orofos != null && !orato(String(x.orofos)))) continue;
    ap.push({ eidos: 'xoros', onoma: String(x.onoma), keimeno: String(x.onoma), theseis: [x.thesi] });
  }
  return ap;
}

/**
 * Επιλογή ετικετών στην οθόνη. proboli(p3) → {x, y, mprosta} ή null (px του καμβά)· krymmeno(p3) → true όταν το σημείο κόβεται από τομή.
 * Άπληστα κατά προτεραιότητα (κάναβος → όροφοι → χώροι, με τη σειρά που δόθηκαν)· ό,τι βγαίνει έξω από τον καμβά, πίσω από την κάμερα,
 * ή επικαλύπτει ήδη επιλεγμένη ετικέτα, παραλείπεται. Επιστρέφει [{eidos, keimeno, x, y, w, h}] (κέντρα, σε px).
 */
export function epilexeEtiketes(upopsifies, { proboli, krymmeno = () => false, W, H, metro = keimeno => keimeno.length * METRO_ETIKETAS.pxAnaXaraktira, ypsos = METRO_ETIKETAS.ypsos }) {
  const epilegmenes = [], kouti = [];
  const sima = [...upopsifies].sort((a, b) => PROTERAIOTITA[a.eidos] - PROTERAIOTITA[b.eidos]);   // σταθερή ταξινόμηση: η σειρά εισόδου μένει μέσα στην ίδια προτεραιότητα
  for (const u of sima) {
    if (!u.keimeno) continue;
    for (const p of u.theseis) {
      const s = proboli(p);
      if (!s?.mprosta || krymmeno(p)) continue;
      const w = metro(u.keimeno) + 2 * HORIZ, h = ypsos + 2 * VERT;
      const k = { x0: s.x - w / 2, y0: s.y - h / 2, x1: s.x + w / 2, y1: s.y + h / 2 };
      if (k.x0 < 0 || k.y0 < 0 || k.x1 > W || k.y1 > H) continue;
      if (kouti.some(o => k.x0 < o.x1 && k.x1 > o.x0 && k.y0 < o.y1 && k.y1 > o.y0)) continue;
      kouti.push(k);
      epilegmenes.push({ eidos: u.eidos, keimeno: u.keimeno, x: s.x, y: s.y, w, h });
    }
  }
  return epilegmenes;
}

/** Χρώματα ετικέτας από τα tokens του θέματος: μελάνι (melani) πάνω στο φόντο (fonto), με αντίθεση ≥ 4,5:1· αλλιώς μαύρο / λευκό όποιο ταιριάζει. */
export function xromataEtiketas(x, { elaxistiAntithesi = ELAXISTI_ANTITHESI } = {}) {
  const fonto = /^#[0-9a-f]{6}$/i.test(x?.fonto) ? x.fonto : FONTO_KAMVA, melani = /^#[0-9a-f]{6}$/i.test(x?.melani) ? x.melani : '#000000';
  if (antithesi(melani, fonto) >= elaxistiAntithesi) return { fonto, melani };
  const alla = ['#000000', '#ffffff'].sort((a, b) => antithesi(b, fonto) - antithesi(a, fonto))[0];
  return { fonto, melani: alla };
}

/** Τα τμήματα των αξόνων ως πίνακας θέσεων για LineSegments: [x0, y0, z0, x1, y1, z1, ...] (άξονες 3D). */
export const thesisGrammon = ypop => ypop.filter(u => u.grammi).flatMap(u => [...u.grammi[0], ...u.grammi[1]]);

/** Η υπογραφή των επιπέδων τομής: αλλαγή ή μετακίνηση τομής με σταθερή κάμερα ξανασχεδιάζει τις ετικέτες. */
export const ypografiEpipedon = (plana = []) => plana.map(p => [p.normal.x, p.normal.y, p.normal.z, p.constant].join(',')).join(';');

// ADR-0017: var(--r-pill) αντί για 9px — στο ύψος αυτής της ετικέτας (~20px) η ακτίνα κόβεται ήδη στο μισό πλάτος,
// άρα το ίδιο οπτικό αποτέλεσμα (στρογγυλεμένα άκρα σαν «χάπι»), χωρίς δική της τιμή.
const STYL = '.v3-kanavos-eti{position:absolute;transform:translate(-50%,-50%);padding:3px 6px;border-radius:var(--r-pill);font:var(--fw-semibold) var(--fs-xs)/1.2 var(--font);white-space:nowrap;pointer-events:none;z-index:1;border:1px solid currentColor}';

/**
 * Η σχεδίαση πάνω στον καμβά (ctx του πυρήνα). Σχεδιάζει ΜΟΝΟ όταν αλλάζει κάτι (κάμερα, μέγεθος, ορατοί όροφοι, θέμα, δεδομένα):
 * όταν είναι κλειστό ή δεν υπάρχουν δεδομένα, δεν κάνει τίποτα σε κάθε καρέ. API: vale(index) · anoixto(nai) · xoroi(lista).
 */
export function kanavos(ctx) {
  const { canvas } = ctx, egg = canvas.ownerDocument, goneas = canvas.parentElement, THREE = ctx.THREE;
  let index = null, anoixto = true, xoroi = [], thema = { fonto: FONTO_KAMVA, melani: '#000000' }, brwmiko = true, ypografi = '';
  const strosi = egg && goneas ? egg.createElement('div') : null;
  if (strosi) {
    strosi.className = 'v3-kanavos'; strosi.setAttribute('aria-hidden', 'true');
    Object.assign(strosi.style, { position: 'absolute', left: '0', top: '0', width: '0', height: '0', zIndex: '1', pointerEvents: 'none' });
    const styl = egg.createElement('style'); styl.textContent = STYL; strosi.append(styl); goneas.append(strosi);
  }
  // Κουμπί «Κάναβος» (το δίνει η σελίδα: api.koumpi), πλήκτρο G (pliktra.js) και «?kanavos=0»: ΜΙΑ κατάσταση, μία εντολή (orise).
  const parathyro = egg?.defaultView || null;
  let koumpi = null, ak = new AbortController();
  anoixto = kanavosApoUrl(parathyro?.location?.search);
  function deixeKoumpi() {
    if (!koumpi) return;
    koumpi.hidden = !index;   // χωρίς δεδομένα ΣΥΓ-Δ δεν υπάρχει τίποτα να ανοίξει
    koumpi.setAttribute('aria-pressed', String(anoixto));
  }
  function orise(nai) {
    anoixto = !!nai; deixeKoumpi(); zita();
    try { parathyro.history.replaceState(parathyro.history.state, '', urlMeKanavo(parathyro.location.href, anoixto)); } catch (e) {}
    return anoixto;
  }
  const v = THREE ? new THREE.Vector3() : null;
  let metrisi = null;
  // Οι γραμμές των αξόνων: ΕΝΑ LineSegments στη σκηνή (διακεκομμένο, όπως το Revit)· οι τομές του renderer το κόβουν όπως και το μοντέλο.
  const grammes = THREE && ctx.scene ? new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0x000000, dashSize: 1.2, gapSize: 0.4, transparent: true, opacity: 0.8 })) : null;
  if (grammes) { grammes.name = 'v3-kanavos'; grammes.visible = false; grammes.frustumCulled = false; ctx.scene.add(grammes); }
  let ypografiGrammon = '';

  const oratoi = () => new Set(ctx.oratoi ? ctx.oratoi() : []);
  const orofosGlb = id => ctx.flo?.(id) || null;
  /** Οι υποψήφιες με τα τρέχοντα δεδομένα· χωρίς όροφους στο ΣΥΓ-Δ, τα ονόματα από το ευρετήριο των GLB. */
  function ypopsifiesTora(ora) {
    const orofoi = lista(index.orofoi).length ? index.orofoi : lista(ctx.idx?.orofoi);
    return ypopsifies({ ...index, orofoi, xoroi: xoroi.length ? xoroi : index.xoroi }, { orato: id => !ora.size || ora.has(id), orofosGlb });
  }
  /** Πριν από το καρέ: οι γραμμές ξαναχτίζονται μόνο όταν αλλάζουν δεδομένα, ορατοί όροφοι, θέμα ή άνοιγμα (αλλιώς μία σύγκριση συμβολοσειράς). */
  function enimeroseGrammes() {
    if (!grammes) return false;
    const ora = oratoi(), y = !index || !anoixto ? 'kleisto' : [[...ora].join(','), thema.melani].join('|');
    if (y === ypografiGrammon && !grammesBrwmikes) return false;
    ypografiGrammon = y; grammesBrwmikes = false;
    const thesis = y === 'kleisto' ? [] : thesisGrammon(ypopsifiesTora(ora));
    grammes.geometry.dispose();
    grammes.geometry = new THREE.BufferGeometry();
    grammes.geometry.setAttribute('position', new THREE.Float32BufferAttribute(thesis, 3));
    grammes.computeLineDistances();
    grammes.material.color.set(xromataEtiketas(thema).melani);
    grammes.visible = thesis.length > 0;
    return false;
  }
  let grammesBrwmikes = true;
  ctx.proSxediasi.push(enimeroseGrammes);
  function ypografiKatastasis(W, H) {
    const e = ctx.camera.matrixWorldInverse.elements, p = ctx.camera.projectionMatrix.elements;
    return [W, H, ...e, ...p, [...oratoi()].join(','), ypografiEpipedon(ctx.renderer?.clippingPlanes), thema.fonto, thema.melani, brwmiko].join('|');
  }
  function sxediase() {
    if (!strosi || !THREE) return;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!index || !anoixto) { if (ypografi !== 'kleisto') { strosi.querySelectorAll('.v3-kanavos-eti').forEach(e => e.remove()); ypografi = 'kleisto'; } return; }
    ctx.camera.updateMatrixWorld();
    const y = ypografiKatastasis(W, H);
    if (y === ypografi && !brwmiko) return;
    ypografi = y; brwmiko = false;
    const ora = oratoi(), plana = ctx.renderer?.clippingPlanes || [], cam = ctx.camera;
    const pr = p => { v.set(...p); const mprosta = v.clone().applyMatrix4(cam.matrixWorldInverse).z < 0; v.project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, mprosta }; };
    const kr = p => { v.set(...p); return plana.some(pl => pl.distanceToPoint(v) < -ANOXI_TOMIS); };
    const ypop = ypopsifiesTora(ora);
    metrisi ||= egg.createElement('canvas').getContext('2d');
    if (metrisi) metrisi.font = '600 12px Inter, "Segoe UI", Arial, sans-serif';
    const eti = epilexeEtiketes(ypop, { proboli: pr, krymmeno: kr, W, H, metro: k => (metrisi ? metrisi.measureText(k).width : k.length * METRO_ETIKETAS.pxAnaXaraktira) + METRO_ETIKETAS.prosthetoPlatos });
    strosi.querySelectorAll('.v3-kanavos-eti').forEach(e => e.remove());
    const xr = xromataEtiketas(thema);
    for (const e of eti) {
      const d = egg.createElement('div'); d.className = 'v3-kanavos-eti'; d.dataset.eidos = e.eidos; d.textContent = e.keimeno;
      Object.assign(d.style, { left: `${canvas.offsetLeft + e.x}px`, top: `${canvas.offsetTop + e.y}px`, background: xr.fonto, color: xr.melani });
      strosi.append(d);
    }
  }
  ctx.metaSxediasi.push(sxediase);
  const zita = () => { brwmiko = true; grammesBrwmikes = true; ctx.zitaSxediasi?.(); };

  return {
    thema(x) { thema = { fonto: x.fonto, melani: x.melani }; zita(); },
    katastrofi() {
      for (const [l, f] of [[ctx.metaSxediasi, sxediase], [ctx.proSxediasi, enimeroseGrammes]]) { const i = l.indexOf(f); if (i >= 0) l.splice(i, 1); }
      strosi?.remove(); ak.abort();
      if (grammes) { ctx.scene.remove(grammes); grammes.geometry.dispose(); grammes.material.dispose(); }
    },
    api: {
      /** Δέχεται την εξαγωγή ΣΥΓ-Δ (index με kanavos / orofoi / xoroi)· null = καθαρισμός. */
      vale(idx) { index = idx && typeof idx === 'object' ? idx : null; deixeKoumpi(); zita(); ctx.ev?.emit('dedomena3d', index); return ypopsifies(index).length; },   // ΗΛΙΟΣ-3D (#450): και η θέση του έργου (IfcSite) στο ilios_ui.js
      /** true / false· χωρίς όρισμα η κατάσταση. Ίδια εντολή με το κουμπί και το G (και το URL). */
      anoixto(nai) { return typeof nai === 'boolean' ? orise(nai) : anoixto; },
      /** Άνοιγμα ↔ κλείσιμο (κουμπί, πλήκτρο G)· → η νέα κατάσταση. */
      enallagi: () => orise(!anoixto),
      /** Το κουμπί της σελίδας (π.χ. #v3kanavos): κλικ = enallagi, aria-pressed, κρυφό χωρίς δεδομένα. null = αποσύνδεση. */
      koumpi(b) {
        ak.abort(); ak = new AbortController();
        koumpi = b || null;
        koumpi?.addEventListener('click', () => orise(!anoixto), { signal: ak.signal });
        deixeKoumpi();
        return koumpi;
      },
      /** Χώροι (IfcSpace) από τα φορτωμένα στοιχεία (Φ4): [{guid, onoma, thesi, orofos}]. */
      xoroi(lista) { xoroi = Array.isArray(lista) ? lista : []; zita(); return xoroi.length; },
      /** Πόσοι άξονες φαίνονται τώρα ως γραμμές στη σκηνή (για έλεγχο / τεστ σελίδας). */
      grammes: () => (grammes?.visible ? grammes.geometry.getAttribute('position').count / 2 : 0),
    },
  };
}
