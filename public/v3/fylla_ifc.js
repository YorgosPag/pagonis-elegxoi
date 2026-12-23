// 3D-ΚΟΥΦ-ΦΥΛ-01 (#492 β, βάση του #477): τα ανοιγόμενα φύλλα του IFC (IfcMember «ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ» / «…_ΔΕΞΙ») ανοίγουν
// γύρω από τον άξονα των μεντεσέδων τους, με γωνία σε μοίρες ως παράμετρο (στο #477 θα την καθορίζει το Pset του μοντέλου).
// Μία πηγή αλήθειας (Κ-099): τα φύλλα, οι μεντεσέδες και τα GlobalId ΜΟΝΟ από τα features του IFC (το GLB)· τίποτα χειροποίητο.
//
// Άξονας: οι μεντεσέδες του IFC είναι IfcDiscreteAccessory «ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ» / «ΜΕΝΤΕΣΕΣ_ΚΑΤΩ» (ένας πάνω κι ένας κάτω ανά φύλλο).
// Ο μεντεσές ανήκει στο φύλλο όταν το κουτί του (bb) αγγίζει το κουτί του φύλλου· ο άξονας περνά από τα κέντρα του πάνω
// και του κάτω μεντεσέ. Φύλλο χωρίς δύο μεντεσέδες ΔΕΝ κινείται (ούτε μαντεύεται πλευρά): μένει στη λίστα `choris` της αναφοράς.
// Μετακινούνται οι κορυφές του ίδιου του στοιχείου (ίδιο πλέγμα, ίδιο GlobalId, ίδια επιλογή/χρώμα), από τα αρχικά τους
// (η θέση «κλειστό» φυλάσσεται μία φορά· η σκίαση είναι flat, χωρίς κάθετους) — άρα το κλείσιμο επαναφέρει ακριβώς το μοντέλο και δεν συσσωρεύεται σφάλμα.

export const GWNIA_ANOIGMATOS = 90;       // μοίρες, προεπιλογή (στο #477: από το Pset)
const ANOXI_AGGIGMATOS = 0.03;            // μ.: πόσο μπορούν να απέχουν τα κουτιά φύλλου–μεντεσέ και να θεωρούνται «δίπλα»

const klasiToy = f => (typeof f?.ifc === 'string' ? f.ifc.split('.')[0] : String(f?.p || '').split('/')[1] || '');
const onomaToy = f => String(f?.n || '');

/** Φύλλο: IfcMember με όνομα «ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ[_ΔΕΞΙ][_α/α]». */
export const einaiFyllo = f => klasiToy(f) === 'IfcMember' && /^ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ(_|\.|$)/.test(onomaToy(f));
/** Μεντεσές: IfcDiscreteAccessory «ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ» ή «ΜΕΝΤΕΣΕΣ_ΚΑΤΩ». */
export const einaiMentesas = f => klasiToy(f) === 'IfcDiscreteAccessory' && /^ΜΕΝΤΕΣΕΣ_(ΕΠΑΝΩ|ΚΑΤΩ)(_|\.|$)/.test(onomaToy(f));

const bbValid = bb => Array.isArray(bb) && bb.length === 6 && bb.every(Number.isFinite);
const kentro = bb => [(bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2, (bb[2] + bb[5]) / 2];
const aggizoun = (a, b, e = ANOXI_AGGIGMATOS) => a[0] <= b[3] + e && b[0] <= a[3] + e && a[1] <= b[4] + e && b[1] <= a[4] + e && a[2] <= b[5] + e && b[2] <= a[5] + e;

/**
 * Από τα features ενός ορόφου: τα φύλλα με τον άξονά τους. Άξονας = {p0: κάτω μεντεσές, p1: πάνω μεντεσές} (κέντρα, κόσμος).
 * @returns {{fylla: {index, gid, onoma, axonas: {p0, p1}}[], choris: {index, gid, onoma, logos}[]}}
 */
export function vresFylla(feats) {
  const mentesedes = [];
  feats.forEach((f, index) => { if (einaiMentesas(f) && bbValid(f.bb)) mentesedes.push({ index, bb: f.bb, c: kentro(f.bb), pano: /ΕΠΑΝΩ/.test(f.n) }); });
  const fylla = [], choris = [];
  feats.forEach((f, index) => {
    if (!einaiFyllo(f)) return;
    const gid = Array.isArray(f.gid) ? f.gid[0] : f.gid;
    if (!bbValid(f.bb)) { choris.push({ index, gid, onoma: f.n, logos: 'χωρίς κουτί' }); return; }
    const diplana = mentesedes.filter(m => aggizoun(f.bb, m.bb));
    const pano = diplana.filter(m => m.pano), kato = diplana.filter(m => !m.pano);
    if (pano.length !== 1 || kato.length !== 1) { choris.push({ index, gid, onoma: f.n, logos: diplana.length ? `μεντεσέδες πάνω ${pano.length}, κάτω ${kato.length}` : 'χωρίς μεντεσέδες' }); return; }
    fylla.push({ index, gid, onoma: f.n, axonas: { p0: kato[0].c, p1: pano[0].c } });
  });
  return { fylla, choris };
}

/**
 * Περιστροφή σημείου γύρω από άξονα (Rodrigues), δεξιόστροφα ως προς την κατεύθυνση p0→p1. Επιστρέφει νέο [x,y,z].
 */
export function peristrofi(p, axonas, rad) {
  const d = [axonas.p1[0] - axonas.p0[0], axonas.p1[1] - axonas.p0[1], axonas.p1[2] - axonas.p0[2]];
  const m = Math.hypot(...d); const k = [d[0] / m, d[1] / m, d[2] / m];
  const v = [p[0] - axonas.p0[0], p[1] - axonas.p0[1], p[2] - axonas.p0[2]];
  const c = Math.cos(rad), s = Math.sin(rad), kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const kxv = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [0, 1, 2].map(i => axonas.p0[i] + v[i] * c + kxv[i] * s + k[i] * kv * (1 - c));
}

/**
 * Ο ελεγκτής των φύλλων ενός ορόφου.
 * @param {object} o  { THREE, feats, meshes }: meshes = τα πλέγματα του ορόφου (με attribute `fid` ή `_feature_id_0`).
 * @returns {{ fylla, choris, thesi(moires, {kateythynsi}?): {gid, gwnia}[], gwnia: () => number, anoikta: () => boolean }}
 */
export function fyllaIfc({ THREE, feats, meshes }) {
  const { fylla, choris } = vresFylla(feats);
  const apo = new Map();                   // index φύλλου → { mesh, kor: Int[], arxiki: Float32Array (τοπικές), kanonika: bool }
  for (const l of fylla) {
    for (const mesh of meshes) {
      const fa = mesh.geometry.getAttribute('fid') || mesh.geometry.getAttribute('_feature_id_0'); if (!fa) continue;
      const kor = [];
      for (let i = 0; i < fa.count; i++) if (Math.round(fa.getX(i)) === l.index) kor.push(i);
      if (!kor.length) continue;
      const pos = mesh.geometry.getAttribute('position'), arx = new Float32Array(kor.length * 3);
      kor.forEach((v, j) => { arx[j * 3] = pos.getX(v); arx[j * 3 + 1] = pos.getY(v); arx[j * 3 + 2] = pos.getZ(v); });
      const prev = apo.get(l.index);
      if (prev) prev.merh.push({ mesh, kor, arx }); else apo.set(l.index, { merh: [{ mesh, kor, arx }] });
    }
  }
  let trexousa = 0;
  const tmp = new THREE.Vector3();

  function thesi(moires, { kateythynsi = 1 } = {}) {
    const rad = THREE.MathUtils.degToRad(Number(moires) || 0) * (kateythynsi < 0 ? -1 : 1);
    const kinithikan = [];
    for (const l of fylla) {
      const x = apo.get(l.index); if (!x) continue;
      for (const { mesh, kor, arx } of x.merh) {
        mesh.updateMatrixWorld(true);
        const M = mesh.matrixWorld, Minv = new THREE.Matrix4().copy(M).invert();
        const pos = mesh.geometry.getAttribute('position');
        const kan = pos.normalized === true;
        kor.forEach((v, j) => {
          tmp.set(arx[j * 3], arx[j * 3 + 1], arx[j * 3 + 2]).applyMatrix4(M);
          const w = peristrofi([tmp.x, tmp.y, tmp.z], l.axonas, rad);
          tmp.set(w[0], w[1], w[2]).applyMatrix4(Minv);
          const cl = a => (kan ? Math.max(-1, Math.min(1, a)) : a);
          pos.setXYZ(v, cl(tmp.x), cl(tmp.y), cl(tmp.z));
        });
        pos.needsUpdate = true;
        mesh.geometry.computeBoundingBox(); mesh.geometry.computeBoundingSphere();
      }
      kinithikan.push({ gid: l.gid, gwnia: Number(moires) || 0 });
    }
    trexousa = Number(moires) || 0;
    return kinithikan;
  }

  return { fylla, choris, thesi, gwnia: () => trexousa, anoikta: () => trexousa !== 0 };
}

/**
 * Όλοι οι φορτωμένοι όροφοι του v3 μαζί (για το κουμπί «Άνοιγμα φύλλων» της σελίδας μελέτης και του 3D κτιρίου).
 * Οι ελεγκτές φτιάχνονται μία φορά ανά όροφο, όταν ο όροφος είναι έτοιμος· η `thesi(moires)` γυρίζει όλα τα φύλλα στη γωνία.
 * @param {object} o  { THREE, v3 }: v3 = το αντικείμενο του viewer (έχει eswteriko.FL).
 */
export function fyllaOrofon({ THREE, v3 }) {
  const ele = new Map();   // rec → ελεγκτής
  let trexousa = 0;
  const ola = () => {
    const FL = v3?.eswteriko?.FL; if (!FL) return [];
    const out = [];
    for (const rec of FL.values()) {
      if (!rec.meshes?.length || !rec.feats?.length) continue;
      if (!ele.has(rec)) { const c = fyllaIfc({ THREE, feats: rec.feats, meshes: rec.meshes }); if (trexousa) c.thesi(trexousa); ele.set(rec, c); }
      out.push([rec, ele.get(rec)]);
    }
    return out;
  };
  return {
    /** Ορίζει τη γωνία (μοίρες) και ζητά ξανασχεδίαση. Επιστρέφει τα GlobalId των φύλλων που κινήθηκαν. */
    thesi(moires, opts) {
      trexousa = Number(moires) || 0;
      const gids = [];
      for (const [, c] of ola()) for (const k of c.thesi(trexousa, opts)) gids.push(k.gid);
      v3?.sxediase?.();
      return gids;
    },
    gwnia: () => trexousa,
    /** Φύλλα χωρίς άξονα (δεν κινούνται): { orofos, gid, onoma, logos } */
    choris: () => ola().flatMap(([rec, c]) => c.choris.map(x => ({ orofos: rec.id, ...x }))),
    plithos: () => ola().reduce((s, [, c]) => s + c.fylla.length, 0),
  };
}
