// Αυτόματο ανέβασμα (συγχρονισμός) των ελέγχων στο Firebase, για όλα τα έργα του config.json.
//   node scripts/sygxronismos.mjs          για τον Task Scheduler (κάθε 10'): ανεβάζει ΜΟΝΟ ό,τι άλλαξε, και μόνο
//                                          όταν τα αρχεία δεν έχουν αλλάξει τα τελευταία 2' (να μην ανέβει μισή έκδοση)
//   node scripts/sygxronismos.mjs --tora   το κουμπί «Ανέβασμα ελέγχων»: τώρα (περιμένει έως 1' να ησυχάσουν τα αρχεία)
// Δεδομένα: με το anevasma.mjs (ανέβασμα + ανάγνωση πίσω + σύγκριση). Σελίδα: viewer.mjs + deploy ΜΟΝΟ του hosting.
// Το «άλλαξε;» κρίνεται τοπικά, με αποτυπώματα sha256 του τελευταίου επιτυχημένου ανεβάσματος (.katastasi/), χωρίς να
// διαβάζεται η βάση: αλλιώς κάθε 10' θα κατέβαιναν ~3 MB και θα πλησιάζαμε το μηνιαίο όριο του Spark.
// Αποτέλεσμα: .katastasi/istoriko.log και, για να το βλέπει και το Claude, _ANEVASMA_KATASTASI.txt στον φάκελο του έργου.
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

function apotypomata(fakelos) {
  const ded = arxeiaDedomenon(fakelos);
  const ola = [...ded, 'ΕΛΕΓΧΟΙ.html'];
  return {
    dedomena: sha(ded.map(a => `${a}:${sha(readFileSync(join(fakelos, a)))}`).join('\n')),
    html: sha(readFileSync(join(fakelos, 'ΕΛΕΓΧΟΙ.html'))),
    neotero: Math.max(...ola.map(a => statSync(join(fakelos, a)).mtimeMs)),
  };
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
  try { writeFileSync(join(fakelos, '_ANEVASMA_KATASTASI.txt'), g.join('\r\n') + '\r\n', 'utf8'); } catch { /* ο φάκελος του έργου ίσως δεν φαίνεται */ }
}

/** Ένα έργο: επιστρέφει τι ανέβηκε ([] = τίποτα), ή null αν τα αρχεία αλλάζουν ακόμη. */
function ergo(id) {
  const fakelos = fakelosErgou(id);
  const k = katastasi(id);
  let a = apotypomata(fakelos);
  if (a.dedomena === k.dedomena && a.html === k.html) return [];

  const hsyxia = TORA ? HSYXIA_TORA_MS : HSYXIA_MS;
  const telos = Date.now() + (TORA ? ANAMONI_TORA_MS : 0);
  while (Date.now() - a.neotero < hsyxia) {
    if (Date.now() >= telos) return null;
    if (TORA) console.log('Τα αρχεία μόλις άλλαξαν, περιμένω να ολοκληρωθεί η αλλαγή…');
    ypnos(5_000);
    a = apotypomata(fakelos);
  }

  const ti = [];
  try {
    if (a.dedomena !== k.dedomena) {
      log(`[${id}] ανέβασμα δεδομένων…`);
      log(script('anevasma.mjs', id));
      const meta = apotypomata(fakelos);
      if (meta.dedomena !== a.dedomena) throw new Error('τα αρχεία άλλαξαν την ώρα του ανεβάσματος· θα ξαναγίνει στον επόμενο γύρο');
      k.dedomena = a.dedomena;
      ti.push('δεδομένα');
    }
    if (a.html !== k.html) {
      const prin = hashIndex();
      log(`[${id}] ${k.html ? 'η σελίδα (ΕΛΕΓΧΟΙ.html) άλλαξε' : 'πρώτος έλεγχος της σελίδας'}: ${script('viewer.mjs', id)}`);
      const meta = hashIndex();
      // πρώτη φορά (χωρίς καταγραφή): deploy μόνο αν το viewer.mjs άλλαξε πράγματι το index.html
      if (k.index ? meta !== k.index : meta !== prin) {
        firebase(['deploy', '--only', 'hosting', '--non-interactive']);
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
    k.sfalma = e.message.split('\n').filter(Boolean).slice(-3).join(' / ');
    if (/credential|authenticat|firebase login|not logged/i.test(e.message)) {
      k.sfalma += ' → ΛΥΣΗ: γραμμή εντολών → firebase login --reauth (μία φορά), μετά το κουμπί «Ανέβασμα ελέγχων».';
    }
    k.sfalma_ora = ora();
    throw e;
  } finally {
    grapseKatastasi(id, k);
    anafora(fakelos, id, k);
  }
}

function meKleidaria(fn) {
  mkdirSync(KAT, { recursive: true });
  const kl = join(KAT, 'lock');
  if (existsSync(kl) && Date.now() - statSync(kl).mtimeMs > KLEIDARIA_MS) rmSync(kl, { force: true });
  let fd;
  try { fd = openSync(kl, 'wx'); } catch {
    console.log('Τρέχει ήδη ένα ανέβασμα (αυτόματο ή άλλο κουμπί). Ξαναδοκίμασε σε 1-2 λεπτά.');
    return 2;
  }
  try { return fn(); } finally { closeSync(fd); rmSync(kl, { force: true }); }
}

process.exitCode = meKleidaria(() => {
  const { erga } = JSON.parse(readFileSync(join(RIZA, 'config.json'), 'utf8'));
  let lathos = 0;
  for (const id of Object.keys(erga)) {
    try {
      const ti = ergo(id);
      if (ti === null) console.log(`[${id}] τα αρχεία αλλάζουν ακόμη· ${TORA ? 'πάτα ξανά το κουμπί σε λίγο' : 'επόμενος γύρος σε 10 λεπτά'}.`);
      else if (ti.length) log(`✓ [${id}] ανέβηκαν: ${ti.join(' + ')} (${ora()}). Η σελίδα δείχνει πλέον την ίδια έκδοση με τα αρχεία.`);
      else if (TORA) console.log(`✓ [${id}] τίποτα νέο: η σελίδα είναι ήδη ενημερωμένη (τελευταίο ανέβασμα: ${katastasi(id).teleytaio_ok || 'πριν από την εγκατάσταση'}).`);
    } catch (e) {
      lathos++;
      log(`✗ [${id}] ${katastasi(id).sfalma || e.message}`);
    }
  }
  return lathos ? 1 : 0;
});
