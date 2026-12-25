// Κοινά των τεστ του εμπλουτισμού GLB (glb_klasi.test.mjs, glb_arthroseis.test.mjs, sygxronismos.test.mjs): συνθετικά GLB και
// ψεύτικες εντολές glb-klasi / glb-arthroseis του pagonis-bim, σε JS, με το ίδιο συμβόλαιο. Κανένα πραγματικό IFC.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const sha = b => createHash('sha256').update(b).digest('hex');
const pigiIfc = ifc => ({ arxeio: basename(ifc), sha256: sha(readFileSync(ifc)) });
/** Η εγγραφή του index για ένα GLB: όροφος, ή χώροι / δωμάτια. */
const eggrafiIndex = (ix, a) => ix.orofoi.find(x => `montelo_3d_${x.id}.glb` === a) ?? ['xoroi', 'domatia'].map(k => ix[k]).find(x => x?.arxeio === a);

// ---- GLB 2.0 (ISO/IEC 12113:2022): header + JSON chunk + BIN chunk
export function grapseGlb(js, bin) {
  let j = Buffer.from(JSON.stringify(js), 'utf8');
  j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 0x20)]);
  const kef = (n, t) => { const b = Buffer.alloc(8); b.writeUInt32LE(n, 0); b.writeUInt32LE(t, 4); return b; };
  const soma = Buffer.concat([kef(j.length, 0x4E4F534A), j, kef(bin.length, 0x004E4942), bin]);
  const h = Buffer.alloc(12); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + soma.length, 8);
  return Buffer.concat([h, soma]);
}
export function diavaseGlb(b) {
  const n = b.readUInt32LE(12);
  const js = JSON.parse(b.subarray(20, 20 + n).toString('utf8'));
  return { js, bin: b.subarray(20 + n + 8) };
}

const IFC = { G1: ['IfcWall.STANDARD', 'Τοίχος 25', null], G2: ['IfcRailing.NOTDEFINED', 'Κάγκελο', 'G9'] };

/** Ψεύτικη glb-klasi: ίδιο συμβόλαιο με την πραγματική (pagonis_bim/glb_klasi/emploutismos.py). */
export function pseytikiGlbKlasi(eisodos, exodos, { xalase, ifc } = {}) {
  mkdirSync(exodos);
  const ix = JSON.parse(readFileSync(join(eisodos, 'montelo_3d_index.json'), 'utf8'));
  const synolo = { glb: 0, features: 0, me_gid: 0, agnosta_gid: 0, alla_chunks_idia: xalase !== 'bin' };
  for (const a of readdirSync(eisodos).filter(x => /^montelo_3d_.+\.glb$/.test(x)).sort()) {
    const { js, bin } = diavaseGlb(readFileSync(join(eisodos, a)));
    for (const ft of js.meshes[0].extras.features) {
      synolo.features++;
      if (!ft.gid) continue;
      synolo.me_gid++;
      [ft.ifc, ft.typos, ft.goneas] = IFC[ft.gid] ?? (synolo.agnosta_gid++, [null, null, null]);
    }
    const neo = grapseGlb(js, bin);
    writeFileSync(join(exodos, a), neo);
    synolo.glb++;
    const o = eggrafiIndex(ix, a);
    if (o) { o.bytes = neo.length; o.sha256 = xalase === 'sha' ? '0'.repeat(64) : sha(neo); }
  }
  const pigi_ifc = pigiIfc(ifc);
  ix.pigi = { ...ix.pigi, sha256: pigi_ifc.sha256 };   // όπως η πραγματική: το ανέβασμα το επαναφέρει (ΑΝΕΒ-ΑΡΘ-01)
  writeFileSync(join(exodos, 'montelo_3d_index.json'), JSON.stringify(ix, null, 1));
  writeFileSync(join(exodos, 'glb_klasi.json'), JSON.stringify({ v: 1, pigi_ifc, synolo }));
}

export const ARTH = [{ JointType: 'Revolute', AxisLocation: [0, 0, 0], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 90 }];

/** Ψεύτικη glb-arthroseis: ίδιο συμβόλαιο με την πραγματική (pagonis_bim, docs/entoles/glb-arthroseis.md): `arth` στο G2,
 *  τα άλλα αρχεία της εισόδου αντιγράφονται, αναφορά glb_arthroseis.json. `xalase`: τι χαλάει επίτηδες. */
export function pseytikiGlbArthroseis(eisodos, exodos, { ifc, xalase, provlimata = [] } = {}) {
  mkdirSync(exodos);
  const ix = JSON.parse(readFileSync(join(eisodos, 'montelo_3d_index.json'), 'utf8'));
  for (const a of readdirSync(eisodos)) {
    if (!/^montelo_3d_.+\.glb$/.test(a)) { writeFileSync(join(exodos, a), readFileSync(join(eisodos, a))); continue; }
    const { js, bin } = diavaseGlb(readFileSync(join(eisodos, a)));
    const { features } = js.meshes[0].extras;
    for (const ft of features) if (ft.gid === 'G2') ft.arth = ARTH;
    if (xalase === 'seira') features.reverse();
    if (xalase === 'leipei') features.pop();
    const neo = grapseGlb(js, xalase === 'bin' ? Buffer.from(bin.map(x => x ^ 1)) : bin);
    writeFileSync(join(exodos, a), neo);
    Object.assign(eggrafiIndex(ix, a), { bytes: neo.length, sha256: xalase === `sha:${a}` ? '0'.repeat(64) : sha(neo) });
  }
  const pigi_ifc = pigiIfc(ifc), pedia = ['arth'];
  Object.assign(ix, { pigi: { ...ix.pigi, sha256: pigi_ifc.sha256 }, pedia });
  writeFileSync(join(exodos, 'montelo_3d_index.json'), JSON.stringify(ix, null, 1));
  if (xalase !== 'anafora') writeFileSync(join(exodos, 'glb_arthroseis.json'), JSON.stringify({ v: 1, pigi_ifc, pedia, glb: [], provlimata }));
}

/** Συνθετικό μοντέλο 3D μέσα στον (άδειο) φάκελο R: όροφοι 0 και st, και με `xoroi` το GLB των χώρων. */
export function stisimoGlb(R, { pigi, xoroi = false } = {}) {
  const m = join(R, 'ΜΟΝΤΕΛΟ_3D');
  mkdirSync(m);
  const orofoi = [], ekstra = {};
  for (const [id, gids] of [['0', ['G1', null]], ['st', ['G2', 'G7']], ...(xoroi ? [['xoroi', ['G8']]] : [])]) {
    const js = { asset: { version: '2.0' }, meshes: [{ extras: { features: gids.map((gid, i) => ({ onoma: `x${i}`, ...(gid ? { gid } : {}) })) } }] };
    const b = grapseGlb(js, Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]));
    writeFileSync(join(m, `montelo_3d_${id}.glb`), b);
    if (id === 'xoroi') ekstra.xoroi = { arxeio: 'montelo_3d_xoroi.glb', bytes: b.length, sha256: sha(b) };
    else orofoi.push({ id, bytes: b.length, sha256: sha(b) });
  }
  writeFileSync(join(m, 'montelo_3d_index.json'), JSON.stringify({ v: 1, pigi, orofoi, ...ekstra }, null, 1));
  const ifc = join(R, 'model.ifc');
  writeFileSync(ifc, 'ISO-10303-21;');
  const tmp = join(R, 'tmp');
  mkdirSync(tmp);
  const rythm = { ifc, python: process.execPath, pagonis_bim: R };
  const fotografia = () => Object.fromEntries(readdirSync(m).map(a => [a, sha(readFileSync(join(m, a)))]));
  return { R, m, ifc, tmp, rythm, fotografia };
}
