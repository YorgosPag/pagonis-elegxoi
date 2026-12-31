// ΕΠΙΚ-ΜΕΛ-02: επικαλύψεις στο 3D της μελέτης — καθαρή λογική και λεπτή σύνδεση με three.js / DOM (στο τέλος).
//
// 1. Ετικέτες χωρίς επικάλυψη (label collision avoidance, όπως Mapbox GL «symbol placement» και Revit «tag leader»):
//    άπληστη τοποθέτηση κατά σημασία· κάθε ετικέτα δοκιμάζει λίγες θέσεις γύρω από την άγκυρα· αν καμία δεν είναι ελεύθερη,
//    κρύβεται (η λιγότερο σημαντική χάνει, ποτέ η πιο σημαντική).
// 2. Μοναδικά στοιχεία κάτω από τον κέρσορα: το ίδιο GlobalId (π.χ. ένα στοιχείο σε δύο ορόφους της προβολής) μετρά μία φορά.
// 3. Η γραμμή επιλογής του 3D (grammi_epilogis.js) κατεβαίνει κάτω από την ένδειξη έκδοσης, ώστε να μην την κρύβει.
// Ο έλεγχος σύγκρουσης 3D (AABB) ΔΕΝ είναι εδώ: ζει ήδη στο sygkrouseis_meletis.js (μία υλοποίηση).

import { AKRI_PX, DEXIA_PX, DEXIA_VAR, KATO_KYVOU_PX, mediaStenou, PANO_VAR } from './fylla_kinitou.js';

/** Επικαλύπτονται δύο ορθογώνια {x, y, w, h} (οθόνη, px) με περιθώριο `keno`; Τα ακουμπισμένα δεν επικαλύπτονται. */
export function epikalyptontai(a, b, keno = 0) {
  return a.x < b.x + b.w + keno && b.x < a.x + a.w + keno && a.y < b.y + b.h + keno && b.y < a.y + a.h + keno;
}

/** Θέσεις που δοκιμάζει μια ετικέτα γύρω από την άγκυρά της, με τη σειρά (κέντρο, πάνω, κάτω, δεξιά, αριστερά). */
export const THESEIS = Object.freeze([
  Object.freeze({ dx: 0, dy: 0 }), Object.freeze({ dx: 0, dy: -1 }), Object.freeze({ dx: 0, dy: 1 }),
  Object.freeze({ dx: 1, dy: 0 }), Object.freeze({ dx: -1, dy: 0 }),
]);

/**
 * Τοποθέτηση ετικετών χωρίς επικάλυψη.
 * etiketes: [{ id, x, y, w, h, simasia? }] — x, y = κέντρο της ετικέτας στην οθόνη (px)· simasia: μεγαλύτερο = πιο σημαντική
 * (π.χ. το μήκος της διάστασης: η μεγάλη διάσταση κερδίζει τη μικρή, όπως στο Revit).
 * → Map id → { x, y, orati } με το κέντρο της θέσης που κρατήθηκε (ή της αρχικής, αν κρύφτηκε).
 * Ντετερμινιστικό: ίδια είσοδος ⇒ ίδιο αποτέλεσμα (ισοπαλία στη σημασία ⇒ σειρά εισόδου).
 */
export function topothetisiEtiketon(etiketes, { keno = 2, theseis = THESEIS, oria = null } = {}) {
  const seira = etiketes.map((e, i) => [e, i]).sort(([a, i], [b, j]) => (b.simasia ?? 0) - (a.simasia ?? 0) || i - j);
  const topothetimenes = [], apot = new Map();
  for (const [e] of seira) {
    let kratithike = null;
    for (const t of theseis) {
      const x = e.x + t.dx * (e.w + keno), y = e.y + t.dy * (e.h + keno);
      const r = { x: x - e.w / 2, y: y - e.h / 2, w: e.w, h: e.h };
      if (oria && (r.x < oria.x || r.y < oria.y || r.x + r.w > oria.x + oria.w || r.y + r.h > oria.y + oria.h)) continue;
      if (topothetimenes.some(p => epikalyptontai(r, p, keno))) continue;
      kratithike = { x, y, r }; break;
    }
    if (kratithike) { topothetimenes.push(kratithike.r); apot.set(e.id, { x: kratithike.x, y: kratithike.y, orati: true }); }
    else apot.set(e.id, { x: e.x, y: e.y, orati: false });
  }
  return apot;
}

// ─── Hover: μοναδικά στοιχεία ─────────────────────────────────────────────────────────────────────────────────────────────

/** Κλειδί ταυτότητας στοιχείου: GlobalId πρώτα (ίδιο στοιχείο από δύο πηγές / ορόφους), αλλιώς id. */
export const kleidi = f => (gidTou(f) ?? f?.GlobalId ?? f?.globalId ?? f?.id ?? null);

/**
 * Τα χτυπήματα του raycast χωρίς διπλά: κρατά το πρώτο (πλησιέστερο) για κάθε κλειδί. `stoixeio(h)` δίνει το στοιχείο του
 * χτυπήματος. → { monadika, diplotypa: Map κλειδί → πόσες φορές βρέθηκε (>1) } — το δεύτερο είναι η διάγνωση των αντιγράφων.
 */
export function monadikaXtypimata(xtypimata, stoixeio = h => h) {
  const eidame = new Map(), monadika = [];
  for (const h of xtypimata) {
    const k = kleidi(stoixeio(h));
    if (k == null) { monadika.push(h); continue; }
    if (!eidame.has(k)) monadika.push(h);
    eidame.set(k, (eidame.get(k) || 0) + 1);
  }
  return { monadika, diplotypa: new Map([...eidame].filter(([, n]) => n > 1)) };
}

/** Κλειδί GlobalId για το hover: το πρώτο GlobalId (string ή λίστα), αλλιώς null (τότε μετρά το κλειδί του χτυπήματος). */
export function gidTou(f) {
  const g = f?.gid;
  if (typeof g === 'string') return g || null;
  return Array.isArray(g) ? (g.find(x => typeof x === 'string' && x) ?? null) : null;
}

// ─── Σύνδεση με three.js (μόνο στη σελίδα) ─────────────────────────────────────────────────────────────────────────────────

/** Ετικέτες ύψους της μελέτης (sprites με userData.l === 'ypsi3d', stroseis_meletis.js / meleti.html hlab). */
export const STROSI_ETIKETON = 'ypsi3d';
const oratoOlo = o => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };

/**
 * Αποφυγή επικάλυψης για τα sprites-ετικέτες κάτω από τη `riza`, στην τρέχουσα κάμερα. Δεν αγγίζει το `visible` (το ορίζουν
 * οι στρώσεις)· όσες χάνουν παίρνουν `material.opacity = 0`. Σημασία = εγγύτητα στην κάμερα (η κοντινή κερδίζει).
 * krymmeno(sprite): ετικέτα που δεν πρέπει να σχεδιαστεί (κρυμμένο σημείο, etiketes_ypsous.js)· δεν πιάνει θέση.
 * Η ετικέτα ενός μόνο σημείου (userData.monadiki: πέρασμα, επιλογή) προηγείται από όλες.
 * → { synolo, krymmenes }.
 */
export function apofygiEtiketon3d({ THREE, camera, riza, platos, ypsos, strosi = STROSI_ETIKETON, krymmeno = null }) {
  if (!THREE || !camera || !riza || !(platos > 0) || !(ypsos > 0)) return { synolo: 0, krymmenes: 0 };
  const sprites = [];
  riza.traverse(o => { if (o.isSprite && (o.userData?.l === strosi || o.userData?.monadiki)) sprites.push(o); });
  const p = new THREE.Vector3(), q = new THREE.Vector3(), pano = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const kam = camera.getWorldPosition(new THREE.Vector3());
  const et = [], krypse = o => { const m = o.material; if (m) { m.transparent = true; m.opacity = 0; } krymmenes++; };
  let krymmenes = 0, synolo = 0;
  sprites.forEach((o, i) => {
    if (o.material) o.material.opacity = 1;
    if (!oratoOlo(o)) return;
    o.getWorldPosition(p);
    const s = o.getWorldScale(new THREE.Vector3());
    q.copy(p).addScaledVector(pano, s.y);
    const a = p.clone().project(camera), b = q.project(camera);
    if (a.z < -1 || a.z > 1) return;   // πίσω από την κάμερα / έξω από το βάθος
    synolo++;
    if (krymmeno?.(o)) { krypse(o); return; }
    const h = Math.abs(b.y - a.y) * ypsos / 2;
    et.push({ id: i, x: (a.x + 1) * platos / 2, y: (1 - a.y) * ypsos / 2 - h * (0.5 - (o.center?.y ?? 0.5)), w: h * (s.x / (s.y || 1)), h, simasia: o.userData.monadiki ? 1 : -p.distanceTo(kam) });
  });
  const apot = topothetisiEtiketon(et, { theseis: [THESEIS[0]] });   // τα sprites μένουν στη θέση τους: κρύβεται όποια χάνει
  for (const e of et) if (!apot.get(e.id).orati) krypse(sprites[e.id]);
  return { synolo, krymmenes };
}

/** Η γραμμή επιλογής (.v3-grammi-epilogis) κάτω από την ένδειξη `pano` (ή από όλα, αν είναι πίνακας), με κενό 8 px. */
export function apofygiGrammis(goneas, pano, { keno = 8, elaxisto = 48 } = {}) {
  const g = goneas?.querySelector?.('.v3-grammi-epilogis');
  if (!g) return null;
  const kato = [pano].flat().map(x => (x && !x.hidden && x.offsetHeight ? (x.offsetTop || 0) + x.offsetHeight + keno : 0));
  const top = Math.max(elaxisto, ...kato);
  g.style.top = `${top}px`;
  return top;
}

/**
 * Πού μπαίνει ένα μήνυμα πάνω αριστερά όταν δεξιά του υπάρχουν κουμπιά που αρχίζουν στο `koumpia` px και τελειώνουν στο `kato` px:
 * δίπλα τους αν του μένει πλάτος `elaxistoPlatos`, αλλιώς κάτω τους. → { dipla, top, platos } (platos null = χωρίς δικό του όριο).
 */
export function thesiMinimatos({ koumpia, kato, aristera = 12, pano = 12, keno = 8, elaxistoPlatos = 220 } = {}) {
  const platos = Math.floor(koumpia - keno - aristera);
  return platos >= elaxistoPlatos ? { dipla: true, top: pano, platos } : { dipla: false, top: kato + keno, platos: null };
}

/**
 * Κρατά το `minima` έξω από τις ομάδες κουμπιών `omades` (στοίχιση δεξιά) και τη γραμμή επιλογής κάτω και από τα δύο, σε κάθε
 * πλάτος του 3D. dexia = ό,τι μένει ελεύθερο δεξιά (ο κύβος) όταν το μήνυμα πάει κάτω. → συνάρτηση που σταματά.
 */
export function minimaExoApoKoumpia(goneas, minima, omades, { dexia = 0, ...epiloges } = {}) {
  const win = goneas?.ownerDocument?.defaultView, omada = [...(omades?.children ?? [])];
  if (!omades?.getBoundingClientRect || !omada.length) { apofygiGrammis(goneas, minima); return () => {}; }
  // κινητό: ομάδα που αρχίζει κάτω από τον κύβο (επίπεδα μεζονέτας) πιάνει και το πλάτος δεξιά: μία σειρά αντί για τρεις
  const aplose = () => {
    const steno = !!win?.matchMedia?.(mediaStenou()).matches;
    for (const x of omades.children) {
      const extra = steno && x.offsetTop + omades.offsetTop >= KATO_KYVOU_PX ? DEXIA_PX - AKRI_PX : 0;
      Object.assign(x.style, { marginRight: extra ? `-${extra}px` : '', maxWidth: `calc(100% + ${extra}px)` });
    }
  };
  const efarmose = () => {
    aplose();
    const arxi = goneas.getBoundingClientRect().left;
    const th = thesiMinimatos({ koumpia: Math.min(...omada.map(x => x.getBoundingClientRect().left)) - arxi, kato: omades.offsetTop + omades.offsetHeight, ...epiloges });
    Object.assign(minima.style, { boxSizing: 'border-box', top: `${th.top}px`, maxWidth: th.dipla ? `${th.platos}px` : `calc(100% - ${dexia}px)` });
    // κινητό: πάντα κάτω από τα κουμπιά· αν εκεί έχει τελειώσει και ο κύβος, σε όλο το πλάτος (λιγότερες γραμμές)
    const pano = thesiMinimatos({ kato: omades.offsetTop + omades.offsetHeight, ...epiloges, koumpia: 0 }).top;
    minima.style.setProperty(PANO_VAR, `${pano}px`);
    minima.style.setProperty(DEXIA_VAR, `${pano >= KATO_KYVOU_PX ? AKRI_PX : DEXIA_PX}px`);
    apofygiGrammis(goneas, [minima, omades]);
  };
  efarmose();
  const ro = win?.ResizeObserver ? new win.ResizeObserver(efarmose) : null;
  for (const x of [goneas, omades, minima]) ro?.observe(x);
  return () => ro?.disconnect();
}
