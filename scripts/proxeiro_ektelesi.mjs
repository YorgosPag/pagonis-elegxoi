// Τρέχει το paketo-allagon για το πρόχειρο 3D (ADR-0044), με όριο χρόνου και συνέχεια. Η αποθήκη του κρατά κάθε κτίριο και κάθε αργό
// βήμα μόλις τελειώσει (ADR-0026 του pagonis-bim), άρα ό,τι κόπηκε από το όριο συνεχίζει στον επόμενο γύρο και δεν ξεκινά από την αρχή.
import { existsSync, readdirSync } from 'node:fs';
import { delimiter } from 'node:path';
import { trexeAsygxrona } from './ektelesi_asygxrona.mjs';
import { LIXI } from './me_orio.mjs';
import { ORIO_ENV } from './synexeia.mjs';

/** Μένει μετά το πακέτο, μέσα στο όριο του γύρου: ανέβασμα και ανάγνωση πίσω, περίπου 10'' η κλήση, τριπλάσιο σε φορτωμένο υπολογιστή. */
export const ANEVASMA_MS = 45_000;
const ELAXISTO_MS = 5_000;               // λιγότερο δεν φτάνει ούτε για να ανοίξει η Python

/** Ό,τι έχει τελειώσει στην αποθήκη. Τα προσωρινά (μισή εγγραφή) δεν μετρούν. */
export const etoimaApothikis = apothiki => new Set(existsSync(apothiki)
  ? readdirSync(apothiki, { recursive: true }).map(String).filter(x => !/(^|[\\/])_|\.tmp$/.test(x)) : []);

/** Πόσο δίνεται στο πακέτο: η παράμετρος, ποτέ περισσότερο από όσο μένει στον γύρο. orioGyrou: ms από την αρχή της διεργασίας, ή τίποτα με το χέρι. */
export const orioPaketou = (r, { orioGyrou = Number(process.env[ORIO_ENV]), perase = performance.now() } = {}) =>
  Math.min(r.orio_paketou_s * 1000, orioGyrou > 0 ? orioGyrou - perase - ANEVASMA_MS : Infinity);

/** → paketo({ktiria, exodos}) → {status, minima, synexizetai}. synexizetai: κόπηκε από το όριο, αλλά κάτι νέο έμεινε στην αποθήκη. */
export function trexePaketo(r, apothiki, { trexe = trexeAsygxrona, orio = () => orioPaketou(r), log = console.log } = {}) {
  return async ({ ktiria, exodos }) => {
    const ms = orio();
    if (ms < ELAXISTO_MS) return { status: LIXI, minima: 'δεν έμεινε χρόνος στον γύρο για το πακέτο αλλαγών' };
    const prin = etoimaApothikis(apothiki);
    const orismata = ['-X', 'utf8', '-m', 'pagonis_bim', 'paketo-allagon', exodos, '--apothiki', apothiki, '--orio-efygan', String(r.orio_efygan), ...ktiria.flatMap(k => ['--ktirio', k.onoma, k.zontano, k.neo])];
    const env = { ...process.env, PYTHONPATH: [r.pagonis_bim, process.env.PYTHONPATH].filter(Boolean).join(delimiter) };
    const x = await trexe(r.python, orismata, ms, { env, windowsHide: true });
    if (x.stdout?.trim()) log(x.stdout.trim());
    const minima = (x.stderr || '').trim().split(/\r?\n/).slice(-3).join(' | ') || `κωδικός ${x.status}`;
    if (x.status !== LIXI) return { status: x.status, minima };
    const nea = [...etoimaApothikis(apothiki)].filter(e => !prin.has(e)).length;
    return nea ? { status: LIXI, minima: `πακέτο αλλαγών: έμειναν έτοιμα ${nea} νέα αρχεία στην αποθήκη, όριο ${Math.round(ms / 1000)}''`, synexizetai: true } : { status: LIXI, minima };
  };
}
