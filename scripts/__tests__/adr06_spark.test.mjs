// ADR-0006: μόνο Firebase Spark (Hosting και Realtime Database). Το τεστ κοκκινίζει όταν:
// * το firebase.json ανοίγει υπηρεσία εκτός Spark-χωρίς-χρέωση (storage, functions, extensions κ.λπ.)·
// * το .firebaserc δείχνει άλλο project·
// * script (JS, PowerShell, cmd) τρέχει το Firebase CLI χωρίς το koina.firebase, που βάζει πάντα ρητό --project, όποια
//   κι αν είναι η γραφή: spawnSync('npx', ['firebase', …]), 'cmd /c firebase …', execSync('npx -y firebase-tools deploy'),
//   όρισμα σε μεταβλητή ή σε εμφωλευμένο πίνακα (ο κώδικας JS διαβάζεται με λεκτική ανάλυση, lexeis_js.mjs)·
// * deploy γίνεται για κάτι άλλο εκτός από το hosting·
// * workflow του GitHub αποκτά deploy του Firebase (το deploy γίνεται μόνο από τον υπολογιστή του γραφείου).
// Όπως κάνουν οι μεγάλες ομάδες με τα policy-as-code (π.χ. Open Policy Agent / conftest πάνω σε αρχεία ρυθμίσεων):
// επιτρεπτή λίστα, όχι λίστα απαγορεύσεων, ώστε μια νέα υπηρεσία να θέλει ρητή απόφαση.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ekfrasi, lexeis, symvoloseiresEkfrasis } from './lexeis_js.mjs';

const RIZA = join(import.meta.dirname, '..', '..');
const WORKFLOWS = join(RIZA, '.github', 'workflows');
const PROJECT = 'pagonis-elegxoi';
/** Οι μόνες υπηρεσίες του firebase.json που επιτρέπει το ADR-0006. */
export const EPITREPTES = Object.freeze(['database', 'hosting']);

/** Το εκτελέσιμο του CLI (firebase, firebase.cmd, firebase-tools@13), μόνο του ή ως εντολή κελύφους: στην αρχή ή μετά
 *  από &&, ||, ;, |, cmd /c, με npx / pnpm dlx / npm exec μπροστά. */
const ENTOLI = /(?:^|&&|\|\||[;|]|\bcmd(?:\.exe)?\s+\/[ck])\s*(?:(?:npx|pnpm\s+dlx|yarn\s+dlx|npm\s+exec)(?:\s+-{1,2}[\w=-]+)*\s+)?firebase(?:-tools)?(?:@\S+)?(?:\.cmd|\.exe|\.ps1)?(?:\s|$)/i;
/** Μήνυμα (σφάλμα, καταγραφή): η συμβολοσειρά είναι το πρώτο όρισμα μιας τέτοιας κλήσης, οπότε δεν είναι εντολή. */
const MINYMA = /\b(?:Error|log|warn|error|info|debug)\s*\(\s*(?:\((?:[^()]|\([^()]*\))*\))*$/;

/** Οι συμβολοσειρές ενός κώδικα JS που τρέχουν το Firebase CLI (όχι σχόλια, όχι μηνύματα). */
export function entolesFirebase(k) {
  const { symvoloseires, kodikas } = lexeis(k);
  return symvoloseires.filter((s, n) => ENTOLI.test(s) &&
    !MINYMA.test(kodikas.slice(0, kodikas.indexOf(`"#${n}"`))));
}

/** Κώδικας κελύφους χωρίς σχόλια: PowerShell (#, <# #>) ή cmd (REM, ::). */
const xorisSxoliaKelyfous = (onoma, k) => (/\.ps1$/i.test(onoma)
  ? k.replace(/<#[\s\S]*?#>/g, '').replace(/(^|\s)#.*$/gm, '$1')
  : k.replace(/^\s*(?:@?rem\b|::).*$/gim, ''));
/** Γραμμή κελύφους που τρέχει το CLI (όχι μήνυμα: echo, Write-Host κ.λπ., ούτε το όνομα μέσα σε εισαγωγικά). */
const ENTOLI_KELYFOUS = /(?<![\w.$'"\\/-])(?:npx(?:\.cmd)?\s+(?:-\S+\s+)*)?firebase(?:-tools)?(?:@\S+)?(?:\.cmd|\.exe|\.ps1)?[ \t]+[\w$-]/i;
const MINYMA_KELYFOUS = /^\s*(?:@?echo\b|Write-\w+\b)/i;
export const entolesKelyfous = (onoma, k) => xorisSxoliaKelyfous(onoma, k).split('\n')
  .filter(g => ENTOLI_KELYFOUS.test(g) && !MINYMA_KELYFOUS.test(g)).map(g => g.trim());

/** Υπηρεσίες του firebase.json εκτός της επιτρεπτής λίστας. */
export const ypiresiesEktosSpark = conf => Object.keys(conf).filter(k => !EPITREPTES.includes(k)).sort();

/** Τα script (διαδρομή → κώδικας) που τρέχουν το Firebase CLI απευθείας, όχι μέσω του koina.firebase: JS με
 *  συμβολοσειρά που είναι το εκτελέσιμο ή εντολή κελύφους του CLI (όποια κι αν είναι η συνάρτηση, το όρισμα ή η
 *  μεταβλητή που την κρατά), PowerShell και cmd με γραμμή που το τρέχει. Τα μηνύματα και τα σχόλια δεν μετρούν. */
export const cliEktosKoina = arxeia => Object.entries(arxeia)
  .filter(([onoma]) => !/(?:^|\/)koina\.mjs$/.test(onoma))
  .filter(([onoma, k]) => (/\.(?:ps1|cmd|bat)$/i.test(onoma) ? entolesKelyfous(onoma, k) : entolesFirebase(k)).length)
  .map(([onoma]) => onoma).sort();

/** Τα ορίσματα (λέξεις) κάθε κλήσης `firebase(…)` ενός κώδικα JS, και όσων δίνουν οι μεταβλητές τους. */
export function orismataFirebase(k) {
  const { symvoloseires, kodikas } = lexeis(k);
  return [...kodikas.matchAll(/(?<![\w$.])firebase\s*\(/g)].map(m =>
    symvoloseiresEkfrasis(kodikas, ekfrasi(kodikas, m.index + m[0].length))
      .flatMap(n => symvoloseires[n].split(/\s+/)));
}

/** Μόνο hosting: --only hosting ή --only=hosting. */
const monoHosting = l => l.includes('--only=hosting') || l.some((x, i) => x === '--only' && l[i + 1] === 'hosting');

/** Κλήσεις `firebase(…)` με deploy που δεν περιορίζεται σε `--only hosting`. */
export const deployEktosHosting = arxeia => Object.entries(arxeia).flatMap(([onoma, k]) =>
  orismataFirebase(k).filter(l => l.includes('deploy') && !monoHosting(l)).map(() => onoma)).sort();

/** Τα script του repository (εκτός public/ και τεστ), διαδρομή → κείμενο. */
function scriptsApothetiriou() {
  const lista = execFileSync('git', ['ls-files'], { cwd: RIZA, encoding: 'utf8' }).split('\n')
    .filter(a => /\.(?:[mc]?js|ps1|cmd|bat)$/i.test(a) && !/^public\/|__tests__\/|node_modules\//.test(a));
  return Object.fromEntries(lista.map(a => [a, readFileSync(join(RIZA, a), 'utf8')]));
}

/** Workflows του GitHub που κάνουν deploy στο Firebase. */
export const workflowsMeDeploy = arxeia => Object.entries(arxeia)
  .filter(([, k]) => /firebase[-_ ]tools|action-hosting-deploy|firebase-action|(?<![\w./-])firebase(?:\.cmd)?\s+(?:deploy|[a-z]+:[a-z:]+)\b/i.test(k))
  .map(([onoma]) => onoma).sort();

const diavase = (fakelos, katalixi) => Object.fromEntries(readdirSync(fakelos).filter(f => katalixi.test(f))
  .map(f => [f, readFileSync(join(fakelos, f), 'utf8')]));

test('ypiresiesEktosSpark: μόνο database και hosting', () => {
  assert.deepEqual(ypiresiesEktosSpark({ database: {}, hosting: {} }), []);
  assert.deepEqual(ypiresiesEktosSpark({ hosting: {} }), []);
  assert.deepEqual(ypiresiesEktosSpark({ hosting: {}, storage: {}, functions: {} }), ['functions', 'storage']);
  assert.deepEqual(ypiresiesEktosSpark({ database: {}, extensions: {} }), ['extensions']);
});

test('firebase.json: καμία υπηρεσία εκτός Spark, το hosting από το public/', () => {
  const conf = JSON.parse(readFileSync(join(RIZA, 'firebase.json'), 'utf8'));
  assert.deepEqual(ypiresiesEktosSpark(conf), [], 'νέα υπηρεσία Firebase: θέλει απόφαση (ADR-0006)');
  assert.equal(conf.hosting?.public, 'public');
});

test('.firebaserc: ένα project, το pagonis-elegxoi', () => {
  const rc = JSON.parse(readFileSync(join(RIZA, '.firebaserc'), 'utf8'));
  assert.deepEqual(rc.projects, { default: PROJECT });
});

test('cliEktosKoina: πιάνει απευθείας κλήση του CLI, όχι σχόλια ή το koina.mjs', () => {
  for (const k of ["spawnSync('firebase', ['deploy']);", 'execSync("firebase deploy");', 'execSync(`npx firebase deploy`);',
    "trexeMeOrio('firebase', a, 1);", "spawn('firebase', a);", "s2('firebase.cmd', a);",
    "spawnSync('npx', ['firebase', 'deploy']);", "spawnSync('npx', ['-y', 'firebase-tools@13', 'deploy']);",
    "execSync('npx -y firebase-tools deploy');", "spawnSync('cmd', ['/c', 'firebase deploy']);", "execSync('cmd /c firebase use x');",
    "const ergaleio = 'firebase';\nspawnSync(ergaleio, a);", "const o = { cli: 'firebase.cmd' };", "spawnSync('npx', [['firebase'], a].flat());",
    "execSync(`git pull && firebase deploy --project ${p}`);", "execSync('npx\\\n firebase deploy');",
    "spawnSync('pnpm dlx firebase-tools deploy');", "const cli = ' firebase.ps1';"]) assert.deepEqual(cliEktosKoina({ 'scripts/neo.mjs': k }), ['scripts/neo.mjs'], k);
  for (const k of ["firebase(['database:get', '/x']);", "// spawnSync('firebase', a);", "spawnSync('git', ['status']);",
    "spawnSync('firebaseX', a);", "/* execSync('npx firebase deploy'); */", "readFileSync('firebase.json');",
    "throw new Error(`firebase database:get απέτυχε`);", "console.log('firebase deploy: ok');",
    "throw new Error(`firebase ${a(b)} απέτυχε: ${c}`);", "log(`✗ firebase database:get ${x}`);",
    "const s = `${e} → firebase login --reauth`;", "const r = /firebase deploy/;"]) assert.deepEqual(cliEktosKoina({ 'scripts/neo.mjs': k }), [], k);
  assert.deepEqual(cliEktosKoina({ 'scripts/koina.mjs': "trexeMeOrio('firebase', a, 1);" }), []);
  for (const [onoma, k] of [['a.ps1', 'firebase deploy --only hosting'], ['a.ps1', "& npx -y firebase-tools deploy"],
    ['a.ps1', "if ($x) { firebase.cmd use x }"], ['a.cmd', '@call firebase deploy'], ['a.cmd', 'npx firebase database:get /x'],
    ['a.bat', 'cmd /c firebase deploy']]) assert.deepEqual(cliEktosKoina({ [onoma]: k }), [onoma], k);
  for (const [onoma, k] of [['a.ps1', "foreach ($e in 'node', 'firebase') { Get-Command $e }"], ['a.ps1', '# firebase deploy'],
    ['a.ps1', '<#\nfirebase deploy\n#>'], ['a.ps1', 'Write-Host "firebase login"'], ['a.cmd', 'REM firebase deploy'],
    ['a.cmd', ':: firebase deploy'], ['a.cmd', 'echo firebase deploy'], ['a.ps1', 'Get-Content firebase.json'],
    ['a.ps1', 'Remove-Item tmp-firebase old'], ['a.ps1', "Write-Log 'firebase ok'"], ['a.ps1', 'throw "firebase λείπει"'],
    ['a.cmd', '@echo firebase deploy'], ['a.ps1', 'Write-Host firebase deploy'], ['a.ps1', '  Write-Verbose firebase use x']]) assert.deepEqual(cliEktosKoina({ [onoma]: k }), [], k);
});

test('deployEktosHosting: deploy μόνο με --only hosting', () => {
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "firebase(['deploy', '--only', 'hosting', '--non-interactive']);" }), []);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "firebase(['database:set', '/x', f, '--force']);" }), []);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "firebase(['deploy', '--non-interactive']);" }), ['a.mjs']);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "firebase(['deploy', '--only', 'functions']);" }), ['a.mjs']);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "// firebase(['deploy']);" }), []);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "firebase(['deploy', '--only=hosting']);" }), []);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "firebase(['deploy',\n  '--only', 'functions']);" }), ['a.mjs']);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "const o = ['deploy'];\nfirebase(o, 5000);" }), ['a.mjs']);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "const o = ['deploy', '--only', 'hosting'];\nfirebase(o);" }), []);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "firebase(['deploy --only functions']);" }), ['a.mjs']);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "firebase([`deploy`, '--only', `${'functions'}`]);" }), ['a.mjs']);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "firebase(['deploy', '--only', 'hosting,functions']);" }), ['a.mjs']);
  assert.deepEqual(deployEktosHosting({ 'a.mjs': "x.firebase(['deploy']);" }), []);
});

test('scripts: το CLI μόνο μέσω koina.firebase, με ρητό --project, και deploy μόνο του hosting', () => {
  const arxeia = scriptsApothetiriou();
  assert.ok(Object.keys(arxeia).some(a => /\.ps1$/.test(a)) && Object.keys(arxeia).some(a => /\.cmd$/.test(a)),
    'η σάρωση διαβάζει και PowerShell και cmd');
  const koina = lexeis(arxeia['scripts/koina.mjs']).kodikas;
  const { symvoloseires } = lexeis(arxeia['scripts/koina.mjs']);
  const s = t => `"#${symvoloseires.indexOf(t)}"`;
  assert.match(koina, new RegExp(`export const PROJECT = ${s(PROJECT)};`));
  assert.ok(koina.includes(`[...orismata, ${s('--project')}, PROJECT]`), 'το koina.firebase βάζει πάντα --project');
  assert.deepEqual(cliEktosKoina(arxeia), [], 'το Firebase CLI τρέχει μόνο μέσω του koina.firebase');
  assert.deepEqual(deployEktosHosting(arxeia), [], 'deploy μόνο του hosting');
  assert.ok(Object.values(arxeia).some(k => orismataFirebase(k).some(l => l.includes('deploy') && monoHosting(l))),
    'υπάρχει το deploy του hosting (αλλιώς το μοτίβο έχει χαλάσει)');
});

test('workflows: κανένα deploy στο Firebase από το GitHub', () => {
  assert.deepEqual(workflowsMeDeploy({ 'a.yml': 'run: npx firebase-tools deploy' }), ['a.yml']);
  assert.deepEqual(workflowsMeDeploy({ 'a.yml': 'uses: FirebaseExtended/action-hosting-deploy@abc' }), ['a.yml']);
  assert.deepEqual(workflowsMeDeploy({ 'a.yml': 'run: node --test' }), []);
  assert.deepEqual(workflowsMeDeploy({ 'a.yml': 'run: npx -y firebase deploy --only hosting' }), ['a.yml']);
  assert.deepEqual(workflowsMeDeploy({ 'a.yml': 'run: firebase database:set /x f.json' }), ['a.yml']);
  assert.deepEqual(workflowsMeDeploy({ 'a.yml': 'uses: w9jds/firebase-action@abc' }), ['a.yml']);
  assert.deepEqual(workflowsMeDeploy({ 'a.yml': 'run: cat firebase.json' }), []);
  assert.deepEqual(workflowsMeDeploy({ 'a.yml': 'path: docs/firebase deploy-notes.md' }), []);
  assert.deepEqual(workflowsMeDeploy(diavase(WORKFLOWS, /\.ya?ml$/)), []);
});
