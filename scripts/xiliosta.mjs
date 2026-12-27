// Ανέβασμα του πίνακα χιλιοστών:  node scripts/xiliosta.mjs <ergo>
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/xiliosta.mjs <ergo> --elegxos
// Πηγή: το αρχείο "xiliosta" του έργου στο config.json, δηλαδή η έξοδος --json της εντολής `xiliosta` του pagonis-bim, αυτούσια.
//   /xiliosta/<έργο> = { sha: <sha256 του κειμένου>, json: <το αποτέλεσμα ως κείμενο>, anevike: <ώρα ανεβάσματος, ISO 8601> }
// Αποτέλεσμα που δεν στέκει (σχήμα, αθροίσματα) δεν ανεβαίνει. Το ελλιπές ανεβαίνει και η σελίδα το δείχνει ως ελλιπές.
// Μία εγγραφή, μετά ανάγνωση πίσω και σύγκριση. Το αυτόματο ανέβασμα ΔΕΝ το καλεί: ανεβαίνει μόνο με αυτή την εντολή.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KATASTASEIS, ORIO_JSON, diavaseApotelesma } from '../public/xiliosta-koina.js';
import { arxeioXilioston, firebase, kyrio, mePrososrino } from './koina.mjs';

/** Διαβάζει και ελέγχει το αρχείο. → { r: το αποτέλεσμα, eggrafi: ό,τι γράφεται στη βάση }. */
export function etoimase(arxeio, tora = new Date()) {
  if (!existsSync(arxeio)) throw new Error('λείπει το αρχείο των χιλιοστών που δηλώνει το config.json');
  let json;
  try { json = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(arxeio)); } catch { throw new Error('χιλιοστά: το αρχείο δεν είναι κείμενο UTF-8'); }
  if (json.length > ORIO_JSON) throw new Error(`χιλιοστά: ${json.length} χαρακτήρες, πάνω από το όριο ${ORIO_JSON}`);
  let r;
  try { r = diavaseApotelesma(json); } catch (e) { throw new Error(`χιλιοστά: ${e.message}`); }
  return { r, eggrafi: { sha: createHash('sha256').update(json).digest('hex'), json, anevike: tora.toISOString() } };
}

export const idia = (a, b) => !!b && Object.keys(b).length === Object.keys(a).length && Object.entries(a).every(([k, v]) => b[k] === v);

function main([ergo, epilogi]) {
  if (epilogi && epilogi !== '--elegxos') throw new Error(`Άγνωστη επιλογή: ${epilogi}`);
  const arxeio = arxeioXilioston(ergo);
  if (!arxeio) throw new Error(`Το έργο «${ergo}» δεν έχει "xiliosta" στο config.json`);
  const { r, eggrafi } = etoimase(arxeio);
  const leipoun = r.evrimata.filter(e => e.eidos === 'leipei');
  console.log(`Χιλιοστά «${ergo}»: ${KATASTASEIS[r.katastasi].etiketa} · ${r.pinakes.length} πίνακες, ${r.katoikies.length} κατοικίες · sha256 ${eggrafi.sha.slice(0, 12)}`);
  for (const e of leipoun) console.log(`  λείπει ${e.antikeimeno}: ${e.keimeno}`);
  if (epilogi) { console.log('✓ Έλεγχος εντάξει. Δεν ανέβηκε τίποτα.'); return; }
  const piso = mePrososrino(f => {
    const pano = join(f, 'pano.json'), kato = join(f, 'kato.json');
    writeFileSync(pano, JSON.stringify(eggrafi), 'utf8');
    firebase(['database:set', `/xiliosta/${ergo}`, pano, '--force']);
    firebase(['database:get', `/xiliosta/${ergo}`, '--output', kato]);
    return JSON.parse(readFileSync(kato, 'utf8'));
  });
  if (!idia(eggrafi, piso)) throw new Error('Η βάση ΔΙΑΦΕΡΕΙ από το τοπικό αρχείο. Ξανατρέξε το ανέβασμα.');
  console.log('✓ Ανέβηκε και επαληθεύτηκε: η βάση είναι ίδια με το τοπικό αρχείο.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) kyrio(main);
