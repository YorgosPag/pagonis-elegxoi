// Ανέβασμα των προμετρήσεων:  node scripts/prometriseis.mjs <ergo>
// Μόνο έλεγχος, χωρίς καμία σύνδεση:  node scripts/prometriseis.mjs <ergo> --elegxos
// Πηγή: το αρχείο "prometriseis" του έργου στο config.json, αυτούσιο. Το βγάζει script από τα μοντέλα IFC (ADR-0043).
//   /prometriseis/<έργο> = { sha: <sha256 του κειμένου>, json: <το αρχείο ως κείμενο>, anevike: <ώρα ανεβάσματος, ISO 8601> }
// Αρχείο που δεν στέκει (σχήμα, ποσότητα που λείπει και γράφεται ως αριθμός, ποσό μέσα σε κείμενο) δεν ανεβαίνει.
// Μία εγγραφή, μετά ανάγνωση πίσω και σύγκριση. Το αυτόματο ανέβασμα ΔΕΝ το καλεί: ανεβαίνει μόνο με αυτή την εντολή.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ORIO_JSON, SIMANSI, diavasePrometriseis, metrisi } from '../public/prometriseis-koina.js';
import { arxeioPrometriseon, firebase, kyrio, mePrososrino } from './koina.mjs';

/** Διαβάζει και ελέγχει το αρχείο. → { r: το αρχείο, eggrafi: ό,τι γράφεται στη βάση }. */
export function etoimase(arxeio, tora = new Date()) {
  if (!existsSync(arxeio)) throw new Error('λείπει το αρχείο των προμετρήσεων που δηλώνει το config.json');
  let json;
  try { json = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(arxeio)); } catch { throw new Error('προμετρήσεις: το αρχείο δεν είναι κείμενο UTF-8'); }
  if (json.length > ORIO_JSON) throw new Error(`προμετρήσεις: ${json.length} χαρακτήρες, πάνω από το όριο ${ORIO_JSON}`);
  let r;
  try { r = diavasePrometriseis(json); } catch (e) { throw new Error(`προμετρήσεις: ${e.message}`); }
  return { r, eggrafi: { sha: createHash('sha256').update(json).digest('hex'), json, anevike: tora.toISOString() } };
}

export const idia = (a, b) => !!b && Object.keys(b).length === Object.keys(a).length && Object.entries(a).every(([k, v]) => b[k] === v);

function main([ergo, epilogi]) {
  if (epilogi && epilogi !== '--elegxos') throw new Error(`Άγνωστη επιλογή: ${epilogi}`);
  const arxeio = arxeioPrometriseon(ergo);
  if (!arxeio) throw new Error(`Το έργο «${ergo}» δεν έχει "prometriseis" στο config.json`);
  const { r, eggrafi } = etoimase(arxeio);
  console.log(`Προμετρήσεις «${ergo}»: ${r.grammes.length} γραμμές · ${SIMANSI} · sha256 ${eggrafi.sha.slice(0, 12)}`);
  for (const k of r.ktiria) console.log(`  ${k.onoma}: ${metrisi(r.grammes.filter(g => g.ktirio === k.id && g.orofos === null))}`);
  if (epilogi) { console.log('✓ Έλεγχος εντάξει. Δεν ανέβηκε τίποτα.'); return; }
  const piso = mePrososrino(f => {
    const pano = join(f, 'pano.json'), kato = join(f, 'kato.json');
    writeFileSync(pano, JSON.stringify(eggrafi), 'utf8');
    firebase(['database:set', `/prometriseis/${ergo}`, pano, '--force']);
    firebase(['database:get', `/prometriseis/${ergo}`, '--output', kato]);
    return JSON.parse(readFileSync(kato, 'utf8'));
  });
  if (!idia(eggrafi, piso)) throw new Error('Η βάση ΔΙΑΦΕΡΕΙ από το τοπικό αρχείο. Ξανατρέξε το ανέβασμα.');
  console.log('✓ Ανέβηκε και επαληθεύτηκε: η βάση είναι ίδια με το τοπικό αρχείο.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) kyrio(main);
