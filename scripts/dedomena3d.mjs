// Ανέβασμα των δεδομένων 3D (ΣΥΓ-Δ, εξαγωγή του pagonis-bim):
//   node scripts/dedomena3d.mjs <ergo> [--fakelos=<φάκελος>] [--elegxos | --dokimi | --epalithefsi]
// Ο φάκελος: από τη γραμμή εντολών, τη μεταβλητή DEDOMENA3D_FAKELOS ή το "dedomena3d" του έργου στο config.json (τότε το τρέχει και το
// αυτόματο ανέβασμα, sygxronismos.mjs, ADR-0042)· καμία διαδρομή δεδομένων δεν μπαίνει στο repo.
// Αρχεία του φακέλου: dedomena_3d_index.json και dedomena_3d_<όροφος>.json (ένα ανά όροφο του index)·
// προαιρετικά και ids_apotelesma.json (ΣΥΓ-09, έλεγχος IDS του pagonis-bim, ekdosi_sxhmatos 1).
// Στη βάση (μόνο αυτό το script γράφει· ο client έχει .write = false, βλ. database.rules.json):
//   /dedomena3d/<έργο>/index          = {"sha": <sha256 του αρχείου>, "json": <το αρχείο ως κείμενο>}
//   /dedomena3d/<έργο>/orofoi/<όροφος> = {"sha": <sha256 του αρχείου>, "json": <το αρχείο ως κείμενο>}
//   /dedomena3d/<έργο>/ids            = {"sha": <sha256 του αρχείου>, "json": <το αρχείο ως κείμενο>}   (μόνο όταν υπάρχει)
// Η βάση γίνεται ίδια με τον φάκελο: ids που λείπει από τον φάκελο σβήνεται (παλιό αποτέλεσμα σε νέο μοντέλο παραπλανά) και γράφεται
// στην έξοδο, όπως και οι περιττοί όροφοι. Όλα σε ΜΙΑ εγγραφή (ή όλα ή τίποτα), και μετά ολόκληρη η βάση διαβάζεται πίσω και συγκρίνεται.
// Το sha κάθε ορόφου πρέπει να είναι αυτό του index (orofoi[].sha256).
// Ζευγάρι με το μοντέλο 3D ("montela"): τα δύο index πρέπει να γράφουν το ίδιο pigi_ifc.sha256, αλλιώς σφάλμα πριν από κάθε σύνδεση.
// --elegxos ή --dokimi: δεν συνδέεται πουθενά· τυπώνει τι θα ανέβαινε. --epalithefsi: μόνο διαβάζει τη βάση και συγκρίνει.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDEX_MONTELOU, RIZA, fakelosMontelon, firebase, kyrio, mePrososrino } from './koina.mjs';
import { diavaseConfig } from './rythmiseis.mjs';

export const INDEX_DEDOMENON = 'dedomena_3d_index.json';
export const ORIO_INDEX = 1_000_000;     // ίδια με το database.rules.json (μήκος κειμένου)
export const ORIO_OROFOU = 9_000_000;
export const APOTELESMA_IDS = 'ids_apotelesma.json';
export const ORIO_IDS = 2_000_000;
export const SIMA_IDS_SVISTIKE = 'ο έλεγχος IDS σβήστηκε από τη σελίδα';
const OROFOS = /^[A-Za-z0-9_-]{1,20}$/;
const SHA = /^[0-9a-f]{64}$/;
export const sha256 = keimeno => createHash('sha256').update(keimeno, 'utf8').digest('hex');

/** Ο φάκελος των δεδομένων 3D ("dedomena3d" στο config.json), ή null αν το έργο δεν έχει. */
export function fakelosDedomenon3d(ergo) {
  const { erga } = diavaseConfig(RIZA), e = Object.hasOwn(erga ?? {}, ergo) ? erga[ergo] : null;
  if (!e) throw new Error(`Το έργο «${ergo}» δεν υπάρχει στο config.json`);
  const f = e.dedomena3d;
  if (f == null) return null;
  if (typeof f !== 'string' || !f) throw new Error(`Το "dedomena3d" του έργου «${ergo}» στο config.json δεν είναι φάκελος`);
  return f;
}

/** Τα αρχεία που μετρά το αυτόματο ανέβασμα: το index, κάθε όροφος και, αν υπάρχει, το αποτέλεσμα IDS. */
export const arxeiaDedomenon3d = fakelos => [INDEX_DEDOMENON,
  ...readdirSync(fakelos).filter(a => (/^dedomena_3d_.+\.json$/.test(a) && a !== INDEX_DEDOMENON) || a === APOTELESMA_IDS).sort()];

/** Μοντέλο 3D και δεδομένα 3D βγήκαν από το ίδιο IFC; Σφάλμα όταν όχι, και όταν ένα από τα δύο δεν γράφει το αποτύπωμά του: ποτέ εικασία. */
export function elegxosZeugous(montelo, dedomena) {
  const [m, d] = [montelo, dedomena].map(ix => ix?.pigi_ifc?.sha256);
  const leipei = [!SHA.test(String(m)) && INDEX_MONTELOU, !SHA.test(String(d)) && INDEX_DEDOMENON].filter(Boolean);
  const telos = 'Δεν ανεβαίνει ούτε το μοντέλο 3D ούτε τα δεδομένα του.';
  if (leipei.length) throw new Error(`δεν φαίνεται αν το μοντέλο 3D και τα δεδομένα 3D είναι από το ίδιο IFC: λείπει το pigi_ifc.sha256 από ${leipei.join(' και ')}. ${telos}`);
  if (m !== d) throw new Error(`το μοντέλο 3D και τα δεδομένα 3D είναι από άλλο IFC (${m.slice(0, 12)} και ${d.slice(0, 12)}). ${telos}`);
}

function diavase(fakelos, arxeio, orio) {
  const keimeno = readFileSync(join(fakelos, arxeio), 'utf8').replace(/^﻿/, '');
  try { JSON.parse(keimeno); } catch (e) { throw new Error(`${arxeio}: μη έγκυρο JSON (${e.message})`); }
  if (keimeno.length > orio) throw new Error(`${arxeio}: ${keimeno.length} χαρακτήρες, πάνω από το όριο ${orio}`);
  return keimeno;
}

/** Διαβάζει και ελέγχει τον φάκελο. → {index: {sha, json}, orofoi: {id: {sha, json}}, ids: {sha, json} | null}. Σφάλμα σε κάθε ασυμφωνία. */
export function etoimase(fakelos) {
  if (!fakelos || !existsSync(fakelos)) throw new Error('δεν βρέθηκε ο φάκελος των δεδομένων 3D· δώσε τον με --fakelos=<φάκελος>, DEDOMENA3D_FAKELOS ή "dedomena3d" στο config.json');
  const json = diavase(fakelos, INDEX_DEDOMENON, ORIO_INDEX);
  const ix = JSON.parse(json);
  if (!Array.isArray(ix.orofoi) || !ix.orofoi.length) throw new Error(`${INDEX_DEDOMENON}: λείπει η λίστα orofoi`);
  const arxeia = new Set(readdirSync(fakelos).filter(a => /^dedomena_3d_.+\.json$/.test(a) && a !== INDEX_DEDOMENON));
  const orofoi = {};
  for (const o of ix.orofoi) {
    const id = String(o?.id ?? '');
    if (!OROFOS.test(id) || id === 'index') throw new Error(`${INDEX_DEDOMENON}: μη έγκυρος όροφος «${id}»`);
    if (Object.hasOwn(orofoi, id)) throw new Error(`${INDEX_DEDOMENON}: διπλός όροφος «${id}»`);
    const arxeio = `dedomena_3d_${id}.json`;
    if (!arxeia.delete(arxeio)) throw new Error(`λείπει το ${arxeio} (όροφος του ${INDEX_DEDOMENON})`);
    const keimeno = diavase(fakelos, arxeio, ORIO_OROFOU);
    const sha = sha256(keimeno);
    if (!SHA.test(String(o.sha256)) || sha !== o.sha256) throw new Error(`${arxeio}: το sha256 του (${sha.slice(0, 12)}) δεν είναι αυτό του index (${String(o.sha256).slice(0, 12)})`);
    orofoi[id] = { sha, json: keimeno };
  }
  if (arxeia.size) throw new Error(`αρχεία που δεν είναι στο ${INDEX_DEDOMENON}: ${[...arxeia].join(', ')}`);
  let ids = null;
  if (existsSync(join(fakelos, APOTELESMA_IDS))) {
    const k = diavase(fakelos, APOTELESMA_IDS, ORIO_IDS);
    const a = JSON.parse(k);
    if (!a || typeof a !== 'object' || Array.isArray(a) || a.ekdosi_sxhmatos !== 1) throw new Error(`${APOTELESMA_IDS}: θέλει αντικείμενο με ekdosi_sxhmatos 1`);
    if (!a.stoixeia || typeof a.stoixeia !== 'object' || Array.isArray(a.stoixeia)) throw new Error(`${APOTELESMA_IDS}: λείπει το αντικείμενο stoixeia`);
    ids = { sha: sha256(k), json: k };
  }
  return { index: { sha: sha256(json), json }, orofoi, ids };
}

/** Τι πρέπει να γραφτεί: {grapse: [διαδρομή → {sha, json}], sviste: [διαδρομή]}. `vasi` = ό,τι υπάρχει ήδη (ή null). */
export function sxedio({ index, orofoi, ids = null }, vasi) {
  const grapse = [], sviste = [];
  const idio = (t, b) => typeof b?.sha === 'string' && b.sha === t.sha && b.json === t.json;
  if (!idio(index, vasi?.index)) grapse.push(['index', index]);
  for (const [id, t] of Object.entries(orofoi)) if (!idio(t, vasi?.orofoi?.[id])) grapse.push([`orofoi/${id}`, t]);
  for (const [id, b] of Object.entries(vasi?.orofoi ?? {})) if (b != null && !Object.hasOwn(orofoi, id)) sviste.push(`orofoi/${id}`);
  if (ids && !idio(ids, vasi?.ids)) grapse.push(['ids', ids]);
  if (!ids && vasi?.ids != null) sviste.push('ids');
  return { grapse, sviste };
}

/** Ανάλυση ορισμάτων: [έργο, --fakelos=…, --elegxos | --dokimi | --epalithefsi] */
export function orismata(argv, env = process.env) {
  const [ergo, ...epiloges] = argv;
  let fakelos = env.DEDOMENA3D_FAKELOS || null, dokimi = false, epalithefsi = false;
  for (const e of epiloges) {
    if (e === '--dokimi' || e === '--elegxos') dokimi = true;
    else if (e === '--epalithefsi') epalithefsi = true;
    else if (e.startsWith('--fakelos=')) fakelos = e.slice('--fakelos='.length);
    else throw new Error(`Άγνωστη επιλογή: ${e}`);
  }
  if (!/^[a-z0-9_-]{1,40}$/.test(ergo || '')) throw new Error('Δώσε όνομα έργου, π.χ. <ergo>');
  return { ergo, fakelos, dokimi, epalithefsi };
}

const kb = k => (Buffer.byteLength(k, 'utf8') / 1024).toFixed(1).padStart(9);

const diavaseVasi = (ergo, diadromi = '', ...epiloges) => mePrososrino(f => {
  const kato = join(f, 'kato.json');
  firebase(['database:get', `/dedomena3d/${ergo}${diadromi}`, ...epiloges, '--output', kato]);
  return JSON.parse(readFileSync(kato, 'utf8') || 'null');
});
const onomata = ({ grapse, sviste }) => [...grapse.map(g => g[0]), ...sviste];

/** Κάνει τη βάση ίδια με τα τοπικά και επαληθεύει. monoEpalithefsi: δεν γράφει τίποτα, και σφάλμα αν κάτι διαφέρει. */
function anevase(ergo, t, monoEpalithefsi) {
  let vasi;
  // ίδιο index = μάλλον ίδια όλα: σύγκριση με ολόκληρη τη βάση. Νέο index = νέο IFC, άρα νέοι όλοι οι όροφοι: αρκούν τα ονόματα όσων υπάρχουν
  if (monoEpalithefsi || diavaseVasi(ergo, '/index')?.sha === t.index.sha) vasi = diavaseVasi(ergo);
  else {
    const kleidia = d => Object.keys(diavaseVasi(ergo, d, '--shallow') ?? {}).map(k => [k, {}]);
    vasi = { ...Object.fromEntries(kleidia('').filter(([k]) => k === 'ids')), orofoi: Object.fromEntries(kleidia('/orofoi')) };
  }
  const s = sxedio(t, vasi);
  if (!onomata(s).length) return s;
  if (monoEpalithefsi) throw new Error(`Η βάση δεν είναι ίδια με τα τοπικά αρχεία: ${onomata(s).join(', ')}`);
  mePrososrino(f => {
    const pano = join(f, 'pano.json');
    writeFileSync(pano, JSON.stringify(Object.fromEntries([...s.grapse, ...s.sviste.map(d => [d, null])])), 'utf8');
    firebase(['database:update', `/dedomena3d/${ergo}`, pano, '--force']);   // μία εγγραφή με πολλές διαδρομές: ή όλες ή καμία
  });
  const meta = sxedio(t, diavaseVasi(ergo));
  if (onomata(meta).length) throw new Error(`Η βάση ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: ${onomata(meta).join(', ')}. Ξανατρέξε το ανέβασμα.`);
  return s;
}

function main(argv) {
  const { ergo, fakelos, dokimi, epalithefsi } = orismata(argv);
  const t = etoimase(fakelos ?? fakelosDedomenon3d(ergo)), fMontelon = fakelosMontelon(ergo);
  if (fMontelon) elegxosZeugous(JSON.parse(readFileSync(join(fMontelon, INDEX_MONTELOU), 'utf8').replace(/^\uFEFF/, '')), JSON.parse(t.index.json));
  if (epalithefsi) { anevase(ergo, t, true); console.log('✓ Επαληθεύτηκαν τα δεδομένα 3D: η βάση είναι ίδια με τα τοπικά αρχεία. Δεν γράφτηκε τίποτα.'); return; }
  console.log(`  index${' '.repeat(14)} ${kb(t.index.json)} KB   sha256 ${t.index.sha.slice(0, 12)}`);
  for (const [id, o] of Object.entries(t.orofoi)) console.log(`  orofoi/${id.padEnd(12)} ${kb(o.json)} KB   sha256 ${o.sha.slice(0, 12)}`);
  console.log(t.ids ? `  ids${' '.repeat(16)} ${kb(t.ids.json)} KB   sha256 ${t.ids.sha.slice(0, 12)}` : `  ids                  (δεν υπάρχει ${APOTELESMA_IDS}· αν είναι στη βάση, σβήνεται)`);
  if (dokimi) { console.log('✓ Έλεγχος εντάξει: τα τοπικά αρχεία των δεδομένων 3D περνούν. Δεν συνδέθηκα πουθενά, δεν ανέβηκε τίποτα.'); return; }

  const { grapse, sviste } = anevase(ergo, t, false);
  if (sviste.includes('ids')) console.log(`⚠ ${SIMA_IDS_SVISTIKE}: δεν υπάρχει ${APOTELESMA_IDS} στον φάκελο, και το παλιό αποτέλεσμα ήταν άλλου μοντέλου.`);
  console.log(grapse.length || sviste.length
    ? `✓ Ανέβηκαν και επαληθεύτηκαν τα δεδομένα 3D: ${grapse.length} εγγραφές γράφτηκαν, ${sviste.length} διαγράφηκαν.`
    : '✓ Δεν χρειάστηκε ανέβασμα, επαληθεύτηκαν τα δεδομένα 3D: η βάση είναι ήδη ίδια με τα τοπικά αρχεία.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) kyrio(main);
