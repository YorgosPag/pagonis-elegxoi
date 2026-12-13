// Αυτόματο ανέβασμα (συγχρονισμός) των ελέγχων στο Firebase, για όλα τα έργα του config.json.
//   node scripts/sygxronismos.mjs          για τον Task Scheduler (κάθε 10'): ανεβάζει ΜΟΝΟ ό,τι άλλαξε, και μόνο
//                                          όταν τα αρχεία δεν έχουν αλλάξει τα τελευταία 2' (να μην ανέβει μισή έκδοση)
//   node scripts/sygxronismos.mjs --tora   το κουμπί «Ανέβασμα ελέγχων»: τώρα (περιμένει έως 1' να ησυχάσουν τα αρχεία)
// Δεδομένα: με το anevasma.mjs (ανέβασμα + ανάγνωση πίσω + σύγκριση). Σελίδα: viewer.mjs + deploy ΜΟΝΟ του hosting.
// Το «άλλαξε;» κρίνεται τοπικά, με αποτυπώματα sha256 του τελευταίου επιτυχημένου ανεβάσματος (.katastasi/), χωρίς να
// διαβάζεται η βάση: αλλιώς κάθε 10' θα κατέβαιναν ~3 MB και θα πλησιάζαμε το μηνιαίο όριο του Spark.
// Αποτέλεσμα: .katastasi/istoriko.log και, για να το βλέπει και το Claude, _ANEVASMA_KATASTASI.txt στον φάκελο του έργου.
// ΚΑΘΕ σφάλμα (και πριν από το ανέβασμα, π.χ. χαλασμένο ergo.js ή αρχείο που λείπει) γράφεται ΚΑΙ στο αρχείο κατάστασης.
// Η σελίδα (public/index.html) είναι ΜΙΑ για όλα τα έργα: φτιάχνεται μόνο από το ΕΛΕΓΧΟΙ.html του έργου "selida" του
// config.json (αν υπάρχει ένα μόνο έργο, αυτό). Με πολλά έργα χωρίς "selida", η σελίδα δεν ανεβαίνει αυτόματα (μόνο τα δεδομένα).
// Χαλασμένο config.json: το σφάλμα γράφεται στο αρχείο κατάστασης των έργων του τελευταίου σωστού γύρου (.katastasi/fakeloi.json).
// Deploy της σελίδας που απέτυχε: μένει σημάδι «εκκρεμεί» στην κατάσταση και ξαναδοκιμάζεται σε κάθε γύρο ώσπου να πετύχει.
// Δίχτυ ασφαλείας: ΟΠΟΙΟΔΗΠΟΤΕ απρόβλεπτο σφάλμα γράφεται κι αυτό στο αρχείο κατάστασης των έργων — το ανέβασμα δεν
// σταματά ποτέ σιωπηλά.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RIZA, fakelosErgou, firebase } from './koina.mjs';

const KAT = join(RIZA, '.katastasi');
const HSYXIA_MS = 120_000;        // αυτόματο: τα αρχεία πρέπει να μην έχουν αλλάξει 2'
const HSYXIA_TORA_MS = 15_000;    // κουμπί: 15''
const ANAMONI_TORA_MS = 60_000;   // κουμπί: περιμένει έως 1'
const KLEIDARIA_MS = 15 * 60_000; // κλειδαριά πιο παλιά από 15' = κόλλησε, αγνοείται
const TORA = process.argv.includes('--tora');

const sha = b => createHash('sha256').update(b).digest('hex');
const ora = () => new Date().toLocaleString('el-GR');
const ypnos = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function log(m) {
  console.log(m);
  try { appendFileSync(join(KAT, 'istoriko.log'), `${new Date().toISOString()} ${m.replaceAll('\n', ' | ')}\n`, 'utf8'); } catch { /* χωρίς log */ }
}

function katastasi(ergo) {
  try { return JSON.parse(readFileSync(join(KAT, `${ergo}.json`), 'utf8')); } catch { return {}; }
}
const grapseKatastasi = (ergo, k) => writeFileSync(join(KAT, `${ergo}.json`), JSON.stringify(k, null, 1), 'utf8');

/** Τα αρχεία δεδομένων του έργου: ergo.js + η λίστα arxeia του. */
function arxeiaDedomenon(fakelos) {
  const s = readFileSync(join(fakelos, 'ergo.js'), 'utf8').replace(/^\uFEFF/, '').trim();
  const m = /^ELEGXOI\.ergo\(([\s\S]*)\)\s*;?$/.exec(s);
  if (!m) throw new Error('ergo.js: δεν είναι μία κλήση ELEGXOI.ergo(…)');
  const { arxeia } = JSON.parse(m[1]);
  if (!Array.isArray(arxeia) || !arxeia.length) throw new Error('ergo.js: λείπει η λίστα arxeia');
  return ['ergo.js', ...arxeia];
}

/** meSelida: μόνο για το έργο-πηγή της σελίδας μετρά και το ΕΛΕΓΧΟΙ.html (αλλιώς html = null). */
function apotypomata(fakelos, meSelida) {
  const ded = arxeiaDedomenon(fakelos);
  const ola = meSelida ? [...ded, 'ΕΛΕΓΧΟΙ.html'] : ded;
  for (const a of ola) if (!existsSync(join(fakelos, a))) throw new Error(`λείπει το αρχείο ${a} στον φάκελο του έργου`);
  return {
    dedomena: sha(ded.map(a => `${a}:${sha(readFileSync(join(fakelos, a)))}`).join('\n')),
    html: meSelida ? sha(readFileSync(join(fakelos, 'ΕΛΕΓΧΟΙ.html'))) : null,
    neotero: Math.max(...ola.map(a => statSync(join(fakelos, a)).mtimeMs)),
  };
}

/** Από ποιο έργο φτιάχνεται η (μία) σελίδα: "selida" του config.json, ή το μόνο έργο. null = κανένα (σελίδα όχι αυτόματα). */
function ergoSelidas(conf) {
  if (!conf || typeof conf.erga !== 'object' || conf.erga === null || Array.isArray(conf.erga) || !Object.keys(conf.erga).length) {
    throw new Error('λείπει ή είναι άδεια η λίστα "erga" (τα έργα και οι φάκελοί τους)');
  }
  const ids = Object.keys(conf.erga);
  if (conf.selida != null) {
    if (!ids.includes(conf.selida)) throw new Error(`το "selida": "${conf.selida}" δεν είναι έργο της λίστας erga`);
    return conf.selida;
  }
  return ids.length === 1 ? ids[0] : null;
}

/** Τρέχει ένα από τα υπάρχοντα scripts (anevasma.mjs, viewer.mjs) και επιστρέφει την έξοδό του, ή πετά σφάλμα. */
function script(onoma, ergo) {
  const r = spawnSync(process.execPath, [join(RIZA, 'scripts', onoma), ergo], { cwd: RIZA, encoding: 'utf8' });
  const exodos = `${r.stdout || ''}${r.stderr || ''}`.trim();
  if (r.status !== 0) throw new Error(`${onoma}: ${exodos || 'απέτυχε'}`);
  return exodos;
}

const hashIndex = () => {
  const p = join(RIZA, 'public', 'index.html');
  return existsSync(p) ? sha(readFileSync(p)) : '';
};

function anafora(fakelos, ergo, k) {
  const g = [
    `Αυτόματο ανέβασμα ελέγχων στο https://pagonis-elegxoi.web.app/?ergo=${ergo}  (C:\\pagonis-elegxoi\\scripts\\sygxronismos.mjs)`,
    `Τελευταίο επιτυχημένο ανέβασμα: ${k.teleytaio_ok || '—'}${k.ti ? `  (${k.ti})` : ''}`,
    `Αποτύπωμα δεδομένων: ${(k.dedomena || '—').slice(0, 16)}   σελίδας: ${(k.html || '—').slice(0, 16)}`,
    k.sfalma ? `ΣΦΑΛΜΑ ${k.sfalma_ora}: ${k.sfalma}` : 'Σφάλμα: κανένα',
  ];
  // γράφεται μόνο όταν διαφέρει: έτσι διορθώνεται και ένα παλιό μήνυμα που έμεινε (π.χ. από χαλασμένο .katastasi), χωρίς
  // να ξαναγράφεται το αρχείο σε κάθε γύρο
  const p = join(fakelos, '_ANEVASMA_KATASTASI.txt');
  const keimeno = g.join('\r\n') + '\r\n';
  try { if (!existsSync(p) || readFileSync(p, 'utf8') !== keimeno) writeFileSync(p, keimeno, 'utf8'); } catch { /* ο φάκελος του έργου ίσως δεν φαίνεται */ }
}

function grapseSfalma(k, e) {
  k.sfalma = e.message.split('\n').filter(Boolean).slice(-3).join(' / ');
  if (/credential|authenticat|firebase login|not logged/i.test(e.message)) {
    k.sfalma += ' → ΛΥΣΗ: γραμμή εντολών → firebase login --reauth (μία φορά), μετά το κουμπί «Ανέβασμα ελέγχων».';
  }
  k.sfalma_ora = ora();
}

/** Ένα έργο: επιστρέφει τι ανέβηκε ([] = τίποτα), ή null αν τα αρχεία αλλάζουν ακόμη.
 *  Ό,τι κι αν πάει στραβά (από την πρώτη ανάγνωση ως το deploy), γράφεται στην κατάσταση και στο αρχείο κατάστασης. */
function ergo(id, meSelida) {
  const k = katastasi(id);
  let fakelos = null;
  let allaxe = false;    // γράφουμε κατάσταση μόνο όταν κάτι έγινε ή άλλαξε, όχι σε κάθε άδειο γύρο
  try {
    fakelos = fakelosErgou(id);
    let a = apotypomata(fakelos, meSelida);
    const idia = () => a.dedomena === k.dedomena && (!meSelida || (a.html === k.html && !k.ekkremei_selida));
    if (idia()) {
      if (k.sfalma) { delete k.sfalma; delete k.sfalma_ora; allaxe = true; }   // το παλιό σφάλμα λύθηκε
      else anafora(fakelos, id, k);                                            // το αρχείο κατάστασης να λέει την αλήθεια
      return [];
    }
    allaxe = true;

    const hsyxia = TORA ? HSYXIA_TORA_MS : HSYXIA_MS;
    const telos = Date.now() + (TORA ? ANAMONI_TORA_MS : 0);
    while (Date.now() - a.neotero < hsyxia) {
      if (Date.now() >= telos) { allaxe = false; return null; }
      if (TORA) console.log('Τα αρχεία μόλις άλλαξαν, περιμένω να ολοκληρωθεί η αλλαγή…');
      ypnos(5_000);
      a = apotypomata(fakelos, meSelida);
    }

    const ti = [];
    if (a.dedomena !== k.dedomena) {
      log(`[${id}] ανέβασμα δεδομένων…`);
      log(script('anevasma.mjs', id));
      const meta = apotypomata(fakelos, meSelida);
      if (meta.dedomena !== a.dedomena) throw new Error('τα αρχεία άλλαξαν την ώρα του ανεβάσματος· θα ξαναγίνει στον επόμενο γύρο');
      k.dedomena = a.dedomena;
      ti.push('δεδομένα');
    }
    if (meSelida && (a.html !== k.html || k.ekkremei_selida)) {
      const prin = hashIndex();
      log(`[${id}] ${k.html ? 'η σελίδα (ΕΛΕΓΧΟΙ.html) άλλαξε' : 'πρώτος έλεγχος της σελίδας'}: ${script('viewer.mjs', id)}`);
      const meta = hashIndex();
      // πρώτη φορά (χωρίς καταγραφή): deploy μόνο αν το viewer.mjs άλλαξε πράγματι το index.html·
      // deploy που είχε αποτύχει (ekkremei_selida): ξανά, ό,τι κι αν δείχνει η σύγκριση
      if (k.ekkremei_selida || (k.index ? meta !== k.index : meta !== prin)) {
        k.ekkremei_selida = true;            // μένει γραμμένο αν το deploy αποτύχει (finally)
        firebase(['deploy', '--only', 'hosting', '--non-interactive']);
        delete k.ekkremei_selida;
        ti.push('σελίδα');
        log(`[${id}] deploy hosting OK· το public/index.html άλλαξε (για commit)`);
      }
      k.html = a.html;
      k.index = meta;
    }
    if (ti.length) { k.teleytaio_ok = ora(); k.ti = ti.join(' + '); }
    delete k.sfalma; delete k.sfalma_ora;
    return ti;
  } catch (e) {
    grapseSfalma(k, e);
    allaxe = true;
    throw e;
  } finally {
    if (allaxe) {
      try { grapseKatastasi(id, k); } catch (e2) { log(`✗ [${id}] η κατάσταση δεν γράφτηκε: ${e2.message}`); }
      if (fakelos) anafora(fakelos, id, k);
    }
  }
}

const FAKELOI = join(KAT, 'fakeloi.json');

/** Οι φάκελοι των έργων του τελευταίου σωστού γύρου, για να φαίνεται εκεί και ένα σφάλμα του config.json. */
function thymisouFakelous(conf) {
  const f = {};
  for (const id of Object.keys(conf.erga)) { try { f[id] = fakelosErgou(id); } catch { /* γράφεται στον γύρο του έργου */ } }
  try { writeFileSync(FAKELOI, JSON.stringify(f, null, 1), 'utf8'); } catch { /* χωρίς μνήμη φακέλων */ }
}

/** Σφάλμα έξω από ένα συγκεκριμένο έργο (config.json ή απρόβλεπτο): log + αρχείο κατάστασης κάθε έργου του τελευταίου σωστού γύρου. */
function sfalmaGeniko(e, pou) {
  log(`✗ ${pou}: ${e.message}`);
  let f = {};
  try { f = JSON.parse(readFileSync(FAKELOI, 'utf8')); } catch {
    // χωρίς μνήμη φακέλων (πρώτη φορά ή χαλασμένο .katastasi): όσοι φάκελοι βγαίνουν από το config.json
    try {
      for (const id of Object.keys(JSON.parse(readFileSync(join(RIZA, 'config.json'), 'utf8')).erga || {})) {
        try { f[id] = fakelosErgou(id); } catch { /* */ }
      }
    } catch { /* μόνο το log */ }
  }
  for (const [id, fakelos] of Object.entries(f)) {
    const k = katastasi(id);
    grapseSfalma(k, new Error(`${pou} (${RIZA}): ${e.message} → κανένα έργο δεν ανεβαίνει μέχρι να διορθωθεί`));
    try { grapseKatastasi(id, k); } catch { /* */ }
    anafora(fakelos, id, k);
  }
}

function meKleidaria(fn) {
  mkdirSync(KAT, { recursive: true });
  const kl = join(KAT, 'lock');
  if (existsSync(kl) && Date.now() - statSync(kl).mtimeMs > KLEIDARIA_MS) rmSync(kl, { force: true });
  let fd;
  try { fd = openSync(kl, 'wx'); } catch (e) {
    // «τρέχει ήδη» ΜΟΝΟ όταν η κλειδαριά υπάρχει· κάθε άλλο σφάλμα (δικαιώματα, γεμάτος δίσκος) πάει στο δίχτυ ασφαλείας
    if (e.code !== 'EEXIST') throw new Error(`δεν φτιάχνεται η κλειδαριά ${kl}: ${e.message}`);
    console.log('Τρέχει ήδη ένα ανέβασμα (αυτόματο ή άλλο κουμπί). Ξαναδοκίμασε σε 1-2 λεπτά.');
    return 2;
  }
  try { return fn(); } finally { closeSync(fd); rmSync(kl, { force: true }); }
}

function gyros() {
  let conf, selida;
  try {
    conf = JSON.parse(readFileSync(join(RIZA, 'config.json'), 'utf8'));
    selida = ergoSelidas(conf);
  } catch (e) {
    sfalmaGeniko(e, 'config.json');
    return 1;
  }
  thymisouFakelous(conf);
  if (selida === null) log('⚠ Πολλά έργα χωρίς "selida" στο config.json: η σελίδα ΔΕΝ ανεβαίνει αυτόματα, μόνο τα δεδομένα.');
  let lathos = 0;
  for (const id of Object.keys(conf.erga)) {
    try {
      const ti = ergo(id, id === selida);
      if (ti === null) console.log(`[${id}] τα αρχεία αλλάζουν ακόμη· ${TORA ? 'πάτα ξανά το κουμπί σε λίγο' : 'επόμενος γύρος σε 10 λεπτά'}.`);
      else if (ti.length) log(`✓ [${id}] ανέβηκαν: ${ti.join(' + ')} (${ora()}). Η σελίδα δείχνει πλέον την ίδια έκδοση με τα αρχεία.`);
      else if (TORA) console.log(`✓ [${id}] τίποτα νέο: η σελίδα είναι ήδη ενημερωμένη (τελευταίο ανέβασμα: ${katastasi(id).teleytaio_ok || 'πριν από την εγκατάσταση'}).`);
    } catch (e) {
      lathos++;
      log(`✗ [${id}] ${katastasi(id).sfalma || e.message}`);
    }
  }
  return lathos ? 1 : 0;
}

try {
  process.exitCode = meKleidaria(gyros);
} catch (e) {
  // δίχτυ ασφαλείας: ό,τι δεν προβλέφθηκε πιο πάνω (π.χ. δικαιώματα φακέλου, δίσκος γεμάτος, λάθος στον ίδιο τον κώδικα)
  try { sfalmaGeniko(e, 'απρόβλεπτο σφάλμα στο αυτόματο ανέβασμα'); } catch { console.error(e); }
  process.exitCode = 1;
}
