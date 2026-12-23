// Μητρώο μελών ομάδας ανά έργο (ΟΜΑΔΑ-01, #536): πώς φαίνεται κάθε μέλος (όνομα, πατρώνυμο, ιδιότητα), όπως τα Members
// του ACC / BIM 360. Τα στοιχεία μπαίνουν ΜΟΝΟ στη βάση (meli/<έργο>/<κλειδί email>), ποτέ σε αρχείο του repo.
// Την τρέχει ο Γιώργος, όπως την prosvasi.mjs:
//   node scripts/meli.mjs kolokytha lista
//   node scripts/meli.mjs kolokytha orise <email> "Νέστορας Παγώνης" "Γεωργίου" "Αρχιτέκτονας μηχανικός"
//   node scripts/meli.mjs kolokytha afairese <email>
// Το email πρέπει να έχει ήδη πρόσβαση στο έργο (prosvasi.mjs prosthese). Δύο μέλη με ίδια εμφάνιση δεν γράφονται.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { RIZA, egkyroMelos, emfanisiMelous, idioMe, mitrooApo } from '../public/meli.js';
import { fakelosErgou, firebase, kleidiEmail, kyrio, mePrososrino } from './koina.mjs';

export const XRISI = 'Χρήση: node scripts/meli.mjs <έργο> lista | orise <email> "<όνομα>" "<πατρώνυμο>" "<ιδιότητα>" | afairese <email>';

/** Ορίσματα → { entoli, kleidi?, melos? }· λάθος → σφάλμα με τη χρήση. Καθαρή συνάρτηση (τεστ). */
export function analyse([entoli, email, onoma, patronymo, idiotita, ...perita]) {
  if (entoli === 'lista' && email === undefined) return { entoli };
  if (entoli === 'afairese' && onoma === undefined) return { entoli, kleidi: kleidiEmail(email) };
  if (entoli === 'orise' && !perita.length) {
    const kleidi = kleidiEmail(email);
    const melos = egkyroMelos({ onoma, patronymo: patronymo ?? '', idiotita: idiotita ?? '' });
    if (!melos) throw new Error('Άκυρα στοιχεία μέλους: όνομα υποχρεωτικό, ως 60/40/60 χαρακτήρες, χωρίς email ή τηλέφωνο.');
    return { entoli, kleidi, melos };
  }
  throw new Error(XRISI);
}

function diavase(diadromi) {
  return mePrososrino(f => {
    const kato = join(f, 'timi.json');
    firebase(['database:get', diadromi, '--output', kato]);
    return JSON.parse(readFileSync(kato, 'utf8'));
  });
}

function lista(ergo) {
  const m = mitrooApo(diavase(`/${RIZA}/${ergo}`));
  if (!m.size) { console.log(`Κανένα μέλος στο μητρώο του «${ergo}».`); return; }
  console.log(`Μητρώο μελών «${ergo}»:`);
  for (const [k, e] of m) console.log(`  ${emfanisiMelous(e)}  <${k.replaceAll(',', '.')}>`);
}

function main([ergo, ...orismata]) {
  fakelosErgou(ergo); // το έργο πρέπει να υπάρχει στο config.json
  const a = analyse(orismata);
  if (a.entoli === 'orise') {
    if (diavase(`/epitrepomenoi/${ergo}/${a.kleidi}`) !== true) {
      throw new Error(`Το email δεν έχει πρόσβαση στο «${ergo}»: πρώτα node scripts/prosvasi.mjs ${ergo} prosthese <email>`);
    }
    const idio = idioMe(mitrooApo(diavase(`/${RIZA}/${ergo}`)), a.kleidi, a.melos);
    if (idio) throw new Error(`Θα φαινόταν ίδιο με το <${idio.replaceAll(',', '.')}>: πρόσθεσε πατρώνυμο ή ιδιότητα που τα ξεχωρίζει.`);
    mePrososrino(f => {
      const pano = join(f, 'melos.json');
      writeFileSync(pano, JSON.stringify(a.melos), 'utf8');
      firebase(['database:set', `/${RIZA}/${ergo}/${a.kleidi}`, pano, '--force']);
    });
  } else if (a.entoli === 'afairese') {
    firebase(['database:remove', `/${RIZA}/${ergo}/${a.kleidi}`, '--force']);
  }
  lista(ergo);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) kyrio(main);
