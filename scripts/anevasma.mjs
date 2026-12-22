// Ανέβασμα δεδομένων:  node scripts/anevasma.mjs kolokytha
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/anevasma.mjs kolokytha --elegxos
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { antistoixia, diavase, meProairetika } from '../public/arxeia.js';
import { diavaseEkdoseis } from './eidopoiiseis_anevasmatos.mjs';
import { miaPigiEkdosis } from './ekdosi_mia_pigi.mjs';
import { fakelosErgou, firebase, kyrio, mePrososrino } from './koina.mjs';

const ORIO = 10_000_000; // όριο Realtime Database ανά τιμή κειμένου (10 MB)
const hash = s => createHash('sha256').update(s, 'utf8').digest('hex');

/** Κόβει το «ELEGXOI.<fn>(» και το «);» και επιβεβαιώνει ότι μένει έγκυρο JSON. */
function diavaseArxeio(fakelos, arxeio) {
  const { kleidi, synartisi } = antistoixia(arxeio);
  const s = readFileSync(join(fakelos, arxeio), 'utf8').replace(/^﻿/, '').trim();
  const arxi = `ELEGXOI.${synartisi}(`;
  const telos = /\)\s*;?$/.exec(s);
  if (!s.startsWith(arxi) || !telos) throw new Error(`${arxeio}: δεν είναι μία κλήση ${arxi}…);`);
  const json = s.slice(arxi.length, telos.index).trim();
  let timi;
  try { timi = JSON.parse(json); } catch (e) { throw new Error(`${arxeio}: μη έγκυρο JSON (${e.message})`); }
  const bytes = Buffer.byteLength(json, 'utf8');
  if (bytes >= ORIO) throw new Error(`${arxeio}: ${bytes} bytes, πάνω από το όριο των 10 MB`);
  return { arxeio, kleidi, json, timi, bytes };
}

function etoimase(ergo) {
  const fakelos = fakelosErgou(ergo);
  const E = diavaseArxeio(fakelos, 'ergo.js');
  if (E.timi.id !== ergo) throw new Error(`Το ergo.js είναι του έργου «${E.timi.id}», όχι του «${ergo}»`);
  if (!Array.isArray(E.timi.arxeia) || !E.timi.arxeia.length) throw new Error('Το ergo.js δεν έχει λίστα arxeia');
  // #110: έκδοση + ιστορικό της σελίδας από το ΕΚΔΟΣΕΙΣ.json (μία πηγή), όχι από ό,τι έμεινε στο ergo.js
  const mia = miaPigiEkdosis(E.timi, diavaseEkdoseis(fakelos));
  if (mia.timi !== E.timi) { E.timi = mia.timi; E.json = JSON.stringify(mia.timi); E.bytes = Buffer.byteLength(E.json, 'utf8'); }
  if (mia.asymfonia) console.log('⚠ ' + mia.asymfonia);
  // ΚΑΤ-ΜΟΝΤΕΛΟ-01 (#274): η κάτοψη του μοντέλου (katopsi_montelo.js) ανεβαίνει μόνο όταν υπάρχει στον φάκελο.
  const oles = meProairetika(E.timi.arxeia, a => existsSync(join(fakelos, a)));
  if (oles.length !== E.timi.arxeia.length) {
    E.timi = { ...E.timi, arxeia: oles }; E.json = JSON.stringify(E.timi); E.bytes = Buffer.byteLength(E.json, 'utf8');
  }
  const arxeia = [E, ...E.timi.arxeia.map(a => diavaseArxeio(fakelos, a))];

  const dedomena = { meta: { enimerosi: new Date().toISOString(), pigi: arxeia.map(a => a.arxeio).join(', ') } };
  for (const a of arxeia) {
    const goneas = a.kleidi.slice(0, -1).reduce((d, k) => (d[k] ??= {}), dedomena);
    const teleytaio = a.kleidi.at(-1);
    if (teleytaio in goneas) throw new Error(`Διπλό αρχείο στη λίστα: ${a.arxeio}`);
    goneas[teleytaio] = a.json;
  }
  return { arxeia, dedomena };
}

/** Συγκρίνει ό,τι διαβάστηκε πίσω με τα τοπικά. Επιστρέφει λίστα διαφορών. */
function diafores(arxeia, dedomena, piso) {
  const d = arxeia.filter(a => {
    const p = diavase(piso, a.kleidi);
    return typeof p !== 'string' || hash(p) !== hash(a.json) || !isDeepStrictEqual(JSON.parse(p), a.timi);
  }).map(a => a.arxeio);
  if (!d.length && !isDeepStrictEqual(piso, dedomena)) d.push('meta ή επιπλέον δεδομένα στη βάση');
  return d;
}

function perilipsi(arxeia) {
  for (const a of arxeia) {
    console.log(`  ${a.arxeio.padEnd(22)} ${(a.bytes / 1024).toFixed(1).padStart(9)} KB   sha256 ${hash(a.json).slice(0, 12)}`);
  }
}

kyrio(([ergo, epilogi]) => {
  if (epilogi && epilogi !== '--elegxos') throw new Error(`Άγνωστη επιλογή: ${epilogi}`);
  const { arxeia, dedomena } = etoimase(ergo);
  const monoElegxos = epilogi === '--elegxos';

  const piso = mePrososrino(f => {
    const pano = join(f, 'pano.json');
    writeFileSync(pano, JSON.stringify(dedomena), 'utf8');
    if (monoElegxos) return JSON.parse(readFileSync(pano, 'utf8'));
    const kato = join(f, 'kato.json');
    console.log(`Ανέβασμα «${ergo}»…`);
    firebase(['database:set', `/erga/${ergo}`, pano, '--force']); // μία εγγραφή: ή όλα ή τίποτα
    firebase(['database:get', `/erga/${ergo}`, '--output', kato]);
    return JSON.parse(readFileSync(kato, 'utf8'));
  });

  perilipsi(arxeia);
  const d = diafores(arxeia, dedomena, piso);
  if (d.length) {
    throw new Error(monoElegxos
      ? `Η μετατροπή ΑΛΛΑΞΕ τα δεδομένα: ${d.join(', ')}`
      : `Η βάση ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: ${d.join(', ')}. Ξανατρέξε το ανέβασμα.`);
  }
  console.log(monoElegxos
    ? '✓ Έλεγχος εντάξει, τα δεδομένα μένουν ίδια. Δεν ανέβηκε τίποτα.'
    : `✓ Ανέβηκε και επαληθεύτηκε: η βάση είναι ίδια με τα τοπικά αρχεία (${new Date().toLocaleString('el-GR')}).`);
});
