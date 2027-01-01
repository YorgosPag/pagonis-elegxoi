// ΑΝΕΒ-ΑΡΘ-01: μετά το glb-klasi (και μόνο αν πέτυχε) τα GLB περνούν και από την εντολή `glb-arthroseis` του
// pagonis-bim (ADR-0014), ώστε τα features να έχουν `arth` / `operationType` / `plaisio` / `fora` και ο ελεγκτής να κινεί
// ρολά, φύλλα και έπιπλα.
//
// Ρύθμιση: προαιρετικό κλειδί "glb_arthroseis" του έργου στο config, που ισχύει μόνο μαζί με το "glb_klasi" (από εκεί τα
// ifc / python / pagonis_bim, μία φορά γραμμένα). Χωρίς το κλειδί: τίποτα, όπως πριν. {} = με τις προεπιλογές της εντολής:
//   "glb_arthroseis": { "fyllo": "<κανονική έκφραση>", "klironomia": ["<κλάση IFC>"], "rolos_komvou": ["<ObjectType>"] }
//
// Η έξοδος χρησιμοποιείται μόνο αν περάσει τον έλεγχο: ίδια αρχεία και όροφοι, ίδια gid με την ίδια σειρά, όλα τα chunks
// μετά το JSON ίδια byte προς byte (glTF 2.0: τα extras ζουν μόνο στο JSON), sha256 του index = sha256 κάθε GLB. Αλλιώς
// ανεβαίνει η έξοδος του glb-klasi, με προειδοποίηση. Υποχώρηση ένα βήμα τη φορά: αρθρώσεις → glb-klasi → αρχικά GLB.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ORIO_GLB_KLASI_MS, SIMA_XORIS_KLASI, deikse, elegxeArxeia, emploutise, epanaferePigi, perivallon, rythmiseis,
} from './glb_klasi.mjs';
import { meKonta } from './koufomata_konta.mjs';
import { trexeMeOrio } from './me_orio.mjs';

/** Κοινό όριο για τις δύο εντολές μαζί: όλο το montela.mjs έχει 5' (ORIO_SCRIPT_MS του sygxronismos.mjs) και πρέπει να μένει
 *  χρόνος για την εγγραφή και την ανάγνωση πίσω. Η δεύτερη εντολή παίρνει ό,τι απομένει από την πρώτη. */
export const ORIO_EMPLOUTISMOU_MS = 150_000;
export const ANAFORA_ARTHROSEON = 'glb_arthroseis.json';
/** Το σήμα «ανέβηκε χωρίς αρθρώσεις» στην έξοδο του montela.mjs: το sygxronismos.mjs ξαναδοκιμάζει (όπως στο glb_klasi.mjs). */
export const SIMA_XORIS_ARTHROSEIS = 'ΧΩΡΙΣ αρθρώσεις (ρολά, φύλλα και έπιπλα δεν κινούνται)';

const keimenoOrismatos = x => typeof x === 'string' && x !== '' && !x.startsWith('-');

/** Τα προαιρετικά ορίσματα της εντολής από το "glb_arthroseis". Ό,τι λείπει = η προεπιλογή της εντολής. */
export function orismataArthroseon(r) {
  if (typeof r !== 'object' || r === null || Array.isArray(r)) throw new Error('το "glb_arthroseis" του config δεν είναι αντικείμενο');
  const agnosta = Object.keys(r).filter(k => !['fyllo', 'klironomia', 'rolos_komvou'].includes(k));
  if (agnosta.length) throw new Error(`άγνωστο πεδίο στο "glb_arthroseis" του config: ${agnosta.join(', ')}`);
  const o = [];
  if (r.fyllo != null) {
    if (typeof r.fyllo !== 'string' || !r.fyllo) throw new Error('το "glb_arthroseis.fyllo" του config δεν είναι κείμενο');
    o.push(`--fyllo=${r.fyllo}`);
  }
  for (const [k, onoma] of [['klironomia', '--klironomia'], ['rolos_komvou', '--rolos-komvou']]) {
    if (r[k] == null) continue;
    if (!Array.isArray(r[k]) || !r[k].every(keimenoOrismatos)) throw new Error(`το "glb_arthroseis.${k}" του config δεν είναι λίστα κειμένων`);
    o.push(onoma, ...r[k]);
  }
  return o;
}

/** GLB 2.0 (ISO/IEC 12113:2022) → { gids: τα gid όλων των features με τη σειρά τους, ypoloipa: τα bytes μετά το JSON }. */
function diavaseGlb(b, arxeio) {
  if (b.length < 20 || b.readUInt32LE(0) !== 0x46546C67 || b.readUInt32LE(16) !== 0x4E4F534A) throw new Error(`${arxeio}: δεν είναι έγκυρο GLB`);
  const telos = 20 + b.readUInt32LE(12);
  const js = JSON.parse(b.subarray(20, telos).toString('utf8'));
  const features = (js.meshes ?? []).flatMap(m => m?.extras?.features ?? []);
  return { gids: features.map(f => f?.gid ?? null), arth: features.filter(f => f?.arth != null).length, ypoloipa: b.subarray(telos) };
}

/** Ελέγχει την έξοδο απέναντι στην είσοδο (την έξοδο του glb-klasi)· πετά σφάλμα αν κάτι δεν ταιριάζει. */
export function elegxeArthroseis(eisodos, exodos) {
  const { arxeia } = elegxeArxeia(eisodos, exodos);
  let anafora;
  try { anafora = JSON.parse(readFileSync(join(exodos, ANAFORA_ARTHROSEON), 'utf8')); } catch (e) { throw new Error(`${ANAFORA_ARTHROSEON}: ${e.message}`); }
  if (!Array.isArray(anafora?.provlimata)) throw new Error(`${ANAFORA_ARTHROSEON}: λείπει η λίστα provlimata`);
  let arth = 0, synolo = 0;
  for (const a of arxeia) {
    const prin = diavaseGlb(readFileSync(join(eisodos, a)), a), meta = diavaseGlb(readFileSync(join(exodos, a)), a);
    if (!prin.ypoloipa.equals(meta.ypoloipa)) throw new Error(`${a}: η γεωμετρία (BIN) δεν έμεινε ίδια byte προς byte`);
    if (JSON.stringify(prin.gids) !== JSON.stringify(meta.gids)) throw new Error(`${a}: άλλα στοιχεία (πλήθος ή σειρά GlobalId) από την είσοδο`);
    arth += meta.arth;
    synolo += meta.gids.length;
  }
  return { anafora, arth, synolo };
}

/** Όλος ο εμπλουτισμός: glb-klasi και μετά, αν έχει ρυθμιστεί, glb-arthroseis. ΠΟΤΕ δεν πετά σφάλμα. Επιστρέφει
 *  { stadia, minymata }: οι φάκελοι από τους οποίους μπορεί να ανέβει το μοντέλο, από τον πιο πλήρη ως τον αρχικό (ο
 *  montela.mjs παίρνει τον πρώτο που περνά το etoimase), και οι γραμμές για το ιστορικό. `rk` / `ra` = τα "glb_klasi" /
 *  "glb_arthroseis" του config (ακατέργαστα)· `trexe` και `orioMs` αλλάζουν μόνο στα τεστ. */
export function emploutiseOla(fakelos, ...alla) { return meKonta(fakelos, emploutiseStadia(fakelos, ...alla)); }
function emploutiseStadia(fakelos, rk, ra, prosorinos, { trexe = trexeMeOrio, orioMs = ORIO_EMPLOUTISMOU_MS, tora = Date.now } = {}) {
  const telos = tora() + orioMs;
  const k = emploutise(fakelos, rk, prosorinos, { trexe, orioMs: Math.min(ORIO_GLB_KLASI_MS, orioMs) });
  const arxiko = { onoma: 'arxiko', fakelos };
  const minymata = k.minyma ? [k.minyma] : [];
  if (rk == null) {
    if (ra != null) minymata.push('⚠ Το "glb_arthroseis" του config ισχύει μόνο μαζί με το "glb_klasi": δεν έγινε τίποτα.');
    return { stadia: [arxiko], minymata };
  }
  if (k.fakelos === fakelos) return { stadia: [arxiko], minymata };   // το glb-klasi απέτυχε: ούτε αρθρώσεις
  const stadia = [{ onoma: 'glb-klasi', fakelos: k.fakelos }, arxiko];
  if (ra == null) return { stadia, minymata };
  try {
    const ry = rythmiseis(rk), orismata = orismataArthroseon(ra);
    const exodos = join(prosorinos, 'glb_arthroseis');
    if (existsSync(exodos)) throw new Error(`ο προσωρινός φάκελος ${exodos} υπάρχει ήδη`);
    const arxi = tora(), menei = telos - arxi;
    if (menei <= 0) throw new Error(`το glb-klasi εξάντλησε το κοινό όριο των ${Math.round(orioMs / 1000)}''`);
    const res = trexe(ry.python, ['-m', 'pagonis_bim', 'glb-arthroseis', k.fakelos, ry.ifc, exodos, ...orismata], menei,
      { cwd: prosorinos, env: perivallon(ry), encoding: 'utf8', windowsHide: true });
    if (res.error || res.status !== 0) throw new Error(`η εντολή απέτυχε: ${deikse(res, menei)}`);
    const diarkeia = ((tora() - arxi) / 1000).toFixed(1).replace('.', ',');
    const { anafora, arth, synolo } = elegxeArthroseis(k.fakelos, exodos);
    epanaferePigi(fakelos, exodos, anafora);
    const p = anafora.provlimata.length;
    stadia.unshift({ onoma: 'glb-arthroseis', fakelos: exodos });
    // χωρίς το σήμα ξαναδοκιμής: με το ίδιο IFC τα προβλήματα θα ήταν πάντα τα ίδια
    minymata.push(`✓ glb-arthroseis: άρθρωση σε ${arth}/${synolo} στοιχεία (σε ${diarkeia}'')` +
      (p ? ` · ⚠ ${p} στοιχεία με ασυνεπή δεδομένα άρθρωσης στο IFC έμειναν χωρίς κίνηση (${ANAFORA_ARTHROSEON})` : ''));
  } catch (e) {
    minymata.push(minymaXorisArthroseis(e.message));
  }
  return { stadia, minymata };
}

const minymaXorisArthroseis = aitia => `⚠ ΠΡΟΕΙΔΟΠΟΙΗΣΗ glb-arthroseis: ${aitia}. Το μοντέλο 3D ανεβαίνει ${SIMA_XORIS_ARTHROSEIS}.` +
  ' Το ανέβασμα δεν επηρεάζεται· ξαναδοκιμάζεται σε επόμενο γύρο.';

/** Η προειδοποίηση όταν ένα στάδιο δεν περνά τον έλεγχο του ανεβάσματος (etoimase) και το montela.mjs πάει στο επόμενο. */
export const minymaStadiou = (onoma, aitia) => (onoma === 'glb-arthroseis'
  ? minymaXorisArthroseis(`τα GLB με αρθρώσεις δεν περνούν τον έλεγχο του ανεβάσματος (${aitia})`)
  : `⚠ ΠΡΟΕΙΔΟΠΟΙΗΣΗ glb-klasi: τα εμπλουτισμένα GLB δεν περνούν τον έλεγχο του ανεβάσματος (${aitia}). Το μοντέλο 3D ανεβαίνει όπως είναι, ${SIMA_XORIS_KLASI}.`);
