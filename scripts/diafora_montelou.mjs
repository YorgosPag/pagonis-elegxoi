// Το μοντέλο 3D ανεβαίνει συμπιεσμένο, σε παρτίδες, και μόνο όσα κομμάτια δεν έχει ήδη η βάση (ADR-0042, μορφή στο public/gz_vasis.js).
// Κάθε παρτίδα διαβάζεται πίσω. Ο χάρτης, μαζί με το ευρετήριο που δείχνει, γράφεται τελευταίος: ως τότε η σελίδα βλέπει το προηγούμενο μοντέλο.
// Ανέβασμα που κόπηκε αφήνει ολόκληρες παρτίδες: η επόμενη δοκιμή τις διαβάζει, ελέγχει το sha256 τους και συνεχίζει από εκεί.
import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { EKDOSI_XARTI, KOMMATIA, XARTIS, diavaseXarti } from '../public/gz_vasis.js';

const hash = b => createHash('sha256').update(b).digest('hex');
/** Μέγεθος παρτίδας σε bytes. Χωρίς εξωτερική πηγή: τόσα χάνονται το πολύ από διακοπή, ενώ κάθε παρτίδα κοστίζει δύο εκκινήσεις του Firebase CLI. */
export const ORIO_PARTIDAS = 6e6;

/** Κείμενο της βάσης → { s: sha256 του περιεχομένου, periexomeno: Buffer, json }. */
function anoixe(kleidi, keimeno) {
  const x = kleidi !== 'index' && keimeno.startsWith('{"sha"') ? JSON.parse(keimeno) : null;
  const json = !x || typeof x.b64 !== 'string', periexomeno = !x ? Buffer.from(keimeno) : json ? Buffer.from(x.json) : Buffer.from(x.b64, 'base64'), s = hash(periexomeno);
  if (x && x.sha !== s) throw new Error(`${kleidi}: το sha256 δεν είναι του περιεχομένου`);
  return { s, periexomeno, json };
}
/** { s, periexomeno, json } → το κείμενο ενός κομματιού στη βάση. */
export const kommati = ({ s, periexomeno, json }) => JSON.stringify({ sha: s, gz: gzipSync(periexomeno, { level: 9 }).toString('base64'), ...(json ? { json: 1 } : {}) });
/** Το sha256 ενός κομματιού της βάσης, μόνο αν το περιεχόμενό του είναι ακέραιο. */
export function shaKommatiou(keimeno) {
  try { return anoixeKommati(keimeno).s; } catch { return null; }
}
/** Κείμενο ενός κομματιού → { s, periexomeno }· σφάλμα αν δεν είναι ακέραιο. */
export function anoixeKommati(keimeno) {
  const x = JSON.parse(keimeno), periexomeno = gunzipSync(Buffer.from(x.gz, 'base64')), s = hash(periexomeno);
  if (s !== x.sha) throw new Error('κομμάτι του μοντέλου στη βάση με λάθος sha256');
  return { s, periexomeno };
}

/**
 * Ανεβάζει και επαληθεύει. b, με διαδρομές κάτω από το έργο: { diavase(διαδρομή), kleidia(διαδρομή), orise(διαδρομή, τιμή), enimerose({διαδρομή: τιμή | null}) }.
 * → { grafontai: κλειδιά που γράφτηκαν, synexeia: πόσα βρέθηκαν από ανέβασμα που κόπηκε, bytes, partides, allaxe }· σφάλμα αν η βάση διαφέρει
 */
export function anevaseDiafora(dedomena, b, { orio = ORIO_PARTIDAS, onoma = Date.now().toString(36) } = {}) {
  const palios = diavaseXarti(b.diavase(XARTIS)), topika = Object.entries(dedomena).map(([k, t]) => ({ k, ...anoixe(k, t) }));
  const r = { grafontai: [], synexeia: 0, bytes: 0, partides: 0, allaxe: true };
  const pouPrin = new Map(Object.values(palios?.kleidia ?? {}).map(x => [x.s, x.p])), paliaPrin = palios?.palia ?? [];
  const pou = new Map([...paliaPrin.map(x => [x.s, x.p]), ...pouPrin]);   // και το προηγούμενο μοντέλο: έκδοση που γυρίζει πίσω δεν ξανανεβαίνει
  if (palios && topika.length === Object.keys(palios.kleidia).length && topika.every(x => palios.kleidia[x.k]?.s === x.s)) return { ...r, allaxe: false };

  // παρτίδες που δεν τις ξέρει ο χάρτης: από ανέβασμα που κόπηκε. Ισχύουν όσα κομμάτια έχουν το sha256 τους
  const gnostes = new Set([...pou.values()].map(p => p.split('/')[0])), orfana = [];
  for (const partida of b.kleidia(KOMMATIA).filter(p => !gnostes.has(p))) {
    for (const [id, t] of Object.entries(b.diavase(`${KOMMATIA}/${partida}`) ?? {})) {
      const s = shaKommatiou(t), p = `${partida}/${id}`;
      orfana.push(p);
      if (s && !pou.has(s) && topika.some(x => x.s === s)) { pou.set(s, p); r.synexeia++; }
    }
  }

  let partida = {}, megethos = 0;
  const steile = () => {
    if (!megethos) return;
    const d = `${KOMMATIA}/${onoma}_${r.partides++}`;
    b.orise(d, partida);
    const piso = b.diavase(d) ?? {}, lathos = Object.keys(partida).filter(k => piso[k] !== partida[k]);
    if (lathos.length) throw new Error(`Η βάση ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: ${lathos.map(k => k.slice(2)).join(', ')}. Ξανατρέξε το ανέβασμα.`);
    r.bytes += megethos; partida = {}; megethos = 0;
  };
  for (const x of topika) {
    if (pou.has(x.s)) continue;
    const t = kommati(x), n = Buffer.byteLength(t), id = `k_${x.k}`;   // με γράμμα μπροστά: κλειδιά «0», «1», «2» η βάση τα γυρίζει ως πίνακα
    if (megethos && megethos + n > orio) steile();
    partida[id] = t; megethos += n;
    pou.set(x.s, `${onoma}_${r.partides}/${id}`); r.grafontai.push(x.k);
  }
  steile();

  // ο χάρτης τελευταίος. Τα κομμάτια του προηγούμενου μοντέλου μένουν ως το επόμενο ανέβασμα, για σελίδες που είναι ήδη ανοιχτές
  const kleidia = Object.fromEntries(topika.map(x => [x.k, { s: x.s, p: pou.get(x.s) }])), energa = new Set(Object.values(kleidia).map(x => x.p));
  const palia = [...pouPrin].map(([s, p]) => ({ s, p })).filter(x => !energa.has(x.p)), krata = new Set([...energa, ...palia.map(x => x.p)]);
  const xartis = JSON.stringify({ v: EKDOSI_XARTI, kleidia, palia });
  b.enimerose({ [XARTIS]: xartis, ...Object.fromEntries([...paliaPrin.map(x => x.p), ...orfana].filter(p => !krata.has(p)).map(p => [`${KOMMATIA}/${p}`, null])) });
  if (b.diavase(XARTIS) !== xartis) throw new Error('Η βάση ΔΙΑΦΕΡΕΙ από τα τοπικά αρχεία: ο χάρτης του μοντέλου. Ξανατρέξε το ανέβασμα.');
  return r;
}
