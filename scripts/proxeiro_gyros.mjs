// Το πρόχειρο 3D μέσα στον γύρο του αυτόματου ανεβάσματος (ADR-0044). Κλειστό όσο το "proxeiro.energo" του config.json δεν είναι true.
// Σφάλμα του πρόχειρου δεν αγγίζει το ανέβασμα της εγκεκριμένης έκδοσης: γράφεται μόνο στο ημερολόγιο.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const KODIKOS_FRAGMATOS = 3;   // έξοδος του proxeiro.mjs: δεν πέρασε φράγμα, νέα δοκιμή μόνο με άλλα αρχεία
const XANA_MS = 10 * 60_000;          // άλλη αποτυχία (δίκτυο, φορτωμένος υπολογιστής): όπως στο sygxronismos.mjs
const SYNEXEIES = 6;                  // τόσοι γύροι στη σειρά συνεχίζουν αμέσως ό,τι κόπηκε από το όριο χρόνου· μετά περιμένει σαν αποτυχία

const keimeno = p => { try { return readFileSync(p, 'utf8'); } catch { return ''; } };

/** Οι αναφορές της πύλης που γράφει το etoimo.json: νέα αναφορά για το ίδιο IFC ξαναδοκιμάζεται. Χαλασμένο etoimo.json το λέει το proxeiro.mjs. */
function anaforesPylis(fakelos, etoimo) {
  try { return JSON.parse(etoimo.replace(/^\uFEFF/, '')).ktiria.map(k => (typeof k.pyli === 'string' ? keimeno(resolve(fakelos, k.pyli)) : '')); } catch { return []; }
}

/** Αποτύπωμα του κώδικα Python που φτιάχνει το πακέτο (όνομα, μέγεθος, ώρα κάθε αρχείου): νεότερος κώδικας βγάζει άλλο πακέτο από τα ίδια IFC. */
export function apotypomaKodika(fakelos) {
  if (typeof fakelos !== 'string' || !existsSync(fakelos)) return '';
  const h = createHash('sha256');
  for (const f of readdirSync(fakelos, { recursive: true }).filter(x => x.endsWith('.py')).sort()) { const s = statSync(join(fakelos, f)); h.update(`${f}|${s.size}|${s.mtimeMs}\n`); }
  return h.digest('hex');
}

/**
 * → 'kleisto' | 'kanena' | 'idio' | 'anamoni' | 'etrexe' | 'synexizetai' | 'apetyxe'.
 * r: το "proxeiro" του έργου. indexMontelou: το ευρετήριο της τοπικής έκδοσης· όταν αλλάξει, το πρόχειρο κρίνεται ξανά.
 * kodikas: ο φάκελος του pagonis-bim (PYTHONPATH)· όταν αλλάξει, το πακέτο ξαναβγαίνει, και ανεβαίνει μόνο αν διαφέρει.
 * script(): τρέχει το proxeiro.mjs και γυρίζει την έξοδό του, ή πετά σφάλμα με `kodikos`, ή με `synexizetai` όταν κόπηκε αλλά προχώρησε.
 */
export function gyrosProxeirou({ id, r, indexMontelou, kodikas = r?.pagonis_bim, fakelosKatastasis, script, log, tora = Date.now() }) {
  if (r?.energo !== true) return 'kleisto';
  const etoimo = typeof r.fakelos === 'string' ? join(r.fakelos, 'etoimo.json') : '';
  if (!etoimo || !existsSync(etoimo)) return 'kanena';
  const arxeio = join(fakelosKatastasis, `proxeiro_${id}.json`);
  const apotypoma = createHash('sha256').update(JSON.stringify([keimeno(etoimo), anaforesPylis(r.fakelos, keimeno(etoimo)), keimeno(indexMontelou), r, apotypomaKodika(kodikas)])).digest('hex');
  let k = {};
  try { k = JSON.parse(keimeno(arxeio) || '{}'); } catch { /* χαλασμένη κατάσταση: ξανατρέχει */ }
  if (k.apotypoma === apotypoma) {
    if (k.telos) return 'idio';
    if (!k.synexeies && tora - k.ms < XANA_MS) return 'anamoni';
  }
  let telos = true, minima, ap = 'etrexe', synexeies = 0;
  try { minima = script(); } catch (e) {
    ap = 'apetyxe'; telos = e.kodikos === KODIKOS_FRAGMATOS; minima = e.message;
    const seira = (k.apotypoma === apotypoma && k.synexeies || 0) + 1;
    if (e.synexizetai && seira <= SYNEXEIES) { ap = 'synexizetai'; synexeies = seira; }
  }
  if (minima !== k.minima || ap === 'etrexe') log(`[${id}] πρόχειρο 3D: ${minima}`);
  writeFileSync(arxeio, JSON.stringify({ apotypoma, telos, ms: tora, minima, ...(synexeies ? { synexeies } : {}) }), 'utf8');
  return ap;
}
