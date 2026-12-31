// Ανέβασμα των DWG των φύλλων για συνεργεία (ADR-0033):  node scripts/sxedia_dwg.mjs <ergo>
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/sxedia_dwg.mjs <ergo> --elegxos
// Από τον φάκελο "sxedia_dwg" του config.json, όπως τον γράφει η εντολή fyllo-dxf-paketo του pagonis-bim: lista.json και DWG/*.dwg.
//   lista.json: { v: 1, fylla: { <id φύλλου>: { anatheorisi, svg_sha256, dwg: null | { arxeio, sha256, bytes } } } }
// Ανεβαίνουν μόνο όσα βγήκαν από το φύλλο που έχει ΤΩΡΑ το ευρετήριο του "sxedia"· τα υπόλοιπα ονομάζονται και μένουν έξω.
// Πρώτα ανεβαίνουν τα σχέδια (sxedia.mjs), μετά τα DWG: αν το ευρετήριο της βάσης δεν είναι του φακέλου, σταματά.
// Η λίστα μπορεί να είναι μερική. Διαβάζει πρώτα τη βάση: DWG που ταιριάζει ακόμη με το φύλλο του μένει, γράφονται μόνο όσα άλλαξαν, και αν
// ένα φύλλο θα έμενε χωρίς DWG σταματά. Ρητά, όταν αυτό είναι το ζητούμενο:  --afairesi-dwg
// Μία εγγραφή για όλα όσα αλλάζουν (ή όλα ή τίποτα), μετά ανάγνωση και σύγκριση ολόκληρου του κόμβου.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aitiaArnisisDwg, aitiaXorisDwg, KOMVOS_DWG } from '../public/leptomereies-dwg.js';
import { elegxosIndex, KLEIDI_INDEX, tisKataskevis } from '../public/sxedia-koina.js';
import { fakelosDwg, fakelosSxedion, firebase, INDEX_SXEDION, kyrio, mePrososrino } from './koina.mjs';
import { ORIO_SYNOLOU } from './sxedia.mjs';

export const LISTA_DWG = 'lista.json';
const ARXEIO_DWG = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _.()-]{0,119}\.dwg$/u;   // σκέτο όνομα: ποτέ φάκελος ή διαδρομή
const sha256 = b => createHash('sha256').update(b).digest('hex');
const diavase = (fakelos, arxeio) => {
  if (!existsSync(join(fakelos, arxeio))) throw new Error(`λείπει το ${arxeio} στον φάκελο ${fakelos}`);
  return readFileSync(join(fakelos, arxeio), 'utf8').replace(/^\uFEFF/, '');
};
const apoJson = (keimeno, arxeio) => { try { return JSON.parse(keimeno); } catch (e) { throw new Error(`${arxeio}: μη έγκυρο JSON (${e.message})`); } };
/** Όλα τα αρχεία μαζί, όπως μένουν στη βάση (base64). */
function elegxosSynolou(arxeia, orio) {
  const synolo = Object.values(arxeia).reduce((a, x) => a + x.dwg.length, 0);
  if (synolo > orio) throw new Error(`όλα τα DWG μαζί: ${synolo} χαρακτήρες base64, πάνω από το όριο ${orio}`);
}

/** → { dedomena: { stoixeia, arxeia } για τη βάση, xoris: [γιατί κάθε φύλλο μένει χωρίς DWG] }. Σφάλμα όταν ένα αρχείο δεν είναι αυτό της λίστας. */
export function etoimaseDwg(fakelos, sxedia, { orioSynolou = ORIO_SYNOLOU } = {}) {
  const lista = apoJson(diavase(fakelos, LISTA_DWG), LISTA_DWG);
  if (lista?.v !== 1 || !lista.fylla || typeof lista.fylla !== 'object') throw new Error(`${LISTA_DWG}: θέλει { v: 1, fylla: {…} }`);
  const stoixeia = {}, arxeia = {}, xoris = [], lathi = [];
  for (const s of tisKataskevis(sxedia).filter(x => x.arxeio)) {
    const onoma = `${s.kodikos} ${s.anatheorisi}`, f = Object.hasOwn(lista.fylla, s.id) ? lista.fylla[s.id] : null;
    if (!f?.dwg) { xoris.push(`${onoma}: δεν έχει DWG`); continue; }
    if (f.svg_sha256 !== s.sha256) { xoris.push(`${onoma}: το DWG βγήκε από άλλο φύλλο (${f.anatheorisi})`); continue; }
    const { arxeio, sha256: sha, bytes } = f.dwg;
    if (typeof arxeio !== 'string' || !ARXEIO_DWG.test(arxeio)) { lathi.push(`${onoma}: arxeio, θέλει σκέτο όνομα .dwg`); continue; }
    if (!existsSync(join(fakelos, 'DWG', arxeio))) { lathi.push(`${arxeio}: λείπει από τον φάκελο DWG`); continue; }
    const b = readFileSync(join(fakelos, 'DWG', arxeio)), aitia = aitiaArnisisDwg(b);
    if (aitia) { lathi.push(`${arxeio}: ${aitia}`); continue; }
    if (b.length !== bytes || sha256(b) !== sha) { lathi.push(`${arxeio}: δεν είναι το αρχείο που γράφει η λίστα (sha256)`); continue; }
    stoixeia[s.id] = { svg_sha: s.sha256, anatheorisi: s.anatheorisi, sha, bytes };
    arxeia[s.id] = { sha, dwg: b.toString('base64') };
  }
  if (lathi.length) throw new Error(`DWG: ${lathi.join(' · ')}`);
  elegxosSynolou(arxeia, orioSynolou);
  return { dedomena: { stoixeia, arxeia }, xoris };
}

const idia = (a, b) => JSON.stringify(Object.entries(a ?? {}).sort()) === JSON.stringify(Object.entries(b ?? {}).sort());
const idsDwg = d => [...new Set(['stoixeia', 'arxeia'].flatMap(k => Object.keys(d?.[k] ?? {})))];

/** Ποια φύλλα διαφέρουν ανάμεσα σε ό,τι πρέπει να έχει η βάση και ό,τι διαβάστηκε πίσω. */
export function diaforesDwg(dedomena, piso) {
  return [...new Set([dedomena, piso].flatMap(idsDwg))].filter(id => ['stoixeia', 'arxeia'].some(k => !idia(dedomena[k][id], piso?.[k]?.[id])));
}

/**
 * Τι αλλάζει στη βάση. zontana: ό,τι έχει τώρα ο κόμβος, dedomena: ό,τι έδωσε ο φάκελος.
 * → { allages: μόνο οι εγγραφές που γράφονται, <διαδρομή>: τιμή ή null· grafontai, menoyn: ids· xanontai: φύλλα που είχαν DWG και θα μείνουν
 * χωρίς, ως κείμενα· meta: όλος ο κόμβος μετά }. Μένει ό,τι η σελίδα θα έδινε: ακέραιο, και από το τωρινό φύλλο.
 */
export function metavolesDwg(zontana, dedomena, sxedia, { orioSynolou = ORIO_SYNOLOU } = {}) {
  const kataId = new Map(tisKataskevis(sxedia).map(s => [s.id, s])), meta = { stoixeia: { ...dedomena.stoixeia }, arxeia: { ...dedomena.arxeia } };
  const allages = {}, menoyn = [], xanontai = [];
  const grafontai = diaforesDwg(dedomena, zontana).filter(id => Object.hasOwn(dedomena.stoixeia, id));
  for (const id of grafontai) for (const k of ['stoixeia', 'arxeia']) allages[`${k}/${id}`] = dedomena[k][id];
  for (const id of idsDwg(zontana).filter(x => !Object.hasOwn(dedomena.stoixeia, x))) {
    const s = kataId.get(id), t = zontana.stoixeia?.[id], a = zontana.arxeia?.[id];
    const aitia = !s ? 'το φύλλο δεν υπάρχει πια για συνεργείο' : aitiaXorisDwg(s, t) ? `βγήκε από άλλο φύλλο (${t?.anatheorisi ?? 'άγνωστο'})`
      : sha256(Buffer.from(String(a?.dwg ?? ''), 'base64')) !== t.sha ? 'το αρχείο στη βάση δεν είναι ακέραιο' : null;
    if (aitia) {
      xanontai.push(`${s ? `${s.kodikos} ${s.anatheorisi}` : id}: ${aitia}`);
      for (const k of ['stoixeia', 'arxeia']) allages[`${k}/${id}`] = null;
    } else {
      menoyn.push(id);
      meta.stoixeia[id] = t;
      meta.arxeia[id] = a;
    }
  }
  elegxosSynolou(meta.arxeia, orioSynolou);
  return { allages, grafontai, menoyn, xanontai, meta };
}

/** Η τιμή μιας διαδρομής της βάσης, ή null. */
const apoVasi = diadromi => mePrososrino(f => {
  const kato = join(f, 'kato.json');
  firebase(['database:get', diadromi, '--output', kato]);
  return JSON.parse(readFileSync(kato, 'utf8'));
});

const EPILOGES = ['--elegxos', '--afairesi-dwg'];

function main([ergo, epilogi]) {
  if (epilogi && !EPILOGES.includes(epilogi)) throw new Error(`Άγνωστη επιλογή: ${epilogi}`);
  const fSxedion = fakelosSxedion(ergo), fDwg = fakelosDwg(ergo);
  if (!fSxedion || !fDwg) throw new Error(`Το έργο «${ergo}» δεν έχει "${fSxedion ? 'sxedia_dwg' : 'sxedia'}" στο config.json`);
  const json = diavase(fSxedion, INDEX_SXEDION), { sxedia, lathi } = elegxosIndex(apoJson(json, INDEX_SXEDION));
  if (lathi.length) throw new Error(`${INDEX_SXEDION}: ${lathi.join(' · ')}`);
  const { dedomena, xoris } = etoimaseDwg(fDwg, sxedia), n = Object.keys(dedomena.stoixeia).length;
  const kb = ids => (ids.reduce((a, id) => a + dedomena.stoixeia[id].bytes, 0) / 1024).toFixed(0);
  if (xoris.length) console.log(`⚠ ο φάκελος δεν έχει DWG για ${xoris.length}: ${xoris.join(' · ')}`);
  if (epilogi === '--elegxos') { console.log(`✓ Έλεγχος εντάξει: ${n} DWG, ${kb(Object.keys(dedomena.stoixeia))} KB. Δεν ανέβηκε τίποτα.`); return; }

  // το ευρετήριο που δείχνει η σελίδα, όχι του φακέλου: DWG για φύλλα που δεν ανέβηκαν δεν θα δινόταν ποτέ
  if (apoVasi(`/sxedia/${ergo}/${KLEIDI_INDEX}/sha`) !== sha256(json)) {
    throw new Error(`Δεν ανέβηκε τίποτα: τα σχέδια στη βάση δεν είναι αυτά του φακέλου. Ανέβασε πρώτα τα σχέδια: node scripts/sxedia.mjs ${ergo}`);
  }
  const komvos = `/${KOMVOS_DWG}/${ergo}`, { allages, grafontai, menoyn, xanontai, meta } = metavolesDwg(apoVasi(komvos), dedomena, sxedia);
  if (xanontai.length && epilogi !== '--afairesi-dwg') {
    throw new Error(`Δεν ανέβηκε τίποτα. Από τη βάση θα χάνονταν ${xanontai.length} DWG: ${xanontai.join(' · ')}. `
      + `Βγάλε τα νέα, ή αν αυτό είναι το ζητούμενο: node scripts/sxedia_dwg.mjs ${ergo} --afairesi-dwg`);
  }
  if (!Object.keys(allages).length) {
    console.log(menoyn.length || n ? `✓ Η βάση έχει ήδη ό,τι έχει ο φάκελος (${n + menoyn.length} DWG). Δεν γράφτηκε τίποτα.` : '⚠ Κανένα DWG, ούτε στον φάκελο ούτε στη βάση. Δεν γράφτηκε τίποτα.');
    return;
  }
  mePrososrino(f => {
    const pano = join(f, 'pano.json');
    writeFileSync(pano, JSON.stringify(allages), 'utf8');
    console.log(`Ανέβασμα ${grafontai.length} DWG «${ergo}»…`);
    firebase(['database:update', komvos, pano, '--force']);   // μία εγγραφή με πολλές διαδρομές: ή όλες ή καμία
  });
  const d = diaforesDwg(meta, apoVasi(komvos));
  if (d.length) throw new Error(`Η βάση ΔΙΑΦΕΡΕΙ από ό,τι έπρεπε να έχει: ${d.join(', ')}. Ξανατρέξε το ανέβασμα.`);
  if (xanontai.length) console.log(`⚠ αφαιρέθηκαν ${xanontai.length}: ${xanontai.join(' · ')}`);
  console.log(`✓ Ανέβηκαν και επαληθεύτηκαν ${grafontai.length} DWG, ${kb(grafontai)} KB. Η βάση έχει ${Object.keys(meta.stoixeia).length}.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) kyrio(main);
