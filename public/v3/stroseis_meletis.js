// ΜΕΛ-ΜΙΑ-ΠΗΓΗ: οι στρώσεις της μελέτης ακινήτου (έπιπλα, σύμβολα Η/Μ, ζώνες, φύλλα και τόξα) πάνω στο 3D του IFC.
// Πρότυπο: ένα μοντέλο, όλες οι όψεις από αυτό (ISO 19650, federated μοντέλα· IFC 4.3 / ISO 16739). Η γεωμετρία του
// κτιρίου έρχεται ΜΟΝΟ από το IFC (v3)· η μελέτη προσθέτει δικές της στρώσεις με τους κωδικούς ISO 13567, στις θέσεις της.
//
// Συντεταγμένες: η μελέτη είναι σε εκατοστά σελίδας, x = (X − x0)·k, y = (Y − y0)·k (pagonis-bim, meleti/paragogi.py,
// κλάση Plaisio), ύψος από το δάπεδο του ακινήτου. Ο v3 είναι σε μέτρα glTF: x = X, y = ύψος, z = −Y. Άρα η ομάδα των
// στρώσεων (χτισμένη σε εκ., με z = −y) μπαίνει με κλίμακα 1/k και θέση (x0, στάθμη, −y0).
// Κάθε τιμή ως παράμετρος: plaisio {x0, y0, ana_metro, stathmi} από τη μελέτη (paragogi.plaisio) ή από τον καλούντα·
// αλλιώς ταύτιση δωματίου με δωμάτιο (rooms[].global_id ↔ IfcSpace των δωματίων του GLB χώρων)· αλλιώς ευθυγράμμιση του
// κέντρου των χώρων της μελέτης με το κέντρο του χώρου του ακινήτου στο μοντέλο (bb του IfcSpace).

import { idioKtirio } from './lista_akiniton.js';

export const PROEPILOGES = Object.freeze({ anaMetro: 100 });

export const MINIMATA_EKDOSIS = Object.freeze({
  idia: sha => `Η μελέτη και το 3D είναι από την ίδια έκδοση του μοντέλου (sha256 ${sha.slice(0, 12)}…).`,
  alli: (ifc, sha, eggrafo, msha) =>
    `Προσοχή: η μελέτη βγήκε από άλλη έκδοση του μοντέλου (${ifc || 'IFC'}, sha256 ${sha.slice(0, 12)}…) από αυτή του 3D` +
    ` (${eggrafo || 'μοντέλο'}, sha256 ${msha.slice(0, 12)}…). Έπιπλα και Η/Μ μπορεί να μην ταιριάζουν με τους τοίχους.`,
  agnostiMontelo: (ifc, sha, eggrafo) =>
    `Δεν επιβεβαιώνεται η έκδοση: το 3D (${eggrafo || 'μοντέλο'}) δεν δηλώνει sha256 της πηγής του· η μελέτη βγήκε από` +
    ` ${ifc || 'IFC'} (sha256 ${sha.slice(0, 12)}…).`,
  agnostoKtirio: (ifc, sha, ktirio) =>
    `Δεν επιβεβαιώνεται η έκδοση: το 3D δεν δηλώνει έγκυρα από ποιο IFC βγήκε το κτίριο${ktirio ? ` ${ktirio}` : ' της μελέτης'}· η μελέτη` +
    ` βγήκε από ${ifc || 'IFC'} (sha256 ${sha.slice(0, 12)}…).`,
  agnostiMeleti: 'Δεν επιβεβαιώνεται η έκδοση: η μελέτη δηλώνει πηγή IFC, αλλά το sha256 της δεν είναι έγκυρο.',
  // ΜΕΛ-ΕΚΔ-02: πληροφορία, όχι προειδοποίηση. Μένει μόνο ως προστασία για παλιά δεδομένα της βάσης: το ανέβασμα δεν
  // δέχεται πια μελέτη χωρίς πηγή IFC (ADR-0002, scripts/pigi_meletis.mjs)
  xeiropoiiti: 'Η μελέτη είναι ακόμη χειροποίητη (μεταβατικά δεδομένα): δεν έχει βγει από το IFC, γι\' αυτό η έκδοσή της' +
    ' δεν συγκρίνεται με το 3D. Θα βγαίνει από το IFC με το ΜΕΛ-IFC.',
});

/** Το sha256 με μικρά γράμματα, ή null αν δεν είναι 64 δεκαεξαδικά ψηφία. Το ίδιο ελέγχει και το ανέβασμα των μελετών. */
export const sha256Egkyro = x => (typeof x === 'string' && /^[0-9a-f]{64}$/i.test(x.trim()) ? x.trim().toLowerCase() : null);

const keimenoI = x => (typeof x === 'string' && x.trim() ? x.trim() : null);

/**
 * Η πηγή της γεωμετρίας ενός κτιρίου στο ευρετήριο του 3D (ADR-0026). → {arxeio, sha256} ή null.
 * pigi.ktiria = [{ktirio, arxeio, sha256}]: ένα IFC ανά κτίριο, όταν το 3D ενώνει πολλά. Ακριβώς μία εγγραφή για το
 * κτίριο και έγκυρο sha256, αλλιώς null: ποτέ το sha256 άλλου κτιρίου ούτε το pigi.sha256.
 */
export function pigiKtiriou(ktiria, ktirio) {
  const k = keimenoI(ktirio);
  if (!k || !Array.isArray(ktiria)) return null;
  const dikes = ktiria.filter(x => keimenoI(x?.ktirio) && idioKtirio(x.ktirio, k));
  const sha256 = dikes.length === 1 ? sha256Egkyro(dikes[0].sha256) : null;
  return sha256 ? { arxeio: keimenoI(dikes[0].arxeio), sha256 } : null;
}

/**
 * Έλεγχος έκδοσης μοντέλου: το sha256 του IFC της μελέτης (paragogi.sha256_ifc) απέναντι στην πηγή του ευρετηρίου του 3D
 * (montelo_3d_index: μόνο pigi.sha256, το IFC της γεωμετρίας· το pigi_ifc είναι το IFC του εμπλουτισμού, ΑΝΕΒ-ΑΡΘ-01). → {katastasi: 'idia' | 'alli' | 'agnosti' | 'xeiropoiiti', minima}.
 * 'xeiropoiiti' (ΜΕΛ-ΕΚΔ-02, ISO 19650: προέλευση της πληροφορίας ως πληροφορία): η μελέτη δεν δηλώνει καθόλου πηγή IFC
 * (χωρίς paragogi ή χωρίς paragogi.sha256_ifc)· 'agnosti': δηλώνει, αλλά άκυρα, ή το 3D δεν δηλώνει τη δική του πηγή.
 * ADR-0026: όταν το ευρετήριο έχει pigi.ktiria, συγκρίνεται μόνο το IFC του κτιρίου της μελέτης (`ktirio`, από το
 * ktirioAkinitou του lista_akiniton.js)· κτίριο εκτός λίστας, διπλό ή με άκυρη εγγραφή ⇒ 'agnosti'.
 */
export function elegxosEkdosis(paragogi, euretirio, ktirio = null) {
  const dilomeno = paragogi?.sha256_ifc;
  if (dilomeno == null || (typeof dilomeno === 'string' && !dilomeno.trim())) {
    return { katastasi: 'xeiropoiiti', minima: MINIMATA_EKDOSIS.xeiropoiiti };
  }
  const m = sha256Egkyro(dilomeno);
  if (!m) return { katastasi: 'agnosti', minima: MINIMATA_EKDOSIS.agnostiMeleti };
  const p = euretirio?.pigi ?? {};
  const anaKtirio = p.ktiria !== undefined, dikia = anaKtirio ? pigiKtiriou(p.ktiria, ktirio) : null;
  if (anaKtirio && !dikia) return { katastasi: 'agnosti', minima: MINIMATA_EKDOSIS.agnostoKtirio(paragogi.ifc, m, keimenoI(ktirio)) };
  const s = dikia ? dikia.sha256 : sha256Egkyro(p.sha256);
  const eggrafo = dikia ? dikia.arxeio : p.eggrafo ?? null;
  if (!s) return { katastasi: 'agnosti', minima: MINIMATA_EKDOSIS.agnostiMontelo(paragogi.ifc, m, eggrafo) };
  if (s === m) return { katastasi: 'idia', minima: MINIMATA_EKDOSIS.idia(m) };
  return { katastasi: 'alli', minima: MINIMATA_EKDOSIS.alli(paragogi.ifc, m, eggrafo, s) };
}

const bbOk = b => Array.isArray(b) && b.length === 6 && b.every(Number.isFinite);

/** Το bb [minx, miny, minz, maxx, maxy, maxz] (glTF, μ.) του χώρου του ακινήτου: πρώτα με GlobalId, αλλιώς ένωση με κωδικό. */
export function bbAkinitou(feats, { gid = null, kwd = null } = {}) {
  const L = (Array.isArray(feats) ? feats : []).filter(f => bbOk(f?.bb));
  let s = gid ? L.filter(f => f.gid === gid) : [];
  if (!s.length && kwd) s = L.filter(f => String(f.kod ?? '').trim() === String(kwd).trim());
  if (!s.length) return null;
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const f of s) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], f.bb[i]); b[i + 3] = Math.max(b[i + 3], f.bb[i + 3]); }
  return b;
}

/** Το ορθογώνιο [x0, y0, x1, y1] (εκ. σελίδας) των χώρων της μελέτης (rooms[].p). */
export function oriaXoron(D) {
  const P = (D?.rooms ?? []).flatMap(r => (Array.isArray(r?.p) ? r.p : [])).filter(q => Number.isFinite(q?.[0]) && Number.isFinite(q?.[1]));
  if (!P.length) return null;
  const xs = P.map(q => q[0]), ys = P.map(q => q[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

const diamesos = a => { const s = [...a].sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/**
 * Ταύτιση δωματίων: κάθε δωμάτιο της μελέτης με global_id που υπάρχει ως IfcSpace δωματίου (feature με ίδιο gid) δίνει
 * μια μετατόπιση (κέντρο IfcSpace − κέντρο πολυγώνου / k)· κρατάμε τη διάμεσο, ώστε ένα λάθος δωμάτιο να μη μετακινεί
 * όλη τη μελέτη (το περίγραμμα του ακινήτου φτάνει ως τη μέση της μεσοτοιχίας και περιέχει ημιυπαίθριους, άρα το κέντρο
 * του δεν συμπίπτει με το κέντρο των δωματίων). → {x0, y0, zevgi, bb} ή null όταν κανένα δωμάτιο δεν ταυτίζεται.
 * @param {object} D τα δεδομένα της μελέτης
 * @param {object[]} feats οι χώροι του GLB χώρων
 * @param {number} k εκ. ανά μέτρο
 */
export function taytisiDomation(D, feats, k) {
  const ana = new Map();
  for (const f of Array.isArray(feats) ? feats : []) if (f?.gid && bbOk(f.bb)) ana.set(f.gid, f);
  const dx = [], dy = [], b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const r of D?.rooms ?? []) {
    const f = r?.global_id ? ana.get(r.global_id) : null;
    const o = f ? oriaXoron({ rooms: [r] }) : null;
    if (!o) continue;
    dx.push((f.bb[0] + f.bb[3]) / 2 - (o[0] + o[2]) / 2 / k);
    dy.push(-(f.bb[2] + f.bb[5]) / 2 - (o[1] + o[3]) / 2 / k);
    for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], f.bb[i]); b[i + 3] = Math.max(b[i + 3], f.bb[i + 3]); }
  }
  return dx.length ? { x0: diamesos(dx), y0: diamesos(dy), zevgi: dx.length, bb: b } : null;
}

/**
 * Το πλαίσιο (μετασχηματισμός) της μελέτης προς τον v3. → {ok: true, x0, y0, k, stathmi, pigi} ή {ok: false, minima}.
 * pigi: 'meleti' (paragogi.plaisio) · 'parametros' (r.plaisio) · 'domatia' (ταύτιση δωματίων, taytisiDomation· με zevgi)
 * · 'eythygrammisi' (κέντρο χώρων ↔ κέντρο IfcSpace, όταν το GLB χώρων δεν έχει τα δωμάτια).
 * @param {object} D τα δεδομένα της μελέτης
 * @param {object[]} feats οι χώροι (IfcSpace) του ορόφου από το GLB χώρων
 * Στάθμη (μ.): του πλαισίου, αλλιώς η FFL του ορόφου (ΦΕΡ-ΜΕΛ-01: η μελέτη μετρά από το τελικό δάπεδο, όπως το «Finished
 * Floor Level» των Revit / ArchiCAD), αλλιώς το κάτω άκρο του IfcSpace. Το IfcSpace κάθεται στη στάθμη L (πάνω στην πλάκα,
 * 10 εκ. κάτω από το τελικό δάπεδο): με αυτήν οι στρώσεις έπεφταν μέσα στις επενδύσεις δαπέδου (z-fighting, «πλάκες σε σημεία»).
 * @param {{kwd?: string, plaisio?: {x0, y0, ana_metro?, stathmi?}, ffl?: number}} r
 */
export function plaisioMeletis(D, feats, { kwd = null, plaisio = null, ffl = null } = {}) {
  const bb = bbAkinitou(feats, { gid: D?.paragogi?.global_id ?? null, kwd });
  const dosmeno = D?.paragogi?.plaisio ?? plaisio;
  const k0 = Number(dosmeno?.ana_metro);
  const k = Number.isFinite(k0) && k0 > 0 ? k0 : PROEPILOGES.anaMetro;
  const st = Number(dosmeno?.stathmi);
  const stathmi = Number.isFinite(st) ? st : stathmiDapedou({ stathmes: { FFL: ffl } }) ?? (bb ? bb[1] : null);
  if (dosmeno && Number.isFinite(Number(dosmeno.x0)) && Number.isFinite(Number(dosmeno.y0)) && stathmi != null) {
    return { ok: true, x0: Number(dosmeno.x0), y0: Number(dosmeno.y0), k, stathmi, pigi: D?.paragogi?.plaisio ? 'meleti' : 'parametros' };
  }
  const t = taytisiDomation(D, feats, k);
  if (t) return { ok: true, x0: t.x0, y0: t.y0, k, stathmi: stathmi ?? t.bb[1], pigi: 'domatia', zevgi: t.zevgi };
  const o = oriaXoron(D);
  if (!bb || !o) return { ok: false, minima: 'Οι στρώσεις της μελέτης δεν τοποθετούνται: λείπει ο χώρος του ακινήτου στο μοντέλο ή οι χώροι της μελέτης.' };
  const cxB = (bb[0] + bb[3]) / 2, cY = -(bb[2] + bb[5]) / 2;        // κέντρο IfcSpace σε X, Y του IFC (z glTF = −Y)
  const cx = (o[0] + o[2]) / 2 / k, cy = (o[1] + o[3]) / 2 / k;
  return { ok: true, x0: cxB - cx, y0: cY - cy, k, stathmi, pigi: 'eythygrammisi' };
}

/** ΦΕΡ-ΜΕΛ-01: η στάθμη τελικού δαπέδου (FFL, μ.) ενός ορόφου του ευρετηρίου του μοντέλου· null όταν λείπει. */
export function stathmiDapedou(fo) {
  const v = fo?.stathmes?.FFL;
  return v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);
}

/** Θέση και κλίμακα της ομάδας των στρώσεων (χτισμένη σε εκ. με z = −y σελίδας) μέσα στη σκηνή του v3. */
export function thesiOmadas(pl) {
  return { position: [pl.x0, pl.stathmi, -pl.y0], scale: 1 / pl.k };
}

/** ADR-0024: θέση (εκ. της ομάδας του `p`, z = −y) και κλίμακα της ομάδας με πλαίσιο `q` μέσα στην ομάδα με πλαίσιο `p`. */
export function thesiMesaSe(p, q) {
  return { position: [(q.x0 - p.x0) * p.k, (q.stathmi - p.stathmi) * p.k, -(q.y0 - p.y0) * p.k], scale: p.k / q.k };
}

/** Βάζει την ομάδα στη θέση που δίνουν τα thesiOmadas / thesiMesaSe. */
export function topothetise(omada, { position, scale }) {
  omada.position.set(...position);
  omada.scale.setScalar(scale);
}

/** Σημείο της μελέτης (x, y σελίδας σε εκ., h ύψος σε εκ.) → σημείο του v3 (μ.). Για τεστ και για μετρήσεις. */
export function seV3(pl, x, y, h = 0) {
  return [pl.x0 + x / pl.k, pl.stathmi + h / pl.k, -(pl.y0 + y / pl.k)];
}

/**
 * Βάζει την ομάδα των στρώσεων στη σκηνή του v3 (v3.stroseis.vale) στη σωστή θέση. → συνάρτηση αφαίρεσης.
 * @param {{stroseis: {vale: Function}}} v3
 * @param {{position: {set: Function}, scale: {setScalar: Function}}} omada THREE.Object3D
 * @param {{perigrapse?: Function}} epiloges ΜΕΛ-ΕΠΙΛ-02: τα στοιχεία των στρώσεων στην κοινή επιλογή (stoixeia_meletis.js)
 */
export function prosartise(v3, omada, pl, epiloges = {}) {
  topothetise(omada, thesiOmadas(pl));
  omada.name = omada.name || 'meleti-stroseis';
  return v3.stroseis.vale(omada, epiloges);
}
