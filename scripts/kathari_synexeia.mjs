// Καθαρή συνέχεια λωρίδας (ΡΟΗ-08, ADR-0018): η μνήμη που μοιράζονται ο φρουρός (frouros_loridon.mjs) και το lorides.mjs.
// Όταν μια συνομιλία γεμίσει (συμπτύξεις, προϋπολογισμός) ή κοπεί από όριο χρήσης, γράφεται μια ΠΑΡΑΔΟΣΗ. Η εργασία του
// Task Scheduler (lorides.mjs synexeia-oriou) ξεκινά ΝΕΑ συνομιλία, που διαβάζει το σημείωμα συνέχειας. Εδώ δεν ξεκινά τίποτα.
// Αρχεία, στον φάκελο κατάστασης των λωρίδων (Λ = A | B):
//   synedries/<Λ>/<session>.json   { sid, cwd, koinos, ora, katastasi: zei | stamatise, permission_mode, douleia, gegonota, simeioma }
//   paradoseis/<Λ>/<session>.json  { session_id, cwd, aitia, apo, ananeosi, katastasi, logos, nea, dokimi }
//     katastasi: ekkremei (περιμένει εκκίνηση) | trexei | egine | stasi (δεν συνεχίζει μόνη της· το logos λέει γιατί)
//   <Λ>.synexeia.lock              { ora, nea }  όσο τρέχει η αυτόματη συνομιλία
//   <Λ>.synexeies.json             { imera, plithos, nea, ora }  ημερήσιος μετρητής
// Αρχείο που δεν διαβάζεται δεν ανοίγει ποτέ πόρτα: συνεδρία = ζωντανή, παράδοση = στάση, μετρητής = στο όριο, κλείδωμα = κλειδωμένο.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fakelosPagonis } from './fakelos_katastasis.mjs';

const LEPTO = 60_000;
const MERA = 24 * 60 * LEPTO;
/** Η συνέχεια τρέχει στο παρασκήνιο· πάνω από τόσο σταματά. Το κλείδωμα λήγει λίγο ΜΕΤΑ, ποτέ πριν. */
export const ORIO_SYNEXEIAS_MS = 3 * 60 * LEPTO;
export const ORIO_KLEIDOMATOS_MS = ORIO_SYNEXEIAS_MS + 5 * LEPTO;
/** Η μεταβλητή που έχει μόνο η αυτόματη συνομιλία (και τα hooks της): το session της. */
export const METAVLITI = 'PAGONIS_SYNEXEIA';

export const rizaKoini = () => process.env.PAGONIS_FROUROS_FAKELOS || fakelosPagonis('lorides');
export const latinika = L => ({ 'Α': 'A', 'Β': 'B' })[L] || L;
export const ellinika = L => ({ A: 'Α', B: 'Β' })[L] || L;
export const egkyroSid = s => (typeof s === 'string' && /^[\w-]{1,80}$/.test(s) ? s : null);
export const imera = tora => { const d = new Date(tora); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };

/** Εγγραφή χωρίς ενδιάμεση μισή κατάσταση (δίπλα και μετονομασία)· αν τα Windows κρατούν το αρχείο, γράφει απευθείας. */
function grapseAtomika(f, o) {
  mkdirSync(dirname(f), { recursive: true });
  const t = `${f}.${process.pid}.tmp`;
  writeFileSync(t, JSON.stringify(o));
  try { renameSync(t, f); } catch { writeFileSync(f, JSON.stringify(o)); rmSync(t, { force: true }); }
}
/** null = δεν υπάρχει· { xalasmeno, ora } = υπάρχει αλλά δεν διαβάζεται. */
function diavaseJson(f) {
  let s;
  try { s = readFileSync(f, 'utf8'); } catch (e) { return e.code === 'ENOENT' ? null : { xalasmeno: true, ora: new Date().toISOString() }; }
  try { const o = JSON.parse(s); if (o && typeof o === 'object') return o; } catch { /* χαλασμένο */ }
  let ora = new Date().toISOString();
  try { ora = statSync(f).mtime.toISOString(); } catch { /* έφυγε στο μεταξύ */ }
  return { xalasmeno: true, ora };
}

export function mnimiSynedrion(riza = rizaKoini()) {
  const f = (eidos, L, sid) => join(riza, eidos, latinika(L), `${sid}.json`);
  const lista = (eidos, L) => {
    let ar; try { ar = readdirSync(join(riza, eidos, latinika(L))); } catch { return []; }
    return ar.filter(x => x.endsWith('.json')).map(x => { const sid = x.slice(0, -5); return { ...diavaseJson(f(eidos, L, sid)), sid }; });
  };
  const metritis = L => join(riza, `${latinika(L)}.synexeies.json`);
  return {
    riza,
    synedria: (L, sid) => diavaseJson(f('synedries', L, sid)),
    grapseSynedria: (L, sid, s) => grapseAtomika(f('synedries', L, sid), { ...s, sid }),
    synedries: L => lista('synedries', L),
    paradosi: (L, sid) => { const p = diavaseJson(f('paradoseis', L, sid)); return p?.xalasmeno ? { ...p, katastasi: 'stasi', logos: 'η παράδοση δεν διαβάζεται' } : p; },
    grapseParadosi: (L, p) => grapseAtomika(f('paradoseis', L, p.session_id), p),
    svisParadosi: (L, sid) => rmSync(f('paradoseis', L, sid), { force: true }),
    /** Αλλαγή κατάστασης παράδοσης· η ώρα της κάνει το ΕΝΑ μήνυμα στο Telegram. */
    allaxe(L, p, allages, tora) { const n = { ...p, ...allages, allagi: new Date(tora).toISOString() }; grapseAtomika(f('paradoseis', L, p.session_id), n); return n; },
    paradoseis: L => lista('paradoseis', L).filter(p => !p.xalasmeno),
    /** Πόσες αυτόματες συνέχειες έγιναν σήμερα (Infinity = το αρχείο δεν διαβάζεται ⇒ σαν να γέμισε το όριο). */
    simera: (L, tora) => {
      const o = diavaseJson(metritis(L));
      if (!o) return 0;
      if (o.xalasmeno || !Number.isInteger(o.plithos) || o.plithos < 0 || !/^\d{4}-\d\d-\d\d$/.test(o.imera)) return Infinity;
      return o.imera === imera(tora) ? o.plithos : 0;
    },
    metrise(L, tora, nea) { grapseAtomika(metritis(L), { imera: imera(tora), plithos: this.simera(L, tora) + 1, nea, ora: new Date(tora).toISOString() }); },
    /** Εκκίνηση που δεν έκανε καμία κλήση: δεν μετρά. */
    epistrofi: (L, tora, nea, prin) => { if (diavaseJson(metritis(L))?.nea === nea) grapseAtomika(metritis(L), { imera: imera(tora), plithos: prin, nea: null, ora: new Date(tora).toISOString() }); },
    /** Σβήνει δικά του παλιά αρχεία: συνεδρίες > 7 ημερών, τελειωμένες παραδόσεις > 30 ημερών. */
    katharise(L, tora) {
      for (const s of this.synedries(L)) if (tora - Date.parse(s.ora) > 7 * MERA) rmSync(f('synedries', L, s.sid), { force: true });
      for (const p of this.paradoseis(L)) if (['egine', 'stasi'].includes(p.katastasi) && tora - Date.parse(p.apo) > 30 * MERA) rmSync(f('paradoseis', L, p.sid), { force: true });
    },
  };
}

/** Κλείδωμα λωρίδας: ατομικό (αρχείο που δημιουργείται μόνο αν δεν υπάρχει). Ληγμένο = κολλημένο, παραβλέπεται. */
export function kleidomaMnimis(fakelos = rizaKoini()) {
  const arxeio = L => join(fakelos, `${latinika(L)}.synexeia.lock`);
  const diavase = L => {
    let s; try { s = readFileSync(arxeio(L), 'utf8'); } catch (e) { return e.code === 'ENOENT' ? null : { ora: new Date().toISOString(), nea: null }; }
    try { const o = JSON.parse(s); if (Number.isFinite(Date.parse(o?.ora))) return o; } catch { /* παλιά μορφή: σκέτη ώρα */ }
    if (Number.isFinite(Date.parse(s))) return { ora: s.trim(), nea: null };
    try { return { ora: statSync(arxeio(L)).mtime.toISOString(), nea: null }; } catch { return null; }
  };
  const energo = (L, tora = Date.now()) => { const k = diavase(L); return k && tora - Date.parse(k.ora) < ORIO_KLEIDOMATOS_MS ? k : null; };
  return {
    energo,
    kleidomeno: (L, tora) => energo(L, tora) !== null,
    kleidose: (L, tora = Date.now(), nea = null) => {
      if (energo(L, tora)) return false;
      mkdirSync(fakelos, { recursive: true });
      if (diavase(L)) rmSync(arxeio(L), { force: true });   // μόνο ληγμένο· αλλιώς θα έσβηνε κλείδωμα που μπήκε μόλις τώρα
      try { writeFileSync(arxeio(L), JSON.stringify({ ora: new Date(tora).toISOString(), nea }), { flag: 'wx' }); return true; } catch { return false; }
    },
    /** Με nea: ξεκλειδώνει μόνο το δικό του κλείδωμα. */
    xekleidose: (L, nea) => { if (nea === undefined || diavase(L)?.nea === nea) rmSync(arxeio(L), { force: true }); },
  };
}

// ---------- σημείωμα συνέχειας ----------
const kanonikiDiadromi = d => {
  const x = resolve(d).normalize('NFC').replace(/\\/g, '/');
  return process.platform === 'win32' ? x.toLowerCase() : x;
};
const apolyti = d => typeof d === 'string' && /^([a-z]:)?[\\/]/i.test(d);
/** Η κλήση γράφει ΑΚΡΙΒΩΣ το σημείωμα της λωρίδας (Write / Edit); Άγνωστη ή σχετική διαδρομή ⇒ όχι. */
export function einaiSimeioma({ ergaleio, eisodos }, diadromi) {
  const d = eisodos?.file_path;
  if (!diadromi || !['Write', 'Edit'].includes(ergaleio) || !apolyti(d)) return false;
  return kanonikiDiadromi(d) === kanonikiDiadromi(diadromi);
}
export const hashArxeiou = d => { try { return createHash('sha256').update(readFileSync(d)).digest('hex'); } catch { return null; } };

/** Φρέσκο = το έγραψε η ΙΔΙΑ συνεδρία, το πολύ fresko_lepta πριν από το σταμάτημα, και κανείς δεν το άλλαξε μετά. */
export function freskoSimeioma(synedria, apo, hash, oria) {
  const s = synedria?.simeioma;
  if (!s?.hash || !hash) return false;
  return s.hash === hash && Date.parse(s.ora) >= Date.parse(apo) - oria.fresko_lepta * LEPTO;
}

// ---------- ποιος είναι ποιος ----------
/** Ο φάκελος της συνομιλίας. Στην εφαρμογή Claude τα hooks τρέχουν στον ΚΥΡΙΟ φάκελο και το CLAUDE_PROJECT_DIR δείχνει εκεί·
 *  το worktree υπάρχει μόνο στο cwd της εισόδου, που όμως ακολουθεί κάθε `cd`. Άρα: ό,τι γράφτηκε στην πρώτη κλήση μένει,
 *  αλλιώς η ρίζα git πάνω από το cwd, και μόνο χωρίς cwd το CLAUDE_PROJECT_DIR. */
export function fakelosSynomilias({ palia, cwd, env = process.env }) {
  if (palia?.cwd) return palia.cwd;
  if (!cwd) return env.CLAUDE_PROJECT_DIR || null;
  return rizaGit(cwd) ?? cwd;
}
/** Ο πρώτος φάκελος με .git από τη διαδρομή και πάνω· η ίδια η διαδρομή μπορεί να μην υπάρχει ακόμη. null = εκτός git. */
function rizaGit(diadromi) {
  for (let d = resolve(diadromi); ; d = dirname(d)) {
    if (existsSync(join(d, '.git'))) return d;
    if (dirname(d) === d) return null;
  }
}
/** Ο κοινός φάκελος git μιας ρίζας: ίδιος για τον κύριο φάκελο και κάθε worktree του. { koinos, worktree } ή null.
 *  Submodule ή χαλασμένο .git (χωρίς commondir) ⇒ null. */
export function gitFakelou(riza) {
  if (!riza) return null;
  const g = join(riza, '.git');
  try {
    if (statSync(g).isDirectory()) return { koinos: realpathSync(g), worktree: false };
    const gitdir = resolve(riza, /^gitdir:\s*(.+?)\s*$/m.exec(readFileSync(g, 'utf8'))[1]);
    return { koinos: realpathSync(resolve(gitdir, readFileSync(join(gitdir, 'commondir'), 'utf8').trim())), worktree: true };
  } catch { return null; }
}
/** Το worktree του ίδιου repository (κοινός φάκελος git, όχι όμοιο όνομα) όπου γράφει το Write / Edit· αλλιώς null.
 *  Γραφή μέσω Bash ή PowerShell δεν αναγνωρίζεται. */
export function worktreeGrafis({ ergaleio, eisodos }, koinos) {
  const d = eisodos?.file_path;
  if (!koinos || !['Write', 'Edit'].includes(ergaleio) || !apolyti(d)) return null;
  const riza = rizaGit(dirname(d)), git = gitFakelou(riza);
  return git?.worktree && idiosFakelos(git.koinos, koinos) ? riza : null;
}
/** Ο συντονιστής: λωρίδα Β, κύριος φάκελος (το .git είναι φάκελος, όχι worktree), στο main. Δεν υλοποιεί ⇒ δεν συνεχίζεται μόνος του. */
export function einaiSyntonistis(L, cwd) {
  if (latinika(L) !== 'B' || !cwd) return false;
  try { return readFileSync(join(cwd, '.git', 'HEAD'), 'utf8').trim() === 'ref: refs/heads/main'; } catch { return false; }
}
export const idiosFakelos = (a, b) => Boolean(a && b) && kanonikiDiadromi(a) === kanonikiDiadromi(b);

/** Ζωντανή: δεν έχει σταματήσει και έκανε κάτι τα τελευταία zontani_lepta. Χωρίς ώρα ⇒ ζωντανή. */
export const einaiZontani = (s, tora, oria) => s.katastasi !== 'stamatise' && !(tora - Date.parse(s.ora) >= oria.zontani_lepta * LEPTO);

/** Ποιος εμποδίζει την εκκίνηση: η παλιά που δεν έκλεισε, άλλη της λωρίδας, ή άλλη (οποιασδήποτε λωρίδας) στο ίδιο worktree· null = κανείς. */
export function empodio({ L, paradosi, synedries, simeio = null, tora, oria }) {
  const lat = latinika(L);
  for (const l of ['A', 'B']) for (const s of synedries(l)) {
    if (!einaiZontani(s, tora, oria)) continue;
    if (idiosFakelos(s.cwd, paradosi.cwd) || (l === lat && !s.syntonistis)) return s.sid;
  }
  // σημείο ζωής από συνεδρία με παλιότερο κώδικα (χωρίς session): δεν υπάρχει στις synedries, αλλά δουλεύει
  if (simeio && !simeio.session && ['douleyei', 'anamoni'].includes(simeio.katastasi) && tora - Date.parse(simeio.ora) < oria.zontani_lepta * LEPTO) return 'άγνωστη';
  return null;
}

/** Μήνυμα ανθρώπου; Οι ειδοποιήσεις εργασιών και άλλων συνεδριών (ετικέτα στην αρχή) δεν είναι. Κενό ⇒ όχι. */
export const einaiAnthropos = prompt => {
  const p = String(prompt ?? '').trim();
  return p !== '' && !/^(<[a-z][\w-]*[\s>]|\[SYSTEM|Another Claude session)/i.test(p);
};

/** Ποτέ παραπάνω δικαίωμα από την παλιά: όσα δεν αναγνωρίζονται πάνε στο «manual» (χωρίς οθόνη: κάθε ερώτηση = άρνηση). */
export const tropos = palios => ({ auto: 'auto', bypassPermissions: 'auto', acceptEdits: 'acceptEdits', plan: 'plan', dontAsk: 'dontAsk' })[palios] || 'manual';

/** ΡΟΗ-14: το περιβάλλον της αυτόματης συνομιλίας. Χωρίς τα κλειδιά API του χρήστη: υπερισχύουν της κανονικής σύνδεσης
 *  (και θα χρέωναν το κλειδί, όχι τη συνδρομή). Στα Windows τα ονόματα δεν ξεχωρίζουν πεζά και κεφαλαία. */
const KLEIDIA_API = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN'];
export const perivallonSynexeias = (env, nea) => ({
  ...Object.fromEntries(Object.entries(env).filter(([k]) => !KLEIDIA_API.includes(k.toUpperCase()))), [METAVLITI]: nea,
});

const SFALMA_SYNDESIS = /invalid (?:api key|x-api-key|bearer token)|authentication_(?:failed|error)|failed to authenticate|not logged in|please run \/login|oauth token (?:has )?(?:expired|been revoked|revoked)|api error: 401/i;
/** Γιατί απέτυχε το «claude -p» (null = πέτυχε): { syndesi, aitia }. Η αιτία είναι η τελευταία γραμμή της εξόδου, σύντομη και
 *  χωρίς τίποτα που μοιάζει με κλειδί. Κοιτά μόνο το τέλος: η δουλειά μπορεί να γράφει για άσχετο 401 πιο πάνω. */
export function apotyxiaSynexeias(r) {
  if (r.status === 0 && !r.error) return null;
  const telos = x => String(x || '').trim().slice(-600);
  const syndesi = [r.stderr, r.stdout].some(x => SFALMA_SYNDESIS.test(telos(x)));
  const grammi = (telos(r.stderr) || telos(r.stdout)).split(/\r?\n/).at(-1);
  const aitia = grammi.replace(/\b(bearer|api[-_ ]?key|token)(\s*[:=]\s*|\s+(?=\S*\d))\S+/gi, '$1 …').replace(/\bsk-\S+/gi, '…').replace(/[\w+/=-]{20,}/g, '…').slice(0, 160);
  return { syndesi, aitia };
}

/** Πώς λέγεται μια συνομιλία στο Telegram: «#<εισιτήριο>, συνομιλία c96df15e». Ο αριθμός από το τέλος του κλάδου (claude/…-890)·
 *  χωρίς αριθμό ο κλάδος, χωρίς φάκελο μόνο η συνομιλία. Διαβάζει μόνο αρχεία, δεν ξεκινά διεργασία. */
export function onomaSynomilias({ cwd, sid }) {
  let klados = '';
  try {
    const g = join(cwd, '.git');
    const gitdir = statSync(g).isDirectory() ? g : resolve(cwd, /^gitdir:\s*(.+?)\s*$/m.exec(readFileSync(g, 'utf8'))[1]);
    klados = /^ref: refs\/heads\/(.+)$/.exec(readFileSync(join(gitdir, 'HEAD'), 'utf8').trim())?.[1] ?? '';
  } catch { /* ο φάκελος έφυγε */ }
  const n = /-(\d+)$/.exec(klados)?.[1];
  return [n ? `#${n}` : klados, sid ? `συνομιλία ${String(sid).slice(0, 8)}` : ''].filter(Boolean).join(', ');
}

export const AITIES = Object.freeze({ orio: 'όριο χρήσης', symptyxi: 'πολλές συμπτύξεις', proypologismos: 'εξαντλήθηκε ο προϋπολογισμός δουλειάς' });
export const neaParadosi = ({ sid, cwd, aitia, tora, ananeosi, permission_mode = null }) => ({
  session_id: sid, cwd, aitia, apo: new Date(tora).toISOString(), permission_mode,
  ananeosi: ananeosi === undefined ? new Date(tora).toISOString() : ananeosi, katastasi: 'ekkremei',
});

/** Τι αρνείται ο φρουρός λόγω καθαρής συνέχειας, πριν από τα δικά του φρένα. Επιστρέφει λόγο ή null. */
export function arnisiSynexeias({ sid, syntonistis, paradosi, kleidi, auto, pausi, simeioma }) {
  if (auto && pausi) return 'Ο Γιώργος έβαλε τη λωρίδα σε παύση: η αυτόματη συνομιλία σταματά εδώ.';
  if (paradosi) {
    if (['trexei', 'egine'].includes(paradosi.katastasi)) {
      return `Τη δουλειά τη συνεχίζει νέα καθαρή συνομιλία (${paradosi.nea}). Αυτή εδώ έκλεισε και δεν την ξαναπιάνει· για νέα δουλειά ανοίγεις νέα συνομιλία.`;
    }
    if (!simeioma) return `Η συνομιλία έκλεισε (${AITIES[paradosi.aitia] || 'άγνωστη αιτία'}). Επιτρέπεται μόνο Write ή Edit στο σημείωμα συνέχειας της λωρίδας· μετά σταμάτα.`;
  }
  if (kleidi && !auto && kleidi.nea !== sid && !syntonistis) {
    return `Στη λωρίδα δουλεύει ήδη αυτόματη συνομιλία (${kleidi.nea || 'άγνωστη'}, από ${kleidi.ora}). Ποτέ δύο μαζί: περίμενε να τελειώσει, ή ο Γιώργος γράφει «σταμάτα» και εκείνη σταματά.`;
  }
  return null;
}
