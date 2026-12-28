// Κοινά των scripts: ρυθμίσεις, κλήση του Firebase CLI, κλειδί email.
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ERGO_ID, kleidiMeletis } from '../public/arxeia.js';
import { trexeMeOrio } from './me_orio.mjs';
import { prothemaPrososrinou } from './orfanoi_fakeloi.mjs';
import { diavaseConfig } from './rythmiseis.mjs';

export const RIZA = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PROJECT = 'pagonis-elegxoi';

function rythmiseisErgou(ergo) {
  if (!ERGO_ID.test(ergo || '')) throw new Error('Δώσε όνομα έργου, π.χ. <ergo>');
  const { erga } = diavaseConfig(RIZA);
  const e = Object.hasOwn(erga, ergo) ? erga[ergo] : null;
  if (!e) throw new Error(`Το έργο «${ergo}» δεν υπάρχει στο config.json`);
  return e;
}

export const fakelosErgou = ergo => rythmiseisErgou(ergo).fakelos;

/** Ο φάκελος με τις μελέτες ακινήτων του έργου ("meletes" στο config.json), ή null αν το έργο δεν έχει. */
export function fakelosMeleton(ergo) {
  const f = rythmiseisErgou(ergo).meletes;
  if (f == null) return null;
  if (typeof f !== 'string' || !f) throw new Error(`Το "meletes" του έργου «${ergo}» στο config.json δεν είναι φάκελος`);
  return f;
}

/** Ο φάκελος με το μοντέλο 3D του έργου ("montela" στο config.json, ο φάκελος ΜΟΝΤΕΛΟ_3D), ή null αν το έργο δεν έχει. */
export function fakelosMontelon(ergo) {
  const f = rythmiseisErgou(ergo).montela;
  if (f == null) return null;
  if (typeof f !== 'string' || !f) throw new Error(`Το "montela" του έργου «${ergo}» στο config.json δεν είναι φάκελος`);
  return f;
}

/** Ο φάκελος με τα σχέδια της άδειας ("sxedia" στο config.json: sxedia_index.json + *.svg), ή null αν το έργο δεν έχει. */
export function fakelosSxedion(ergo) {
  const f = rythmiseisErgou(ergo).sxedia;
  if (f == null) return null;
  if (typeof f !== 'string' || !f) throw new Error(`Το "sxedia" του έργου «${ergo}» στο config.json δεν είναι φάκελος`);
  return f;
}

/** Ο φάκελος με τα DWG των φύλλων ("sxedia_dwg" στο config.json: lista.json + DWG/*.dwg), ή null αν το έργο δεν έχει. */
export function fakelosDwg(ergo) {
  const f = rythmiseisErgou(ergo).sxedia_dwg;
  if (f == null) return null;
  if (typeof f !== 'string' || !f) throw new Error(`Το "sxedia_dwg" του έργου «${ergo}» στο config.json δεν είναι φάκελος`);
  return f;
}

/** Το αρχείο JSON με τα χιλιοστά ("xiliosta" στο config.json: η έξοδος --json της εντολής xiliosta), ή null αν το έργο δεν έχει. */
export function arxeioXilioston(ergo) {
  const f = rythmiseisErgou(ergo).xiliosta;
  if (f == null) return null;
  if (typeof f !== 'string' || !/\.json$/i.test(f)) throw new Error(`Το "xiliosta" του έργου «${ergo}» στο config.json δεν είναι αρχείο .json`);
  return f;
}

/** Το αρχείο JSON με τα στατικά ("statika" στο config.json, ADR-0034), ή null αν το έργο δεν έχει. */
export function arxeioStatikon(ergo) {
  const f = rythmiseisErgou(ergo).statika;
  if (f == null) return null;
  if (typeof f !== 'string' || !/\.json$/i.test(f)) throw new Error(`Το "statika" του έργου «${ergo}» στο config.json δεν είναι αρχείο .json`);
  return f;
}

/** Το "glb_klasi" του έργου στο config.json (ακατέργαστο· το ελέγχει το glb_klasi.mjs) ή null (ΚΛΑΣΗ-02). */
export const glbKlasiErgou = ergo => rythmiseisErgou(ergo).glb_klasi ?? null;

/** Το "glb_arthroseis" του έργου στο config.json (ακατέργαστο· το ελέγχει το glb_arthroseis.mjs) ή null (ΑΝΕΒ-ΑΡΘ-01). */
export const glbArthroseisErgou = ergo => rythmiseisErgou(ergo).glb_arthroseis ?? null;

/** Το "katopsi_montelou" του έργου στο config.json (ΚΑΤ-ΜΟΝΤΕΛΟ-01) ή null: πού βρίσκονται το μητρώο μοντέλων και
 *  οι κατόψεις DXF του μοντέλου. Το ελέγχει το katopsi_montelou.mjs. */
export const katopsiMontelouErgou = ergo => rythmiseisErgou(ergo).katopsi_montelou ?? null;

/** Το "proxeiro" του έργου στο config.json (ακατέργαστο· το ελέγχει το proxeiro_paketo.mjs) ή null (ADR-0044). */
export const proxeiroErgou = ergo => rythmiseisErgou(ergo).proxeiro ?? null;

export const INDEX_MONTELOU = 'montelo_3d_index.json';

/** Τα αρχεία του μοντέλου 3D: το montelo_3d_index.json και κάθε montelo_3d_*.glb του φακέλου, ταξινομημένα.
 *  Τα ίδια μετρά το αυτόματο ανέβασμα (αποτύπωμα) και ανεβάζει το montela.mjs. */
export function arxeiaMontelou(fakelos) {
  return [INDEX_MONTELOU, ...readdirSync(fakelos).filter(a => /^montelo_3d_.+\.glb$/i.test(a)).sort()];
}

/** Οι μελέτες φωτισμού και αερισμού ανά χώρο (ΦΩΣ-ΑΕΡΑΣ-01), δίπλα στο μοντέλο 3D: ανεβαίνουν μαζί του, όσες υπάρχουν. */
export const ARXEIA_FOS_AERA = Object.freeze(['fotismos.json', 'aerismos.json']);
export const arxeiaFosAera = fakelos => ARXEIA_FOS_AERA.filter(a => existsSync(join(fakelos, a)));

export const INDEX_SXEDION = 'sxedia_index.json';

/** Τα αρχεία των σχεδίων άδειας: το sxedia_index.json και κάθε *.svg του φακέλου, ταξινομημένα. Αυτά μετρά το αυτόματο
 *  ανέβασμα (αποτύπωμα)· το sxedia.mjs ανεβάζει όσα SVG δηλώνει το ευρετήριο. */
export function arxeiaSxedion(fakelos) {
  return [INDEX_SXEDION, ...readdirSync(fakelos).filter(a => /\.svg$/i.test(a)).sort()];
}

/** Οι μελέτες του φακέλου: κάθε <κωδικός ακινήτου>.json, με το κλειδί του στη βάση. Δύο αρχεία στο ίδιο κλειδί = σφάλμα. */
export function listaMeleton(fakelos) {
  const kleidia = new Map();
  return readdirSync(fakelos).filter(a => /\.json$/i.test(a)).sort().map(arxeio => {
    const kodikos = arxeio.slice(0, -'.json'.length);
    const kleidi = kleidiMeletis(kodikos);
    if (kleidia.has(kleidi)) throw new Error(`τα ${kleidia.get(kleidi)} και ${arxeio} πέφτουν στο ίδιο κλειδί «${kleidi}» της βάσης`);
    kleidia.set(kleidi, arxeio);
    return { arxeio, kodikos, kleidi };
  });
}

/** Μία κλήση του Firebase CLI: κανονικά έως ~95'' (deploy σε αργή σύνδεση)· πάνω από 4' = κόλλησε. */
export const ORIO_FIREBASE_MS = 4 * 60_000;

/** Τρέχει το Firebase CLI, πάντα με ρητό --project, με τον λογαριασμό του Γιώργου. Στη λήξη του ορίου κλείνει όλο το
 *  δέντρο του (cmd → node, Κ-102) και πετά σφάλμα. */
export function firebase(orismata, orioMs = ORIO_FIREBASE_MS) {
  const ola = [...orismata, '--project', PROJECT];
  // Στα Windows το firebase είναι .cmd και θέλει shell: επιτρέπουμε μόνο ασφαλείς χαρακτήρες.
  for (const o of ola) if (/["%^&|<>!\r\n]/.test(o)) throw new Error(`Μη επιτρεπτός χαρακτήρας σε όρισμα: ${o}`);
  const r = trexeMeOrio('firebase', ola, orioMs, { cwd: RIZA, shell: true, encoding: 'utf8', stdio: ['inherit', 'pipe', 'pipe'] });
  if (r.status !== 0) {
    // ΓΕΦ-ΑΝΘ-01: ο κωδικός εξόδου και το stderr ΚΑΙ ως πεδία, ώστε ο καλών να γράψει κάτι και όταν η έξοδος είναι κενή
    const exodos = `${r.stdout || ''}${r.stderr || ''}`;
    const kena = exodos.trim() ? '' : ` (κωδικός εξόδου ${r.status ?? '—'}${r.signal ? `, σήμα ${r.signal}` : ''}${r.error ? `, ${r.error.message}` : ''}, χωρίς μήνυμα)`;
    throw Object.assign(new Error(`firebase ${orismata[0]} απέτυχε:\n${exodos}${kena}`),
      { kodikos: r.status, sima: r.signal || null, stderr: r.stderr || '', stdout: r.stdout || '', aitia: r.error || null });
  }
  return r.stdout;
}

/** Προσωρινός φάκελος έξω από το repository, που σβήνεται στο τέλος· αν η διεργασία σκοτωθεί, από τον επόμενο γύρο (orfanoi_fakeloi.mjs). */
export function mePrososrino(fn) {
  const f = mkdtempSync(join(tmpdir(), prothemaPrososrinou()));
  try { return fn(f); } finally { rmSync(f, { recursive: true, force: true }); }
}
/** Το ίδιο για ασύγχρονη δουλειά: ο φάκελος σβήνεται όταν τελειώσει. */
export async function mePrososrinoAsync(fn) {
  const f = mkdtempSync(join(tmpdir(), prothemaPrososrinou()));
  try { return await fn(f); } finally { rmSync(f, { recursive: true, force: true }); }
}

/** Ίδια μετατροπή με το database.rules.json: μικρά γράμματα, τελείες σε κόμματα. */
export function kleidiEmail(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!/^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e)) throw new Error(`Μη έγκυρο email: ${email}`);
  return e.replaceAll('.', ',');
}

export function kyrio(fn) {
  try { fn(process.argv.slice(2)); } catch (e) { console.error(`✗ ${e.message}`); process.exitCode = 1; }
}
