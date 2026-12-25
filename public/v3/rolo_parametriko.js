// ΡΟΛΟ-ΠΑΡ-01: παραμετρικό ρολό στο 3D. ΕΝΑ φυλλαράκι σχεδιάζεται και επαναλαμβάνεται (InstancedMesh): η αλλαγή θέσης αλλάζει
// πλήθος και θέσεις αμέσως, χωρίς νέο GLB. Η κίνηση είναι το «τύλιγμα» του arthroseis.js (ADR-0014)· εδώ μόνο γεωμετρία.
//
// Πηγή (Κ-099): το πεδίο `rolo` του feature, από το Pset του τύπου (IfcShadingDeviceType) του IFC. Μπορεί να είναι στο ρολό, στην
// κουρτίνα ή στο φυλλαράκι· ισχύει το πλησιέστερο προς το φυλλαράκι. Μήκη σε μ., διευθύνσεις σε κόσμο 3D (Y πάνω), όπως στο `arth`:
//   SlatHeight      ύψος φυλλαρακιού
//   SlatThickness   πάχος φυλλαρακιού
//   SlatProfile     κλειστή διατομή [[βάθος, ύψος], …], με διαστάσεις SlatThickness × SlatHeight
//   SlatPitch       βήμα επανάληψης
//   GuideWidth      πλάτος κάθε πλευρικού οδηγού
//   DepthDirection  διάνυσμα προς τα έξω, κάθετο στη φορά τυλίγματος
// Προαιρετικά, και τα τέσσερα μαζί: το πρώτο φυλλαράκι (στον άξονα τυλίγματος) και το τερματικό (κάτω μπάρα). Διατομές όπως το
// SlatProfile, με ύψος το αντίστοιχο Height· το βάθος κάθε διατομής κεντράρεται στο ίδιο επίπεδο με το τυπικό φυλλαράκι:
//   FirstSlatHeight, FirstSlatProfile, BottomBarHeight, BottomBarProfile
// Χωρίς αυτά (ή με λάθος) η στοίβα έχει μόνο τυπικά φυλλαράκια και ο λόγος γράφεται στη λίστα της σελίδας.
// Οι διαστάσεις του κουτιού και το βάθος του οδηγού δεν διαβάζονται: το κουτί και οι οδηγοί είναι γεωμετρία του μοντέλου.
//
// Τίποτα δεν μαντεύεται: αν λείπει ή δεν στέκει κάτι, το ρολό μένει όπως είναι στο GLB και γράφεται ο λόγος.
import { stoivaTyligmatos, kourtinaTyligmatos, elegktisStoivas } from './arthroseis.js';
import { vresSkiastra } from './skiastra_ifc.js';
import { einaiRolo } from './rola.js';
import { olaTou, rizaStoixeiou, synola, synoloStoixeiou } from './meri.js';

const ANOXI = 0.001;               // μ.: ανοχή συμφωνίας διαστάσεων
const ANOXI_ODIGOU = 0.005;        // μ.: πόσο μπορεί να εξέχει ένα φυλλαράκι του μοντέλου από την έξω παρειά του οδηγού του
const MEGISTO_PLITHOS = 2000;      // φυλλαράκια ανά ρολό: πάνω από αυτό το βήμα είναι σε λάθος μονάδα
const MIKI = ['SlatHeight', 'SlatThickness', 'SlatPitch', 'GuideWidth'];
export const LOGOS_XORIS_PARAMETROUS = 'χωρίς παραμέτρους τύπου ρολού στο IFC (πεδίο rolo): μένουν τα φυλλαράκια του μοντέλου';

const arithmos = x => typeof x === 'number' && Number.isFinite(x);
export const LOGOS_MONO_TYPIKA = 'χωρίς πρώτο και τερματικό φυλλαράκι στο IFC';
const eso = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const exo = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const monadiaio = v => { const m = Math.hypot(...v); return v.map(x => x / m); };
const ektasi = l => { let a = Infinity, b = -Infinity; for (const x of l) { if (x < a) a = x; if (x > b) b = x; } return [a, b]; };

/** Κλειστή διατομή [[βάθος, ύψος], …]: {diatomi, b, y} με κέντρο βάθους 0 και κάτω ακμή 0, ή null αν δεν είναι διατομή. */
function kentrareDiatomi(d) {
  if (!Array.isArray(d) || d.length < 3 || !d.every(q => Array.isArray(q) && q.length === 2 && q.every(arithmos))) return null;
  const [b0, b1] = ektasi(d.map(q => q[0])), [y0, y1] = ektasi(d.map(q => q[1]));
  return { diatomi: d.map(q => [q[0] - (b0 + b1) / 2, q[1] - y0]), b: b1 - b0, y: y1 - y0 };
}

/** Πρώτο και τερματικό φυλλαράκι: {akra: {proto, termatiko}} με {ypsos, diatomi} το καθένα, ή {logos}. Όλα ή τίποτα: μισή περιγραφή δεν συμπληρώνεται. */
function elegxosAkron(p) {
  const oxi = logos => ({ akra: null, logos: `μόνο τυπικά φυλλαράκια: ${logos}` }), akra = {};
  const pedia = [['proto', 'FirstSlat'], ['termatiko', 'BottomBar']];
  if (pedia.every(([, k]) => p[`${k}Height`] == null && p[`${k}Profile`] == null)) return oxi(LOGOS_MONO_TYPIKA);
  for (const [onoma, k] of pedia) {
    const ypsos = p[`${k}Height`], d = p[`${k}Profile`];
    if (ypsos == null) return oxi(`λείπει το ${k}Height`);
    if (!arithmos(ypsos) || ypsos <= 0) return oxi(`το ${k}Height δεν είναι θετικός αριθμός`);
    if (d == null) return oxi(`λείπει το ${k}Profile`);
    const t = kentrareDiatomi(d);
    if (!t || t.b < 1e-6) return oxi(`το ${k}Profile δεν είναι κλειστή διατομή [βάθος, ύψος]`);
    if (Math.abs(t.y - ypsos) > ANOXI) return oxi(`το ${k}Profile δεν έχει ύψος ${k}Height`);
    akra[onoma] = { ypsos, diatomi: t.diatomi };
  }
  return { akra, logos: null };
}

/** Έλεγχος των παραμέτρων: {ok: true, par} ή {ok: false, logos}. Η διατομή γυρίζει με κέντρο βάθους 0 και κάτω ακμή 0. */
export function elegxosParametron(p) {
  const oxi = logos => ({ ok: false, logos: `παράμετροι ρολού: ${logos}` });
  if (!p || typeof p !== 'object' || Array.isArray(p)) return oxi('όχι αντικείμενο');
  for (const k of MIKI) if (!arithmos(p[k]) || p[k] <= 0) return oxi(p[k] == null ? `λείπει το ${k}` : `το ${k} δεν είναι θετικός αριθμός`);
  const d = p.SlatProfile, dir = p.DepthDirection;
  if (d == null) return oxi('λείπει το SlatProfile');
  const t = kentrareDiatomi(d);
  if (!t) return oxi('το SlatProfile δεν είναι κλειστή διατομή [βάθος, ύψος]');
  if (dir == null) return oxi('λείπει το DepthDirection');
  if (!Array.isArray(dir) || dir.length !== 3 || !dir.every(arithmos) || Math.hypot(...dir) < 1e-6) return oxi('το DepthDirection δεν είναι διάνυσμα');
  if (Math.abs(t.b - p.SlatThickness) > ANOXI || Math.abs(t.y - p.SlatHeight) > ANOXI) return oxi('το SlatProfile δεν έχει τις διαστάσεις SlatThickness × SlatHeight');
  return { ok: true, par: { vima: p.SlatPitch, odigos: p.GuideWidth, vathos: monadiaio(dir), diatomi: t.diatomi, ...elegxosAkron(p) } };
}

/** Το πλησιέστερο πεδίο `rolo`: το ίδιο το στοιχείο, μετά οι πρόγονοί του ως το ρολό. */
function parametroiTou(feats, s, index) {
  if (feats[index]?.rolo != null) return feats[index].rolo;
  const ida = new Set();
  for (let x = synoloStoixeiou(s, index); x && !ida.has(x.kleidi); x = s.get(x.goneas)) {
    if (x.kefali != null && feats[x.kefali]?.rolo != null) return feats[x.kefali].rolo;
    ida.add(x.kleidi);
  }
  return null;
}

/** Ίδια άρθρωση: ίδια φορά, ίδια γραμμή τυλίγματος, ίδια διαδρομή και ίδια αρχική θέση. */
function idiaArthrosi(a, b) {
  const k = a.axonas.katefthynsi;
  return eso(k, b.axonas.katefthynsi) > 1 - 1e-6 && Math.abs(eso(k, a.axonas.simeio) - eso(k, b.axonas.simeio)) < ANOXI
    && Math.abs(a.oria.pano - b.oria.pano) < ANOXI && Math.abs(a.oria.kato - b.oria.kato) < ANOXI && Math.abs(a.timi - b.timi) < 1e-6;
}

/**
 * Τα ρολά ενός ορόφου με έγκυρες παραμέτρους (καθαρή λογική, χωρίς πλέγματα).
 * @returns {{rola: {index, gid, onoma, skiastro, arthrosi, par, rolo, kourtina: number[], ypoloipa: number[]}[], choris: {index, gid, onoma, logos, kourtina}[]}}
 *   index = το στοιχείο της στοίβας αν το ρολό έχει μία κουρτίνα · kourtina = όλα τα φυλλαράκια · ypoloipa = κουτί και οδηγοί
 */
export function vresRola(feats) {
  const s = synola(feats), omades = new Map(), rola = [], choris = [];
  for (const k of vresSkiastra(feats).kinita) {
    if (k.arthrosi.typos !== 'tyligma') continue;
    const kl = rizaStoixeiou(s, k.index)?.kleidi ?? k.skiastro ?? `#${k.index}`;
    if (!omades.has(kl)) omades.set(kl, []); omades.get(kl).push(k);
  }
  for (const [kleidi, meri] of omades) {
    const a = meri[0], kef = s.get(kleidi)?.kefali ?? feats.findIndex(f => f?.gid === kleidi);
    const rolo = kef >= 0 ? { index: kef, gid: kleidi, onoma: feats[kef].n } : { index: a.index, gid: a.gid, onoma: a.onoma };
    const kourtina = meri.map(k => k.index), oxi = logos => choris.push({ ...rolo, logos, kourtina });
    const p = parametroiTou(feats, s, a.index) ?? feats[kef]?.rolo;
    if (p == null) { oxi(LOGOS_XORIS_PARAMETROUS); continue; }
    const e = elegxosParametron(p);
    if (!e.ok) { oxi(e.logos); continue; }
    if (!meri.every(k => idiaArthrosi(a.arthrosi, k.arthrosi))) { oxi('φυλλαράκια με διαφορετική άρθρωση στο ίδιο ρολό'); continue; }
    if (Math.abs(eso(e.par.vathos, a.arthrosi.axonas.katefthynsi)) > 0.01) { oxi('παράμετροι ρολού: το DepthDirection δεν είναι κάθετο στη φορά τυλίγματος'); continue; }
    const n = stoivaTyligmatos(a.arthrosi, 0, e.par.vima).plithos;
    if (!n || n > MEGISTO_PLITHOS) { oxi(`παράμετροι ρολού: ${n} φυλλαράκια με αυτό το βήμα`); continue; }
    const index = stoixeioStoivas(feats, s, kleidi, kourtina, kourtina), mesa = new Set(kourtina);
    rola.push({ index, gid: feats[index].gid ?? null, onoma: feats[index].n, skiastro: a.skiastro, arthrosi: a.arthrosi, par: e.par, rolo, riza: kleidi, kourtina,
      ypoloipa: olaTou(s, kleidi).filter(i => !mesa.has(i)) });
  }
  return { rola, choris };
}

const fidTou = g => g.getAttribute('fid') || g.getAttribute('_feature_id_0');

/** Τα σημεία (κόσμος) των στοιχείων `ida` από όλα τα πλέγματα: Map id → [x, y, z, …]. */
function simeiaStoixeion(THREE, lista, ida) {
  const ap = new Map(), v = new THREE.Vector3();
  for (const o of lista) {
    const fa = fidTou(o.geometry), pos = o.geometry.getAttribute('position'); if (!fa || !pos) continue;
    for (let i = 0; i < fa.count; i++) {
      const id = Math.round(fa.getX(i)); if (!ida.has(id)) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (!ap.has(id)) ap.set(id, []); ap.get(id).push(v.x, v.y, v.z);
    }
  }
  return ap;
}

/** Η έκταση σημείων πάνω σε μία διεύθυνση: [ελάχιστο, μέγιστο]. */
function ektasiSe(simeia, d) {
  let a = Infinity, b = -Infinity;
  for (let i = 0; i < simeia.length; i += 3) { const x = simeia[i] * d[0] + simeia[i + 1] * d[1] + simeia[i + 2] * d[2]; if (x < a) a = x; if (x > b) b = x; }
  return [a, b];
}

/**
 * Το στοιχείο μιας στοίβας (κλικ, χρώμα, απόκρυψη): η κουρτίνα, αν είναι feature που το κρύβει ο ίδιος διακόπτης «Ρολά» και έχει
 * μόνο τα φυλλαράκια `ida`· αλλιώς το πρώτο φυλλαράκι. `ola` = όλα τα φυλλαράκια του ρολού `riza`.
 */
function stoixeioStoivas(feats, s, riza, ida, ola) {
  const goneis = new Set(ida.map(i => synoloStoixeiou(s, i)?.kleidi ?? null)), g = goneis.size === 1 ? [...goneis][0] : null;
  if (ida.length < 2 || g === null || g === riza) return ida[0];
  const koyr = s.get(g).kefali, mesa = new Set(ida), tis = new Set(olaTou(s, g));
  return koyr != null && einaiRolo(feats[koyr]) && ola.every(i => mesa.has(i) || !tis.has(i)) ? koyr : ida[0];
}

/**
 * Θέση κάθε στοίβας από τη γεωμετρία του ίδιου ρολού: {kourtines: {ida, platos: [από, έως], kentro, grammi, axones}[]} ή {logos}.
 * Κουρτίνα = τα φυλλαράκια ανάμεσα στους ίδιους δύο διπλανούς οδηγούς· ρολό με μεσαίο οδηγό έχει δύο κουρτίνες, άρα δύο στοίβες.
 */
function topothetisi(r, simeia) {
  const pano = r.arthrosi.axonas.katefthynsi, grammi = eso(pano, r.arthrosi.axonas.simeio);
  const vathos = monadiaio(r.par.vathos.map((x, i) => x - pano[i] * eso(r.par.vathos, pano))), platos = exo(vathos, pano);
  const mePlegma = r.kourtina.filter(i => simeia.has(i));
  if (!mePlegma.length) return { logos: 'άρθρωση στο IFC αλλά χωρίς πλέγμα στο GLB' };
  const ektasi1 = i => { const [a, b] = ektasiSe(simeia.get(i), platos); return { a, b, meso: (a + b) / 2 }; };
  // Οδηγός = μέρος του ρολού που κατεβαίνει κάτω από τη γραμμή τυλίγματος· το κουτί είναι ολόκληρο από πάνω.
  const odigoi = r.ypoloipa.filter(i => simeia.has(i) && ektasiSe(simeia.get(i), pano)[0] < grammi - 0.01).map(ektasi1);
  if (!odigoi.length) return { logos: 'ρολό χωρίς οδηγούς στο GLB: άγνωστο το καθαρό πλάτος για τα φυλλαράκια' };
  const omades = new Map();
  for (const i of mePlegma) {
    const f = ektasi1(i), prin = odigoi.filter(o => o.meso < f.meso), meta = odigoi.filter(o => o.meso >= f.meso);
    if (!prin.length || !meta.length) return { logos: 'ρολό χωρίς οδηγούς και στις δύο πλευρές: άγνωστο το καθαρό πλάτος για τα φυλλαράκια' };
    const ar = prin.reduce((x, o) => (o.meso > x.meso ? o : x)), de = meta.reduce((x, o) => (o.meso < x.meso ? o : x));
    // Το φυλλαράκι μπαίνει μέσα στους οδηγούς του, ποτέ πέρα από αυτούς· αλλιώς η κουρτίνα δεν ορίζεται από τους οδηγούς.
    if (f.a < ar.a - ANOXI_ODIGOU || f.b > de.b + ANOXI_ODIGOU || ar.b > f.meso || de.a < f.meso) return { logos: 'φυλλαράκι που περνά πάνω από οδηγό: άγνωστο σε ποια κουρτίνα ανήκει' };
    const kl = `${odigoi.indexOf(ar)}-${odigoi.indexOf(de)}`;
    if (!omades.has(kl)) omades.set(kl, { ida: [], ar, de, orio: [Math.max(...prin.map(o => o.b)), Math.min(...meta.map(o => o.a))] });
    omades.get(kl).ida.push(i);
  }
  if (omades.size > 1 && mePlegma.length < r.kourtina.length) return { logos: 'ρολό με πολλές κουρτίνες και φυλλαράκι χωρίς πλέγμα στο GLB: άγνωστο σε ποια ανήκει' };
  const kourtines = [];
  for (const { ida, ar, de, orio } of omades.values()) {
    // Το GuideWidth μετρά από την έξω παρειά του οδηγού· αν ο οδηγός του μοντέλου είναι φαρδύτερος, ισχύει η παρειά του.
    const apo = Math.max(ar.a + r.par.odigos, orio[0]), eos = Math.min(de.b - r.par.odigos, orio[1]);
    if (eos - apo < ANOXI) return { logos: 'παράμετροι ρολού: το GuideWidth δεν αφήνει πλάτος για φυλλαράκια' };
    const [b0, b1] = ektasiSe(ida.flatMap(i => simeia.get(i)), vathos);
    kourtines.push({ ida: omades.size > 1 ? ida : r.kourtina, platos: [apo, eos], kentro: (b0 + b1) / 2, grammi, axones: { vathos, pano, platos } });
  }
  return { kourtines };
}

/** Ένα φυλλαράκι της κουρτίνας `t`: η `diatomi` τραβηγμένη στο καθαρό πλάτος, με την κάτω ακμή στη γραμμή τυλίγματος, σε τοπικά του `mesa`. */
function geometriaFyllou(THREE, diatomi, t, index, mesa) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(diatomi.map(q => new THREE.Vector2(q[0], q[1]))), { depth: t.platos[1] - t.platos[0], steps: 1, bevelEnabled: false });
  const V = a => new THREE.Vector3(...a), { vathos, pano, platos } = t.axones;
  const arxi = V(vathos).multiplyScalar(t.kentro).addScaledVector(V(pano), t.grammi).addScaledVector(V(platos), t.platos[0]);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(V(vathos), V(pano), V(platos)).setPosition(arxi));
  g.applyMatrix4(mesa.matrixWorld.clone().invert());
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.clearGroups();   // όπως τα πλέγματα του GLB: μόνο θέση και στοιχείο
  g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(index), 1));
  return g;
}

/** Βγάζει από τους δείκτες ενός πλέγματος τα τρίγωνα των στοιχείων `ida`. Οι κορυφές δεν αλλάζουν. @returns πόσα έμειναν */
function xorisTrigona(THREE, g, ida) {
  const fa = fidTou(g), palio = g.index?.array ?? null, n = palio ? palio.length : g.getAttribute('position').count, neo = [];
  let allaxe = false;
  for (let i = 0; i + 2 < n; i += 3) {
    const a = palio ? palio[i] : i;
    if (ida.has(Math.round(fa.getX(a)))) { allaxe = true; continue; }
    neo.push(a, palio ? palio[i + 1] : i + 1, palio ? palio[i + 2] : i + 2);
  }
  if (allaxe) g.setIndex(new THREE.BufferAttribute(palio ? new palio.constructor(neo) : new Uint32Array(neo), 1));
  return neo.length / 3;
}

/**
 * Αντικαθιστά τα φυλλαράκια των παραμετρικών ρολών ενός ορόφου με στοίβες. Καλείται στη φόρτωση, πριν πάρουν τα πλέγματα το υλικό
 * της σκηνής: αλλάζει τη `lista` (οι στοίβες μπαίνουν σαν κανονικά πλέγματα) και τη σκηνή `skini` (με έτοιμο matrixWorld).
 * Χωρίς παραμέτρους στο μοντέλο δεν αλλάζει τίποτα.
 * @returns {{stoives: {index, gid, onoma, skiastro, arthrosi, kourtina, mesh, proto, termatiko, elegktis, simeiosi}[], choris: object[]}}
 *   mesh = τα τυπικά φυλλαράκια · proto, termatiko = {mesh, ypsos} ή null · simeiosi = {…ρολό, logos} όταν λείπουν, κοινή για τις κουρτίνες του
 */
export function rolaOrofou({ THREE, feats, lista, skini }) {
  const { rola, choris } = vresRola(feats), stoives = [];
  if (!rola.length) return { stoives, choris };
  const simeia = simeiaStoixeion(THREE, lista, new Set(rola.flatMap(r => [...r.kourtina, ...r.ypoloipa])));
  const fygan = new Set(), nea = [], s = synola(feats);
  for (const r of rola) {
    const t = topothetisi(r, simeia);
    if (t.logos) { choris.push({ ...r.rolo, logos: t.logos, kourtina: r.kourtina }); continue; }
    const simeiosi = r.par.logos ? { ...r.rolo, logos: r.par.logos } : null;
    for (const k of t.kourtines) {
      const index = stoixeioStoivas(feats, s, r.riza, k.ida, r.kourtina), mesa = new Set(k.ida);
      // Το υλικό του πλέγματος με τις περισσότερες κορυφές της κουρτίνας (ένα πλέγμα ανά υλικό στο GLB).
      const plithos = o => { const fa = fidTou(o.geometry); let n = 0; if (fa) for (let i = 0; i < fa.count; i++) if (mesa.has(Math.round(fa.getX(i)))) n++; return n; };
      const pigi = lista.map(o => [o, plithos(o)]).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
      const plegma = (diatomi, xoritikotita, onoma) => {
        const m = new THREE.InstancedMesh(geometriaFyllou(THREE, diatomi, k, index, skini), pigi.material.clone(), Math.max(1, xoritikotita));
        m.name = onoma; skini.add(m); m.updateWorldMatrix(true, false); nea.push(m);
        return m;
      };
      const akro = (a, onoma) => (a ? { mesh: plegma(a.diatomi, 1, onoma), ypsos: a.ypsos } : null), { akra, vima } = r.par;
      const mesh = plegma(r.par.diatomi, kourtinaTyligmatos(r.arthrosi, 0, { vima, proto: akra?.proto.ypsos, termatiko: akra?.termatiko.ypsos }).typika.length, 'rolo-stoiva');
      const proto = akro(akra?.proto, 'rolo-proto'), termatiko = akro(akra?.termatiko, 'rolo-termatiko');
      const elegktis = elegktisStoivas({ THREE, mesh, arthrosi: r.arthrosi, vima, proto, termatiko });
      elegktis.thesi(0);   // όπως τα υπόλοιπα κινητά: στη φόρτωση κλειστό, η σελίδα δίνει την τρέχουσα θέση
      for (const i of k.ida) fygan.add(i);
      stoives.push({ index, gid: feats[index].gid ?? null, onoma: feats[index].n, skiastro: r.skiastro, arthrosi: r.arthrosi, kourtina: k.ida, mesh, proto, termatiko, elegktis, simeiosi });
    }
  }
  if (!stoives.length) return { stoives, choris };
  for (let i = lista.length - 1; i >= 0; i--) {
    const o = lista[i];
    if (!fidTou(o.geometry) || xorisTrigona(THREE, o.geometry, fygan)) continue;
    o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); lista.splice(i, 1);
  }
  lista.push(...nea);
  return { stoives, choris };
}

/**
 * Δεύτερο πλέγμα πάνω στην ΙΔΙΑ γεωμετρία με άλλο υλικό (γκρίζα της απομόνωσης, αόρατα του κλικ). Για στοίβα (InstancedMesh)
 * μοιράζεται και τα αντίτυπα: ακολουθεί την κίνησή της χωρίς δική του ενημέρωση.
 */
export function idioPlegma(THREE, o, yliko) {
  if (!o.isInstancedMesh) return new THREE.Mesh(o.geometry, yliko);
  const m = new THREE.InstancedMesh(o.geometry, yliko, 0);
  m.instanceMatrix = o.instanceMatrix;
  for (const k of ['count', 'boundingBox', 'boundingSphere']) Object.defineProperty(m, k, { get: () => o[k], set: x => { o[k] = x; }, configurable: true });
  return m;
}
