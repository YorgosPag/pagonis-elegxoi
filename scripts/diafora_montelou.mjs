// Το μοντέλο 3D ανεβαίνει με συμπιεσμένα αντίγραφα, και γράφεται και ελέγχεται μόνο ό,τι άλλαξε: κάθε byte που διαβάζεται πίσω μετρά στο μηνιαίο
// όριο λήψης της βάσης. Τι έχει η βάση το λέει το /montela/<έργο>/apotypomata, κείμενο JSON {v, kleidia: κλειδί → sha256 του κειμένου του}.
// Σβήνεται στην ίδια εγγραφή με τα δεδομένα και ξαναγράφεται μόνο αφού ελεγχθούν: ανέβασμα που κόπηκε στη μέση ξαναγράφει τα πάντα.
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { GZ } from '../public/gz_vasis.js';

export const KLEIDI_APOTYPOMATON = 'apotypomata';
export const einaiDesmevmeno = id => id === KLEIDI_APOTYPOMATON || id.startsWith(GZ);
const V = 1;
const hash = k => createHash('sha256').update(k).digest('hex');
const gzip = b => gzipSync(b, { level: 9 }).toString('base64');

/** Τα κείμενα της βάσης μαζί με το gz_<κλειδί> του ευρετηρίου και κάθε {sha, b64} ή {sha, json}. */
export function meGzip(dedomena) {
  const o = { ...dedomena };
  for (const [k, keimeno] of Object.entries(dedomena)) {
    const x = k === 'index' ? { sha: hash(keimeno), json: keimeno } : keimeno.startsWith('{"sha"') ? JSON.parse(keimeno) : null;   // η αναφορά των αρθρώσεων και το pigi ανεβαίνουν όπως είναι
    if (typeof x?.sha !== 'string') continue;
    if (typeof x.b64 === 'string') o[GZ + k] = JSON.stringify({ sha: x.sha, gz: gzip(Buffer.from(x.b64, 'base64')) });
    else if (typeof x.json === 'string') o[GZ + k] = JSON.stringify({ sha: x.sha, gz: gzip(x.json), json: 1 });
  }
  return o;
}

export const apotypomata = dedomena => JSON.stringify({ v: V, kleidia: Object.fromEntries(Object.entries(dedomena).map(([k, t]) => [k, hash(t)])) });
function diavaseApotypomata(keimeno) {
  try { const x = JSON.parse(keimeno); return x?.v === V && x.kleidia && typeof x.kleidia === 'object' ? x.kleidia : null; } catch { return null; }
}

/** Τι γράφεται και τι σβήνεται. apo: τα αποτυπώματα της βάσης, κλειδί → sha256· kleidia: τα κλειδιά που έχει τώρα. */
export function sxedioDiaforas(dedomena, apo, kleidia) {
  const exei = new Set(kleidia);
  return {
    grafontai: Object.keys(dedomena).filter(k => !exei.has(k) || apo[k] !== hash(dedomena[k])),
    svinontai: kleidia.filter(k => k !== KLEIDI_APOTYPOMATON && !Object.hasOwn(dedomena, k)),
  };
}

const bytes = (dedomena, l) => l.reduce((n, k) => n + Buffer.byteLength(dedomena[k]), 0);

/**
 * Ανεβάζει και επαληθεύει. b: { diavase(κλειδί | null = όλα), kleidia(), orise(κλειδί | null, τιμή), enimerose({κλειδί: τιμή | null}) }.
 * → { diafores: ό,τι δεν είναι ίδιο στη βάση, grafontai, svinontai, bytes: πόσα γράφτηκαν, ola: πόσα είναι όλα }
 */
export function anevaseDiafora(dedomena, b) {
  const apo = diavaseApotypomata(b.diavase(KLEIDI_APOTYPOMATON)), panta = Object.keys(dedomena);
  const { grafontai, svinontai } = apo ? sxedioDiaforas(dedomena, apo, b.kleidia()) : { grafontai: panta, svinontai: [] };
  const r = { grafontai, svinontai, bytes: bytes(dedomena, grafontai), ola: bytes(dedomena, panta), diafores: [] };
  if (!grafontai.length && !svinontai.length) return r;
  // μία εγγραφή, ή όλα ή τίποτα. Χωρίς αποτυπώματα: ολόκληρο το έργο, ώστε να φύγει και ό,τι παλιό
  if (apo) b.enimerose({ ...Object.fromEntries([...svinontai, KLEIDI_APOTYPOMATON].map(k => [k, null])), ...Object.fromEntries(grafontai.map(k => [k, dedomena[k]])) });
  else b.orise(null, dedomena);
  const olo = !apo || r.bytes > r.ola / 2 ? b.diavase(null) : null, exei = olo ? Object.keys(olo) : b.kleidia();
  for (const k of panta) if (!exei.includes(k) || (grafontai.includes(k) && (olo ? olo[k] : b.diavase(k)) !== dedomena[k])) r.diafores.push(k);
  const perissa = exei.filter(k => k !== KLEIDI_APOTYPOMATON && !Object.hasOwn(dedomena, k));
  if (perissa.length) r.diafores.push(`επιπλέον στη βάση: ${perissa.join(', ')}`);
  if (!r.diafores.length) b.orise(KLEIDI_APOTYPOMATON, apotypomata(dedomena));
  return r;
}
