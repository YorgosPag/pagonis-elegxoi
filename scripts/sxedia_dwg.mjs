// Ανέβασμα των DWG των φύλλων για συνεργεία (ADR-0033):  node scripts/sxedia_dwg.mjs <ergo>
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/sxedia_dwg.mjs <ergo> --elegxos
// Από τον φάκελο "sxedia_dwg" του config.json, όπως τον γράφει η εντολή fyllo-dxf-paketo του pagonis-bim: lista.json και DWG/*.dwg.
//   lista.json: { v: 1, fylla: { <id φύλλου>: { anatheorisi, svg_sha256, dwg: null | { arxeio, sha256, bytes } } } }
// Ανεβαίνουν μόνο όσα βγήκαν από το φύλλο που έχει ΤΩΡΑ το ευρετήριο του "sxedia"· τα υπόλοιπα ονομάζονται και μένουν έξω, άρα η
// σελίδα λέει ότι λείπουν. Πρώτα ανεβαίνουν τα σχέδια (sxedia.mjs), μετά τα DWG. Μία εγγραφή για όλο το έργο, μετά ανάγνωση και σύγκριση.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aitiaArnisisDwg, KOMVOS_DWG } from '../public/leptomereies-dwg.js';
import { elegxosIndex, tisKataskevis } from '../public/sxedia-koina.js';
import { fakelosDwg, fakelosSxedion, firebase, INDEX_SXEDION, kyrio, mePrososrino } from './koina.mjs';

export const LISTA_DWG = 'lista.json';
const ARXEIO_DWG = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _.()-]{0,119}\.dwg$/u;   // σκέτο όνομα: ποτέ φάκελος ή διαδρομή
const sha256 = b => createHash('sha256').update(b).digest('hex');
const diavaseJson = (fakelos, arxeio) => {
  if (!existsSync(join(fakelos, arxeio))) throw new Error(`λείπει το ${arxeio} στον φάκελο ${fakelos}`);
  try { return JSON.parse(readFileSync(join(fakelos, arxeio), 'utf8')); } catch (e) { throw new Error(`${arxeio}: μη έγκυρο JSON (${e.message})`); }
};

/** → { dedomena: { stoixeia, arxeia } για τη βάση, xoris: [γιατί κάθε φύλλο μένει χωρίς DWG] }. Σφάλμα όταν ένα αρχείο δεν είναι αυτό της λίστας. */
export function etoimaseDwg(fakelos, sxedia) {
  const lista = diavaseJson(fakelos, LISTA_DWG);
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
  return { dedomena: { stoixeia, arxeia }, xoris };
}

/** Ποια φύλλα διαφέρουν ανάμεσα σε ό,τι στάλθηκε και ό,τι διαβάστηκε πίσω. */
export function diaforesDwg(dedomena, piso) {
  const idia = (a, b) => JSON.stringify(Object.entries(a ?? {}).sort()) === JSON.stringify(Object.entries(b ?? {}).sort());
  const ids = [dedomena, piso ?? {}].flatMap(d => [...Object.keys(d.stoixeia ?? {}), ...Object.keys(d.arxeia ?? {})]);
  return [...new Set(ids)].filter(id => ['stoixeia', 'arxeia'].some(k => !idia(dedomena[k][id], piso?.[k]?.[id])));
}

function main([ergo, epilogi]) {
  if (epilogi && epilogi !== '--elegxos') throw new Error(`Άγνωστη επιλογή: ${epilogi}`);
  const fSxedion = fakelosSxedion(ergo), fDwg = fakelosDwg(ergo);
  if (!fSxedion || !fDwg) throw new Error(`Το έργο «${ergo}» δεν έχει "${fSxedion ? 'sxedia_dwg' : 'sxedia'}" στο config.json`);
  const { sxedia, lathi } = elegxosIndex(diavaseJson(fSxedion, INDEX_SXEDION));
  if (lathi.length) throw new Error(`${INDEX_SXEDION}: ${lathi.join(' · ')}`);
  const { dedomena, xoris } = etoimaseDwg(fDwg, sxedia), n = Object.keys(dedomena.stoixeia).length;
  const kb = Object.values(dedomena.stoixeia).reduce((a, x) => a + x.bytes, 0) / 1024;
  if (xoris.length) console.log(`⚠ χωρίς DWG μένουν ${xoris.length}: ${xoris.join(' · ')}`);
  if (epilogi) { console.log(`✓ Έλεγχος εντάξει: ${n} DWG, ${kb.toFixed(0)} KB. Δεν ανέβηκε τίποτα.`); return; }
  if (!n) throw new Error('Δεν ανέβηκε τίποτα: κανένα DWG δεν είναι των τωρινών φύλλων');

  const piso = mePrososrino(f => {
    const pano = join(f, 'pano.json'), kato = join(f, 'kato.json');
    writeFileSync(pano, JSON.stringify(dedomena), 'utf8');
    console.log(`Ανέβασμα ${n} DWG «${ergo}»…`);
    firebase(['database:set', `/${KOMVOS_DWG}/${ergo}`, pano, '--force']);   // μία εγγραφή: ή όλα ή τίποτα
    firebase(['database:get', `/${KOMVOS_DWG}/${ergo}`, '--output', kato]);
    return JSON.parse(readFileSync(kato, 'utf8'));
  });
  const d = diaforesDwg(dedomena, piso);
  if (d.length) throw new Error(`Η βάση ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: ${d.join(', ')}. Ξανατρέξε το ανέβασμα.`);
  console.log(`✓ Ανέβηκαν και επαληθεύτηκαν ${n} DWG, ${kb.toFixed(0)} KB.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) kyrio(main);
