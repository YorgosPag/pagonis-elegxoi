// 3D-ΑΠΟΜ-01: απομόνωση της επιλογής σε ΜΙΚΡΟ αιωρούμενο παράθυρο 3D, ενώ το κύριο 3D μένει όπως είναι
// (Revit «Selection Box», ArchiCAD «3D από επιλογή», BIMcollab «isolate in viewport»).
//   · Δείχνει ΜΟΝΟ τα στοιχεία της λίστας [{orofos, id}]: όλη μια σκάλα (σύνολο → όλα τα μέρη, meri.js), ένα κούφωμα,
//     πολλούς τοίχους. Ταυτότητες IFC (GlobalId / `goneas`), ποτέ όνομα (Κ-099, όπως το epilogi.js).
//   · Η γεωμετρία ΔΕΝ ξανακατεβαίνει (πλάνο Spark): τα τρίγωνα των στοιχείων αντιγράφονται από τα ήδη φορτωμένα πλέγματα του
//     ορόφου (FL του πυρήνα, μόνο ανάγνωση) σε ΜΙΚΡΟ δικό τους πλέγμα, σε συντεταγμένες κόσμου. Έτσι το παράθυρο δεν
//     εξαρτάται από τον κύκλο ζωής των ορόφων (ξεφόρτωμα, χρώματα, κρυφά) και ο δεύτερος renderer ανεβάζει στην κάρτα
//     γραφικών μόνο ό,τι δείχνει. Όλα αποδεσμεύονται στο κλείσιμο (και το WebGL context).
//   · Δική του κάμερα (προοπτική), πλαισιωμένη στο κουτί της επιλογής από την κατεύθυνση που κοιτά το κύριο 3D·
//     περιστροφή / ζουμ προς τον δείκτη / μετακίνηση με OrbitControls (όπως το ploigisi.js). Σχεδίαση μόνο όταν κάτι αλλάζει.
//   · Καρφίτσωμα: καρφωμένο κρατά το σύνολο· ξεκάρφωτο ακολουθεί την επιλογή (άδεια επιλογή: μένει το τελευταίο).
//   · Μετακινείται από την κεφαλίδα, αλλάζει μέγεθος από τη γωνία, κλείνει με × και με Esc (εστίαση ή δείκτης στο παράθυρο).
// Όρος v3: τίποτα καθολικό· το document το δίνει η σελίδα (ή βγαίνει από τον canvas του viewer).
import * as THREE from 'three';
import { FONTO_KAMVA } from './fonto_kamva.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { kleidi, apoKleidi, gidLista } from './logiki.js';
import { synola, olaTou } from './meri.js';
import { MINIMA_XORIS_EPILOGI, MINIMA_XORIS_GEOMETRIAS } from './minima_3d.js';
import { ADIAFANEIA_TZAMIOU, XROMA_XORIS_YLIKO } from './stathera_ylikou.js';
import { aploPlegma } from './ylika.js';

export const FOV_APOMONOSIS = 38;
export const MEGETHOS_PROEPILOGIS = Object.freeze({ w: 360, h: 300 });
export const ELAXISTO = Object.freeze({ w: 220, h: 160 });
const ISO = Object.freeze([1, 0.8, 1]);           // από τον στόχο προς την κάμερα (y πάνω), όταν δεν δίνεται κατεύθυνση
const ORIO_AKMON = 400000;                        // τρίγωνα· πάνω από αυτό χωρίς ακμές (παλιός υπολογιστής)

// ---------------------------------------------------------------- καθαρή λογική (χωρίς DOM, χωρίς WebGL)

/**
 * Λίστα [{orofos, id}] → Map όροφος → ids (ταξινομημένα, μοναδικά). Πετά ό,τι δεν είναι ακέραιο id ≥ 0 ή δεν υπάρχει
 * στα στοιχεία του ορόφου (yparxei(orofos, id), προαιρετικό).
 */
export function omadopoiisi(lista, yparxei = () => true) {
  const m = new Map();
  for (const x of lista || []) {
    if (!x || x.orofos == null) continue;
    const orofos = String(x.orofos), id = Number(x.id);
    if (!Number.isInteger(id) || id < 0 || !yparxei(orofos, id)) continue;
    if (!m.has(orofos)) m.set(orofos, new Set());
    m.get(orofos).add(id);
  }
  return new Map([...m].map(([o, s]) => [o, [...s].sort((a, b) => a - b)]));
}

/** Το σύνολο ως σταθερή λίστα κλειδιών «όροφος#id» (για σύγκριση και για το καρφίτσωμα). */
export const kleidiaSynolou = lista => [...omadopoiisi(lista)].flatMap(([o, ids]) => ids.map(i => kleidi(o, i))).sort();

/** ΜΕΛ-ΕΠΙΛ-03: ίδια ξένα Object3D (ίδια αντικείμενα, ίδια σειρά); */
export const idiaXena = (a = [], b = []) => a.length === b.length && a.every((o, i) => o === b[i]);

/** Ίδιο σύνολο στοιχείων (ανεξάρτητα από σειρά και διπλότυπα); */

export function idioSynolo(a, b) {
  const x = kleidiaSynolou(a), y = kleidiaSynolou(b);
  return x.length === y.length && x.every((k, i) => k === y[i]);
}

/**
 * Κόμβος του δέντρου → στοιχεία του ορόφου: id (στοιχείο) ή κλειδί συνόλου (GlobalId του `goneas`, ΕΠΙΛ-02) → όλα τα
 * μέρη σε κάθε βάθος, μαζί με την κεφαλή. → [{orofos, id}].
 */
export function stoixeiaKomvou(feats, orofos, komvos) {
  orofos = String(orofos);
  if (typeof komvos === 'number') return Number.isInteger(komvos) && feats?.[komvos] ? [{ orofos, id: komvos }] : [];
  if (typeof komvos !== 'string' || !komvos) return [];
  return olaTou(synola(feats), komvos).map(id => ({ orofos, id }));
}

/**
 * GlobalId (ένα ή λίστα) → όλα τα στοιχεία με αυτό το `gid` ΚΑΙ, αν είναι κλειδί συνόλου, όλα τα μέρη του, σε όλους τους
 * ορόφους. orofoi = [{id, feats}] (οι φορτωμένοι). Για θέματα BCF (Components) και για το δέντρο.
 */
export function apoGid(orofoi, gids) {
  const theloume = new Set((Array.isArray(gids) ? gids : [gids]).filter(g => typeof g === 'string' && g));
  const ap = [];
  if (!theloume.size) return ap;
  for (const { id: orofos, feats } of orofoi || []) {
    if (!Array.isArray(feats)) continue;
    const s = synola(feats);
    feats.forEach((f, id) => { if (gidLista(f?.gid).some(g => theloume.has(g))) ap.push({ orofos: String(orofos), id }); });
    for (const g of theloume) if (s.has(g)) for (const id of olaTou(s, g)) ap.push({ orofos: String(orofos), id });
  }
  return [...omadopoiisi(ap)].flatMap(([o, ids]) => ids.map(id => ({ orofos: o, id })));
}

/**
 * Τα τρίγωνα ενός πλέγματος που ανήκουν στα στοιχεία `ids` (κατά το fid της ΠΡΩΤΗΣ κορυφής: ένα τρίγωνο = ένα στοιχείο).
 * fid = πίνακας ανά κορυφή · index = πίνακας δεικτών ή null (μη δεικτοδοτημένο). → Uint32Array δεικτών κορυφών (3 ανά τρίγωνο).
 */
export function trigonaStoixeion(fid, index, ids, plithosKoryfon = fid?.length ?? 0) {
  const thelo = ids instanceof Set ? ids : new Set(ids);
  const n = index ? index.length : plithosKoryfon - (plithosKoryfon % 3), ap = [];
  for (let t = 0; t < n; t += 3) {
    const a = index ? index[t] : t;
    if (thelo.has(Math.round(fid[a]))) ap.push(a, index ? index[t + 1] : t + 1, index ? index[t + 2] : t + 2);
  }
  return Uint32Array.from(ap);
}

/**
 * Συμπίεση: δείκτες σε ΜΕΓΑΛΟ πίνακα κορυφών → {pigi: οι κορυφές που χρειάζονται (με σειρά πρώτης εμφάνισης), index: νέοι
 * δείκτες στο μικρό πίνακα}. Κάθε κορυφή αντιγράφεται μία φορά.
 */
export function sympiesi(deiktes) {
  const nea = new Map(), pigi = [], index = new Uint32Array(deiktes.length);
  for (let i = 0; i < deiktes.length; i++) {
    let j = nea.get(deiktes[i]);
    if (j === undefined) { j = pigi.length; nea.set(deiktes[i], j); pigi.push(deiktes[i]); }
    index[i] = j;
  }
  return { pigi, index };
}

/**
 * Πλαισίωση προοπτικής κάμερας στο κουτί [x0, y0, z0, x1, y1, z1]: η σφαίρα γύρω του χωρά στο οπτικό πεδίο (κάθετο και
 * οριζόντιο), με περιθώριο. kateythynsi = από τον στόχο προς την κάμερα (δεν χρειάζεται μοναδιαία· 0 → ισομετρική).
 * → {stoxos, thesi, apostasi, aktina, near, far} (πίνακες [x, y, z]) ή null για άδειο / άκυρο κουτί.
 */
export function plaisiosi(kouti, { fov = FOV_APOMONOSIS, aspect = 1, kateythynsi = ISO, perithorio = 1.1 } = {}) {
  if (!Array.isArray(kouti) || kouti.length !== 6 || !kouti.every(Number.isFinite)) return null;
  const [x0, y0, z0, x1, y1, z1] = kouti;
  if (x1 < x0 || y1 < y0 || z1 < z0) return null;
  const stoxos = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  const aktina = Math.max(0.25, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2);
  const fv = (fov * Math.PI) / 360, fh = Math.atan(Math.tan(fv) * Math.max(aspect, 1e-3));
  const apostasi = (aktina / Math.sin(Math.min(fv, fh))) * perithorio;
  let [ux, uy, uz] = Array.isArray(kateythynsi) && kateythynsi.every(Number.isFinite) ? kateythynsi : ISO;
  let m = Math.hypot(ux, uy, uz);
  if (m < 1e-9) { [ux, uy, uz] = ISO; m = Math.hypot(ux, uy, uz); }
  const thesi = [stoxos[0] + (ux / m) * apostasi, stoxos[1] + (uy / m) * apostasi, stoxos[2] + (uz / m) * apostasi];
  return { stoxos, thesi, apostasi, aktina, near: Math.max(0.01, aktina * 0.005), far: apostasi + aktina * 50 };
}

/** Ένωση κουτιών [x0, y0, z0, x1, y1, z1] (τα άκυρα αγνοούνται) → κουτί ή null. */
export function enosiKoution(koutia) {
  let b = null;
  for (const k of koutia || []) {
    if (!Array.isArray(k) || k.length !== 6 || !k.every(Number.isFinite)) continue;
    b = b ? [Math.min(b[0], k[0]), Math.min(b[1], k[1]), Math.min(b[2], k[2]), Math.max(b[3], k[3]), Math.max(b[4], k[4]), Math.max(b[5], k[5])] : [...k];
  }
  return b;
}

/**
 * Καρφίτσωμα: τι δείχνει το παράθυρο όταν αλλάζει η επιλογή. Καρφωμένο → το ίδιο· ξεκάρφωτο → η νέα επιλογή, εκτός αν
 * είναι άδεια (μένει το τελευταίο, όπως το Revit) ή ίδια. → {synolo, allaxe}.
 */
export function epomenoSynolo({ karfitsomeno = false, trexon = [], epilogi = [] } = {}) {
  if (karfitsomeno || !epilogi?.length || idioSynolo(trexon, epilogi)) return { synolo: trexon, allaxe: false };
  return { synolo: epilogi.map(x => ({ orofos: String(x.orofos), id: Number(x.id) })), allaxe: true };
}

/**
 * Θέση και μέγεθος του παραθύρου μέσα στην οθόνη (W × H): μέγεθος ανάμεσα στο ελάχιστο και στην οθόνη, η κεφαλίδα
 * (kefalida px) πάντα ορατή και πιάσιμη. → {x, y, w, h} (ακέραια).
 */
export function periorismos({ x = 0, y = 0, w = MEGETHOS_PROEPILOGIS.w, h = MEGETHOS_PROEPILOGIS.h } = {}, { W = 1024, H = 768 } = {}, { elaxisto = ELAXISTO, kefalida = 28 } = {}) {
  const ww = Math.round(Math.min(Math.max(w, elaxisto.w), Math.max(elaxisto.w, W)));
  const hh = Math.round(Math.min(Math.max(h, elaxisto.h), Math.max(elaxisto.h, H)));
  const xx = Math.round(Math.min(Math.max(x, 0), Math.max(0, W - ww)));
  const yy = Math.round(Math.min(Math.max(y, 0), Math.max(0, H - kefalida)));
  return { x: xx, y: yy, w: ww, h: hh };
}

/** Αρχική θέση: πάνω δεξιά μέσα στο πλαίσιο `rect` (του κύριου 3D), με κενό. */
export function arxikiThesi(rect, megethos = MEGETHOS_PROEPILOGIS, keno = 12) {
  const r = rect || { left: 0, top: 0, width: 1024, height: 768 };
  return { x: Math.round(r.left + r.width - megethos.w - keno), y: Math.round(r.top + keno), w: megethos.w, h: megethos.h };
}

/** Τίτλος του παραθύρου. */
export const titlosApomonosis = n => (n === 1 ? 'Απομόνωση · 1 στοιχείο' : `Απομόνωση · ${n} στοιχεία`);

// ---------------------------------------------------------------- γεωμετρία (three.js, χωρίς DOM)

/**
 * Κομμάτι ενός φορτωμένου πλέγματος με ΜΟΝΟ τα στοιχεία `ids`, σε συντεταγμένες κόσμου (matrixWorld του πλέγματος).
 * Νέα, μικρή BufferGeometry (θέση, κάθετα, fid) ή null αν κανένα τρίγωνο. Το αρχικό πλέγμα δεν αλλάζει.
 */
export function kommatiPlegmatos(pigiPlegma, ids) {
  const plegma = aploPlegma(pigiPlegma), g = plegma.geometry, pos = g.getAttribute('position');
  const fa = g.getAttribute('fid') || g.getAttribute('_feature_id_0');
  if (!pos || !fa) return null;
  const fid = new Float32Array(fa.count);
  for (let i = 0; i < fa.count; i++) fid[i] = fa.getX(i);
  const deiktes = trigonaStoixeion(fid, g.index ? g.index.array : null, ids, pos.count);
  if (!deiktes.length) return null;
  const { pigi, index } = sympiesi(deiktes);
  plegma.updateWorldMatrix?.(true, false);
  const M = plegma.matrixWorld, N = new THREE.Matrix3().getNormalMatrix(M), v = new THREE.Vector3();
  const nor = g.getAttribute('normal');
  const P = new Float32Array(pigi.length * 3), Nn = nor ? new Float32Array(pigi.length * 3) : null, F = new Float32Array(pigi.length);
  pigi.forEach((k, i) => {
    v.fromBufferAttribute(pos, k).applyMatrix4(M); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
    if (Nn) { v.fromBufferAttribute(nor, k).applyMatrix3(N).normalize(); Nn[i * 3] = v.x; Nn[i * 3 + 1] = v.y; Nn[i * 3 + 2] = v.z; }
    F[i] = fid[k];
  });
  const k = new THREE.BufferGeometry();
  k.setAttribute('position', new THREE.BufferAttribute(P, 3));
  if (Nn) k.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); else k.computeVertexNormals();
  k.setAttribute('fid', new THREE.BufferAttribute(F, 1));
  k.setIndex(new THREE.BufferAttribute(index, 1));
  k.computeBoundingBox(); k.computeBoundingSphere();
  return k;
}

/**
 * Σκηνή απομόνωσης από τους φορτωμένους ορόφους. FL = Map όροφος → {meshes, feats} (του πυρήνα, μόνο ανάγνωση) ·
 * lista = [{orofos, id}] · xromata = {melani} (ακμές). → {scene, kouti, plithos, trigona, apothesi()}.
 * Κάθε πλέγμα κρατά το χρώμα του υλικού του στο κύριο 3D (επίπεδο ή υλικό) και τη διαφάνεια του γυαλιού.
 */
export function skiniApomonosis(FL, lista, { xromata = {}, akmes = true, xena = [] } = {}) {
  const scene = new THREE.Scene(), poroi = [];
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f96, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-40, 80, 60); scene.add(sun);
  const sun2 = new THREE.DirectionalLight(0xffffff, 0.5); sun2.position.set(50, 30, -40); scene.add(sun2);
  const kouti = new THREE.Box3(), meli = [];
  let plithos = 0, trigona = 0;
  const ana = omadopoiisi(lista, (o, id) => !!FL?.get?.(o)?.feats?.[id]);
  for (const [orofos, ids] of ana) {
    plithos += ids.length;
    const rec = FL.get(orofos), thelo = new Set(ids);
    for (const o of rec.meshes || []) {
      const exei = o.userData?.ids;
      if (Array.isArray(exei) && !exei.some(i => thelo.has(i))) continue;
      const geo = kommatiPlegmatos(o, thelo);
      if (!geo) continue;
      const tzami = !!o.userData?.tzami, xroma = o.userData?.vasiko?.color ?? o.material?.color;
      const mat = new THREE.MeshLambertMaterial({
        color: xroma ? xroma.clone() : new THREE.Color(XROMA_XORIS_YLIKO), flatShading: true, side: THREE.DoubleSide,
        transparent: tzami, opacity: tzami ? ADIAFANEIA_TZAMIOU : 1, depthWrite: !tzami, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      });
      const m = new THREE.Mesh(geo, mat);
      m.name = `apomonosi-${orofos}`;
      meli.push(m); poroi.push(geo, mat);
      kouti.union(geo.boundingBox);
      trigona += geo.index.count / 3;
    }
  }
  // ΜΕΛ-ΕΠΙΛ-03: ξένα στοιχεία (Object3D έξω από το IFC, π.χ. έπιπλο μελέτης): αντίγραφο της γεωμετρίας σε κόσμο, ένα ανά στοιχείο
  for (const x of xena || []) {
    let mesa = 0;
    x?.updateWorldMatrix?.(true, true);
    x?.traverse?.(o => {
      if (!o.isMesh || !o.geometry?.getAttribute?.('position')) return;
      const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      if (!geo.getAttribute('normal')) geo.computeVertexNormals();
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      const yliko = Array.isArray(o.material) ? o.material[0] : o.material, xroma = yliko?.color;
      const mat = new THREE.MeshLambertMaterial({ color: xroma ? xroma.clone() : new THREE.Color(XROMA_XORIS_YLIKO), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
      const m = new THREE.Mesh(geo, mat);
      m.name = 'apomonosi-xeno';
      meli.push(m); poroi.push(geo, mat);
      kouti.union(geo.boundingBox);
      trigona += (geo.index ? geo.index.count : geo.getAttribute('position').count) / 3;
      mesa++;
    });
    if (mesa) plithos++;
  }
  for (const m of meli) scene.add(m);
  if (akmes && trigona <= ORIO_AKMON) {
    const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(xromata.melani || '#141821'), transparent: true, opacity: 0.55 });
    poroi.push(mat);
    for (const m of meli) {
      if (m.material.transparent) continue;
      const e = new THREE.EdgesGeometry(m.geometry, 30);
      poroi.push(e);
      scene.add(new THREE.LineSegments(e, mat));
    }
  }
  return {
    scene, plithos, trigona,
    kouti: kouti.isEmpty() ? null : [...kouti.min.toArray(), ...kouti.max.toArray()],
    apothesi() { for (const p of poroi) p.dispose(); poroi.length = 0; scene.clear(); },
  };
}

// ---------------------------------------------------------------- το παράθυρο (DOM + δεύτερος renderer)

// ADR-0017 (εισιτήριο 659): χρώματα, γωνίες και γραμματοσειρά από το koino.css· η κεφαλίδα σκούρα (--sea/--on-sea) και στα
// δύο θέματα, το πατημένο κουμπί --pink με --on-accent (αντίθεση ≥ 4,5:1· το λευκό πάνω στο ροζ έβγαινε ~2,9:1).
const CSS = `
.v3-apom{position:fixed;z-index:40;display:flex;flex-direction:column;background:var(--paper);border:1px solid var(--line);border-radius:var(--r-md);
  box-shadow:0 8px 28px rgba(0,0,0,.22);overflow:hidden;font:var(--fw-regular) var(--fs-xs)/1.3 var(--font);color:var(--ink);outline:none}
.v3-apom:focus-visible{box-shadow:0 0 0 3px var(--focus),0 8px 28px rgba(0,0,0,.22)}
.v3-apom-kef{display:flex;align-items:center;gap:4px;padding:4px 6px;background:var(--sea);color:var(--on-sea);cursor:move;user-select:none;touch-action:none;min-height:20px}
.v3-apom-titlos{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v3-apom-kef button{border:0;background:transparent;color:inherit;font:inherit;padding:2px 6px;border-radius:var(--r-sm);cursor:pointer;line-height:1}
.v3-apom-kef button:hover,.v3-apom-kef button:focus-visible{background:var(--on-sea-veil2)}
.v3-apom-kef button[aria-pressed=true]{background:var(--pink);color:var(--on-accent)}
.v3-apom-soma{position:relative;flex:1;min-height:0}
.v3-apom-soma canvas{display:block;width:100%;height:100%;touch-action:none}
.v3-apom-keno{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:12px;text-align:center;color:var(--mute)}
.v3-apom-keno[hidden]{display:none}
.v3-apom-gonia{position:absolute;right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize;touch-action:none;
  background:linear-gradient(135deg,transparent 50%,var(--mute) 50%,var(--mute) 60%,transparent 60%,transparent 72%,var(--mute) 72%,var(--mute) 82%,transparent 82%)}
@media(pointer:coarse){.v3-apom-kef button{min-width:44px;min-height:44px}.v3-apom-gonia{width:28px;height:28px}}
`;

function valeStyl(egg) {
  if (egg.head?.querySelector?.('#v3-apom-styl')) return;
  const s = egg.createElement('style');
  s.id = 'v3-apom-styl'; s.textContent = CSS;
  egg.head?.append(s);
}

/**
 * Το παράθυρο απομόνωσης ενός viewer (ΕΝΑ ανά viewer: νέο άνοιγμα = άλλο σύνολο στο ίδιο παράθυρο).
 * v3 = ό,τι επιστρέφει το dimiourgia() · epiloges: {eggrafo (το document της σελίδας), gonios (στοιχείο όπου μπαίνει, προεπιλογή body),
 *   xromata: () => {fonto, melani}, karfitsomeno (false), onKleisimo, pixelRatioMax (1,5)}.
 * → {anoixe(lista?), kleise(), anoikto(), karfitsoma(nai?), synolo(), stoixeio}
 *   anoixe() χωρίς λίστα = η τρέχουσα επιλογή του viewer. Επιστρέφει πόσα στοιχεία δείχνει (0 = τίποτα να δείξει, και όταν κανένα δεν έχει τρίγωνα σε αυτή την προβολή).
 */
export function parathyroApomonosis(v3, epiloges = {}) {
  const eso = () => v3.eswteriko;
  const egg = epiloges.eggrafo || eso().renderer?.domElement?.ownerDocument;
  if (!egg?.createElement) throw new TypeError('parathyroApomonosis: χρειάζεται eggrafo (epiloges.eggrafo = το document της σελίδας)');
  const win = egg.defaultView || {};
  const PR_MAX = epiloges.pixelRatioMax ?? 1.5;
  let karfitsomeno = !!epiloges.karfitsomeno, synolo = [], panel = null, k = null, thesi = null, xenaTora = [];

  const xromata = () => {
    const x = typeof epiloges.xromata === 'function' ? epiloges.xromata() : epiloges.xromata || {};
    const fonto = x.fonto || (h => (h ? `#${h}` : FONTO_KAMVA))(eso().renderer?.getClearColor?.(new THREE.Color()).getHexString?.());
    return { fonto, melani: x.melani || '#141821' };
  };

  // κατεύθυνση του κύριου 3D (από τον στόχο προς την κάμερα): το παράθυρο ανοίγει με τον ίδιο προσανατολισμό
  const kateythynsi = () => {
    const c = eso().camera;
    if (!c?.quaternion) return ISO;
    const u = new THREE.Vector3(0, 0, 1).applyQuaternion(c.quaternion);
    return Math.abs(u.y) > 0.999 ? [u.x + 0.2, u.y, u.z + 0.2] : u.toArray();   // ακριβώς από πάνω: λίγη κλίση για το OrbitControls
  };

  function ftiaxe() {
    valeStyl(egg);
    const div = egg.createElement('div');
    div.className = 'v3-apom'; div.tabIndex = -1;
    div.setAttribute('role', 'dialog'); div.setAttribute('aria-label', 'Απομόνωση σε παράθυρο');
    div.innerHTML = '<div class="v3-apom-kef"><span class="v3-apom-titlos"></span>'
      + '<button type="button" class="v3-apom-karf" title="Καρφίτσωμα: κράτα αυτά τα στοιχεία όταν αλλάζει η επιλογή">📌</button>'
      + '<button type="button" class="v3-apom-estiasi" title="Πλαισίωση ξανά" aria-label="Πλαισίωση ξανά">⌂</button>'
      + '<button type="button" class="v3-apom-kleise" title="Κλείσιμο (Esc)" aria-label="Κλείσιμο">×</button></div>'
      + '<div class="v3-apom-soma"><canvas></canvas><div class="v3-apom-keno" hidden>Τίποτα για απομόνωση: επίλεξε στοιχεία στο 3D ή στο δέντρο.</div>'
      + '<div class="v3-apom-gonia" title="Μέγεθος" aria-hidden="true"></div></div>';
    (epiloges.gonios || egg.body).append(div);
    const $ = s => div.querySelector(s);
    const canvas = $('canvas'), ak = new AbortController(), { signal } = ak;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, PR_MAX));
    const camera = new THREE.PerspectiveCamera(FOV_APOMONOSIS, 1, 0.1, 2000);
    const controls = new OrbitControls(camera, canvas);
    controls.zoomToCursor = true; controls.screenSpacePanning = true;
    let raf = 0, skini = null;
    const sxediase = () => {
      if (raf) return;
      raf = win.requestAnimationFrame ? win.requestAnimationFrame(() => { raf = 0; if (skini) renderer.render(skini.scene, camera); }) : 0;
    };
    controls.addEventListener('change', sxediase);
    const megethos = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (w < 2 || h < 2) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      sxediase();
    };
    const ro = typeof win.ResizeObserver === 'function' ? new win.ResizeObserver(megethos) : null;
    ro?.observe(canvas);

    // --- θέση / μέγεθος (fixed, σε px της οθόνης)
    const valeThesi = t => {
      thesi = periorismos(t, { W: win.innerWidth || 1024, H: win.innerHeight || 768 });
      Object.assign(div.style, { left: `${thesi.x}px`, top: `${thesi.y}px`, width: `${thesi.w}px`, height: `${thesi.h}px` });
    };
    valeThesi(thesi || arxikiThesi(eso().renderer?.domElement?.getBoundingClientRect?.()));
    const syrsimo = (lavi, allagi) => lavi.addEventListener('pointerdown', e => {
      if (e.button > 0 || e.target.closest('button')) return;
      e.preventDefault();
      const arxi = { ...thesi, px: e.clientX, py: e.clientY };
      lavi.setPointerCapture?.(e.pointerId);
      const kinisi = m => valeThesi(allagi(arxi, m.clientX - arxi.px, m.clientY - arxi.py));
      const telos = () => { lavi.removeEventListener('pointermove', kinisi); lavi.removeEventListener('pointerup', telos); lavi.removeEventListener('pointercancel', telos); megethos(); };
      lavi.addEventListener('pointermove', kinisi, { signal });
      lavi.addEventListener('pointerup', telos, { signal });
      lavi.addEventListener('pointercancel', telos, { signal });
    }, { signal });
    syrsimo($('.v3-apom-kef'), (a, dx, dy) => ({ ...a, x: a.x + dx, y: a.y + dy }));
    syrsimo($('.v3-apom-gonia'), (a, dx, dy) => ({ ...a, w: a.w + dx, h: a.h + dy }));
    win.addEventListener?.('resize', () => valeThesi(thesi), { signal });

    // --- κουμπιά, Esc (μόνο με εστίαση ή δείκτη στο παράθυρο: αλλιώς το Esc μένει της σελίδας / του κύριου 3D)
    const karf = $('.v3-apom-karf');
    const deixeKarf = () => { karf.setAttribute('aria-pressed', String(karfitsomeno)); karf.setAttribute('aria-label', karfitsomeno ? 'Ξεκαρφίτσωμα' : 'Καρφίτσωμα'); };
    deixeKarf();
    karf.addEventListener('click', () => orisaKarf(!karfitsomeno), { signal });
    $('.v3-apom-estiasi').addEventListener('click', () => plaisio(), { signal });
    $('.v3-apom-kleise').addEventListener('click', () => kleise(), { signal });
    let pano = false;
    div.addEventListener('pointerenter', () => { pano = true; }, { signal });
    div.addEventListener('pointerleave', () => { pano = false; }, { signal });
    egg.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || e.defaultPrevented || !(pano || div.contains(egg.activeElement))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      kleise();
    }, { signal, capture: true });

    // --- ακολουθεί την επιλογή όσο είναι ξεκάρφωτο
    const akolouthise = () => {
      const n = epomenoSynolo({ karfitsomeno, trexon: synolo, epilogi: v3.epilogi?.epilegmena?.() || [] });
      const xn = v3.epilogi?.xena?.() || [];
      if (n.allaxe) xtise(n.synolo, xn);
      else if (!karfitsomeno && xn.length && !idiaXena(xn, xenaTora)) xtise([], xn);   // μία επιλογή: ξένο ⇒ κανένα IFC
    };
    const off = v3.on?.('epilogi', () => akolouthise());
    const offXeno = v3.on?.('xeno', () => akolouthise());

    function plaisio() {
      if (!skini?.kouti) return;
      const p = plaisiosi(skini.kouti, { aspect: camera.aspect, kateythynsi: kateythynsi() });
      camera.position.fromArray(p.thesi); camera.near = p.near; camera.far = p.far; camera.updateProjectionMatrix();
      controls.maxDistance = p.far * 0.5;
      controls.target.fromArray(p.stoxos); controls.update();
      sxediase();
    }
    function xtise(lista, xena = []) {
      skini?.apothesi();
      synolo = lista; xenaTora = [...xena];
      skini = skiniApomonosis(eso().FL, lista, { xromata: xromata(), xena });
      renderer.setClearColor(new THREE.Color(xromata().fonto), 1);
      $('.v3-apom-titlos').textContent = titlosApomonosis(skini.plithos);
      $('.v3-apom-keno').hidden = !!skini.kouti;
      megethos(); plaisio(); sxediase();
      return skini.kouti ? skini.plithos : 0;   // στοιχεία χωρίς τρίγωνα σε αυτή την προβολή = τίποτα να δείξει
    }

    return {
      div, xtise, megethos, deixeKarf, akolouthise,
      katastrofi() {
        ak.abort(); ro?.disconnect(); off?.(); offXeno?.();
        if (raf) win.cancelAnimationFrame?.(raf);
        controls.dispose(); skini?.apothesi(); skini = null;
        renderer.dispose(); renderer.forceContextLoss?.();
        div.remove();
      },
    };
  }

  function orisaKarf(nai) {
    karfitsomeno = !!nai;
    k?.deixeKarf();
    if (k && !karfitsomeno) k.akolouthise();
    return karfitsomeno;
  }
  function anoixe(lista, xena = []) {
    const l = Array.isArray(lista) ? lista : v3.epilogi?.epilegmena?.() || [];
    if (!k) { k = ftiaxe(); panel = k.div; }
    const n = k.xtise(l.map(x => ({ orofos: String(x.orofos), id: Number(x.id) })), Array.isArray(xena) ? xena.filter(Boolean) : []);
    panel.focus?.({ preventScroll: true });
    return n;
  }
  function kleise() {
    if (!k) return false;
    k.katastrofi(); k = null; panel = null; synolo = []; xenaTora = [];
    epiloges.onKleisimo?.();
    return true;
  }
  return {
    anoixe, kleise,
    anoikto: () => !!k,
    /** Καρφίτσωμα: χωρίς όρισμα η κατάσταση· με όρισμα την αλλάζει (ξεκάρφωμα = ακολουθεί αμέσως την επιλογή). */
    karfitsoma: nai => (nai === undefined ? karfitsomeno : orisaKarf(nai)),
    /** Τα στοιχεία που δείχνει τώρα [{orofos, id}]. */
    synolo: () => synolo.map(x => ({ ...x })),
    get stoixeio() { return panel; },
  };
}

/**
 * ΜΗΝ-ΑΠΟΜ-01: η εντολή «Απομόνωση» του viewer. lista = η ΤΡΕΧΟΥΣΑ επιλογή [{orofos, id}] (ό,τι κι αν την έκανε:
 * 3D, δέντρο, πάνελ ιδιοτήτων, πίνακας, θέμα, όλα περνούν από το epilogi.js) · parathyro() = το παράθυρο του viewer (ένα) ·
 * minima = το μήνυμα του 3D (minima_3d.js). Χωρίς επιλογή: μήνυμα που σβήνει μόνο του, το παράθυρο δεν ανοίγει.
 * → πόσα στοιχεία δείχνει (0 = τίποτα).
 */
export function apomonoseEpilogis(lista, { parathyro, minima = null, xena = [], xorisEpilogi = MINIMA_XORIS_EPILOGI, xorisGeometria = MINIMA_XORIS_GEOMETRIAS } = {}) {
  const l = (Array.isArray(lista) ? lista : []).filter(x => x && x.orofos != null && Number.isInteger(Number(x.id)));
  const xn = (Array.isArray(xena) ? xena : []).filter(Boolean);   // ΜΕΛ-ΕΠΙΛ-03: ξένα Object3D (έπιπλο μελέτης)
  if (!l.length && !xn.length) { minima?.deixe?.(xorisEpilogi); return 0; }
  minima?.krypse?.();
  const n = parathyro().anoixe(l, xn);
  if (!n) { parathyro().kleise(); minima?.deixe?.(xorisGeometria); }
  return n;
}

/** Βοηθός για το δέντρο / τα θέματα: κλειδιά «όροφος#id» → [{orofos, id}]. */
export const apoKleidia = kleidia => (kleidia || []).map(apoKleidi).filter(x => x.orofos != null && Number.isInteger(x.id));
