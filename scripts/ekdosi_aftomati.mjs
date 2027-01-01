// ΕΚΔ-03 (ADR-0047): αυτόματος αριθμός έκδοσης όταν ανεβαίνει νέος κώδικας της σελίδας και κανείς δεν έγραψε εγγραφή.
// Το καλεί μόνο το sygxronismos.mjs, πριν από το ανέβασμα των δεδομένων, ώστε ο αριθμός να φτάσει στη σελίδα μαζί με τον κώδικα.
// Γράφει σε ΕΝΑ αρχείο του φακέλου ελέγχων, το ΕΚΔΟΣΕΙΣ.json, και μόνο με προσθήκη στην αρχή της λίστας:
//   · η προσθήκη γίνεται στο κείμενο του αρχείου, άρα οι παλιές εγγραφές μένουν ίδιες byte προς byte
//   · πρώτα αντίγραφο στο _backup, μετά προσωρινό αρχείο και μετονομασία· αν το αρχείο άλλαξε από την ανάγνωση, τίποτα
// Κανένα πρόβλημα εδώ δεν σταματά το ανέβασμα: επιστρέφεται η αιτία και γράφεται στο log.
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { arithmosEkdosis, trexousaEkdosi } from './eidopoiiseis_anevasmatos.mjs';
import { ARXEIO_EKDOSIS, shaApoGit } from './ekdosi_kodika.mjs';
import { trexeMeOrio } from './me_orio.mjs';

export const ARXEIO = 'ΕΚΔΟΣΕΙΣ.json';
export const GENIKO_KEIMENO = 'Ενημέρωση της σελίδας';
const MAX_TITLOI = 12;
const ORIO_GIT_MS = 20_000;
const SHA_RE = /^[0-9a-f]{40}$/;

/** «46.138.0» → «46.139.0». Αυτόματα ανεβαίνει πάντα ο 2ος αριθμός: το πρόγραμμα δεν ξέρει αν ένα PR είναι μόνο διόρθωση. */
export function epomenosArithmos(v) {
  const m = /^(\d+)\.(\d+)(?:\.\d+)*$/.exec(typeof v === 'string' ? v.trim() : '');
  return m ? `${m[1]}.${Number(m[2]) + 1}.0` : null;
}

/** Ώρα Ελλάδας όπως στις εγγραφές με το χέρι: «31/12/2026 09:27 μ.μ.». */
export function oraEggrafis(tora = new Date()) {
  const m = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Athens', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(tora).map(x => [x.type, x.value]));
  const w = Number(m.hour);
  return `${m.day}/${m.month}/${m.year} ${String(w % 12 || 12).padStart(2, '0')}:${m.minute} ${w < 12 ? 'π.μ.' : 'μ.μ.'}`;
}

/** Οι τίτλοι των PR που άλλαξαν το public/ από το ένα commit ως το άλλο, ο νεότερος πρώτος. Χωρίς git ή παλιό commit: [].
 *  Στο merge του GitHub ο τίτλος του PR είναι η πρώτη γραμμή του σώματος· ένωση κλάδων χωρίς PR δεν λέει τίποτα στον χρήστη. */
export function titloiPR(riza, apo, os) {
  if (!SHA_RE.test(apo ?? '') || !SHA_RE.test(os ?? '') || apo === os) return [];
  const r = trexeMeOrio('git', ['log', '--first-parent', '--format=%s%x1f%b%x1e', `${apo}..${os}`, '--', 'public'], ORIO_GIT_MS, { cwd: riza, encoding: 'utf8' });
  if (r.status !== 0) return [];
  const titloi = r.stdout.split('\x1e').map(x => x.trim()).filter(Boolean).map(x => {
    const [thema, soma = ''] = x.split('\x1f');
    if (/^Merge pull request #\d+/.test(thema)) return soma.trim().split(/\r?\n/)[0];
    return /^Merge /.test(thema) ? '' : thema;
  }).map(x => x.replace(/[<>&]/g, '').replace(/\s*\(#\d+\)$/, '').replace(/\s+/g, ' ').trim().replace(/\.$/, '')).filter(Boolean);
  return [...new Set(titloi)];
}

/** Το κείμενο της εγγραφής: ένας τίτλος ανά πρόταση (έτσι τους χωρίζει σε γραμμές και το μήνυμα στο Telegram). */
export function keimenoEggrafis(titloi) {
  if (!titloi.length) return `${GENIKO_KEIMENO}.`;
  const perissoi = titloi.length - MAX_TITLOI;
  return `${[...titloi.slice(0, MAX_TITLOI), ...(perissoi > 0 ? [`Και άλλες αλλαγές: ${perissoi}`] : [])].join('. ')}.`;
}

/** Το κείμενο του αρχείου με τη νέα εγγραφή πρώτη, και ό,τι υπήρχε ανέγγιχτο. Πετά σφάλμα αν δεν βγαίνει ακριβώς αυτό. */
export function meNeaEggrafi(keimeno, eggrafi) {
  const thesi = /"ekdoseis"\s*:\s*\[/.exec(keimeno);
  if (!thesi) throw new Error('δεν βρέθηκε η λίστα «ekdoseis»');
  const i = thesi.index + thesi[0].length, eol = keimeno.includes('\r\n') ? '\r\n' : '\n';
  const nea = JSON.stringify(eggrafi, null, 2).split('\n').map(g => `    ${g}`).join(eol);
  const neo = `${keimeno.slice(0, i)}${eol}${nea},${keimeno.slice(i)}`;
  const prin = JSON.parse(keimeno), meta = JSON.parse(neo);
  if (!isDeepStrictEqual(meta, { ...prin, ekdoseis: [eggrafi, ...prin.ekdoseis] })) throw new Error('η προσθήκη θα άλλαζε και άλλα στοιχεία του αρχείου');
  return neo;
}

/** Τι κάνουμε με τον αριθμό όταν πρόκειται να ανέβει νέος κώδικας: { grapse, aitia }. `k` = η κατάσταση του έργου.
 *  Η εγγραφή που περιμένει τη σελίδα της (k.ekdosi_ekkremei: ανέβασμα που απέτυχε ή συνεχίζεται) δεν παίρνει δεύτερη. */
export function apofasi(k, proti) {
  const v = arithmosEkdosis(proti?.v), proigoumeni = k.selida_ekdosi?.v ?? k.ekdosi_proigoumeni ?? null;
  if (!v) return { grapse: false, aitia: `η πρώτη εγγραφή του ${ARXEIO} δεν έχει αριθμό έκδοσης` };
  if (k.ekdosi_ekkremei === v) return { grapse: false, aitia: `η ${v} περιμένει ακόμη να ανέβει η σελίδα της` };
  if (!proigoumeni) return { grapse: false, aitia: 'άγνωστη η έκδοση του προηγούμενου ανεβάσματος' };
  if (v !== proigoumeni) return { grapse: false, aitia: `υπάρχει ήδη νέα εγγραφή, η ${v}` };
  return { grapse: true, aitia: null };
}

/** Το commit ως το οποίο έχουν ήδη γραφτεί τίτλοι· την πρώτη φορά, αυτό που δείχνει η σελίδα (public/ekdosi.json). */
function shaProigoumenou(k, publicF) {
  if (k.ekdosi_sha) return k.ekdosi_sha;
  if (k.ekkremei_selida) return null;   // το ekdosi.json γράφεται ΠΡΙΝ από το deploy: μετά από αποτυχία δείχνει commit που δεν ανέβηκε
  try { return JSON.parse(readFileSync(join(publicF, ARXEIO_EKDOSIS), 'utf8')).sha ?? null; } catch { return null; }
}

/** Αντίγραφο, προσωρινό αρχείο, τελευταίος έλεγχος ότι δεν άλλαξε τίποτα, μετονομασία. */
function grapse(fakelos, prin, neo, v) {
  const arxeio = join(fakelos, ARXEIO), prosorino = join(fakelos, `${ARXEIO}.${process.pid}.tmp`), backup = join(fakelos, '_backup');
  mkdirSync(backup, { recursive: true });
  const onoma = `ΕΚΔΟΣΕΙΣ_pro_${v}`;
  try { writeFileSync(join(backup, `${onoma}.json`), prin, { flag: 'wx' }); } catch (e) {
    if (e.code !== 'EEXIST') throw e;   // αντίγραφο που υπάρχει δεν το σκεπάζουμε
    writeFileSync(join(backup, `${onoma}_${Date.now()}.json`), prin, { flag: 'wx' });
  }
  try {
    writeFileSync(prosorino, neo);
    if (!readFileSync(arxeio).equals(prin)) throw new Error('το αρχείο άλλαξε την ώρα της εγγραφής');
    renameSync(prosorino, arxeio);
  } finally { rmSync(prosorino, { force: true }); }
}

/** Πριν από ανέβασμα νέου κώδικα. Επιστρέφει { v, aitia }: v = ο νέος αριθμός που γράφτηκε, ή null με την αιτία. Ποτέ σφάλμα.
 *  Ενημερώνει την κατάσταση: k.ekdosi_ekkremei (η εγγραφή που περιμένει τη σελίδα) και k.ekdosi_sha (ως πού φτάνουν οι τίτλοι).
 *  prinGrapsei: μόνο για τα τεστ, ό,τι μπορεί να συμβεί ανάμεσα στην ανάγνωση και την εγγραφή. */
export function aftomatiEkdosi({ k, fakelos, publicF, riza, tora = new Date(), prinGrapsei = () => {} }) {
  try {
    const prin = readFileSync(join(fakelos, ARXEIO)), keimeno = prin.toString('utf8');
    if (!Buffer.from(keimeno, 'utf8').equals(prin)) throw new Error('δεν είναι κείμενο UTF-8');
    const { ekdoseis } = JSON.parse(keimeno), proti = trexousaEkdosi(ekdoseis);
    const { grapse: nai, aitia } = apofasi(k, proti);
    if (!nai) {
      k.ekdosi_ekkremei = arithmosEkdosis(proti?.v) ?? undefined;
      return { v: null, aitia };
    }
    const v = epomenosArithmos(proti.v), sha = shaApoGit(riza)?.sha ?? null;
    if (ekdoseis.some(e => arithmosEkdosis(e?.v) === arithmosEkdosis(v))) throw new Error(`ο αριθμός ${v} υπάρχει ήδη πιο κάτω στη λίστα`);
    const eggrafi = { v, t: oraEggrafis(tora), tags: ['Σελίδα'], s: keimenoEggrafis(titloiPR(riza, shaProigoumenou(k, publicF), sha)) };
    const neo = meNeaEggrafi(keimeno, eggrafi);
    prinGrapsei();
    grapse(fakelos, prin, neo, v);
    k.ekdosi_ekkremei = arithmosEkdosis(v);
    k.ekdosi_aftomati = arithmosEkdosis(v);
    if (sha) k.ekdosi_sha = sha;
    return { v, aitia: null };
  } catch (e) {
    // οι τίτλοι αυτού του ανεβάσματος δεν χάνονται: η επόμενη αυτόματη εγγραφή αρχίζει από το ίδιο σημείο
    const apo = shaProigoumenou(k, publicF);
    if (apo) k.ekdosi_sha = apo;
    // με αρχείο που δεν διαβάζεται η σελίδα γράφεται «χωρίς αριθμό»· ο τελευταίος γνωστός κρατιέται για να συνεχίσει η αρίθμηση
    if (k.selida_ekdosi?.v) k.ekdosi_proigoumeni = k.selida_ekdosi.v;
    return { v: null, aitia: `${ARXEIO}: ${e.message}` };
  }
}

/** Ο κώδικας της σελίδας ανέβηκε. Με εγγραφή γραμμένη με το χέρι, οι επόμενοι τίτλοι αρχίζουν από αυτό το commit. Με αυτόματη
 *  μένει το commit που υπήρχε όταν γράφτηκε, ώστε PR που μπήκε ανάμεσα σε αποτυχία και επανάληψη να γραφτεί στην επόμενη.
 *  Χωρίς εγγραφή (δεν μπόρεσε να γραφτεί) μένει το παλιό, για τον ίδιο λόγο. */
export function selidaAnevike(k, sha) {
  if (sha && k.ekdosi_ekkremei && k.ekdosi_ekkremei !== k.ekdosi_aftomati) k.ekdosi_sha = sha;
  delete k.ekdosi_ekkremei;
  delete k.ekdosi_aftomati;
}
