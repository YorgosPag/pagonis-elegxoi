// Ανέβασμα των δεδομένων 3D (ΣΥΓ-Δ, εξαγωγή του pagonis-bim):
//   node scripts/dedomena3d.mjs kolokytha --fakelos=<φάκελος> [--dokimi]
// Ο φάκελος δίνεται στη γραμμή εντολών ή στη μεταβλητή DEDOMENA3D_FAKELOS· καμία διαδρομή δεδομένων δεν μπαίνει στο repo.
// Αρχεία του φακέλου: dedomena_3d_index.json και dedomena_3d_<όροφος>.json (ένα ανά όροφο του index)·
// προαιρετικά και ids_apotelesma.json (ΣΥΓ-09, έλεγχος IDS του pagonis-bim, ekdosi_sxhmatos 1· #404).
// Στη βάση (μόνο αυτό το script γράφει· ο client έχει .write = false, βλ. database.rules.json):
//   /dedomena3d/<έργο>/index          = {"sha": <sha256 του αρχείου>, "json": <το αρχείο ως κείμενο>}
//   /dedomena3d/<έργο>/orofoi/<όροφος> = {"sha": <sha256 του αρχείου>, "json": <το αρχείο ως κείμενο>}
//   /dedomena3d/<έργο>/ids            = {"sha": <sha256 του αρχείου>, "json": <το αρχείο ως κείμενο>}   (μόνο όταν υπάρχει)
// Η βάση γίνεται ίδια με τον φάκελο: ids που λείπει από τον φάκελο σβήνεται, όπως και οι περιττοί όροφοι.
// Το sha κάθε ορόφου πρέπει να είναι αυτό του index (orofoi[].sha256)· ανεβαίνει ΜΟΝΟ ό,τι άλλαξε (σύγκριση sha με τη βάση).
// --dokimi: δεν συνδέεται πουθενά· εκτυπώνει τι θα ανέβαινε με βάση τα τοπικά αρχεία. Καμία νέα εξάρτηση.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { firebase, kyrio, mePrososrino } from './koina.mjs';

export const INDEX_DEDOMENON = 'dedomena_3d_index.json';
export const ORIO_INDEX = 1_000_000;     // ίδια με το database.rules.json (μήκος κειμένου)
export const ORIO_OROFOU = 9_000_000;
export const APOTELESMA_IDS = 'ids_apotelesma.json';
export const ORIO_IDS = 2_000_000;
const OROFOS = /^[A-Za-z0-9_-]{1,20}$/;
const SHA = /^[0-9a-f]{64}$/;
export const sha256 = keimeno => createHash('sha256').update(keimeno, 'utf8').digest('hex');

function diavase(fakelos, arxeio, orio) {
  const keimeno = readFileSync(join(fakelos, arxeio), 'utf8').replace(/^﻿/, '');
  try { JSON.parse(keimeno); } catch (e) { throw new Error(`${arxeio}: μη έγκυρο JSON (${e.message})`); }
  if (keimeno.length > orio) throw new Error(`${arxeio}: ${keimeno.length} χαρακτήρες, πάνω από το όριο ${orio}`);
  return keimeno;
}

/** Διαβάζει και ελέγχει τον φάκελο. → {index: {sha, json}, orofoi: {id: {sha, json}}, ids: {sha, json} | null}. Σφάλμα σε κάθε ασυμφωνία. */
export function etoimase(fakelos) {
  if (!fakelos || !existsSync(fakelos)) throw new Error('Δώσε τον φάκελο με --fakelos=<φάκελος> ή DEDOMENA3D_FAKELOS');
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
  for (const id of Object.keys(vasi?.orofoi ?? {})) if (!Object.hasOwn(orofoi, id)) sviste.push(`orofoi/${id}`);
  if (ids && !idio(ids, vasi?.ids)) grapse.push(['ids', ids]);
  if (!ids && vasi?.ids != null) sviste.push('ids');
  return { grapse, sviste };
}

/** Ανάλυση ορισμάτων: [έργο, --fakelos=…, --dokimi] */
export function orismata(argv, env = process.env) {
  const [ergo, ...epiloges] = argv;
  let fakelos = env.DEDOMENA3D_FAKELOS || null, dokimi = false;
  for (const e of epiloges) {
    if (e === '--dokimi') dokimi = true;
    else if (e.startsWith('--fakelos=')) fakelos = e.slice('--fakelos='.length);
    else throw new Error(`Άγνωστη επιλογή: ${e}`);
  }
  if (!/^[a-z0-9_-]{1,40}$/.test(ergo || '')) throw new Error('Δώσε όνομα έργου, π.χ. kolokytha');
  return { ergo, fakelos, dokimi };
}

const kb = k => (Buffer.byteLength(k, 'utf8') / 1024).toFixed(1).padStart(9);

function main(argv) {
  const { ergo, fakelos, dokimi } = orismata(argv);
  const t = etoimase(fakelos);
  console.log(`  index${' '.repeat(14)} ${kb(t.index.json)} KB   sha256 ${t.index.sha.slice(0, 12)}`);
  for (const [id, o] of Object.entries(t.orofoi)) console.log(`  orofoi/${id.padEnd(12)} ${kb(o.json)} KB   sha256 ${o.sha.slice(0, 12)}`);
  console.log(t.ids ? `  ids${' '.repeat(16)} ${kb(t.ids.json)} KB   sha256 ${t.ids.sha.slice(0, 12)}` : `  ids                  (δεν υπάρχει ${APOTELESMA_IDS}· αν είναι στη βάση, σβήνεται)`);
  if (dokimi) { console.log('✓ Δοκιμή εντάξει (--dokimi): τα τοπικά αρχεία περνούν τους ελέγχους. Δεν συνδέθηκα πουθενά, δεν ανέβηκε τίποτα.'); return; }

  mePrososrino(f => {
    const kato = join(f, 'kato.json');
    firebase(['database:get', `/dedomena3d/${ergo}`, '--output', kato]);
    const vasi = JSON.parse(readFileSync(kato, 'utf8') || 'null');
    const { grapse, sviste } = sxedio(t, vasi);
    if (!grapse.length && !sviste.length) { console.log('✓ Η βάση είναι ήδη ίδια με τα τοπικά αρχεία· δεν ανέβηκε τίποτα.'); return; }
    // Πρώτα οι όροφοι, τελευταίο το index: ο client βλέπει νέο index μόνο όταν υπάρχουν ήδη οι όροφοι του.
    for (const [diadromi, timi] of [...grapse].sort((a, b) => (a[0] === 'index') - (b[0] === 'index'))) {
      const arxeio = join(f, 'eggrafi.json');
      writeFileSync(arxeio, JSON.stringify(timi), 'utf8');
      console.log(`Ανέβασμα ${diadromi}…`);
      firebase(['database:set', `/dedomena3d/${ergo}/${diadromi}`, arxeio, '--force']);
    }
    for (const d of sviste) { console.log(`Διαγραφή ${d}…`); firebase(['database:remove', `/dedomena3d/${ergo}/${d}`, '--force']); }
    firebase(['database:get', `/dedomena3d/${ergo}`, '--output', kato]);
    const piso = JSON.parse(readFileSync(kato, 'utf8'));
    const meta = sxedio(t, piso);
    if (meta.grapse.length || meta.sviste.length) throw new Error(`Η βάση ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: ${[...meta.grapse.map(g => g[0]), ...meta.sviste].join(', ')}. Ξανατρέξε το ανέβασμα.`);
    console.log(`✓ Ανέβηκε και επαληθεύτηκε: ${grapse.length} εγγραφές γράφτηκαν, ${sviste.length} διαγράφηκαν.`);
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) kyrio(main);
