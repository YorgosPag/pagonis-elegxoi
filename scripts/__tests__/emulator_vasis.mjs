// Ο emulator της Realtime Database για τα τεστ των κανόνων (kanones_*.test.mjs). hostEmulator() → «127.0.0.1:<θύρα>» ή null:
//   * FIREBASE_DATABASE_EMULATOR_HOST: τρέχει ήδη (firebase emulators:exec) και αυτόν παίρνουμε
//   * CI: ξεκινά εδώ, ένας για κάθε αρχείο τεστ, και κλείνει μαζί του. Θέλει Java 11 ή νεότερη. Αν δεν ξεκινήσει, το τεστ κοκκινίζει:
//     κανόνας που δεν δοκιμάστηκε δεν περνά για δοκιμασμένος
//   * αλλού: null, και τα τεστ παραλείπονται με αυτόν τον λόγο
// Το jar είναι αυτό που κατεβάζει το Firebase CLI: διεύθυνση και sha256 από τη δική του λίστα στο GitHub, σε σταθερή έκδοση. Γίνεται
// δεκτό μόνο αν ταιριάζει, όπως το gitleaks στο workflow. Κανένα αποτύπωμα γραμμένο εδώ (ADR-0003).
// Καμία σύνδεση με αληθινή βάση: ακούει μόνο στο 127.0.0.1, και κάθε τεστ γράφει σε ψεύτικο έργο (demo-…).
import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const EKDOSI_CLI = 'v15.38.1';
const LISTA = `https://raw.githubusercontent.com/firebase/firebase-tools/${EKDOSI_CLI}/src/emulator/downloadableEmulatorInfo.json`;
const ORIO_EKKINISIS_MS = 60_000, ORIO_LIPSIS_MS = 120_000, ORIO_ANAMONIS_MS = 240_000;
const ANAMONES_MS = Object.freeze([1000, 2000, 4000, 8000]);   // ανάμεσα στις προσπάθειες μιας λήψης
const sha256 = b => createHash('sha256').update(b).digest('hex');
const ypnos = ms => new Promise(r => setTimeout(r, ms));

/** Ξαναδοκιμάζει μόνο ό,τι περνά μόνο του: 429, 5xx, σφάλμα δικτύου. Κάθε άλλη απάντηση είναι οριστική. */
async function katevase(url, anamones) {
  for (let i = 0; ; i++) {
    const { b, aitia } = await fetch(url, { signal: AbortSignal.timeout(ORIO_LIPSIS_MS) })
      .then(async r => (r.ok ? { b: Buffer.from(await r.arrayBuffer()) } : { aitia: r.status }))
      .catch(e => ({ aitia: e.cause?.code ?? e.name }));
    if (b) return b;
    const oristiko = typeof aitia === 'number' && aitia !== 429 && aitia < 500;
    if (oristiko || i === anamones.length) throw new Error(`emulator: ${url} → ${aitia}${i ? ` και στις ${i + 1} προσπάθειες` : ''}`);
    await ypnos(anamones[i]);
  }
}

/** Ένα αρχείο, μία λήψη: τα αρχεία των τεστ τρέχουν παράλληλα και το ζητούν μαζί. Όποιο κλειδώσει πρώτο το φέρνει, τα άλλα περιμένουν. */
async function miaFora(stoxos, isxyei, fere) {
  const kleidoma = `${stoxos}.kleidoma`, etoimo = () => existsSync(stoxos) && isxyei(readFileSync(stoxos));
  for (const orio = Date.now() + ORIO_ANAMONIS_MS; ; await ypnos(100)) {
    if (etoimo()) return stoxos;
    try { closeSync(openSync(kleidoma, 'wx')); } catch (e) {   // EPERM: στα Windows, την ώρα που σβήνεται
      if (!['EEXIST', 'EPERM'].includes(e.code)) throw e;
      if (Date.now() > orio) throw new Error(`emulator: το ${kleidoma} έμεινε κλειδωμένο (${e.code})`);
      continue;
    }
    try {
      if (!etoimo()) {
        const prosorino = `${stoxos}.${randomUUID()}`;
        writeFileSync(prosorino, await fere());
        renameSync(prosorino, stoxos);
      }
      return stoxos;
    } finally { rmSync(kleidoma, { force: true }); }
  }
}

/** Η διαδρομή του jar στον φάκελο. Λίστα και jar κατεβαίνουν μία φορά· αρχείο με άλλο αποτύπωμα δεν γράφεται και δεν τρέχει. */
export async function fereJar(fakelos, { lista = LISTA, anamones = ANAMONES_MS } = {}) {
  const stoixeia = b => JSON.parse(b).database;
  const topiki = await miaFora(join(fakelos, `firebase-emulators-${EKDOSI_CLI}.json`), () => true, async () => {
    const b = await katevase(lista, anamones);
    if (!/^[0-9a-f]{64}$/.test(stoixeia(b)?.expectedChecksumSHA256 ?? '')) throw new Error(`emulator: η λίστα ${lista} δεν δίνει sha256`);
    return b;
  });
  const { remoteUrl, expectedChecksumSHA256: anamenomeno } = stoixeia(readFileSync(topiki));
  return miaFora(join(fakelos, 'firebase-database-emulator.jar'), b => sha256(b) === anamenomeno, async () => {
    const b = await katevase(remoteUrl, anamones), sha = sha256(b);
    if (sha !== anamenomeno) throw new Error(`emulator: το ${remoteUrl} έχει sha256 ${sha}, περιμέναμε ${anamenomeno}`);
    return b;
  });
}

const eleftheriThyra = () => new Promise((ok, no) => {
  const s = createServer().once('error', no).listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
});

export async function hostEmulator(env = process.env) {
  if (env.FIREBASE_DATABASE_EMULATOR_HOST) return env.FIREBASE_DATABASE_EMULATOR_HOST;
  if (!env.CI) return null;
  const fakelos = env.RUNNER_TEMP || tmpdir(), jar = await fereJar(fakelos), host = `127.0.0.1:${await eleftheriThyra()}`;
  const katagrafi = join(fakelos, `emulator-${randomUUID()}.log`), fd = openSync(katagrafi, 'w');
  const p = spawn(env.JAVA_HOME_21_X64 ? join(env.JAVA_HOME_21_X64, 'bin', 'java') : 'java',
    ['-Duser.language=en', '-jar', jar, '--host', '127.0.0.1', '--port', host.split(':')[1]], { stdio: ['ignore', fd, fd] });
  closeSync(fd);
  let telos = null;
  p.once('error', e => { telos = e.message; }).once('exit', k => { telos ??= `έκλεισε με κωδικό ${k}`; });
  p.unref();   // δεν κρατά ανοιχτό το τεστ, και κλείνει μαζί του
  process.once('exit', () => p.kill());
  for (const orio = Date.now() + ORIO_EKKINISIS_MS; ; await ypnos(200)) {
    if (telos || Date.now() > orio) throw new Error(`emulator: δεν ξεκίνησε (${telos ?? `καμία απάντηση σε ${ORIO_EKKINISIS_MS / 1000}″`})\n${readFileSync(katagrafi, 'utf8').slice(-2000)}`);
    if (await fetch(`http://${host}/.json?ns=demo-ekkinisi`, { headers: { Authorization: 'Bearer owner' } }).then(r => r.ok, () => false)) return host;
  }
}
