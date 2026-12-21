// Φρουρός βρόχων των λωρίδων (ΡΟΗ-05, φάση 1). Τον καλούν τα hooks του Claude Code:
//   node scripts/frouros_loridon.mjs meta <Α|Β>    hook PostToolUse: καταγράφει την κλήση (και αν απέτυχε)
//   node scripts/frouros_loridon.mjs prin <Α|Β>    hook PreToolUse: αρνείται κλήση που επαναλήφθηκε πάνω από το όριο (ή αν η λωρίδα είναι σε στοπ)
//   node scripts/frouros_loridon.mjs symptyxi <Α|Β>  hook SessionStart (matcher compact): 5 συμπτύξεις σε 60′ ⇒ στοπ
//   node scripts/frouros_loridon.mjs sfalma <Α|Β>    hook StopFailure: 2 σφάλματα API / context_exceeded σε 30′ ⇒ στοπ (καμία αυτόματη επανεκκίνηση)
//   node scripts/frouros_loridon.mjs xekina <Α|Β>    hook UserPromptSubmit: νέο μήνυμα του Γιώργου ⇒ μηδενίζει τους μετρητές (ΟΧΙ τον προϋπολογισμό δουλειάς)
//   node scripts/frouros_loridon.mjs nea-douleia <Α|Β>  μηδενίζει τον προϋπολογισμό (κλήσεις, συμπτύξεις) στην αρχή νέου εισιτηρίου
//   node scripts/frouros_loridon.mjs kostos <Α|Β>      τυπώνει τη γραμμή «Κόστος: N κλήσεις · M συμπτύξεις · ~T tokens» (tokens από το transcript_path του hook)
// Όρια μόνο από το scripts/oria_loridon.json. Ένα hook ποτέ δεν ρίχνει τη λωρίδα: κάθε σφάλμα ⇒ έξοδος 0 χωρίς έξοδο.
// Δουλεύει σε Windows και Linux (ο φάκελος κατάστασης: LOCALAPPDATA ή ~/.local/state).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RIZA = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ORIA = JSON.parse(readFileSync(join(RIZA, 'scripts', 'oria_loridon.json'), 'utf8'));

export const apotypoma = (ergaleio, eisodos) =>
  `${ergaleio}:${createHash('sha1').update(JSON.stringify(eisodos ?? null)).digest('hex').slice(0, 12)}`;

/** Κατάσταση: { teleftaia: αποτύπωμα, idia: πόσες στη σειρά, apotyxies: { αποτύπωμα: πόσες στη σειρά } }. */
export const arxiki = () => ({ teleftaia: null, idia: 0, apotyxies: {}, gegonota: { symptyxi: [], sfalmaApi: [] }, stop: null, douleia: { klisis: 0, symptyxeis: 0, proeid: false, telos: false } });

/** Προϋπολογισμός ανά δουλειά (ΡΟΗ-05 Γ): μετρά κλήσεις και συμπτύξεις· 80% ⇒ «κλείσε το βήμα», 100% ⇒ «στοπ δουλειάς» (όχι στοπ λωρίδας, ΡΟΗ-03). */
export function metra(k, eidos, oria = ORIA) {
  const o = oria.proypologismos;
  const d = { ...{ klisis: 0, symptyxeis: 0, proeid: false, telos: false }, ...(k.douleia || {}) };
  d[eidos] += 1;
  const pos = Math.max(d.klisis / o.klisis, d.symptyxeis / o.symptyxeis) * 100;
  let minyma = null;
  if (pos >= 100 && !d.telos) {
    d.telos = true; d.proeid = true;
    minyma = `⛔ Προϋπολογισμός δουλειάς εξαντλήθηκε (${d.klisis}/${o.klisis} κλήσεις, ${d.symptyxeis}/${o.symptyxeis} συμπτύξεις). Σταμάτα αυτή τη δουλειά: γράψε το αρχείο συνέχειας, ρώτα τον συντονιστή «σπάσε το εισιτήριο;» (ΕΡΩΤ-01) και πιάσε την επόμενη εφικτή δουλειά (ΡΟΗ-03).`;
  } else if (pos >= o.proeidopoiisi_pososto && !d.proeid) {
    d.proeid = true;
    minyma = `Προϋπολογισμός δουλειάς στο ${Math.floor(pos)}% (${d.klisis}/${o.klisis} κλήσεις, ${d.symptyxeis}/${o.symptyxeis} συμπτύξεις): κλείσε το τρέχον βήμα και γράψε συνέχεια.`;
  }
  return { katastasi: { ...k, douleia: d }, minyma };
}

/** Άθροισμα tokens από γραμμές transcript (JSONL): usage κάθε απάντησης του βοηθού. */
export function athroismaTokens(keimeno) {
  let t = 0;
  for (const g of String(keimeno || '').split('\n')) {
    if (!g.includes('"usage"')) continue;
    try {
      const u = JSON.parse(g)?.message?.usage;
      if (u) t += (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_creation_input_tokens || 0);
    } catch { /* ακατάλληλη γραμμή */ }
  }
  return t;
}

export const grammiKostous = (d, tokens) =>
  `Κόστος: ${d?.klisis || 0} κλήσεις · ${d?.symptyxeis || 0} συμπτύξεις · ~${tokens} tokens`;

/** Μετά από κλήση: ενημερώνει τους μετρητές. Επιστρέφει { katastasi, minyma } (minyma = προειδοποίηση ή null). */
/** Καταγράφει γεγονός (symptyxi | sfalmaApi) με ώρα· στοπ όταν μέσα στο παράθυρο φτάσει το όριο. */
export function katagrapseGegonos(k, eidos, tora, oria = ORIA) {
  const o = oria[eidos];
  const apo = tora - o.parathyro_lepta * 60_000;
  const lista = [...(k.gegonota?.[eidos] || []).filter(t => t > apo), tora];
  const gegonota = { ...(k.gegonota || {}), [eidos]: lista };
  const stop = lista.length >= o.stop ? `frouros-${eidos}` : k.stop;
  const minyma = lista.length >= o.stop
    ? `⛔ Φρουρός: ${lista.length} γεγονότα «${eidos}» σε ${o.parathyro_lepta}′. Γράψε το αρχείο συνέχειας και σταμάτα· συνέχεια μόνο με νέο μήνυμα του Γιώργου.`
    : null;
  return { katastasi: { ...k, gegonota, stop }, minyma };
}

export function katagrapse(k, { ergaleio, eisodos, apetyxe }, oria = ORIA) {
  const ap = apotypoma(ergaleio, eisodos);
  const idia = k.teleftaia === ap ? k.idia + 1 : 1;
  const apotyxies = { ...k.apotyxies };
  if (apetyxe) apotyxies[ap] = (apotyxies[ap] || 0) + 1; else delete apotyxies[ap];
  let minyma = null;
  if (apotyxies[ap] >= oria.idiaApotyxia.stop) minyma = `Ίδια αποτυχία ${apotyxies[ap]} φορές (${ergaleio}): όριο επαναλήψεων. Γράψε ερώτηση (ΕΡΩΤ-01) και πιάσε την επόμενη εφικτή δουλειά (ΡΟΗ-03).`;
  else if (idia >= oria.idiaKlisi.proeidopoiisi && idia < oria.idiaKlisi.stop) minyma = `Ίδια κλήση ${idia} φορές στη σειρά (${ergaleio}): άλλαξε προσέγγιση ή γράψε ερώτηση.`;
  return { katastasi: { ...k, teleftaia: ap, idia, apotyxies }, minyma };
}

/** Πριν από κλήση: αρνείται αν θα ήταν η (stop)-οστή ίδια κλήση στη σειρά ή η ίδια αποτυχία ξανά μετά το όριο. */
export function aporripse(k, { ergaleio, eisodos }, oria = ORIA) {
  if (k.stop) return `Η λωρίδα είναι σε στοπ (${k.stop}). Γράψε το αρχείο συνέχειας και περίμενε νέο μήνυμα του Γιώργου.`;
  const ap = apotypoma(ergaleio, eisodos);
  if (k.teleftaia === ap && k.idia + 1 >= oria.idiaKlisi.stop) return `Η ίδια κλήση έγινε ήδη ${k.idia} φορές στη σειρά (${ergaleio}). Άλλαξε προσέγγιση ή γράψε ερώτηση (ΕΡΩΤ-01).`;
  if ((k.apotyxies[ap] || 0) >= oria.idiaApotyxia.stop) return `Η ίδια εντολή απέτυχε ${k.apotyxies[ap]} φορές (${ergaleio}). Γράψε ερώτηση (ΕΡΩΤ-01) και πιάσε άλλη δουλειά.`;
  return null;
}

const fakelos = () => process.env.PAGONIS_FROUROS_FAKELOS
  || join(process.env.LOCALAPPDATA || join(homedir(), '.local', 'state'), 'Pagonis', 'frouros');
const arxeio = L => join(fakelos(), `${L}.json`);
const diavase = L => { try { return { ...arxiki(), ...JSON.parse(readFileSync(arxeio(L), 'utf8')) }; } catch { return arxiki(); } };
/** Η κατάσταση του φρουρού για τη λωρίδα (λατινικό A|B, όπως στα hooks)· το lorides.mjs stop αφήνει τη λωρίδα να σταματήσει όταν stop ≠ null. */
export const katastasiFrourou = L => diavase(L);
const grapse = (L, k) => { mkdirSync(fakelos(), { recursive: true }); writeFileSync(arxeio(L), JSON.stringify(k)); };

/** Αποτυχία από το PostToolUse: είτε tool_response.is_error / success:false είτε Bash με exit_code ≠ 0. */
export function apetyxe(e) {
  const r = e.tool_response;
  if (!r || typeof r !== 'object') return false;
  return r.is_error === true || r.success === false || (Number.isInteger(r.exit_code) && r.exit_code !== 0)
    || (Number.isInteger(r.exitCode) && r.exitCode !== 0);
}

export function cli([entoli, L], eisodosHook) {
  if (!['Α', 'Β', 'A', 'B'].includes(L)) return { kodikos: 0, exodos: null };
  const e = eisodosHook || {};
  const klisi = { ergaleio: e.tool_name || '', eisodos: e.tool_input };
  const k = diavase(L);
  if (entoli === 'meta') {
    const r = katagrapse(k, { ...klisi, apetyxe: apetyxe(e) });
    const b = metra(r.katastasi, 'klisis');
    const minyma = [r.minyma, b.minyma].filter(Boolean).join('\n') || null;
    grapse(L, b.katastasi);
    return { kodikos: 0, exodos: minyma ? { hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: minyma } } : null };
  }
  if (entoli === 'prin') {
    const logos = aporripse(k, klisi);
    return { kodikos: 0, exodos: logos ? { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: logos } } : null };
  }
  if (entoli === 'symptyxi' || entoli === 'sfalma') {
    const eidos = entoli === 'symptyxi' ? 'symptyxi' : 'sfalmaApi';
    const r = katagrapseGegonos(k, eidos, (e.tora ?? Date.now()));
    const b = eidos === 'symptyxi' ? metra(r.katastasi, 'symptyxeis') : { katastasi: r.katastasi, minyma: null };
    const minyma = [r.minyma, b.minyma].filter(Boolean).join('\n') || null;
    grapse(L, b.katastasi);
    const ev = entoli === 'symptyxi' ? 'SessionStart' : 'StopFailure';
    return { kodikos: 0, exodos: minyma ? { hookSpecificOutput: { hookEventName: ev, additionalContext: minyma } } : null };
  }
  if (entoli === 'xekina') { grapse(L, { ...arxiki(), douleia: k.douleia }); return { kodikos: 0, exodos: null }; }
  if (entoli === 'nea-douleia') { grapse(L, { ...k, douleia: arxiki().douleia }); return { kodikos: 0, exodos: null }; }
  if (entoli === 'kostos') {
    let tokens = 0; try { tokens = athroismaTokens(readFileSync(e.transcript_path, 'utf8')); } catch { /* χωρίς transcript */ }
    return { kodikos: 0, exodos: null, grammi: grammiKostous(k.douleia, tokens) };
  }
  return { kodikos: 0, exodos: null };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  try {
    let e = {}; try { e = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { /* κενό */ }
    const { exodos, grammi } = cli(process.argv.slice(2), e);
    if (grammi) console.log(grammi);
    if (exodos) process.stdout.write(JSON.stringify(exodos));
  } catch (x) { console.error(`✗ frouros: ${x.message}`); }
  process.exitCode = 0;
}
