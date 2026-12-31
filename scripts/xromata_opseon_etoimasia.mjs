// Τα χρώματα των όψεων (ΟΨ-ΧΡΩΜ-01) δίπλα στο μοντέλο 3D: xromata_opseon.json, προαιρετικό. Ανεβαίνει στην ίδια εγγραφή με το μοντέλο:
// /montela/<έργο>/xromata_opseon = κείμενο JSON {"sha", "json"}. Το αρχείο το βγάζει εργαλείο εκτός repository, από τα GLB του μοντέλου.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KLEIDI_XROMATON, SXIMA_XROMATON, idioMontelo } from '../public/v3/xromata_opseon_sxima.js';

export const ARXEIO_XROMATON = `${KLEIDI_XROMATON}.json`;
const MEGISTA_XROMATA = 16;   // όσα χωρά η παλέτα βάσης του shader (ylika.js)
const keimeno = f => readFileSync(f, 'utf8').replace(/^\uFEFF/, '');

/** Για το αποτύπωμα του αυτόματου ανεβάσματος: νέα χρώματα = νέο ανέβασμα (μόνο αυτά και το ευρετήριο, ADR-0042). */
export const arxeiaXromaton = fakelos => (existsSync(join(fakelos, ARXEIO_XROMATON)) ? [ARXEIO_XROMATON] : []);

const MEGISTES_ZONES = 512;   // ανά όροφο: το shader τις διατρέχει στα στοιχεία που έχουν ζώνες
/** Ζώνες σε μέρος όψης (public/v3/zones_opseon.js), προαιρετικές: {όροφος: {GlobalId: [{xroma, min, max, n?}]}}. */
function elegxosZonon(zones, plithos) {
  if (zones === undefined) return;
  const tria = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite), lathos = () => { throw new Error('ζώνη όψης με λάθος μορφή'); };
  if (!zones || typeof zones !== 'object' || Array.isArray(zones)) lathos();
  for (const [orofos, o] of Object.entries(zones)) {
    if (!o || typeof o !== 'object' || !Object.values(o).every(Array.isArray)) lathos();
    const l = Object.values(o).flat();
    if (l.length > MEGISTES_ZONES) throw new Error(`πάνω από ${MEGISTES_ZONES} ζώνες στον όροφο ${orofos}`);
    for (const z of l) if (!Number.isInteger(z?.xroma) || z.xroma < 0 || z.xroma >= plithos || !tria(z.min) || !tria(z.max) || !z.min.every((v, k) => v < z.max[k]) || (z.n !== undefined && !(tria(z.n) && Math.abs(Math.hypot(...z.n) - 1) < 0.01))) lathos();
  }
}

/** ΠΟΤΕ σφάλμα: χρώματα με λάθος, ή από άλλο IFC, μένουν έξω με μήνυμα και το μοντέλο ανεβαίνει. → {xromata: null | {json, sha, bytes, stoixeia}, minymata} */
export function etoimaseXromata(fakelos, indexMontelou, orio) {
  const f = join(fakelos, ARXEIO_XROMATON);
  if (!existsSync(f)) return { xromata: null, minymata: [] };
  try {
    const json = keimeno(f), d = JSON.parse(json);
    if (d.sxima !== SXIMA_XROMATON) throw new Error(`άγνωστη μορφή «${d.sxima}»`);
    if (!Array.isArray(d.xromata) || !d.xromata.length || d.xromata.length > MEGISTA_XROMATA || !d.xromata.every(x => /^#[0-9a-f]{6}$/i.test(x?.xroma))) throw new Error(`θέλει 1 ως ${MEGISTA_XROMATA} χρώματα της μορφής #rrggbb`);
    if (!d.orofoi || typeof d.orofoi !== 'object') throw new Error('λείπουν τα στοιχεία ανά όροφο');
    const theseis = Object.values(d.orofoi).flatMap(o => Object.values(o ?? {}));
    if (!theseis.every(i => Number.isInteger(i) && i >= 0 && i < d.xromata.length)) throw new Error('στοιχείο με χρώμα που δεν υπάρχει στη λίστα');
    elegxosZonon(d.zones, d.xromata.length);
    if (!idioMontelo(d.montelo, JSON.parse(keimeno(join(fakelos, indexMontelou))))) throw new Error('βγήκαν από άλλο IFC από αυτό του μοντέλου');
    const sha = createHash('sha256').update(json).digest('hex'), t = JSON.stringify({ sha, json });
    return { xromata: { json: t, sha, bytes: orio(ARXEIO_XROMATON, t), stoixeia: theseis.length }, minymata: [] };
  } catch (e) {
    return { xromata: null, minymata: [`⚠ ΠΡΟΕΙΔΟΠΟΙΗΣΗ χρώματα όψεων: ${String(e.message).replace(/\s+/g, ' ').trim()}. Το μοντέλο 3D ανεβαίνει χωρίς αυτά.`] };
  }
}
