// Φανταστικό μοντέλο για τη σελίδα «3D Κατασκευής»: δύο κτίρια δίπλα δίπλα, δύο όροφοι με φέροντα, κούφωμα και μάρμαρο, καλούπι ανά
// κτίριο στον 1ο, δίκτυα σε δικό τους πακέτο.
import { createHash } from 'node:crypto';
import { glb } from './selida_pseytika.mjs';

const ylika = l => l.map(([layer, rgb]) => ({ layer, layer_rgb: rgb, yliko_rgb: rgb, tzami: false, kleisto: true }));
const OROFOU = ylika([['ΦΕΡΩΝ', '#c83c3c'], ['ΚΟΥΦΩΜΑΤΑ', '#7fb0cc'], ['ΣΚΑΛΕΣ', '#b8a58c'], ['ΕΡΚΕΡ', '#c9b79c']]);
/** Το ίδιο επίπεδο στο πακέτο με μεταλλικά στηρίγματα. */
export const METALLIKA = ly => ly.replace('ΚΑΛΟΥΠΙ_', 'ΚΑΛΟΥΠΙ_ΜΕΤΑΛΛΙΚΑ_');
export const KAL = k => `ΚΑΛΟΥΠΙ_ΚΟΛΟΝΕΣ_${k}`, DIAK = (eidos, k) => `ΔΙΑΚΟΣΜΗΤΙΚΑ_${eidos}_${k}`, KYRIA = k => `ΚΑΛΟΥΠΙ_ΚΥΡΙΑ_ΞΥΛΑ_${k}`, HM = 'ΗΜ_ΥΔΡΕΥΣΗ_ΚΡΥΟ';

const orofos = h => ['', 'T2_'].flatMap((p, k) => {
  const x = 12 * k;
  return [
    ...[0, 5].flatMap(a => [0, 5].map(b => ({ n: `${p}ΚΟΛΩΝΑ_${a}${b}_${h}`, ifc: 'IfcColumn.COLUMN', y: 0, bb: [x + a, h, -b - 0.4, x + a + 0.4, h + 2.6, -b] }))),
    { n: `${p}ΠΛΑΚΑ_${h}`, ifc: 'IfcSlab.FLOOR', y: 0, bb: [x, h - 0.2, -5.4, x + 5.4, h, 0] },
    { n: `${p}ΠΑΡΑΘΥΡΟ_${h}`, ifc: 'IfcWindow.WINDOW', y: 1, bb: [x + 1, h + 0.5, -0.1, x + 4, h + 2, 0] },
    { n: `${p}ΠΛΑΚΑ_ΕΡΚΕΡ_${h}`, ifc: 'IfcSlab.FLOOR', mat: 'ΣΚΥΡΟΔΕΜΑ', y: 3, bb: [x + 1, h - 0.2, 0, x + 4, h, 1] },
    { n: `${p}ΤΟΙΧΟΣ_ΕΡΚΕΡ_${h}`, ifc: 'IfcWall.STANDARD', mat: 'ΤΟΥΒΛΟ', y: 3, bb: [x + 1, h, 0.8, x + 4, h + 1, 1] },
    { n: `${p}ΠΑΤΗΜΑ_${h}`, ifc: 'IfcCovering.FLOORING', y: 2, bb: [x + 2, h, -4, x + 3, h + 0.05, -3] },
  ];
});
const kaloupi = (k, epipedo = x => x) => {
  const x = k === 'T1' ? 0 : 12, idiotites = { perigrafi: '4 τεμάχια, 5×10', psets: { PGE_Kaloupi: { Κτίριο: k, 'Συνολικό μήκος (μ.)': '10,40' } } };
  return [[
    ...[0, 5].flatMap(a => [0, 5].map(b => ({ n: `Καλούπι κολόνας · ${a}${b}`, ifc: 'IfcMember', y: 0, idiotites, bb: [x + a - 0.1, 0, -b - 0.5, x + a + 0.5, 2.4, -b + 0.1] }))),
    ...[1, 2, 3, 4].map(a => ({ n: `Κύριο ξύλο · ${a}`, ifc: 'IfcMember', y: 1, idiotites, bb: [x + a, 2.5, -5.4, x + a + 0.1, 2.6, 0] })),
  ], ylika([[epipedo(KAL(k)), '#d9a441'], [epipedo(KYRIA(k)), '#a86f32']])];
};

/** Το ίδιο ευρετήριο, χωρίς το καλούπι ενός κτιρίου. */
export const xorisKaloupi = (idx, k) => ({ ...idx, orofoi: idx.orofoi.filter(o => o.id !== `kal_${k}_0`), synoda: idx.synoda.filter(s => s.paketo !== `kal_${k}_0`) });

/** GlobalId με έγκυρη μορφή IFC για το στοιχείο i του αρχείου id. */
export const GID = (id, i) => `0${id}_${i}`.padEnd(22, 'Z');

/** metallika: κτίρια με δεύτερο πακέτο καλουπιού στο ισόγειο. diakosmitika: κτίρια με διακοσμητικά, ένα πακέτο σοβά και ένα σκελετού ανά όροφο. → { idx, vasi }: το ευρετήριο, και η «βάση» του έργου με όλα τα αρχεία. */
export function fantastikoMontelo(ergo = 'dokimi', { metallika = [], diakosmitika = [], tritos = false } = {}) {
  const vasi = {}, orofoi = [], materials = [...OROFOU];
  const vale = (id, onoma, stathmes, st, y) => {
    const b = glb(st.map((o, i) => ({ gid: GID(id, i), ...o })), y), sha = createHash('sha256').update(b).digest('hex');
    const akro = i => [0, 1, 2].map(a => (i ? Math.max : Math.min)(...st.map(o => o.bb[a + 3 * i])));
    vasi[`montela/${ergo}/${id}`] = JSON.stringify({ sha, b64: b.toString('base64') });
    orofoi.push({ id, onoma, stathmes, bbox: [...akro(0), ...akro(1)], trigwna: 12 * st.length, sha256: sha, ...(y === OROFOU && { ktiria: [['T1', st.length / 2], ['T2', st.length / 2]] }) });
    if (y !== OROFOU) materials.push(...y);
  };
  vale('0', 'Ισόγειο', { L: 0, tomi: 1 }, orofos(0), OROFOU);
  vale('1', '1ος όροφος', { L: 3, tomi: 4 }, orofos(3), OROFOU);
  if (tritos) vale('2', '2ος όροφος', { L: 6, tomi: 7 }, orofos(6), OROFOU);
  for (const k of ['T1', 'T2']) vale(`kal_${k}_0`, `Καλούπια ${k}`, {}, ...kaloupi(k));
  for (const k of metallika) { vale(`kal_${k}_0_m`, `Καλούπια ${k} μεταλλικά`, {}, ...kaloupi(k, METALLIKA)); orofoi.at(-1).ekdoxi = 'metallika'; }
  const synodaD = diakosmitika.flatMap(k => ['0', '1'].flatMap(o => [['diak', ['ΣΟΒΑΣ']], ['diak_sk', ['ΣΚΕΛΕΤΟΣ', 'ΤΣΙΜΕΝΤΟΣΑΝΙΔΑ', 'ΑΓΚΥΡΙΑ']]].map(([p, eidi]) => {
    const paketo = `${p}_${k}_${o}`, epipeda = eidi.map(e => DIAK(e, k)), x = k === 'T1' ? 0 : 12, h = 3 * o;
    vale(paketo, `Διακοσμητικά ${k}`, {}, epipeda.map((_, y) => ({ n: `${eidi[y]}_${o}`, ifc: 'IfcCovering.CLADDING', y, bb: [x + 6, h, -2, x + 6.4 - 0.1 * y, h + 2.6, -1] })), ylika(epipeda.map(ly => [ly, '#b8b0a0'])));
    return { paketo, me: [o], epipeda };
  })));
  vale('hm', 'Η/Μ', {}, [{ n: 'ΣΩΛΗΝΑΣ', ifc: 'IfcPipeSegment', y: 0, bb: [0, 0.1, -5, 5, 0.2, -4.9] }], ylika([[HM, '#3070d0']]));
  const idx = {
    orofoi, materials, layers: Object.fromEntries(materials.map(m => [m.layer, m.layer_rgb])),
    pigi: { eggrafo: 'ΔΟΚΙΜΗ.ifc', ktiria: ['T1', 'T2'].map(ktirio => ({ ktirio, arxeio: `${ktirio}.ifc`, sha256: 'a'.repeat(64) })) },
    synoda: [...['T1', 'T2'].map(k => ({ paketo: `kal_${k}_0`, me: ['0'], epipeda: [KAL(k), KYRIA(k)] })), ...metallika.map(k => ({ paketo: `kal_${k}_0_m`, me: ['0'], epipeda: [KAL(k), KYRIA(k)].map(METALLIKA) })), ...synodaD, { paketo: 'hm', me: ['0', '1'], epipeda: [HM] }],
    metriseis_epipedon: { [HM]: { ogkos_m3: 1 } }, xoroi: { sha256: 'b'.repeat(64) }, koufomata: {},
  };
  vasi[`montela/${ergo}/index`] = JSON.stringify(idx);
  return { idx, vasi };
}
