// ΣΥΓ-05 (#364): κάναβος (IfcGrid) και ετικέτες ορόφων / χώρων πάνω στο 3D (Revit: Grids · BIMcollab: Property stamps).
// Δεδομένα ΜΟΝΟ από την εξαγωγή ΣΥΓ-Δ (Κ-099): index.kanavos, index.orofoi, και προαιρετικά χώροι (IfcSpace) από τα φορτωμένα στοιχεία.
// Τίποτα δεν φτιάχνεται με το χέρι· χωρίς index δεν σχεδιάζεται τίποτα. Τα δεδομένα μπαίνουν με v3.kanavos.vale(index).
//
// Σχήμα που υποθέτει το module (σε άξονες IFC, μέτρα, Z πάνω· θα επιβεβαιωθεί με το σχήμα dedomena_3d_index.schema.json):
//   kanavos: [{onoma, arxi: [x, y, z] | null, telos: [x, y, z] | null, orofos?}]
//   orofoi:  [{id, onoma, perigrafi?, bbox: [x0, y0, z0, x1, y1, z1]  (άξονες 3D, όπως στο ευρετήριο ορόφων)}]
//   xoroi:   [{guid, onoma, thesi: [x, y, z] (άξονες 3D), orofos}]
// Προτεραιότητα ετικετών (πυκνότητα): κάναβος → όροφοι → χώροι· καμία ετικέτα δεν επικαλύπτει άλλη.
import { apoIfc } from './logiki.js';
import { antithesi } from './karfitses.js';

export const ELAXISTI_ANTITHESI = 4.5;   // WCAG 1.4.3
export const PROTERAIOTITA = Object.freeze({ kanavos: 0, orofos: 1, xoros: 2 });
const HORIZ = 6, VERT = 3;   // px: ο χώρος γύρω από το κείμενο της ετικέτας

const arithmoi = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);

/** Υποψήφιες ετικέτες από το index. orato(id): ο όροφος φαίνεται· ένας άξονας με όροφο που δεν φαίνεται, ή με arxi / telos = null, δεν σχεδιάζεται. */
export function ypopsifies(index, { orato = () => true } = {}) {
  const ap = [];
  if (!index || typeof index !== 'object') return ap;
  for (const a of Array.isArray(index.kanavos) ? index.kanavos : []) {
    if (!a || a.onoma == null || !arithmoi(a.arxi) || !arithmoi(a.telos)) continue;
    if (a.orofos != null && !orato(String(a.orofos))) continue;
    const [p, q] = [a.arxi, a.telos].map(([x, y, z]) => apoIfc({ x, y, z }));
    ap.push({ eidos: 'kanavos', onoma: String(a.onoma), keimeno: String(a.onoma), grammi: [p, q], theseis: [p, q] });
  }
  for (const o of Array.isArray(index.orofoi) ? index.orofoi : []) {
    if (!o || o.id == null || !orato(String(o.id)) || !Array.isArray(o.bbox) || o.bbox.length !== 6 || !o.bbox.every(Number.isFinite)) continue;
    const b = o.bbox, onoma = String(o.onoma ?? o.id);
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
export function epilexeEtiketes(upopsifies, { proboli, krymmeno = () => false, W, H, metro = keimeno => keimeno.length * 7, ypsos = 18 }) {
  const epilegmenes = [], kouti = [];
  const sima = [...upopsifies].sort((a, b) => PROTERAIOTITA[a.eidos] - PROTERAIOTITA[b.eidos]);   // σταθερή ταξινόμηση: η σειρά εισόδου μένει μέσα στην ίδια προτεραιότητα
  for (const u of sima) {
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
export function xromataEtiketas(x) {
  const fonto = /^#[0-9a-f]{6}$/i.test(x?.fonto) ? x.fonto : '#ffffff', melani = /^#[0-9a-f]{6}$/i.test(x?.melani) ? x.melani : '#000000';
  if (antithesi(melani, fonto) >= ELAXISTI_ANTITHESI) return { fonto, melani };
  const alla = ['#000000', '#ffffff'].sort((a, b) => antithesi(b, fonto) - antithesi(a, fonto))[0];
  return { fonto, melani: alla };
}

/** Η υπογραφή των επιπέδων τομής: αλλαγή ή μετακίνηση τομής με σταθερή κάμερα ξανασχεδιάζει τις ετικέτες. */
export const ypografiEpipedon = (plana = []) => plana.map(p => [p.normal.x, p.normal.y, p.normal.z, p.constant].join(',')).join(';');

const STYL = '.v3-kanavos-eti{position:absolute;transform:translate(-50%,-50%);padding:3px 6px;border-radius:9px;font:600 12px/1.2 Inter,"Segoe UI",Arial,sans-serif;white-space:nowrap;pointer-events:none;z-index:1;border:1px solid currentColor}';

/**
 * Η σχεδίαση πάνω στον καμβά (ctx του πυρήνα). Σχεδιάζει ΜΟΝΟ όταν αλλάζει κάτι (κάμερα, μέγεθος, ορατοί όροφοι, θέμα, δεδομένα):
 * όταν είναι κλειστό ή δεν υπάρχουν δεδομένα, δεν κάνει τίποτα σε κάθε καρέ. API: vale(index) · anoixto(nai) · xoroi(lista).
 */
export function kanavos(ctx) {
  const { canvas } = ctx, egg = canvas.ownerDocument, goneas = canvas.parentElement, THREE = ctx.THREE;
  let index = null, anoixto = true, xoroi = [], thema = { fonto: '#ffffff', melani: '#000000' }, brwmiko = true, ypografi = '';
  const strosi = egg && goneas ? egg.createElement('div') : null;
  if (strosi) {
    strosi.className = 'v3-kanavos'; strosi.setAttribute('aria-hidden', 'true');
    Object.assign(strosi.style, { position: 'absolute', left: '0', top: '0', width: '0', height: '0', zIndex: '1', pointerEvents: 'none' });
    const styl = egg.createElement('style'); styl.textContent = STYL; strosi.append(styl); goneas.append(strosi);
  }
  const v = THREE ? new THREE.Vector3() : null;
  let metrisi = null;

  const oratoi = () => new Set(ctx.oratoi ? ctx.oratoi() : []);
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
    const kr = p => { v.set(...p); return plana.some(pl => pl.distanceToPoint(v) < -1e-4); };
    const ypop = ypopsifies({ ...index, xoroi: xoroi.length ? xoroi : index.xoroi }, { orato: id => !ora.size || ora.has(id) });
    metrisi ||= egg.createElement('canvas').getContext('2d');
    if (metrisi) metrisi.font = '600 12px Inter, "Segoe UI", Arial, sans-serif';
    const eti = epilexeEtiketes(ypop, { proboli: pr, krymmeno: kr, W, H, metro: k => (metrisi ? metrisi.measureText(k).width : k.length * 7) + 14 });
    strosi.querySelectorAll('.v3-kanavos-eti').forEach(e => e.remove());
    const xr = xromataEtiketas(thema);
    for (const e of eti) {
      const d = egg.createElement('div'); d.className = 'v3-kanavos-eti'; d.dataset.eidos = e.eidos; d.textContent = e.keimeno;
      Object.assign(d.style, { left: `${canvas.offsetLeft + e.x}px`, top: `${canvas.offsetTop + e.y}px`, background: xr.fonto, color: xr.melani });
      strosi.append(d);
    }
  }
  ctx.metaSxediasi.push(sxediase);
  const zita = () => { brwmiko = true; ctx.zitaSxediasi?.(); };

  return {
    thema(x) { thema = { fonto: x.fonto, melani: x.melani }; zita(); },
    katastrofi() { const i = ctx.metaSxediasi.indexOf(sxediase); if (i >= 0) ctx.metaSxediasi.splice(i, 1); strosi?.remove(); },
    api: {
      /** Δέχεται την εξαγωγή ΣΥΓ-Δ (index με kanavos / orofoi / xoroi)· null = καθαρισμός. */
      vale(idx) { index = idx && typeof idx === 'object' ? idx : null; zita(); return ypopsifies(index).length; },
      /** true / false· χωρίς όρισμα η κατάσταση. */
      anoixto(nai) { if (typeof nai === 'boolean') { anoixto = nai; zita(); } return anoixto; },
      /** Χώροι (IfcSpace) από τα φορτωμένα στοιχεία (Φ4): [{guid, onoma, thesi, orofos}]. */
      xoroi(lista) { xoroi = Array.isArray(lista) ? lista : []; zita(); return xoroi.length; },
    },
  };
}
