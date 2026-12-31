// Ψεύτικα δεδομένα για το τεστ της σελίδας: έργο με 2 ορόφους, έναν έλεγχο και μοντέλο 3D από κουτιά (GLB φτιαγμένο στη μνήμη,
// ποτέ αρχείο). Ίδιο σχήμα με τη βάση: /erga/<έργο> και /montela/<έργο>/{index, <όροφος>}.
import { createHash } from 'node:crypto';
import { PROEPILOGI } from '../../public/proepilogi.js';

const YLIKA = [
  { layer: 'ΦΕΡΩΝ', layer_rgb: '#c83c3c', yliko_rgb: '#cccccc', tzami: false, kleisto: true },
  { layer: 'ΚΟΥΦΩΜΑΤΑ', layer_rgb: '#3c78c8', yliko_rgb: '#88aacc', tzami: true, kleisto: false },
];
// 3D-ΦΙΝ-01: στρώση χρώματος 2 εκ. πάνω στον τοίχο (μόνο με pseytikiVasi({ finirisma: true }))
const FINIRISMA = { layer: 'ΤΟΙΧΟΠΟΙΙΕΣ', layer_rgb: '#30c030', yliko: 'ΤΟΙΧ_ΧΡΩΜΑ_ΠΡΑΣΙΝΟ', yliko_rgb: '#30c030', tzami: false, kleisto: true };
// Κλειστό στερεό με ΑΝΑΠΟΔΗ φορά τριγώνων (καθρεφτισμένο κομμάτι στην εξαγωγή), μόνο με pseytikiVasi({ anapodo: true })· 'anoixto': του λείπει και η κάτω όψη
const ANAPODO = { layer: 'ΑΝΑΠΟΔΟ', layer_rgb: '#30c030', yliko_rgb: '#30c030', tzami: false, kleisto: true };

/** Κουτί [x0, y0, z0, x1, y1, z1] → 24 σημεία, 36 δείκτες (όψεις προς τα έξω). */
function kouti([x0, y0, z0, x1, y1, z1]) {
  const s = [], d = [];
  for (const [a, b, c, e] of [
    [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
  ]) { const i = s.length; s.push(a, b, c, e); d.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  return { s, d };
}

/** GLB 2.0: ένα mesh, ένα primitive ανά υλικό, _FEATURE_ID_0 ανά σημείο, features στα extras (όπως η εξαγωγή του μοντέλου). */
export function glb(stoixeia, ylika = YLIKA, { kvantismeno = false } = {}) {
  // kvantismeno: KHR_mesh_quantization όπως η αληθινή εξαγωγή: κορυφές int16 σε −1…1, η θέση και η κλίμακα στον κόμβο
  const akroOlon = i => [0, 1, 2].map(a => (i ? Math.max : Math.min)(...stoixeia.map(o => o.bb[a + 3 * i])));
  const kentro = kvantismeno ? akroOlon(0).map((v, a) => (v + akroOlon(1)[a]) / 2) : null, klimaka = kvantismeno ? Math.max(...akroOlon(1).map((v, a) => v - kentro[a])) : 1;
  const meri = [], views = [], accessors = [], primitives = [];
  let thesi = 0;
  const vale = (typed, accessor) => {
    const b = Buffer.from(typed.buffer);
    const { byteStride, ...a } = accessor;
    views.push({ buffer: 0, byteOffset: thesi, byteLength: b.length, ...(byteStride ? { byteStride } : {}) }); meri.push(b); thesi += b.length;
    accessors.push({ bufferView: views.length - 1, ...a });
    return accessors.length - 1;
  };
  ylika.forEach((_, y) => {
    const s = [], f = [], d = [];
    // meri: κι άλλα κουτιά του ίδιου στοιχείου, με δικό τους υλικό (υαλοπίνακας με πολλά τζάμια και αποστάτη)
    stoixeia.flatMap((o, id) => [o, ...(o.meri ?? [])].map(k => [k, id])).forEach(([o, id]) => {
      if (o.y !== y) return;
      const k = kouti(o.bb), i0 = s.length, kd = o.xorisKato ? [...k.d.slice(0, 18), ...k.d.slice(24)] : k.d, dd = o.anapodo ? kd.map((_, j) => kd[j - (j % 3) + [0, 2, 1][j % 3]]) : kd;   // a,b,c → a,c,b
      s.push(...k.s); f.push(...k.s.map(() => id)); d.push(...dd.map(i => i + i0));
    });
    if (!s.length) return;
    const q = kvantismeno ? s.map(p => p.map((v, a) => Math.round((v - kentro[a]) / klimaka * 32767))) : s;
    const akro = g => [0, 1, 2].map(a => g(...q.map(p => p[a])));
    primitives.push({
      attributes: {
        POSITION: vale(kvantismeno ? new Int16Array(q.flatMap(p => [...p, 0])) : new Float32Array(s.flat()), { ...(kvantismeno ? { componentType: 5122, normalized: true, byteStride: 8 } : { componentType: 5126 }), count: s.length, type: 'VEC3', min: akro(Math.min), max: akro(Math.max) }),
        _FEATURE_ID_0: vale(new Float32Array(f), { componentType: 5126, count: f.length, type: 'SCALAR' }),
      },
      indices: vale(new Uint32Array(d), { componentType: 5125, count: d.length, type: 'SCALAR' }), material: y,
    });
  });
  const features = stoixeia.map(({ bb, y, anapodo, xorisKato, meri: _, ...o }) => ({ ...o, bb, ly: ylika[y].layer, gid: o.gid ?? o.n.replace(/^.*?_/, 'gid-').replace('_', '-') }));
  const json = Buffer.from(JSON.stringify({
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, ...(kvantismeno ? { translation: kentro, scale: [klimaka, klimaka, klimaka] } : {}) }], ...(kvantismeno ? { extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'] } : {}), meshes: [{ primitives, extras: { features } }],
    materials: ylika.map(e => ({ extras: e })), accessors, bufferViews: views, buffers: [{ byteLength: thesi }],
  }));
  const kommati = (b, typos, gemisma) => {
    const g = Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, gemisma)]), h = Buffer.alloc(8);
    h.writeUInt32LE(g.length, 0); h.write(typos, 4, 'latin1');
    return Buffer.concat([h, g]);
  };
  const soma = Buffer.concat([kommati(json, 'JSON', ' '), kommati(Buffer.concat(meri), 'BIN\0', 0)]), h = Buffer.alloc(12);
  h.write('glTF', 0, 'latin1'); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + soma.length, 8);
  return Buffer.concat([h, soma]);
}

/** Όροφος στη στάθμη h: κολώνα στη μέση, τοίχος αριστερά, τζάμι δεξιά. Κάτοψη (x, y) = 3D (x, −z). */
const stoixeiaOrofou = (f, h) => [
  { n: `ΚΟΛΩΝΑ_${f}_1`, kod: `K${f}.1`, mat: 'ΣΚΥΡΟΔΕΜΑ', p: 'ΦΕΡΩΝ/ΚΟΛΩΝΕΣ', goneas: `ΣΥΝ-${f}`, ud: { PGH_ID: `pgh-${f}-1` }, y: 0, bb: [-1, h, -6, 1, h + 3, -4] },
  { n: `ΤΟΙΧΟΣ_${f}_2`, y: 0, bb: [-5, h, -10, -4.7, h + 3, 0] },
  { n: `ΤΖΑΜΙ_${f}_3`, y: 1, bb: [4.9, h + 1, -8, 5, h + 2, -2] },
];

/** ΕΠΙΛ-01: κλάση IFC και τύπος στοιχείου, μόνο όταν το ζητά το τεστ. */
const KLASEIS = [{ ifc: 'IfcColumn', typos: 'Κ 40x40' }, { ifc: 'IfcWall', typos: 'Τ 25' }, { ifc: 'IfcWindow', typos: 'Π 1' }];

/** ΣΥΓ-Δ: GlobalId (22 χαρακτήρες IFC) του στοιχείου i του ορόφου f, και τα Pset / Qto του (μόνο με dedomena3d: true). */
const gidIfc = (f, i) => `0Pgh${f}x${i}`.padEnd(22, 'Q');
const IDIOTITES_IFC = [
  { klasi: 'IfcColumn', onoma: 'Κ1', typos: 'Κ 40x40', psets: { Pset_ColumnCommon: { IsExternal: false, LoadBearing: true } }, qtos: { Qto_ColumnBaseQuantities: { Length: 3 } } },
  { klasi: 'IfcWall', onoma: 'Τ1', typos: 'Τ 25', psets: { Pset_WallCommon: { IsExternal: true, FireRating: 'REI 90' } }, qtos: { Qto_WallBaseQuantities: { NetSideArea: 29.4, Width: 0.3 } } },
  { klasi: 'IfcWindow', onoma: 'Π1', typos: 'Π 1', psets: { Pset_WindowCommon: { IsExternal: true } } },
];
const shaKeimenou = t => createHash('sha256').update(t, 'utf8').digest('hex');

export function pseytikiVasi({ finirisma = false, klasi = false, xoroi = false, akinita = false, anapodo = false, dedomena3d = false, eggrafa = false, fylla = false, anelkystiras = false, rolo = false, onomaOrofou = f => `${f}ος όροφος` } = {}) {
  const vasi = {}, orofoi = [], orofoi3d = [], ylika = [...YLIKA, ...(finirisma ? [FINIRISMA] : []), ...(anapodo ? [ANAPODO] : [])];
  for (const f of [1, 2]) {
    const h = (f - 1) * 3, st = stoixeiaOrofou(f, h).map((o, i) => (klasi ? { ...o, ...KLASEIS[i] } : o)).map((o, i) => (dedomena3d ? { ...o, gid: gidIfc(f, i) } : o));
    if (dedomena3d) {   // /dedomena3d/<έργο>/orofoi/<όροφος> = {sha, json}: sha256 του κειμένου, όπως το γράφει το dedomena3d.mjs
      const json = JSON.stringify({ ekdosi_sxhmatos: 1, orofos: { id: String(f) }, stoixeia: Object.fromEntries(IDIOTITES_IFC.map((x, i) => [gidIfc(f, i), x])) });
      vasi[`dedomena3d/${PROEPILOGI}/orofoi/${f}`] = { sha: shaKeimenou(json), json };
      orofoi3d.push({ id: String(f), sha256: shaKeimenou(json) });
    }
    if (finirisma) st.push({ n: `ΧΡΩΜΑ_${f}_4`, y: 2, bb: [-4.7, h, -10, -4.68, h + 3, 0] });
    // ΤΟΜ-ΦΟΡΑ: κέλυφος με ανάποδα τρίγωνα ΓΥΡΩ από την κολώνα (0,5 μ. γύρω της): από έξω φαίνεται μόνο αυτό, ποτέ η κολώνα
    if (anapodo) st.push({ n: `ΚΕΛΥΦΟΣ_${f}_5`, y: ylika.indexOf(ANAPODO), anapodo: true, xorisKato: anapodo === 'anoixto', bb: [-1.5, h, -6.5, 1.5, h + 3, -3.5] });
    // 3D-ΜΕΣΑ-01: ένας χώρος (IfcSpace) ανά όροφο, ανάμεσα στον τοίχο και στο τζάμι, μόνο όταν το ζητά το τεστ
    if (xoroi) st.push({ n: `ΣΑΛΟΝΙ_${f}_9`, ifc: 'IfcSpace', y: 1, bb: [-4.6, h, -9.8, 4.8, h + 2.9, -0.2] });
    // 3D-ΜΕΣΑ-01 φάση 4: ο χώρος του διαμερίσματος K-QQ-<f>.01 (κωδικός στο kod, όπως η αληθινή εξαγωγή) με δύο
    // δωμάτια μέσα του· το K-QQ-<f>.02 ΛΕΙΠΕΙ
    if (akinita) st.push(
      { n: `Διαμέρισμα Α${f}.1`, kod: `K-QQ-${f}.01`, zoni: `K-QQ-${f}.01`, gid: `akin-${f}`, ifc: 'IfcSpace.INTERNAL', y: 1, bb: [-4.6, h, -9.8, 4.8, h + 2.9, -0.2] },
      { n: `ΣΑΛΟΝΙ_${f}`, kod: `K-QQ-${f}.01-01`, gid: `dom-${f}-1`, ifc: 'IfcSpace.INTERNAL', y: 1, bb: [0.5, h, -9.6, 4.6, h + 2.9, -0.4] },
      { n: `ΥΠΝΟΔΩΜΑΤΙΟ_${f}`, kod: `K-QQ-${f}.01-02`, gid: `dom-${f}-2`, ifc: 'IfcSpace.INTERNAL', y: 1, bb: [-4.4, h, -9.6, -2, h + 2.9, -6] });
    // ΦΥΛ-ΚΟΥΤΙΑ-01: φύλλο κουφώματος με τους δύο μεντεσέδες του στη ΜΟΡΦΗ του GLB του έργου: μεντεσέδες ΜΕΣΑ στο πάχος
    // (έκκεντροι προς την όψη +x), δίπλα στο άκρο του πλάτους, χωρίς πεδίο fora· μόνο όταν το ζητά το τεστ
    if (fylla) st.push(
      { n: 'ΑΝΟΙΓΟΜΕΝΟ_ΦΥΛΛΟ_1', ifc: 'IfcMember', gid: `fyllo-${f}`, y: 1, bb: [0, h + 0.144, -9.6, 0.07, h + 2.243, -9.0] },
      { n: 'ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ_1', ifc: 'IfcDiscreteAccessory', gid: `menteses-pano-${f}`, y: 1, bb: [0.051, h + 2.142, -9.613, 0.062, h + 2.234, -9.6] },
      { n: 'ΜΕΝΤΕΣΕΣ_ΚΑΤΩ_1', ifc: 'IfcDiscreteAccessory', gid: `menteses-kato-${f}`, y: 1, bb: [0.051, h + 0.153, -9.613, 0.062, h + 0.245, -9.6] });
    // ΚΙΝ-03: θάλαμος ανελκυστήρα (IfcTransportElement.ELEVATOR) στον 1ο, με κατακόρυφη PRISMATIC στο `arth` όπως τη
    // γράφει η glb-arthroseis (όρια 0..3 μ. = οι στάθμες L των δύο ορόφων)· μόνο όταν το ζητά το τεστ.
    // anelkystiras: 'choris-arth' (εισιτήριο 724) = θάλαμος χωρίς Pset PAGONIS_Arthrosi, όπως το σημερινό IFC του έργου
    if (anelkystiras && f === 1) st.push({ n: 'ΘΑΛΑΜΟΣ_1', ifc: 'IfcTransportElement.ELEVATOR', gid: 'thalamos-1', y: 1, bb: [3, h + 0.02, -3, 4.5, h + 2.3, -1.5],
      ...(anelkystiras === 'choris-arth' ? {} : { arth: [{ JointType: 'PRISMATIC', AxisLocation: [3.75, h, -2.25], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 3, DefaultValue: 0, Mode: 'ANOIGMA' }] }) });
    // Ρολό με κόμβο κουρτίνας χωρίς γεωμετρία (οι γονείς μόνο στο `goneis` του index), μόνο όταν το ζητά το τεστ
    if (rolo && f === 1) st.push(...[['ΚΟΥΤΙ', 'rolo-1', 2.2, 2.5], ['ΦΥΛΛΑΡΑΚΙ-1', 'kourtina-1', 1.2, 2.2], ['ΦΥΛΛΑΡΑΚΙ-2', 'kourtina-1', 0.2, 1.2]]
      .map(([n, goneas, z0, z1]) => ({ n, gid: `gid-${n}`, goneas, ifc: 'IfcShadingDevice.USERDEFINED', y: 0, bb: [2, h + z0, -9, 3, h + z1, -8.9] })));
    // rolo: 'stoiva' = το ίδιο ρολό με δύο οδηγούς, άρθρωση ROLL στα φυλλαράκια (γονέας το κουτί, όπως στην εξαγωγή) και παραμέτρους τύπου: σχεδιάζεται σαν στοίβα
    if (rolo === 'stoiva' && f === 1) {
      const arth = [{ JointType: 'ROLL', AxisLocation: [2.5, h + 2.2, -8.95], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 2, DefaultValue: 0, Mode: 'TYLIGMA', ParentGlobalId: 'gid-ΚΟΥΤΙ' }];
      const par = { SlatHeight: 0.1, SlatThickness: 0.02, SlatPitch: 0.1, GuideWidth: 0.1, DepthDirection: [0, 0, 1], SlatProfile: [[-0.01, 0], [0.01, 0], [0.01, 0.1], [-0.01, 0.1]] };
      for (const o of st) if (o.n.startsWith('ΦΥΛΛΑΡΑΚΙ')) { o.arth = arth; o.rolo = par; }
      st.push(...[[1, 2, 2.1], [2, 2.9, 3]].map(([k, x0, x1]) => ({ n: `ΟΔΗΓΟΣ-${k}`, gid: `gid-ΟΔΗΓΟΣ-${k}`, goneas: 'rolo-1', ifc: 'IfcShadingDevice.USERDEFINED', y: 0, bb: [x0, h + 0.2, -9, x1, h + 2.2, -8.9] })));
    }
    const b = glb(st, ylika), sha = createHash('sha256').update(b).digest('hex');
    vasi[`montela/${PROEPILOGI}/${f}`] = JSON.stringify({ sha, b64: b.toString('base64') });
    orofoi.push({ id: String(f), onoma: onomaOrofou(f), stathmes: { L: h, tomi: h + 1 }, bbox: [-5, h, -10, 5, h + 3, 0], trigwna: 36, sha256: sha });
  }
  vasi[`montela/${PROEPILOGI}/index`] = JSON.stringify({
    orofoi, layers: Object.fromEntries(ylika.map(y => [y.layer, y.layer_rgb])), materials: ylika, pigi: { eggrafo: 'ΔΟΚΙΜΗ.ifc', xronos: '2026-12-17' },
    ...(rolo ? { goneis: [{ gid: 'rolo-1', ifc: 'IfcShadingDevice.SHUTTER', goneas: null }, { gid: 'kourtina-1', ifc: 'IfcShadingDevice.USERDEFINED', goneas: 'rolo-1' }] } : {}),
  });
  if (dedomena3d) {   // index: όροφοι με το sha256 τους + ένας IfcGrid με το σχήμα του pagonis-bim (σημεία ΗΔΗ σε συντεταγμένες σελίδας: x, z_ifc, −y_ifc)
    const ax = (etiketa, omada, arxi, telos) => ({ etiketa, omada, kampyli: 'IfcPolyline', arxi, telos });
    const json = JSON.stringify({ ekdosi_sxhmatos: 1, orofoi: orofoi3d, kanavos: [{ global_id: '2aBcDeFgHiJkLmNoPq$T_4', onoma: 'Κάναβος', orofos: null, axones: [
      ax('Α', 'U', [-5, 0, 0], [-5, 0, -10]), ax('Β', 'U', [5, 0, 0], [5, 0, -10]), ax('1', 'V', [-5, 0, 0], [5, 0, 0]), ax(null, 'V', [-5, 0, -10], [5, 0, -10])] }],
      // ΣΥΓ-08: IfcDocumentReference του τοίχου (στοιχείο 1 του 1ου ορόφου)· ένας ασφαλής σύνδεσμος, ένας javascript:, ένας τοπικός
      ...(eggrafa ? { eggrafa: [
        { kleidi: 'd1', eidos: 'IfcDocumentReference', tautotita: 'ΤΠ-01', onoma: 'Τεχνική περιγραφή', topothesia: 'https://example.com/tp.pdf', stoixeia: [gidIfc(1, 1)] },
        { kleidi: 'd2', eidos: 'IfcDocumentReference', tautotita: null, onoma: 'Κακός σύνδεσμος', topothesia: 'javascript:alert(1)', stoixeia: [gidIfc(1, 1)] },
        { kleidi: 'd3', eidos: 'IfcDocumentReference', tautotita: null, onoma: 'Σχέδιο κολώνας', topothesia: 'https://example.com/k.pdf', stoixeia: [gidIfc(1, 0)] }] } : {}) });
    vasi[`dedomena3d/${PROEPILOGI}/index`] = { sha: shaKeimenou(json), json };
  }
  const orofos = f => ({
    st: 'ok', badge: `${f}0,00`, note: `Σημείωση ${f}`, tab: { cols: ['Χώρος', 'τ.μ.'], rows: [[`Διαμέρισμα ${f}`, f * 10.5]] },
    ...(akinita ? { tab2: { t: 'Δόμηση ανά διαμέρισμα', cols: ['Διαμ.', 'ΔΟΜΗΣΗ'], rows: [[`K-QQ-${f}.01`, 62.2], [`K-QQ-${f}.02`, 61.4], ['Σύνολο Α', 123.6]], gr: [`apt-K-QQ-${f}.01`, `apt-K-QQ-${f}.02`, null] } } : {}),
    items: { dom: [{ g: 'P', s: 'a', p: [[-5, 0], [-2, 0], [-2, 10], [-5, 10]], a: 30, t: `Δ${f}`, i: { t: `Δόμηση ${f}`, st: 'ok', l: [`Εμβαδόν ${f}`] } }] },
  });
  vasi[`erga/${PROEPILOGI}`] = {
    ergo: JSON.stringify({ id: PROEPILOGI, titlos: 'Δοκιμή', defFloor: 1, arxeia: ['katopsi.js', 'elegxos_nok.js'], orofoi: [1, 2].map(f => ({ f, name: `${f}ΟΣ`, bbox: [-5, 0, 5, 10] })) }),
    katopsi: JSON.stringify({ layers: [{ id: 'base', name: 'Κάτοψη', sw: '#999', key: 'κ', z: 1 }], floors: Object.fromEntries([1, 2].map(f => [f, { base: [{ k: 'wall', s: [[-5, 0, 5, 0, 5, 10, -5, 10, -5, 0]] }], texts: [], model: [] }])) }),
    elegxoi: { nok: JSON.stringify({
      id: 'nok', titlos: 'ΝΟΚ', syntomo: 'ΝΟΚ', defv: 'm', ekdoxes: [], nomos: {}, styles: { a: { f: '#8fd3ff', c: '#0a2540', w: 1 } },
      layers: [{ id: 'dom', name: 'Δόμηση', sw: '#8fd3ff', key: 'δ', z: 2 }],
      V: { m: { headline: 'Δόμηση **30,00**', subline: 'δοκιμή', plot: { st: 'ok', badge: '30' }, orofoi: { 1: orofos(1), 2: orofos(2) } } },
    }) },
  };
  return vasi;
}
