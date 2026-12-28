// Το πρόχειρο 3D μέσα στον γύρο του αυτόματου ανεβάσματος (ADR-0044). Κλειστό όσο το "proxeiro.energo" του config.json δεν είναι true.
// Σφάλμα του πρόχειρου δεν αγγίζει το ανέβασμα της εγκεκριμένης έκδοσης: γράφεται μόνο στο ημερολόγιο.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const KODIKOS_FRAGMATOS = 3;   // έξοδος του proxeiro.mjs: δεν πέρασε φράγμα, νέα δοκιμή μόνο με άλλα αρχεία
const XANA_MS = 10 * 60_000;          // άλλη αποτυχία (δίκτυο, φορτωμένος υπολογιστής): όπως στο sygxronismos.mjs

const keimeno = p => { try { return readFileSync(p, 'utf8'); } catch { return ''; } };

/**
 * → 'kleisto' | 'kanena' | 'idio' | 'anamoni' | 'etrexe' | 'apetyxe'.
 * r: το "proxeiro" του έργου. indexMontelou: το ευρετήριο της τοπικής έκδοσης· όταν αλλάξει, το πρόχειρο κρίνεται ξανά.
 * script(): τρέχει το proxeiro.mjs και γυρίζει την έξοδό του, ή πετά σφάλμα με `kodikos`.
 */
export function gyrosProxeirou({ id, r, indexMontelou, fakelosKatastasis, script, log, tora = Date.now() }) {
  if (r?.energo !== true) return 'kleisto';
  const etoimo = typeof r.fakelos === 'string' ? join(r.fakelos, 'etoimo.json') : '';
  if (!etoimo || !existsSync(etoimo)) return 'kanena';
  const arxeio = join(fakelosKatastasis, `proxeiro_${id}.json`);
  const apotypoma = createHash('sha256').update(JSON.stringify([keimeno(etoimo), keimeno(indexMontelou), r])).digest('hex');
  let k = {};
  try { k = JSON.parse(keimeno(arxeio) || '{}'); } catch { /* χαλασμένη κατάσταση: ξανατρέχει */ }
  if (k.apotypoma === apotypoma) {
    if (k.telos) return 'idio';
    if (tora - k.ms < XANA_MS) return 'anamoni';
  }
  let telos = true, minima, ap = 'etrexe';
  try { minima = script(); } catch (e) {
    ap = 'apetyxe'; telos = e.kodikos === KODIKOS_FRAGMATOS; minima = e.message;
  }
  if (minima !== k.minima || ap === 'etrexe') log(`[${id}] πρόχειρο 3D: ${minima}`);
  writeFileSync(arxeio, JSON.stringify({ apotypoma, telos, ms: tora, minima }), 'utf8');
  return ap;
}
