// Τα δεδομένα του πίνακα ποσοστών (ADR-0035), για οποιοδήποτε έργο:
//   node scripts/pososta.mjs <παραδοχές.json> <νέο αρχείο.json>
// Διαβάζει μόνο αρχεία, δεν συνδέεται πουθενά και δεν ανεβάζει τίποτα. Το ανέβασμα είναι του scripts/xiliosta.mjs.
//
// Είσοδος, όλα δηλωμένα στο αρχείο παραδοχών του έργου (διαδρομές σχετικές με αυτό):
//   "xiliosta"            η έξοδος --json της εντολής `xiliosta` του pagonis-bim: ακίνητα και τ.μ. ανά επίπεδο, από το IFC
//   "ktiria[].ifc"        το ίδιο IFC που διάβασε η εντολή, ένα ανά κτίριο, μόνο ανάγνωση: από εδώ βγαίνουν οι κοινόχρηστοι χώροι
//   "ktiria[].orofoi"     όνομα ορόφου του IFC → αριθμός ορόφου
//   "xoroi"               τι είναι κάθε χώρος έξω από ακίνητο (κοινόχρηστος κ.ά.) και ποιοι χώροι με κωδικό ακινήτου είναι
//                         αποθήκες του: { pedio, protypo, eidos, pigi }
//   προαιρετικά           "parametroi", "koinochrista", "akinita", "elegxos_emvadon", "perigrammata"
// Ακίνητα και κοινόχρηστα πρέπει να βγαίνουν από το ίδιο IFC (σύγκριση sha256). Ό,τι δεν ξέρει το script γράφεται ως έλλειψη, δεν μαντεύεται.
// Έξοδος: το πακέτο σχήματος 2, ελεγμένο με τον ίδιο έλεγχο που κάνουν το ανέβασμα και η σελίδα (public/pososta-koina.js).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EKDOSI_PAKETOY, KATASTASEIS_EPIFANEION, diavasePaketo } from '../public/pososta-koina.js';
import { diavaseApotelesma } from '../public/xiliosta-koina.js';
import { xoroiIfc } from './ifc_xoroi.mjs';
import { kyrio } from './koina.mjs';
import { diavaseParadoxes, ypologise } from './pososta_ypologismos.mjs';

function arxeio(diadromi, rolos) {
  if (!existsSync(diadromi)) throw new Error(`δεν υπάρχει το αρχείο: ${diadromi}`);
  const bytes = readFileSync(diadromi);
  return { bytes, pigi: { arxeio: basename(diadromi), sha256: createHash('sha256').update(bytes).digest('hex'), rolos } };
}
const json = ({ bytes, pigi }) => { try { return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')); } catch (e) { throw new Error(`${pigi.arxeio}: μη έγκυρο JSON (${e.message})`); } };

/** Από το αρχείο παραδοχών στο κείμενο του πακέτου. Τίποτα δεν γράφεται εδώ. */
export function etoimasePaketo(diadromi) {
  const riza = dirname(resolve(diadromi)), apo = (p, rolos) => arxeio(resolve(riza, p), rolos);
  const par = arxeio(diadromi, 'παραδοχές του έργου'), paradoxes = diavaseParadoxes(json(par));
  const xil = apo(paradoxes.xiliosta, 'ακίνητα, εντολή xiliosta'), xiliosta = diavaseApotelesma(xil.bytes.toString('utf8'));
  const piges = [par.pigi, xil.pigi], montela = new Map();
  for (const k of paradoxes.ktiria) {
    const m = apo(k.ifc, `μοντέλο ${k.kodikos}`);
    montela.set(k.kodikos, xoroiIfc(m.bytes));
    piges.push(m.pigi);
  }
  const pinakas = ypologise({ paradoxes, xiliosta, montela, piges });
  const keimeno = `${JSON.stringify({ ekdosi_sxhmatos: EKDOSI_PAKETOY, xiliosta, pinakas_epifaneion: pinakas }, null, 1)}\n`;
  diavasePaketo(keimeno);
  return { pinakas, keimeno };
}

function main([paradoxes, exodos, ...alla]) {
  if (!paradoxes || !exodos || alla.length) throw new Error('Χρήση: node scripts/pososta.mjs <παραδοχές.json> <νέο αρχείο.json>');
  const stoxos = resolve(exodos);
  if (stoxos.split(/[\\/]/).some(m => m.toLowerCase() === 'public')) throw new Error('τα δεδομένα είναι ιδιωτικά: δεν γράφονται κάτω από φάκελο «public»');
  if (existsSync(stoxos)) throw new Error(`το αρχείο υπάρχει ήδη: ${stoxos}`);
  const { pinakas: p, keimeno } = etoimasePaketo(paradoxes);
  writeFileSync(stoxos, keimeno, { encoding: 'utf8', flag: 'wx' });
  console.log(`Πίνακας ποσοστών: ${KATASTASEIS_EPIFANEION[p.katastasi].etiketa} · ${p.grammes.length} ακίνητα, ${p.koinochrista.length} κοινόχρηστοι χώροι`);
  for (const l of p.leipei) console.log(`  λείπει ${l.antikeimeno}: ${l.keimeno}`);
  for (const l of p.paradoxes) console.log(`  παραδοχή: ${l}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) kyrio(main);
