// Φρουρός βρόχων των λωρίδων (ΡΟΗ-05, φάση 1). Τον καλούν τα hooks του Claude Code:
//   node scripts/frouros_loridon.mjs meta <Α|Β>    hook PostToolUse: καταγράφει την κλήση (και αν απέτυχε)
//   node scripts/frouros_loridon.mjs prin <Α|Β>    hook PreToolUse: αρνείται κλήση που επαναλήφθηκε πάνω από το όριο (ή αν η λωρίδα είναι σε στοπ)
//   node scripts/frouros_loridon.mjs symptyxi <Α|Β>  hook SessionStart (matcher compact): 5 συμπτύξεις σε 60′ ⇒ καθαρή συνέχεια (ΡΟΗ-08)
//   node scripts/frouros_loridon.mjs sfalma <Α|Β>    hook StopFailure: 2 σφάλματα API / context_exceeded σε 30′ ⇒ στοπ (καμία αυτόματη επανεκκίνηση)
//   node scripts/frouros_loridon.mjs xekina <Α|Β>    hook UserPromptSubmit: νέο μήνυμα του Γιώργου ⇒ μηδενίζει τους μετρητές (ΟΧΙ τον προϋπολογισμό δουλειάς)
//   node scripts/frouros_loridon.mjs nea-douleia <Α|Β>  μηδενίζει τον προϋπολογισμό (κλήσεις, συμπτύξεις) στην αρχή νέου εισιτηρίου
//   node scripts/frouros_loridon.mjs kostos <Α|Β>      τυπώνει τη γραμμή «Κόστος: N κλήσεις · M συμπτύξεις · ~T tokens» (tokens από το transcript_path του hook)
// ΡΟΗ-08 (ADR-0018): με session_id από το hook, συμπτύξεις και προϋπολογισμός μετριούνται ΑΝΑ ΣΥΝΟΜΙΛΙΑ· στο όριο η συνομιλία κλείνει
//   (επιτρέπεται μόνο το σημείωμα συνέχειας) και συνεχίζει νέα (lorides.mjs synexeia-oriou). Τα φρένα βρόχου (ίδια κλήση, ίδια αποτυχία,
//   σφάλματα API) έχουν τα ίδια όρια και μετρούν ανά συνομιλία: σταματά μόνο αυτή που μπήκε σε βρόχο και περιμένει τον Γιώργο.
//   Χωρίς session_id: μία κοινή κατάσταση ανά λωρίδα, όπως πριν.
// Όρια μόνο από το scripts/oria_loridon.json. Ένα hook ποτέ δεν ρίχνει τη λωρίδα: κάθε σφάλμα ⇒ έξοδος 0 χωρίς έξοδο.
// Δουλεύει σε Windows και Linux (ο φάκελος κατάστασης: LOCALAPPDATA ή ~/.local/state).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  METAVLITI, worktreeGrafis, gitFakelou, arnisiSynexeias, egkyroSid, einaiAnthropos, einaiSimeioma, einaiSyntonistis, fakelosSynomilias, ellinika, hashArxeiou, idiosFakelos, kleidomaMnimis,
  latinika, mnimiSynedrion, neaParadosi, rizaKoini,
} from './kathari_synexeia.mjs';
import { arxeioSynexeias, fakelosClaude } from './synexeia_loridas.mjs';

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
  if (k.stop) return `Η συνομιλία είναι σε στοπ (${k.stop}). Γράψε το αρχείο συνέχειας και περίμενε νέο μήνυμα του Γιώργου.`;
  const ap = apotypoma(ergaleio, eisodos);
  if (k.teleftaia === ap && k.idia + 1 >= oria.idiaKlisi.stop) return `Η ίδια κλήση έγινε ήδη ${k.idia} φορές στη σειρά (${ergaleio}). Άλλαξε προσέγγιση ή γράψε ερώτηση (ΕΡΩΤ-01).`;
  if ((k.apotyxies[ap] || 0) >= oria.idiaApotyxia.stop) return `Η ίδια εντολή απέτυχε ${k.apotyxies[ap]} φορές (${ergaleio}). Γράψε ερώτηση (ΕΡΩΤ-01) και πιάσε άλλη δουλειά.`;
  return null;
}

const fakelos = () => process.env.PAGONIS_FROUROS_FAKELOS
  || join(process.env.LOCALAPPDATA || join(homedir(), '.local', 'state'), 'Pagonis', 'frouros');
/** Ένα αρχείο ανά συνομιλία (<λωρίδα>/<session_id>.json)· χωρίς session_id το κοινό της λωρίδας. Χωριστά από τις «synedries» του
 *  kathari_synexeia.mjs: στο StopFailure γράφει την ίδια στιγμή εκεί το lorides.mjs και θα χανόταν η μία εγγραφή. */
const arxeio = (L, sid) => (sid ? join(fakelos(), latinika(L), `${sid}.json`) : join(fakelos(), `${L}.json`));
const diavase = (L, sid) => { try { return { ...arxiki(), ...JSON.parse(readFileSync(arxeio(L, sid), 'utf8')) }; } catch { return arxiki(); } };
/** Η κατάσταση του φρουρού για τη συνομιλία (ή, χωρίς session_id, για τη λωρίδα A|B)· το lorides.mjs stop την αφήνει να σταματήσει όταν stop ≠ null. */
export const katastasiFrourou = (L, sid = null) => diavase(L, sid);
const grapse = (L, k, sid) => { const f = arxeio(L, sid); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(k)); };
const MERES_KATASTASIS = 7;
/** Σβήνει καταστάσεις συνομιλιών που δεν άλλαξαν για MERES_KATASTASIS ημέρες. */
function katharisePalies(L, tora) {
  const d = join(fakelos(), latinika(L));
  let ar; try { ar = readdirSync(d); } catch { return; }
  for (const x of ar) {
    try { if (x.endsWith('.json') && tora - statSync(join(d, x)).mtimeMs > MERES_KATASTASIS * 24 * 60 * LEPTO) rmSync(join(d, x), { force: true }); } catch { /* έφυγε στο μεταξύ */ }
  }
}

/** Αποτυχία από το PostToolUse: είτε tool_response.is_error / success:false είτε Bash με exit_code ≠ 0. */
export function apetyxe(e) {
  const r = e.tool_response;
  if (!r || typeof r !== 'object') return false;
  return r.is_error === true || r.success === false || (Number.isInteger(r.exit_code) && r.exit_code !== 0)
    || (Number.isInteger(r.exitCode) && r.exitCode !== 0);
}

/** Η διαδρομή του σημειώματος της λωρίδας, ή null όταν δεν υπάρχουν ρυθμίσεις (τότε μετά το στοπ δεν επιτρέπεται τίποτα). */
export const diadromiSimeiomatos = L => { try { return join(fakelosClaude(RIZA), arxeioSynexeias(ellinika(L))); } catch { return null; } };

const LEPTO = 60_000;
/** Μετρητές ΜΙΑΣ συνομιλίας (ΡΟΗ-08): γεγονός 'klisis' ή 'symptyxeis'. Επιστρέφει { synedria, aitia (null = συνεχίζει), minyma }. */
export function metraSynedria(s, eidos, tora, oria = ORIA) {
  const b = metra({ douleia: s.douleia }, eidos, oria);
  let neo = { ...s, douleia: b.katastasi.douleia };
  let aitia = null;
  const minymata = [];
  if (b.katastasi.douleia.telos && !s.douleia?.telos) aitia = 'proypologismos';
  else if (b.minyma) minymata.push(`${b.minyma} Γράψε ΤΩΡΑ το σημείωμα συνέχειας (πρώτα Read, μετά Write)· στο 100% η δουλειά περνά σε νέα καθαρή συνομιλία.`);
  if (eidos === 'symptyxeis') {
    const o = oria.symptyxi;
    const g = katagrapseGegonos({ gegonota: s.gegonota, stop: null }, 'symptyxi', tora, oria);
    neo = { ...neo, gegonota: g.katastasi.gegonota };
    if (g.katastasi.stop) aitia = 'symptyxi';
    else if (g.katastasi.gegonota.symptyxi.length === o.stop - 1) minymata.push(`${o.stop - 1} συμπτύξεις σε ${o.parathyro_lepta}′: στην επόμενη η συνομιλία κλείνει. Γράψε ΤΩΡΑ το σημείωμα συνέχειας (πρώτα Read, μετά Write).`);
  }
  return { synedria: neo, aitia, minyma: minymata.join('\n') || null };
}

export function cli([entoli, L], eisodosHook, { env = process.env, simeioma = () => diadromiSimeiomatos(L) } = {}) {
  if (!['Α', 'Β', 'A', 'B'].includes(L)) return { kodikos: 0, exodos: null };
  const e = eisodosHook || {};
  const klisi = { ergaleio: e.tool_name || '', eisodos: e.tool_input };
  const sid = egkyroSid(e.session_id);
  if (sid) return cliSynedrias({ entoli, L, e, klisi, k: diavase(L, sid), sid, env, simeioma });
  return cliKatastasis({ entoli, L, e, klisi, k: diavase(L), sid: null });
}
/** Οι εντολές πάνω σε ΜΙΑ κατάσταση k: της συνομιλίας (sid) ή, χωρίς session_id, την κοινή της λωρίδας. */
function cliKatastasis({ entoli, L, e, klisi, k, sid }) {
  if (entoli === 'meta') {
    const r = katagrapse(k, { ...klisi, apetyxe: apetyxe(e) });
    const b = metra(r.katastasi, 'klisis');
    const minyma = [r.minyma, b.minyma].filter(Boolean).join('\n') || null;
    grapse(L, b.katastasi, sid);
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
    grapse(L, b.katastasi, sid);
    const ev = entoli === 'symptyxi' ? 'SessionStart' : 'StopFailure';
    return { kodikos: 0, exodos: minyma ? { hookSpecificOutput: { hookEventName: ev, additionalContext: minyma } } : null };
  }
  if (entoli === 'xekina') { grapse(L, { ...arxiki(), douleia: k.douleia }, sid); return { kodikos: 0, exodos: null }; }
  if (entoli === 'nea-douleia') { grapse(L, { ...k, douleia: arxiki().douleia }, sid); return { kodikos: 0, exodos: null }; }
  if (entoli === 'kostos') {
    let tokens = 0; try { tokens = athroismaTokens(readFileSync(e.transcript_path, 'utf8')); } catch { /* χωρίς transcript */ }
    return { kodikos: 0, exodos: null, grammi: grammiKostous(k.douleia, tokens) };
  }
  return { kodikos: 0, exodos: null };
}

const MINYMA_KLEISIMATOS = {
  symptyxi: 'πολλές συμπτύξεις', proypologismos: 'εξαντλήθηκε ο προϋπολογισμός δουλειάς',
};
/** Οι ίδιες εντολές όταν το hook δίνει session_id (ΡΟΗ-08). Το k είναι τα φρένα βρόχου ΑΥΤΗΣ της συνομιλίας. */
function cliSynedrias({ entoli, L, e, klisi, k, sid, env, simeioma }) {
  const lat = latinika(L);
  const m = mnimiSynedrion();
  const tora = e.tora ?? Date.now();
  const ora = new Date(tora).toISOString();
  const palia = m.synedria(lat, sid);
  const prinFakelos = fakelosSynomilias({ palia, cwd: e.cwd, env });
  // ο κοινός φάκελος git μένει γραμμένος: όταν σβηστεί το worktree, το επόμενο αναγνωρίζεται ακόμη
  const koinos = gitFakelou(prinFakelos)?.koinos ?? palia?.koinos ?? null;
  // Όποιος γράφει σε worktree υλοποιεί εκεί: από αυτή τη γραφή είναι λωρίδα με αυτόν τον φάκελο. Το «prin» κρίνει τη γραφή
  // σαν λωρίδας χωρίς να αποθηκεύει τίποτα· ο ρόλος αλλάζει στο «meta», δηλαδή μόνο αν η γραφή έγινε. Βοηθός (agent_id) δεν μετρά.
  const grafei = ['prin', 'meta'].includes(entoli) && !e.agent_id && !apetyxe(e) ? worktreeGrafis(klisi, koinos) : null;
  const cwd = grafei ?? prinFakelos;
  const syntonistis = einaiSyntonistis(L, cwd);
  const egineLorida = !syntonistis && einaiSyntonistis(L, prinFakelos);
  const auto = Boolean(env[METAVLITI]);
  const s = { arxi: ora, ...(palia?.xalasmeno ? {} : palia), ...(egineLorida ? { arxi: ora } : {}), cwd, koinos, ora, katastasi: 'zei', syntonistis, permission_mode: e.permission_mode ?? palia?.permission_mode ?? null };
  const apantisi = (hookEventName, minyma) => ({ kodikos: 0, exodos: minyma ? { hookSpecificOutput: { hookEventName, additionalContext: minyma } } : null });
  /** Κλείνει τη συνομιλία (μία φορά). Το μήνυμα λέει μόνο το σημείωμα και στάση. */
  const kleise = aitia => {
    if (!m.paradosi(lat, sid)) m.grapseParadosi(lat, neaParadosi({ sid, cwd, aitia, tora, permission_mode: s.permission_mode }));
    return `⛔ Η συνομιλία κλείνει: ${MINYMA_KLEISIMATOS[aitia]}. Γράψε το σημείωμα συνέχειας (${simeioma() || 'άγνωστη διαδρομή'}) και σταμάτα· κάθε άλλη κλήση απορρίπτεται. Με φρέσκο σημείωμα συνεχίζει μόνη της νέα καθαρή συνομιλία.`;
  };

  if (entoli === 'prin') {
    const paradosi = m.paradosi(lat, sid);
    const kleidi = kleidomaMnimis(rizaKoini()).energo(lat, tora);
    const se_stop = Boolean(k.stop || paradosi);
    const grafiSimeiomatos = se_stop && ['Write', 'Edit'].includes(klisi.ergaleio) && einaiSimeioma(klisi, simeioma());
    const logos = arnisiSynexeias({ sid, syntonistis, paradosi, kleidi, auto, simeioma: grafiSimeiomatos, pausi: auto && existsSync(join(rizaKoini(), `${lat}.pausi`)) })
      || aporripse(grafiSimeiomatos ? { ...k, stop: null } : k, klisi);
    return { kodikos: 0, exodos: logos ? { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: logos } } : null };
  }
  if (entoli === 'meta') {
    const r = katagrapse(k, { ...klisi, apetyxe: apetyxe(e) });
    const minymata = [r.minyma];
    let neo = s;
    if (syntonistis) {
      const b = metra(r.katastasi, 'klisis');   // ο συντονιστής δεν συνεχίζεται μόνος του: όπως πριν
      grapse(L, b.katastasi, sid); minymata.push(b.minyma);
    } else {
      grapse(L, r.katastasi, sid);
      const b = metraSynedria(s, 'klisis', tora);
      neo = b.synedria; minymata.push(b.minyma);
      const d = ['Write', 'Edit'].includes(klisi.ergaleio) && !apetyxe(e) ? simeioma() : null;
      if (d && einaiSimeioma(klisi, d)) neo = { ...neo, simeioma: { ora, hash: hashArxeiou(d) } };
      if (b.aitia) minymata.push(kleise(b.aitia));
      else {
        // όριο χρήσης έρχεται χωρίς προειδοποίηση: το σημείωμα πρέπει να είναι ήδη γραμμένο
        const teleftaia = Math.max(...[neo.arxi, neo.simeioma?.ora, neo.ypenthymisi].map(x => Date.parse(x || '') || 0));
        if (tora - teleftaia >= ORIA.synexeia.ypenthymisi_lepta * LEPTO) {
          neo = { ...neo, ypenthymisi: ora };
          minymata.push(`Πέρασαν ${ORIA.synexeia.ypenthymisi_lepta}′ χωρίς σημείωμα συνέχειας από αυτή τη συνομιλία. Ενημέρωσέ το στο τέλος του βήματος: χωρίς φρέσκο σημείωμα η λωρίδα δεν συνεχίζει μόνη της μετά από όριο χρήσης.`);
        }
      }
    }
    m.grapseSynedria(lat, sid, neo);
    return apantisi('PostToolUse', minymata.filter(Boolean).join('\n'));
  }
  if (entoli === 'symptyxi' && !syntonistis) {
    const b = metraSynedria(s, 'symptyxeis', tora);
    m.grapseSynedria(lat, sid, b.synedria);
    return apantisi('SessionStart', b.aitia ? kleise(b.aitia) : b.minyma);
  }
  if (entoli === 'xekina') {
    // Η εντολή εκκίνησης της αυτόματης συνομιλίας δεν είναι μήνυμα του Γιώργου: δεν λύνει στοπ και δεν μηδενίζει μετρητές.
    if (auto) return { kodikos: 0, exodos: null };
    if (einaiAnthropos(e.prompt)) {
      const p = m.paradosi(lat, sid);
      if (p && ['ekkremei', 'stasi'].includes(p.katastasi)) m.svisParadosi(lat, sid);   // ο Γιώργος συνεχίζει εδώ ο ίδιος
      for (const x of m.paradoseis(lat)) {
        if (x.session_id !== sid && x.katastasi === 'ekkremei' && idiosFakelos(x.cwd, cwd)) m.grapseParadosi(lat, { ...x, katastasi: 'stasi', logos: 'ο Γιώργος συνέχισε με άλλη συνομιλία στον ίδιο φάκελο' });
      }
      m.grapseSynedria(lat, sid, { ...s, gegonota: {} });
    }
    katharisePalies(L, tora);
    return cliKatastasis({ entoli, L, e, klisi, k, sid });
  }
  if (entoli === 'nea-douleia') {
    m.grapseSynedria(lat, sid, { ...s, cwd: palia?.cwd ?? cwd, douleia: arxiki().douleia });
    return cliKatastasis({ entoli, L, e, klisi, k, sid });
  }
  if (entoli === 'kostos') {
    let tokens = 0; try { tokens = athroismaTokens(readFileSync(e.transcript_path, 'utf8')); } catch { /* χωρίς transcript */ }
    return { kodikos: 0, exodos: null, grammi: grammiKostous(syntonistis ? k.douleia : palia?.douleia, tokens) };
  }
  // sfalma (φρένο) και symptyxi του συντονιστή: στοπ μόνο σε αυτή τη συνομιλία
  return cliKatastasis({ entoli, L, e, klisi, k, sid });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  try {
    let e = {}; try { e = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { /* κενό */ }
    // εντολές με το χέρι (όχι hook): η συνομιλία που τις τρέχει δίνει την ταυτότητά της
    if (['nea-douleia', 'kostos'].includes(process.argv[2])) e.session_id ??= process.env.CLAUDE_CODE_SESSION_ID;
    const { exodos, grammi } = cli(process.argv.slice(2), e);
    if (grammi) console.log(grammi);
    if (exodos) process.stdout.write(JSON.stringify(exodos));
  } catch (x) { console.error(`✗ frouros: ${x.message}`); }
  process.exitCode = 0;
}
