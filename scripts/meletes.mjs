// Ανέβασμα μελετών ακινήτων:  node scripts/meletes.mjs <ergo>
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/meletes.mjs <ergo> --elegxos
// Κάθε <κωδικός ακινήτου>.json του φακέλου μελετών ("meletes" στο config.json) γίνεται
//   /meletes/<έργο>/<κλειδί> = { json: <όλο το κείμενο>, sha256, arxeio, enimerosi }      (κλειδί: «.» -> «_»)
// Ένα κείμενο και όχι δέντρο, γιατί η βάση σβήνει τα null και τους κενούς πίνακες. Μία εγγραφή για όλο το έργο
// (ή όλα ή τίποτα), μετά ανάγνωση πίσω και σύγκριση με τα τοπικά.
// Μελέτη χωρίς έγκυρο paragogi.sha256_ifc δεν ανεβαίνει (ADR-0002, pigi_meletis.mjs).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fakelosMeleton, firebase, kyrio, listaMeleton, mePrososrino } from './koina.mjs';
import { apaitisePigiIfc } from './pigi_meletis.mjs';

const ORIO = 10_000_000; // όριο Realtime Database ανά τιμή κειμένου (10 MB)
const hash = s => createHash('sha256').update(s, 'utf8').digest('hex');

function etoimase(ergo) {
  const fakelos = fakelosMeleton(ergo);
  if (!fakelos) throw new Error(`Το έργο «${ergo}» δεν έχει "meletes" στο config.json`);
  const lista = listaMeleton(fakelos);
  if (!lista.length) throw new Error(`Καμία μελέτη (*.json) στον φάκελο ${fakelos}`);
  const enimerosi = new Date().toISOString();
  const meletes = lista.map(({ arxeio, kleidi }) => {
    const json = readFileSync(join(fakelos, arxeio), 'utf8').replace(/^﻿/, '');
    let meleti;
    try { meleti = JSON.parse(json); } catch (e) { throw new Error(`${arxeio}: μη έγκυρο JSON (${e.message})`); }
    const bytes = Buffer.byteLength(json, 'utf8');
    if (bytes >= ORIO) throw new Error(`${arxeio}: ${bytes} bytes, πάνω από το όριο των 10 MB`);
    return { arxeio, kleidi, json, bytes, sha256: hash(json), meleti };
  });
  apaitisePigiIfc(meletes); // πριν από κάθε σύνδεση: μία χειροποίητη ⇒ δεν γράφεται τίποτα, η βάση μένει όπως είναι
  const dedomena = Object.fromEntries(meletes.map(m => [m.kleidi, { json: m.json, sha256: m.sha256, arxeio: m.arxeio, enimerosi }]));
  return { meletes, dedomena };
}

/** Συγκρίνει ό,τι διαβάστηκε πίσω με τα τοπικά. Επιστρέφει λίστα διαφορών. */
function diafores(meletes, piso) {
  const d = meletes.filter(m => {
    const p = piso?.[m.kleidi];
    return typeof p?.json !== 'string' || p.json !== m.json || hash(p.json) !== m.sha256 || p.sha256 !== m.sha256 || p.arxeio !== m.arxeio;
  }).map(m => m.arxeio);
  const perissa = Object.keys(piso || {}).filter(k => !meletes.some(m => m.kleidi === k));
  if (perissa.length) d.push(`επιπλέον στη βάση: ${perissa.join(', ')}`);
  return d;
}

kyrio(([ergo, epilogi]) => {
  if (epilogi && epilogi !== '--elegxos') throw new Error(`Άγνωστη επιλογή: ${epilogi}`);
  const { meletes, dedomena } = etoimase(ergo);
  const monoElegxos = epilogi === '--elegxos';

  const piso = mePrososrino(f => {
    const pano = join(f, 'pano.json');
    writeFileSync(pano, JSON.stringify(dedomena), 'utf8');
    if (monoElegxos) return JSON.parse(readFileSync(pano, 'utf8'));
    const kato = join(f, 'kato.json');
    console.log(`Ανέβασμα μελετών «${ergo}»…`);
    firebase(['database:set', `/meletes/${ergo}`, pano, '--force']); // μία εγγραφή: ή όλα ή τίποτα
    firebase(['database:get', `/meletes/${ergo}`, '--output', kato]);
    return JSON.parse(readFileSync(kato, 'utf8'));
  });

  for (const m of meletes) {
    console.log(`  ${m.arxeio.padEnd(22)} ${(m.bytes / 1024).toFixed(1).padStart(9)} KB   -> meletes/${ergo}/${m.kleidi}   sha256 ${m.sha256.slice(0, 12)}`);
  }
  const d = diafores(meletes, piso);
  if (d.length) {
    throw new Error(monoElegxos
      ? `Η μετατροπή ΑΛΛΑΞΕ τα δεδομένα: ${d.join(', ')}`
      : `Η βάση ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: ${d.join(', ')}. Ξανατρέξε το ανέβασμα.`);
  }
  console.log(monoElegxos
    ? '✓ Έλεγχος εντάξει, οι μελέτες μένουν ίδιες. Δεν ανέβηκε τίποτα.'
    : `✓ Ανέβηκαν και επαληθεύτηκαν οι μελέτες: η βάση είναι ίδια με τα τοπικά αρχεία (${new Date().toLocaleString('el-GR')}).`);
});
