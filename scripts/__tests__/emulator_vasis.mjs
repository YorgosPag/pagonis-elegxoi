// Ο emulator της Realtime Database για τα τεστ των κανόνων (kanones_*.test.mjs). hostEmulator() → «127.0.0.1:<θύρα>» ή null:
//   * FIREBASE_DATABASE_EMULATOR_HOST: τρέχει ήδη (firebase emulators:exec) και αυτόν παίρνουμε
//   * CI: ξεκινά εδώ, ένας για κάθε αρχείο τεστ, και κλείνει μαζί του. Θέλει Java 11 ή νεότερη. Αν δεν ξεκινήσει, το τεστ κοκκινίζει:
//     κανόνας που δεν δοκιμάστηκε δεν περνά για δοκιμασμένος
//   * αλλού: null, και τα τεστ παραλείπονται με αυτόν τον λόγο
// Το jar είναι αυτό που κατεβάζει και το Firebase CLI. Γίνεται δεκτό μόνο με το sha256 που γράφεται εδώ, όπως το gitleaks στο workflow.
// Καμία σύνδεση με αληθινή βάση: ακούει μόνο στο 127.0.0.1, και κάθε τεστ γράφει σε ψεύτικο έργο (demo-…).
import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const EKDOSI = '4.11.2';   // firebase-tools: lib/emulator/downloadableEmulatorInfo.json
export const JAR = Object.freeze({
  onoma: `firebase-database-emulator-v${EKDOSI}.jar`,
  url: `https://storage.googleapis.com/firebase-preview-drop/emulator/firebase-database-emulator-v${EKDOSI}.jar`,
  sha256: 'b70d99344caf17c98b6f910fa8f6edf32a7c016cb1035e8915f70d38901eb97f',
});
const ORIO_EKKINISIS_MS = 60_000, ORIO_LIPSIS_MS = 120_000;
const sha256 = b => createHash('sha256').update(b).digest('hex');
const ypnos = ms => new Promise(r => setTimeout(r, ms));

/** Η διαδρομή του jar στον φάκελο. Κατεβαίνει μία φορά· αρχείο με άλλο αποτύπωμα δεν γράφεται και δεν τρέχει. */
export async function fereJar(fakelos, jar = JAR) {
  const stoxos = join(fakelos, jar.onoma);
  if (existsSync(stoxos) && sha256(readFileSync(stoxos)) === jar.sha256) return stoxos;
  const r = await fetch(jar.url, { signal: AbortSignal.timeout(ORIO_LIPSIS_MS) });
  if (!r.ok) throw new Error(`emulator: ${jar.url} → ${r.status}`);
  const b = Buffer.from(await r.arrayBuffer()), sha = sha256(b);
  if (sha !== jar.sha256) throw new Error(`emulator: το ${jar.onoma} έχει sha256 ${sha}, περιμέναμε ${jar.sha256}`);
  const prosorino = join(fakelos, `${jar.onoma}.${randomUUID()}`);   // τα αρχεία των τεστ τρέχουν παράλληλα
  writeFileSync(prosorino, b);
  try { renameSync(prosorino, stoxos); } catch (e) {   // Windows: το έχει ήδη ανοιχτό ο emulator άλλου τεστ
    rmSync(prosorino, { force: true });
    if (!existsSync(stoxos)) throw e;
  }
  return stoxos;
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
