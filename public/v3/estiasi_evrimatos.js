// ΣΥΓΚΡ-01 (#557): κλικ σε εύρημα της λίστας «Έλεγχος επίπλωσης» → το 3D δείχνει ΑΜΕΣΩΣ πού είναι, όπως το «Zoom to
// clash» του Navisworks Clash Detective, η εστίαση των ευρημάτων του Solibri / BIMcollab Zoom και το viewpoint του BCF 3.0
// (Components/Selection + Coloring + κάμερα):
//   1. κάμερα στο σημείο (zoom-to-fit στο κουτί των στοιχείων)·
//   2. τα εμπλεκόμενα στοιχεία με διαφορετικό χρώμα το καθένα (Α κόκκινο, Β μπλε: paleta_sovarotitas.js)·
//   3. δείκτης (καρφίτσα) στο σημείο της σύγκρουσης = κέντρο της τομής των κουτιών τους (αλλιώς κέντρο του συνόλου).
// Ξανά κλικ στο ίδιο εύρημα ή Esc καθαρίζει. Η λίστα χρωματίζεται ανά σοβαρότητα από την ΚΟΙΝΗ παλέτα.
// Εύρημα = { k: 'ΣΥΓΚΡΟΥΣΗ' | 'ΠΡΟΣΟΧΗ' | 'ΘΕΜΑ', t, refs: [{ n, polys: [[[x, y], …], …], y0, y1 }] } σε εκ. της μελέτης
// (y σελίδας, z = −y στο 3D), όπως τα φτιάχνει η σελίδα μελέτης (FND). Το THREE εγχέεται (ένα three ανά σκηνή, #466).
import { XROMATA_SYGKROUSIS, xromaEidous, xromaStoixeiou } from './paleta_sovarotitas.js';
import { seV3 } from './stroseis_meletis.js';

/** Ύψος (εκ.) όταν το στοιχείο δεν δηλώνει: όπως η σελίδα (y1 = 100). */
export const YPSOS_PROEPILOGI = 100;
/** Απόσταση κάμερας = POLLAPLASIO × μέγεθος κουτιού + PERITHORIO_M (μ.), όπως το fly3 της σελίδας (sz × 1.9 + 170 εκ.). */
export const POLLAPLASIO = 1.9;
export const PERITHORIO_M = 1.7;
/** Ελάχιστο μέγεθος κουτιού (εκ.) για την εστίαση: ένα μικρό εύρημα δεν φέρνει την κάμερα μέσα στο στοιχείο. */
export const ELAXISTO_EK = 60;
/** Ελάχιστη ανύψωση της ματιάς (y της μοναδιαίας κατεύθυνσης πριν την κανονικοποίηση): βλέπουμε από πάνω-πλάγια. */
export const ANYPSOSI = 0.75;
/** Ύψος της καρφίτσας πάνω από το σημείο (εκ.) και ακτίνες σφαιρών (εκ.). */
export const DEIKTIS = Object.freeze({ ypsos: 90, aktinaSimeiou: 6, aktinaKefalis: 11 });
/** Διαφάνεια της επισήμανσης των στοιχείων. */
export const ADIAFANEIA = 0.45;

const arithmos = (v, d) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : d);

/** Κουτί ενός στοιχείου: [x0, y0, x1, y1, h0, h1] σε εκ., ή null χωρίς πολύγωνα. */
export function koutiStoixeiou(r) {
  const P = (r?.polys ?? []).flat().filter(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]));
  if (!P.length) return null;
  const xs = P.map(q => q[0]), ys = P.map(q => q[1]);
  const h0 = arithmos(r.y0, 0), h1 = arithmos(r.y1, YPSOS_PROEPILOGI);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), Math.min(h0, h1), Math.max(h0, h1)];
}

const enosi = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3]), Math.min(a[4], b[4]), Math.max(a[5], b[5])];
const kentro = k => [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2, (k[4] + k[5]) / 2];

/**
 * Το σημείο ενός ευρήματος και το κουτί της εστίασης.
 * Δύο ή περισσότερα στοιχεία: σημείο = κέντρο της τομής των κουτιών των δύο πρώτων (σύγκρουση)· αν δεν τέμνονται
 * (π.χ. «προσοχή» για ελάχιστη απόσταση), το κέντρο του κενού ανάμεσά τους. Ένα στοιχείο: το κέντρο του.
 * @returns {{simeio: [x, y, h], kouti: [x0, y0, x1, y1, h0, h1], temnontai: boolean} | null}
 */
export function simeioEvrimatos(refs) {
  const K = (refs ?? []).map(koutiStoixeiou).filter(Boolean);
  if (!K.length) return null;
  const kouti = K.reduce(enosi);
  if (K.length === 1) return { simeio: kentro(K[0]), kouti, temnontai: false };
  const [a, b] = K;
  const t = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3]), Math.max(a[4], b[4]), Math.min(a[5], b[5])];
  const temnontai = t[0] <= t[2] && t[1] <= t[3] && t[4] <= t[5];
  // χωρίς τομή: ανά άξονα το μέσο του κενού (ή της επικάλυψης, όπου υπάρχει)
  const mesi = (lo, hi) => (lo + hi) / 2;
  return { simeio: [mesi(t[0], t[2]), mesi(t[1], t[3]), mesi(t[4], t[5])], kouti, temnontai };
}

/**
 * Θέση και στόχος της κάμερας (μ., σύστημα του v3) για εστίαση στο κουτί (εκ. της μελέτης) μέσω του πλαισίου.
 * Η κατεύθυνση κρατά την τωρινή ματιά (katastasi του v3.kamera) με ελάχιστη ανύψωση· χωρίς αυτήν, ισομετρική από ΝΔ.
 */
export function kameraEstiasis({ kouti, plaisio, katastasi = null } = {}) {
  if (!kouti || !plaisio) return null;
  const k = arithmos(plaisio.k, 100);
  const c = kentro(kouti);
  const stoxos = seV3(plaisio, c[0], c[1], c[2]);
  let d = [-1, 1, 1];
  if (katastasi?.thesi && katastasi?.stoxos) {
    const u = katastasi.thesi.map((v, i) => v - katastasi.stoxos[i]);
    if (Math.hypot(...u) > 1e-9) d = u;
  }
  let m = Math.hypot(...d);
  d = d.map(v => v / m);
  d[1] = Math.max(d[1], ANYPSOSI);
  m = Math.hypot(...d);
  d = d.map(v => v / m);
  const sz = Math.max(kouti[2] - kouti[0], kouti[3] - kouti[1], kouti[5] - kouti[4], ELAXISTO_EK) / k;
  const apostasi = sz * POLLAPLASIO + PERITHORIO_M;
  return { thesi: stoxos.map((v, i) => v + d[i] * apostasi), stoxos, provoli: 'prooptiki' };
}

/**
 * Χρωματίζει τα κουμπιά της λίστας ανά σοβαρότητα (κοινή παλέτα): γραμμή αριστερά + χρώμα κειμένου, data-sovarotita,
 * και η σοβαρότητα στην προσβάσιμη περιγραφή (όχι μόνο χρώμα: WCAG 1.4.1). eidos(koumpi, j) → 'ΣΥΓΚΡΟΥΣΗ' | 'ΠΡΟΣΟΧΗ' | 'ΘΕΜΑ'.
 * → πόσα χρωματίστηκαν.
 */
export function xromatiseLista(koumpia, eidos) {
  let n = 0;
  [...(koumpia ?? [])].forEach((b, j) => {
    const x = xromaEidous(typeof eidos === 'function' ? eidos(b, j) : eidos?.[j]);
    if (!x || !b?.style) return;
    b.dataset.sovarotita = x.sovarotita;
    b.dataset.typos = x.typos;
    b.style.color = x.css;
    b.style.boxShadow = `inset 4px 0 0 ${x.css}`;
    b.style.paddingLeft = '10px';
    b.setAttribute?.('aria-description', `${x.typos} · ${x.sovarotita}`);
    n++;
  });
  return n;
}

/**
 * Εναλλαγή ενεργού ευρήματος: patise(j) δείχνει το j· ξανά patise(j) (ή katharise()) καθαρίζει.
 * deixe(j) / katharise() τα δίνει η σελίδα (3D, κάτοψη, aria-pressed).
 */
export function elegktisEvrimaton({ deixe, katharise } = {}) {
  let energo = null;
  const sbise = () => { if (energo === null) return false; energo = null; katharise?.(); return true; };
  return {
    patise(j) {
      if (j === energo) { sbise(); return null; }
      energo = j; deixe?.(j); return j;
    },
    katharise: sbise,
    get energo() { return energo; },
  };
}

const PEDIA = /^(INPUT|TEXTAREA|SELECT)$/;
/**
 * Esc καθαρίζει την επισήμανση, μόνο όταν υπάρχει ενεργό εύρημα και το πλήκτρο δεν το πήρε ήδη κάτι άλλο (φόρμα, μενού).
 * → συνάρτηση αποσύνδεσης.
 */
export function deseEsc(doc, elegktis) {
  if (!doc?.addEventListener || !elegktis) return () => {};
  const f = e => {
    if (e.key !== 'Escape' || e.defaultPrevented || elegktis.energo === null) return;
    const t = e.target;
    if (t && (PEDIA.test(t.tagName ?? '') || t.isContentEditable)) return;
    elegktis.katharise();
  };
  doc.addEventListener('keydown', f);
  return () => doc.removeEventListener('keydown', f);
}

const xorisAktina = o => { o.raycast = () => {}; return o; };   // η επισήμανση δεν «κλέβει» το κλικ των στρώσεων

/**
 * Επισήμανση ευρήματος στο 3D του v3, μέσα στην ομάδα των στρώσεων της μελέτης (εκ., z = −y).
 * @param {{THREE, v3: {kamera?, sxediase?}, plaisio: {x0, y0, k, stathmi}, omada: object}} r
 * @returns {{deixe(f): boolean, katharise(): void, readonly omada: object | null}}
 */
export function estiasiEvrimatos3d({ THREE, v3, plaisio, omada } = {}) {
  let tora = null;
  const poroi = [];
  function katharise() {
    if (!tora) return;
    tora.parent?.remove(tora);
    for (const p of poroi.splice(0)) p.dispose?.();
    tora = null;
    v3?.sxediase?.();
  }
  const yliko = (Klasi, o) => { const m = new Klasi({ transparent: true, depthTest: false, depthWrite: false, ...o }); poroi.push(m); return m; };
  const geo = g => { poroi.push(g); return g; };
  function stoixeio(r, xroma) {
    const k = koutiStoixeiou(r); if (!k) return;
    const ypsos = Math.max(k[5] - k[4], 2);
    const mesh = yliko(THREE.MeshBasicMaterial, { color: xroma, opacity: ADIAFANEIA });
    const akmi = yliko(THREE.LineBasicMaterial, { color: xroma });
    for (const p of r.polys ?? []) {
      if (!Array.isArray(p) || p.length < 3) continue;
      const sh = new THREE.Shape();
      p.forEach((q, j) => (j ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])));
      const g = geo(new THREE.ExtrudeGeometry(sh, { depth: ypsos, bevelEnabled: false }));
      for (const o of [new THREE.Mesh(g, mesh), new THREE.LineSegments(geo(new THREE.EdgesGeometry(g)), akmi)]) {
        o.rotation.x = -Math.PI / 2; o.position.y = k[4]; o.renderOrder = o.isMesh ? 40 : 41;
        tora.add(xorisAktina(o));
      }
    }
  }
  function deiktis(s) {
    const [x, y, h] = s;
    const pin = new THREE.Group(); pin.name = 'v3-deiktis-evrimatos';
    const kitrino = yliko(THREE.MeshBasicMaterial, { color: XROMATA_SYGKROUSIS.deiktis });
    const mavro = yliko(THREE.LineBasicMaterial, { color: XROMATA_SYGKROUSIS.perigramma });
    const simeio = new THREE.Mesh(geo(new THREE.SphereGeometry(DEIKTIS.aktinaSimeiou, 16, 12)), kitrino);
    const kefali = new THREE.Mesh(geo(new THREE.SphereGeometry(DEIKTIS.aktinaKefalis, 16, 12)), kitrino);
    kefali.position.y = DEIKTIS.ypsos;
    const gr = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, DEIKTIS.ypsos, 0)]);
    const stelexos = new THREE.Line(geo(gr), mavro);
    for (const o of [simeio, kefali, stelexos]) { o.renderOrder = 50; pin.add(xorisAktina(o)); }
    pin.position.set(x, h, -y);
    tora.add(pin);
  }
  return {
    /** Δείχνει το εύρημα f (καθαρίζει το προηγούμενο). false αν δεν έχει γεωμετρία ή λείπει το 3D. */
    deixe(f) {
      katharise();
      const s = simeioEvrimatos(f?.refs);
      if (!s || !THREE || !omada) return false;
      tora = new THREE.Group(); tora.name = 'v3-estiasi-evrimatos';
      const refs = (f.refs ?? []).filter(r => koutiStoixeiou(r));
      // δύο ή περισσότερα: Α / Β με διαφορετικό χρώμα· ένα μόνο: το χρώμα της σοβαρότητας του ευρήματος
      const mono = xromaEidous(f.k)?.gemisma ?? XROMATA_SYGKROUSIS.a;
      refs.forEach((r, i) => stoixeio(r, refs.length > 1 ? xromaStoixeiou(i) : mono));
      deiktis(s.simeio);
      omada.add(tora);
      const k = kameraEstiasis({ kouti: s.kouti, plaisio, katastasi: v3?.kamera?.katastasi?.() ?? null });
      if (k && v3?.kamera?.orise) v3.kamera.orise(k);
      v3?.sxediase?.();
      return true;
    },
    katharise,
    get omada() { return tora; },
  };
}
