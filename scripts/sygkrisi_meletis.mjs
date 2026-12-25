// Σύγκριση «αντίγραφο της μελέτης (walls3d / beams / lintels) ↔ IFC» για κάθε ακίνητο του έργου, με το κοινό module
// public/v3/sygkrisi_meletis.js. Διαβάζει τοπικά τα JSON των μελετών ("meletes") και τα GLB του μοντέλου ("montela")
// του config.json, με το ίδιο πλαίσιο που στήνει η σελίδα μελέτης (plaisioMeletis). Τυπώνει ΜΟΝΟ αριθμούς ανά ακίνητο
// (καμία ονομασία ή GlobalId). Μόνο ανάγνωση.
//   node scripts/sygkrisi_meletis.mjs <ergo> [--thesi εκ.] [--ypsos εκ.] [--json]
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fakelosMeleton, fakelosMontelon, listaMeleton } from './koina.mjs';
import { featuresGlb } from '../public/v3/bytes_glb.js';
import { plaisioMeletis, stathmiDapedou } from '../public/v3/stroseis_meletis.js';
import {
  ANOXI_SYGKRISIS, perioxiMeletis, stoixeiaIfc, stoixeiaMeletis, sygkrise, synopsi,
} from '../public/v3/sygkrisi_meletis.js';

/** Η σύγκριση ενός ακινήτου. `domatia`: τα δωμάτια (IfcSpace) του GLB δωματίων, για ταύτιση όπως στη σελίδα· προαιρετικό. → {kodikos, ok, minima?, pigi?, synopsi?} */
export function sygkrisiAkinitou({ kodikos, D, xoroi, domatia = [], euretirio, orofoiFeats, anoxi = ANOXI_SYGKRISIS }) {
  const xoros = xoroi.find(f => String(f.kod ?? '').trim() === kodikos);
  if (!xoros) return { kodikos, ok: false, minima: 'ο χώρος του ακινήτου λείπει από το μοντέλο' };
  const fo = euretirio?.orofoi?.find(o => String(o.id) === String(xoros.f));
  const pl = plaisioMeletis(D, [...xoroi, ...domatia.filter(d => String(d?.f) === String(xoros.f))], { kwd: kodikos, ffl: stathmiDapedou(fo) });
  if (!pl.ok) return { kodikos, ok: false, minima: pl.minima };
  const meleti = stoixeiaMeletis(D);
  const ifc = stoixeiaIfc(orofoiFeats(xoros.f), pl, { perioxi: perioxiMeletis(meleti) });
  const r = sygkrise(meleti, ifc, { anoxi });
  return { kodikos, ok: true, pigi: pl.pigi, metatopisi: r.metatopisi, synopsi: synopsi(r), diafores: r.diafores };
}

function timi(args, onoma, proepilogi) {
  const i = args.indexOf(onoma);
  if (i < 0) return proepilogi;
  const v = Number(args[i + 1]);
  if (!Number.isFinite(v) || v < 0) throw new Error(`το ${onoma} θέλει μη αρνητικό αριθμό (εκ.)`);
  return v;
}

function main(args) {
  const ergo = args[0];
  const anoxi = { thesi: timi(args, '--thesi', ANOXI_SYGKRISIS.thesi), ypsos: timi(args, '--ypsos', ANOXI_SYGKRISIS.ypsos) };
  const meletes = fakelosMeleton(ergo), montela = fakelosMontelon(ergo);
  if (!meletes || !montela) throw new Error(`Το έργο «${ergo}» θέλει "meletes" και "montela" στο config.json`);
  const xoroi = featuresGlb(readFileSync(join(montela, 'montelo_3d_xoroi.glb')));
  const euretirio = JSON.parse(readFileSync(join(montela, 'montelo_3d_index.json'), 'utf8'));
  const arxDom = euretirio.domatia?.arxeio && join(montela, basename(String(euretirio.domatia.arxeio)));
  const domatia = arxDom && existsSync(arxDom) ? featuresGlb(readFileSync(arxDom)) : [];
  const mnimi = new Map();
  const orofoiFeats = f => {
    if (!mnimi.has(f)) mnimi.set(f, featuresGlb(readFileSync(join(montela, `montelo_3d_${f}.glb`))));
    return mnimi.get(f);
  };
  const apotelesmata = listaMeleton(meletes).map(({ arxeio, kodikos }) => sygkrisiAkinitou({
    kodikos, D: JSON.parse(readFileSync(join(meletes, arxeio), 'utf8')), xoroi, domatia, euretirio, orofoiFeats, anoxi,
  }));
  if (args.includes('--json')) { console.log(JSON.stringify({ anoxi, apotelesmata }, null, 1)); return; }
  console.log(`Ανοχή: θέση ${anoxi.thesi} εκ., ύψος ${anoxi.ypsos} εκ. Ανά κατηγορία: πλήθος μελέτη/IFC · περιοχές μόνο στη μελέτη (εκ.²) · μόνο στο IFC (εκ.²) · ύψος (μέγ. εκ.) · χωρίς IFC`);
  for (const a of apotelesmata) {
    if (!a.ok) { console.log(`${a.kodikos}: —, ${a.minima}`); continue; }
    const t = Object.entries(a.synopsi).map(([k, s]) =>
      `${k} ${s.meleti}/${s.ifc} · ${s.mono_meleti} (${s.embado_meleti}) · ${s.mono_ifc} (${s.embado_ifc}) · ${s.ypsos} (${s.megisto_ypsos}) · ${s.xoris_ifc}`);
    console.log(`${a.kodikos} [${a.pigi} ${a.metatopisi.dx},${a.metatopisi.dy}]: ${t.join(' | ')}`);
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
