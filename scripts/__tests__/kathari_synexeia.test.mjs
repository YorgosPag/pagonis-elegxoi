// ΡΟΗ-08 (ADR-0018): καθαρή συνέχεια λωρίδας. Προσωρινοί φάκελοι, συνθετικά δεδομένα, ψεύτικο claude· ποτέ αληθινή εκκίνηση.
// Κάθε φρένο έχει δική του δοκιμή: αν σβηστεί το φρένο από τον κώδικα, κοκκινίζει.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ORIA, katastasiFrourou } from '../frouros_loridon.mjs';
import {
  apotyxiaSynexeias, arnisiSynexeias, einaiAnthropos, einaiSimeioma, empodio, freskoSimeioma, hashArxeiou, kleidomaMnimis, mnimiSynedrion, neaParadosi, onomaSynomilias, perivallonSynexeias, tropos,
} from '../kathari_synexeia.mjs';
import { fakelosStop, minymataLoridon, minymataParadoseon, misoteleiomeni, mnimiLoridon, synedria, synexeiaOriou } from '../lorides.mjs';

const RIZA = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const T = new Date(2026, 11, 25, 12, 0, 0).getTime();
const LEPTO = 60_000;
const iso = t => new Date(t).toISOString();
const tmp = () => mkdtempSync(join(tmpdir(), 'kathari-'));
const oria = ORIA.synexeia;

function stisimo({ aitia = 'symptyxi', sid = 'palia' } = {}) {
  const f = tmp(), m = mnimiLoridon(f), sm = mnimiSynedrion(f), kliseis = [];
  const simeioma = join(f, 'simeioma.md');
  writeFileSync(simeioma, 'επόμενο βήμα');
  sm.grapseSynedria('Β', sid, { cwd: f, ora: iso(T), katastasi: 'stamatise', simeioma: { ora: iso(T), hash: hashArxeiou(simeioma) } });
  sm.grapseParadosi('Β', neaParadosi({ sid, cwd: f, aitia, tora: T, permission_mode: 'acceptEdits' }));
  const tora = T + 5 * LEPTO;
  const trexe = (e, o, opt) => { kliseis.push({ e, o, opt }); sm.grapseSynedria('Β', 'nea', { cwd: f, ora: iso(tora), katastasi: 'zei' }); return { status: 0 }; };
  const d = { m, trexe, tora, simeioma, neoId: () => 'nea', frouros: () => null, ergo: () => ({ efikto: true }), log: () => {} };
  return { f, m, sm, d, kliseis, simeioma, tora, p: () => sm.paradosi('Β', sid) };
}

describe('εκκίνηση: κάθε φρένο', () => {
  test('βάση: συμπτύξεις ή προϋπολογισμός ⇒ νέα συνομιλία, με τα ίδια δικαιώματα', () => {
    for (const aitia of ['symptyxi', 'proypologismos']) {
      const { d, kliseis, p, sm, tora } = stisimo({ aitia });
      assert.equal(synexeiaOriou('Β', d), 'trexe');
      assert.equal(kliseis.length, 1);
      const { o } = kliseis[0];
      assert.equal(o[o.indexOf('--permission-mode') + 1], 'acceptEdits');
      assert.ok(!o.some(x => /resume|continue|bare|dangerously|bypass/i.test(x)));
      assert.equal(p().katastasi, 'egine'); assert.equal(p().nea, 'nea');
      assert.equal(sm.simera('Β', tora), 1);
      assert.equal(sm.synedria('Β', 'nea').katastasi, 'stamatise');
    }
  });
  test('χωρίς σημείωμα της ίδιας συνομιλίας, παλιό ή αλλαγμένο από άλλον ⇒ στάση με λόγο', () => {
    const peiragma = [
      ({ sm }) => sm.grapseSynedria('Β', 'palia', { katastasi: 'stamatise', ora: iso(T) }),
      ({ sm, simeioma }) => sm.grapseSynedria('Β', 'palia', { katastasi: 'stamatise', ora: iso(T), simeioma: { ora: iso(T - (oria.fresko_lepta + 1) * LEPTO), hash: hashArxeiou(simeioma) } }),
      ({ simeioma }) => writeFileSync(simeioma, 'το ξαναέγραψε άλλη συνομιλία'),
    ];
    for (const fn of peiragma) {
      const s = stisimo(); fn(s);
      assert.equal(synexeiaOriou('Β', s.d), 'stasi');
      assert.equal(s.kliseis.length, 0); assert.match(s.p().logos, /φρέσκο σημείωμα/);
    }
  });
  test('ημερήσιο όριο: στο όριο στάση· την επόμενη μέρα μετρά από την αρχή· χαλασμένος μετρητής = γεμάτο', () => {
    const s = stisimo();
    for (let i = 0; i < oria.megistes_ana_imera; i++) s.sm.metrise('Β', s.tora, `x${i}`);
    assert.equal(synexeiaOriou('Β', s.d), 'stasi');
    assert.equal(s.kliseis.length, 0); assert.match(s.p().logos, /ημερήσιο όριο/);
    assert.equal(s.sm.simera('Β', s.tora + 24 * 60 * LEPTO), 0);
    const x = stisimo(); writeFileSync(join(x.f, 'B.synexeies.json'), '{χαλασμένο');
    assert.equal(synexeiaOriou('Β', x.d), 'stasi'); assert.equal(x.kliseis.length, 0);
    const pr = stisimo(); for (let i = 0; i < oria.megistes_ana_imera - 1; i++) pr.sm.metrise('Β', pr.tora, `x${i}`);
    assert.equal(synexeiaOriou('Β', pr.d), 'trexe');
  });
  test('στοπ του φρουρού ή κατάσταση που δεν διαβάζεται ⇒ στάση, περιμένει τον Γιώργο', () => {
    for (const frouros of [() => 'ίδια εντολή 5 φορές', () => { throw new Error('x'); }]) {
      const s = stisimo();
      assert.equal(synexeiaOriou('Β', { ...s.d, frouros }), 'stasi');
      assert.equal(s.kliseis.length, 0); assert.match(s.p().logos, /φρουρός/);
    }
  });
  test('ζωντανή συνομιλία στη λωρίδα ή στο ίδιο worktree (και άλλης λωρίδας) ⇒ περιμένει', () => {
    const zontanes = [
      ({ sm, tora }) => sm.grapseSynedria('Β', 'palia', { ...sm.synedria('Β', 'palia'), katastasi: 'zei', ora: iso(tora) }),
      ({ sm, tora }) => sm.grapseSynedria('Β', 'alli', { cwd: 'C:\\allou', ora: iso(tora), katastasi: 'zei' }),
      ({ sm, tora, f }) => sm.grapseSynedria('Α', 'alli', { cwd: f, ora: iso(tora), katastasi: 'zei' }),
      ({ m, tora }) => m.grapse('Β', { lorida: 'Β', ora: iso(tora), katastasi: 'douleyei' }),
    ];
    for (const fn of zontanes) {
      const s = stisimo(); fn(s);
      assert.equal(synexeiaOriou('Β', s.d), 'zontani');
      assert.equal(s.kliseis.length, 0); assert.equal(s.p().katastasi, 'ekkremei');
    }
    const s = stisimo(); s.sm.grapseSynedria('Α', 'alli', { cwd: 'C:\\allou', ora: iso(s.tora), katastasi: 'zei' });
    assert.equal(synexeiaOriou('Β', s.d), 'trexe', 'η άλλη λωρίδα σε άλλον φάκελο δεν εμποδίζει');
  });
  test('όσο τρέχει η νέα, δεύτερη δεν ξεκινά', () => {
    const s = stisimo(); let mesa;
    const trexe = (...a) => { mesa = synexeiaOriou('Β', s.d); return s.d.trexe(...a); };
    assert.equal(synexeiaOriou('Β', { ...s.d, trexe }), 'trexe');
    assert.notEqual(mesa, 'trexe'); assert.equal(s.kliseis.length, 1);
  });
  test('ό,τι αλλάξει ανάμεσα στον έλεγχο και στο κλείδωμα μετρά (ο Γιώργος έγραψε, παύση, νέα ζωντανή)', () => {
    const allages = { kanena: s => s.sm.svisParadosi('Β', 'palia'), pausi: s => s.m.valePausi('Β', true), zontani: s => s.sm.grapseSynedria('Β', 'alli', { ora: iso(s.tora), katastasi: 'zei' }) };
    for (const [telos, fn] of Object.entries(allages)) {
      const s = stisimo();
      assert.equal(synexeiaOriou('Β', { ...s.d, ergo: () => { fn(s); return { efikto: true }; } }), telos);
      assert.equal(s.kliseis.length, 0); assert.equal(kleidomaMnimis(s.f).kleidomeno('Β', s.tora), false);
    }
  });
  test('καμία ελεύθερη δουλειά ⇒ παύση και όχι νέο ξύπνημα· σφάλμα GitHub ⇒ ξανά σε 30′, όχι παύση', () => {
    const s = stisimo(); const d = { ...s.d, ergo: () => ({ efikto: false, logos: 'άδεια σειρά' }) };
    assert.equal(synexeiaOriou('Β', d), 'xoris-douleia');
    assert.equal(s.m.pausi('Β'), true); assert.equal(s.kliseis.length, 0); assert.equal(s.p().katastasi, 'stasi');
    assert.equal(synexeiaOriou('Β', d), 'kanena');
    const g = stisimo();
    assert.equal(synexeiaOriou('Β', { ...g.d, ergo: () => ({ sfalma: 'δίκτυο' }) }), 'github');
    assert.equal(g.m.pausi('Β'), false); assert.equal(g.p().katastasi, 'ekkremei'); assert.equal(g.kliseis.length, 0);
  });
  test('εκκίνηση χωρίς καμία κλήση: δεν μετρά, και μετά από megistes_dokimes στάση', () => {
    const s = stisimo(); const trexe = () => ({ status: 1 });
    let tora = s.tora, telos;
    for (let i = 0; i < oria.megistes_dokimes; i++, tora += 31 * LEPTO) {
      assert.equal(synexeiaOriou('Β', { ...s.d, trexe, tora }), 'trexe', `δοκιμή ${i + 1}`);
      assert.equal(s.sm.simera('Β', tora), 0);
    }
    telos = synexeiaOriou('Β', { ...s.d, trexe, tora });
    assert.equal(telos, 'stasi'); assert.match(s.p().logos, /δοκιμές/);
  });
  test('χρονικό όριο ⇒ στάση· «trexei» που έμεινε χωρίς κλείδωμα ⇒ στάση, όχι νέα εκκίνηση', () => {
    const s = stisimo();
    synexeiaOriou('Β', { ...s.d, trexe: () => ({ status: null, error: Object.assign(new Error('x'), { code: 'ETIMEDOUT' }) }) });
    assert.equal(s.p().katastasi, 'stasi'); assert.match(s.p().logos, /3 ώρες/);
    const x = stisimo(); x.sm.grapseParadosi('Β', { ...x.p(), katastasi: 'trexei', nea: 'nea' });
    assert.equal(synexeiaOriou('Β', x.d), 'kanena');
    assert.equal(x.p().katastasi, 'stasi'); assert.equal(x.kliseis.length, 0);
  });
  test('φάκελος που δεν υπάρχει ⇒ στάση', () => {
    const s = stisimo(); s.sm.grapseParadosi('Β', { ...s.p(), cwd: join(s.f, 'svismenos') });
    assert.equal(synexeiaOriou('Β', s.d), 'stasi'); assert.equal(s.kliseis.length, 0);
  });
});

describe('ΡΟΗ-14 (#929): σύνδεση της αυτόματης συνομιλίας', () => {
  const PSEYTIKO = ['sk', 'ant', 'dokimi'].join('-');   // συνθετικό, δεν είναι κλειδί
  test('η νέα συνομιλία δεν παίρνει τα κλειδιά API, με οποιαδήποτε γραφή· τα άλλα μένουν', () => {
    const env = { PATH: 'p', ANTHROPIC_API_KEY: 'a', anthropic_auth_token: 'b', PAGONIS_SYNEXEIA: 'palio' };
    assert.deepEqual(perivallonSynexeias(env, 'nea'), { PATH: 'p', PAGONIS_SYNEXEIA: 'nea' });
    assert.equal(env.ANTHROPIC_API_KEY, 'a', 'το περιβάλλον του καλούντος δεν αλλάζει');
  });
  test('το synexeiaOriou περνά το καθαρό περιβάλλον στο claude', () => {
    const s = stisimo(), prin = process.env.ANTHROPIC_API_KEY;
    process.env.ANTHROPIC_API_KEY = 'dokimi';
    try { synexeiaOriou('Β', s.d); } finally { if (prin === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = prin; }
    const { env } = s.kliseis[0].opt;
    assert.ok(!Object.keys(env).some(k => /^ANTHROPIC_(API_KEY|AUTH_TOKEN)$/i.test(k)));
    assert.equal(env.PAGONIS_SYNEXEIA, 'nea');
  });
  test('αποτυχία σύνδεσης ⇒ στάση με λόγο, δεν μετρά, δεν ξαναδοκιμάζει (και όταν τα hooks έγραψαν συνομιλία)', () => {
    for (const meHooks of [false, true]) {
      const s = stisimo(), log = []; let fores = 0;
      const trexe = (...a) => { fores++; if (meHooks) s.d.trexe(...a); return { status: 1, stdout: `Invalid API key · ${PSEYTIKO}\n`, stderr: '' }; };
      const d = { ...s.d, trexe, log: x => log.push(x) };
      synexeiaOriou('Β', d);
      assert.equal(s.p().katastasi, 'stasi'); assert.match(s.p().logos, /δεν συνδέθηκε/);
      assert.equal(s.sm.simera('Β', s.tora), 0);
      assert.equal(synexeiaOriou('Β', { ...d, tora: s.tora + 31 * LEPTO }), 'kanena');
      assert.equal(fores, 1);
      assert.ok(log.some(x => /κωδικός 1.*αιτία: Invalid API key/.test(x)));
      assert.ok(!log.join().includes(PSEYTIKO));
    }
  });
  test('αιτία: επιτυχία ⇒ null· άσχετο 401 στην αρχή μεγάλης εξόδου δεν είναι σφάλμα σύνδεσης· μυστικά κόβονται', () => {
    assert.equal(apotyxiaSynexeias({ status: 0, stdout: 'Invalid API key' }), null);
    assert.equal(apotyxiaSynexeias({ status: 1, stdout: `API Error: 401 ${'λόγια '.repeat(200)}` }).syndesi, false);
    assert.equal(apotyxiaSynexeias({ status: 1, stderr: 'Please run /login' }).syndesi, true);
    assert.deepEqual(apotyxiaSynexeias({ status: null, error: { code: 'ENOENT' } }), { syndesi: false, aitia: '' });
    const { aitia } = apotyxiaSynexeias({ status: 1, stderr: `πρώτη\nσφάλμα token=mikro1 Bearer abc123 ${'x1'.repeat(20)} ${'λ '.repeat(200)}` });
    assert.ok(!/mikro1|abc123|x1x1/.test(aitia)); assert.ok(aitia.length <= 160);
  });
  test('όνομα συνομιλίας: αριθμός από τον κλάδο του φακέλου ή του worktree· χωρίς φάκελο μόνο η συνομιλία', () => {
    const f = tmp(), wt = tmp(); mkdirSync(join(f, '.git', 'worktrees', 'w'), { recursive: true });
    writeFileSync(join(f, '.git', 'HEAD'), 'ref: refs/heads/main\n');
    writeFileSync(join(f, '.git', 'worktrees', 'w', 'HEAD'), 'ref: refs/heads/claude/ci-epir-02-890\n');
    writeFileSync(join(wt, '.git'), `gitdir: ${join(f, '.git', 'worktrees', 'w')}\n`);
    assert.equal(onomaSynomilias({ cwd: wt, sid: 'c96df15e-2ea1' }), '#890, συνομιλία c96df15e');
    assert.equal(onomaSynomilias({ cwd: f, sid: 's' }), 'main, συνομιλία s');
    assert.equal(onomaSynomilias({ cwd: undefined, sid: 's' }), 'συνομιλία s');
  });
  test('Telegram: δύο συνομιλίες της ίδιας λωρίδας ξεχωρίζουν στα ⛔', () => {
    const f = tmp(), m = mnimiLoridon(f), sm = mnimiSynedrion(f);
    for (const sid of ['aaaaaaaa-1', 'bbbbbbbb-2']) sm.grapseParadosi('Β', { ...neaParadosi({ sid, cwd: f, aitia: 'symptyxi', tora: T }), katastasi: 'stasi', logos: 'x' });
    const k = minymataParadoseon(m.paradoseis(T), new Map());
    assert.equal(k.length, 2); assert.equal(new Set(k).size, 2);
    assert.ok(k.some(x => x.startsWith('⛔ Λωρίδα Β (συνομιλία aaaaaaaa)')));
    m.grapse('Β', { lorida: 'Β', ora: iso(T), session: 'aaaaaaaa-1', katastasi: 'stamatise', logos: 'σφάλμα' });
    assert.match(minymataLoridon(m.oles(), new Map(), T)[0], /^⛔ Λωρίδα Β \(συνομιλία aaaaaaaa\): σταμάτησε/);
  });
});

describe('κανόνες', () => {
  test('δικαιώματα: ποτέ παραπάνω από την παλιά', () => {
    assert.equal(tropos('bypassPermissions'), 'auto');
    for (const x of ['auto', 'acceptEdits', 'plan', 'dontAsk']) assert.equal(tropos(x), x);
    for (const x of [null, undefined, 'default', 'άγνωστο']) assert.equal(tropos(x), 'manual');
  });
  test('σημείωμα: μόνο Write / Edit στο ΣΥΓΚΕΚΡΙΜΕΝΟ αρχείο', () => {
    const d = join(tmp(), 'ΣΗΜΕΙΩΜΑ.md');
    assert.equal(einaiSimeioma({ ergaleio: 'Write', eisodos: { file_path: d } }, d), true);
    assert.equal(einaiSimeioma({ ergaleio: 'Write', eisodos: { file_path: `${d}.bak` } }, d), false);
    assert.equal(einaiSimeioma({ ergaleio: 'Write', eisodos: { file_path: join(d, '..', '..', 'x', 'ΣΗΜΕΙΩΜΑ.md') } }, d), false);
    assert.equal(einaiSimeioma({ ergaleio: 'Bash', eisodos: { file_path: d } }, d), false);
    assert.equal(einaiSimeioma({ ergaleio: 'Write', eisodos: { file_path: 'ΣΗΜΕΙΩΜΑ.md' } }, d), false);
    assert.equal(einaiSimeioma({ ergaleio: 'Write', eisodos: { file_path: d } }, null), false);
  });
  test('κλείδωμα: δεύτερος δεν μπαίνει, και κανείς δεν ξεκλειδώνει το κλείδωμα άλλου', () => {
    const k = kleidomaMnimis(tmp());
    assert.equal(k.kleidose('Β', T, 'a'), true);
    assert.equal(k.kleidose('Β', T + 1000, 'b'), false);
    k.xekleidose('Β', 'b'); assert.equal(k.energo('Β', T).nea, 'a');
    assert.equal(k.kleidose('Β', T + 4 * 60 * LEPTO, 'b'), true, 'το ληγμένο δεν κρατά');
  });
  test('φρέσκο σημείωμα: hash που λείπει ⇒ όχι', () => {
    assert.equal(freskoSimeioma({ simeioma: { ora: iso(T), hash: null } }, iso(T), null, oria), false);
    assert.equal(freskoSimeioma(null, iso(T), 'a', oria), false);
  });
  test('ειδοποίηση εργασίας ή άλλης συνεδρίας δεν είναι μήνυμα ανθρώπου', () => {
    assert.equal(einaiAnthropos('συνέχισε'), true);
    for (const x of ['', null, '<task-notification>τέλος', 'Another Claude session sent a message']) assert.equal(einaiAnthropos(x), false);
  });
  test('ο συντονιστής δεν εμποδίζει άλλο φάκελο· κλειστή ή παλιά συνομιλία δεν εμποδίζει', () => {
    const e = s => empodio({ L: 'Β', paradosi: { cwd: 'C:\\a' }, synedries: l => (l === 'B' ? [{ sid: 'x', cwd: 'C:\\b', ora: iso(T), katastasi: 'zei', ...s }] : []), tora: T, oria });
    assert.equal(e({}), 'x'); assert.equal(e({ syntonistis: true }), null); assert.equal(e({ syntonistis: true, cwd: 'C:\\a' }), 'x');
    assert.equal(e({ katastasi: 'stamatise' }), null); assert.equal(e({ ora: iso(T - (oria.zontani_lepta + 1) * LEPTO) }), null);
  });
  test('άρνηση: κλειστή συνομιλία, παράδοση που τρέχει, δεύτερη συνομιλία, παύση της αυτόματης', () => {
    const b = { sid: 's', syntonistis: false, paradosi: null, kleidi: null, auto: false, pausi: false, simeioma: false };
    assert.equal(arnisiSynexeias(b), null);
    const pa = neaParadosi({ sid: 's', cwd: 'x', aitia: 'symptyxi', tora: T });
    assert.match(arnisiSynexeias({ ...b, paradosi: pa }), /έκλεισε/);
    assert.equal(arnisiSynexeias({ ...b, paradosi: pa, simeioma: true }), null);
    assert.match(arnisiSynexeias({ ...b, paradosi: { ...pa, katastasi: 'trexei', nea: 'n' }, simeioma: true }), /νέα καθαρή/);
    const kleidi = { nea: 'n', ora: iso(T) };
    assert.match(arnisiSynexeias({ ...b, kleidi }), /Ποτέ δύο μαζί/);
    assert.equal(arnisiSynexeias({ ...b, kleidi, syntonistis: true }), null);
    assert.equal(arnisiSynexeias({ ...b, kleidi, auto: true }), null);
    assert.match(arnisiSynexeias({ ...b, auto: true, pausi: true }), /παύση/);
  });
  test('μισοτελειωμένη δουλειά: αλλαγές ή commit χωρίς push', () => {
    const f = tmp(), g = (...a) => execFileSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@x.invalid', ...a], { cwd: f, stdio: 'pipe' });
    g('init', '-q'); assert.equal(misoteleiomeni(f), false);
    writeFileSync(join(f, 'a.txt'), '1'); assert.equal(misoteleiomeni(f), true);
    g('add', 'a.txt'); g('commit', '-q', '-m', 'x', '--no-gpg-sign'); assert.equal(misoteleiomeni(f), true);
    g('update-ref', 'refs/remotes/origin/main', 'HEAD'); assert.equal(misoteleiomeni(f), false);
  });
  test('Telegram: ένα μήνυμα ανά αλλαγή, με τον λόγο της στάσης', () => {
    const p = { ...neaParadosi({ sid: 's', cwd: 'x', aitia: 'symptyxi', tora: T }) }, eid = new Map();
    assert.match(minymataParadoseon([{ L: 'Β', p }], eid)[0], /πολλές συμπτύξεις/);
    assert.deepEqual(minymataParadoseon([{ L: 'Β', p }], eid), []);
    assert.match(minymataParadoseon([{ L: 'Β', p: { ...p, katastasi: 'trexei', nea: 'n-1', allagi: '1' } }], eid)[0], /claude --resume n-1/);
    assert.match(minymataParadoseon([{ L: 'Β', p: { ...p, katastasi: 'stasi', logos: 'έφτασε το όριο', allagi: '2' } }], eid)[0], /έφτασε το όριο/);
  });
});

describe('hooks από άκρη σε άκρη (αληθινές διεργασίες, προσωρινός φάκελος)', () => {
  const fakelosErgou = () => {
    const local = tmp(), cl = join(local, 'claude'), note = join(cl, 'ΑΠΟ_VSCODE', 'ΣΥΝΕΧΕΙΑ_ΛΩΡΙΔΑ_Β.md'), cwd = join(local, 'ergo');
    mkdirSync(dirname(note), { recursive: true }); mkdirSync(join(cl, 'ergo-1')); mkdirSync(cwd);
    const config = join(local, 'config.json');
    writeFileSync(config, JSON.stringify({ selida: 'x', erga: { x: { fakelos: join(cl, 'ergo-1') } } }));
    const env = { ...process.env, LOCALAPPDATA: local, XDG_STATE_HOME: local, PAGONIS_CONFIG: config, CLAUDE_PROJECT_DIR: cwd };
    for (const k of ['PAGONIS_SYNEXEIA', 'PAGONIS_FROUROS_FAKELOS', 'CLAUDE_CODE_SESSION_ID']) delete env[k];
    const hook = (script, entoli, e = {}, epipleon = {}) => {
      const r = spawnSync(process.execPath, [join(RIZA, 'scripts', script), entoli, 'Β'], { cwd, env: { ...env, ...epipleon }, encoding: 'utf8', input: JSON.stringify({ session_id: 's-1', cwd, permission_mode: 'auto', ...e }) });
      assert.equal(r.status, 0, r.stderr); return r.stdout;
    };
    const f = (e, x) => { const o = hook('frouros_loridon.mjs', e, x); return o.trim() ? JSON.parse(o).hookSpecificOutput : null; };
    const grafi = { tool_name: 'Write', tool_input: { file_path: note, content: 'x' }, tool_response: {} };
    const grapse = () => { writeFileSync(note, 'επόμενο βήμα'); f('meta', grafi); };
    return { sm: mnimiSynedrion(join(local, 'Pagonis', 'lorides')), m: mnimiLoridon(join(local, 'Pagonis', 'lorides')), hook, f, grafi, grapse, cwd, local };
  };
  const symptyxeis = f => { for (let i = 0; i < ORIA.symptyxi.stop; i++) f('symptyxi', { source: 'compact' }); };

  test('πολλές συμπτύξεις ⇒ μόνο το σημείωμα επιτρέπεται, μετά σταματά και μένει έτοιμη παράδοση', () => {
    const { sm, m, f, hook, grafi, grapse } = fakelosErgou();
    symptyxeis(f);
    assert.equal(sm.paradosi('Β', 's-1').katastasi, 'ekkremei');
    assert.equal(f('prin', { tool_name: 'Bash', tool_input: { command: 'ls' } }).permissionDecision, 'deny');
    assert.equal(f('prin', { tool_name: 'Write', tool_input: { file_path: join(tmpdir(), 'allo.md') } }).permissionDecision, 'deny');
    assert.equal(f('prin', grafi), null);
    grapse();
    assert.equal(hook('lorides.mjs', 'stop').trim(), '', 'το Stop δεν μπλοκάρει');
    assert.equal(sm.paradosi('Β', 's-1').katastasi, 'ekkremei');
    assert.equal(sm.synedria('Β', 's-1').katastasi, 'stamatise');
    assert.equal(m.diavase('Β').katastasi, 'paradosi');
    assert.equal(f('prin', { session_id: 's-2', tool_name: 'Bash', tool_input: { command: 'ls' } }), null, 'άλλη συνομιλία δεν επηρεάζεται');
  });
  test('χωρίς σημείωμα το Stop τη βάζει σε στάση· μήνυμα του Γιώργου την ξανανοίγει', () => {
    const { sm, f, hook } = fakelosErgou();
    symptyxeis(f); hook('lorides.mjs', 'stop');
    assert.equal(sm.paradosi('Β', 's-1').katastasi, 'stasi');
    f('xekina', { prompt: '<task-notification>τέλος' });
    assert.equal(sm.paradosi('Β', 's-1').katastasi, 'stasi');
    f('xekina', { prompt: 'συνέχισε' });
    assert.equal(sm.paradosi('Β', 's-1'), null);
    assert.equal(f('prin', { tool_name: 'Bash', tool_input: { command: 'ls' } }), null);
  });
  test('όριο χρήσης: με φρέσκο σημείωμα παράδοση, χωρίς στάση', () => {
    const e = { error: 'rate_limit', last_assistant_message: "You've hit your limit" };
    const a = fakelosErgou(); a.grapse(); a.hook('lorides.mjs', 'sfalma', e);
    assert.equal(a.sm.paradosi('Β', 's-1').katastasi, 'ekkremei'); assert.equal(a.sm.paradosi('Β', 's-1').aitia, 'orio');
    assert.equal(a.m.diavase('Β').katastasi, 'orio');
    const b = fakelosErgou(); b.hook('lorides.mjs', 'sfalma', e);
    assert.equal(b.sm.paradosi('Β', 's-1').katastasi, 'stasi'); assert.equal(b.m.diavase('Β').katastasi, 'paradosi');
  });
  test('εφαρμογή Claude: τα hooks τρέχουν στον κύριο φάκελο (main) και το worktree έρχεται μόνο στο cwd ⇒ λωρίδα, όχι συντονιστής', () => {
    const e = { error: 'rate_limit', last_assistant_message: "You've hit your limit" };
    const { sm, f, hook, grapse, cwd } = fakelosErgou();
    mkdirSync(join(cwd, '.git')); writeFileSync(join(cwd, '.git', 'HEAD'), 'ref: refs/heads/main\n');
    const wt = join(cwd, '.claude', 'worktrees', 'w'); mkdirSync(join(wt, 'scripts'), { recursive: true }); writeFileSync(join(wt, '.git'), 'gitdir: x');
    const ls = { tool_name: 'Bash', tool_input: { command: 'ls' }, tool_response: {} };
    f('meta', { ...ls, cwd: join(wt, 'scripts') });
    assert.equal(sm.synedria('Β', 's-1').cwd, wt, 'η ρίζα του worktree, όχι ο υποφάκελος ή ο κύριος');
    assert.equal(sm.synedria('Β', 's-1').syntonistis, false);
    f('meta', { ...ls, cwd });
    assert.equal(sm.synedria('Β', 's-1').cwd, wt, 'ένα cd δεν αλλάζει τον φάκελο της συνομιλίας');
    grapse(); hook('lorides.mjs', 'sfalma', e);
    assert.equal(sm.paradosi('Β', 's-1').katastasi, 'ekkremei'); assert.equal(sm.paradosi('Β', 's-1').cwd, wt);
    // το όριο ήρθε πριν από κάθε κλήση: ο φάκελος βγαίνει από το ίδιο το σφάλμα
    hook('lorides.mjs', 'sfalma', { ...e, session_id: 's-3', cwd: wt });
    assert.equal(sm.paradosi('Β', 's-3').cwd, wt);
    // ο συντονιστής μένει συντονιστής και όταν μπει σε worktree
    f('meta', { ...ls, session_id: 's-4' }); f('meta', { ...ls, session_id: 's-4', cwd: wt });
    assert.equal(sm.synedria('Β', 's-4').syntonistis, true);
    hook('lorides.mjs', 'sfalma', { ...e, session_id: 's-4', cwd: wt });
    assert.equal(sm.paradosi('Β', 's-4'), null);
  });
  /** Κύριος φάκελος στο main με δύο worktree, και ξένο repository με δικό του· αληθινό git. */
  const meWorktree = () => {
    const x = fakelosErgou(), wt = join(x.cwd, '.claude', 'worktrees', 'w'), wt2 = join(x.local, 'w2'), xeno = join(x.local, 'xeno'), xenoWt = join(x.cwd, '.claude', 'worktrees', 'x');
    const g = (d, ...a) => execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { stdio: 'pipe', windowsHide: true });
    mkdirSync(xeno);
    for (const d of [x.cwd, xeno]) { g(d, 'init', '-q', '-b', 'main'); g(d, 'commit', '-q', '--allow-empty', '-m', 'x', '--no-gpg-sign'); }
    g(x.cwd, 'worktree', 'add', '-q', '-b', 'claude/a', wt); g(x.cwd, 'worktree', 'add', '-q', '-b', 'claude/b', wt2); g(xeno, 'worktree', 'add', '-q', '-b', 'claude/x', xenoWt);
    const w = (file_path, tool_name = 'Write') => ({ tool_name, tool_input: { file_path }, tool_response: {} });
    const rolos = () => { const s = x.sm.synedria('Β', 's-1'); return [s.cwd, s.syntonistis]; };
    x.f('meta', { tool_name: 'Bash', tool_input: { command: 'ls' }, tool_response: {} });
    assert.deepEqual(rolos(), [x.cwd, true], 'ξεκινά ως συντονιστής');
    return { ...x, g, wt, wt2, xenoWt, w, rolos };
  };
  test('συντονιστής που γράφει σε worktree γίνεται λωρίδα εκεί· ο φάκελος ακολουθεί, χωρίς επιστροφή', () => {
    const { f, g, cwd, wt, wt2, w, rolos, sm, hook, grapse } = meWorktree();
    f('meta', w(join(wt, 'neos', 'fakelos', 'a.mjs')));
    assert.deepEqual(rolos(), [wt, false], 'νέο αρχείο σε φάκελο που δεν υπάρχει ακόμη');
    f('meta', w(join(cwd, 'a.md')));
    assert.deepEqual(rolos(), [wt, false], 'γραφή στον κύριο φάκελο: μένει λωρίδα');
    g(cwd, 'worktree', 'remove', '--force', wt);
    f('meta', w(join(cwd, 'a.md')));
    assert.deepEqual(rolos(), [wt, false], 'το worktree σβήστηκε: μένει λωρίδα');
    f('meta', w(join(wt2, 'b.mjs'), 'Edit'));
    assert.deepEqual(rolos(), [wt2, false], 'ακολουθεί το επόμενο worktree');
    grapse(); hook('lorides.mjs', 'sfalma', { error: 'rate_limit', last_assistant_message: "You've hit your limit" });
    assert.equal(sm.paradosi('Β', 's-1').katastasi, 'ekkremei'); assert.equal(sm.paradosi('Β', 's-1').cwd, wt2);
  });
  test('ο συντονιστής μένει συντονιστής: cd, ανάγνωση, γραφή αλλού, ξένο repository, βοηθός, αποτυχία, σκέτο prin', () => {
    const { f, cwd, local, wt, xenoWt, w, rolos } = meWorktree();
    const a = join(wt, 'a.mjs');
    const kliseis = {
      cd: { tool_name: 'Bash', tool_input: { command: `cd ${wt}` }, tool_response: {}, cwd: wt }, anagnosi: w(a, 'Read'),
      simeioseis: w(join(local, 'x.md')), kyrios: w(join(cwd, 'x.md')), xeno: w(join(xenoWt, 'x.mjs')), sxetiki: w('a.mjs'),
      voithos: { ...w(a), agent_id: 'ag-1' }, apotyxia: { ...w(a), tool_response: { is_error: true } },
    };
    for (const [onoma, k] of Object.entries(kliseis)) { f('meta', k); assert.deepEqual(rolos(), [cwd, true], onoma); }
    assert.equal(f('prin', w(a)), null);
    assert.deepEqual(rolos(), [cwd, true], 'η γραφή δεν έχει γίνει ακόμη');
  });
  test('ποτέ δύο μαζί: με αυτόματη συνομιλία στη λωρίδα η πρώτη γραφή σε worktree απορρίπτεται και ο ρόλος μένει', () => {
    const { f, local, cwd, wt, w, rolos } = meWorktree();
    kleidomaMnimis(join(local, 'Pagonis', 'lorides')).kleidose('Β', Date.now(), 'auto-1');
    assert.match(f('prin', w(join(wt, 'a.mjs'))).permissionDecisionReason, /Ποτέ δύο μαζί/);
    assert.equal(f('prin', w(join(cwd, 'a.md'))), null, 'ο συντονιστής γράφει στον κύριο φάκελο');
    assert.equal(f('prin', { ...w(join(wt, 'a.mjs')), agent_id: 'ag-1' }), null, 'ο βοηθός κρίνεται με τον ρόλο της συνομιλίας');
    assert.deepEqual(rolos(), [cwd, true]);
  });
  test('το Stop κρίνει από τον φάκελο της συνομιλίας, όχι από το cwd της κλήσης', () => {
    const { f, wt, w, cwd, sm } = meWorktree();
    const stop = cwdKlisis => { const { klados, syntonistis } = synedria('Β', fakelosStop(sm.synedria('Β', 's-1'), cwdKlisis)); return [klados, syntonistis]; };
    assert.deepEqual(stop(wt), ['main', true], 'συντονιστής με cd σε worktree');
    f('meta', w(join(wt, 'a.mjs')));
    assert.deepEqual(stop(cwd), ['claude/a', false], 'λωρίδα, ενώ η εφαρμογή δίνει τον κύριο φάκελο');
    assert.equal(fakelosStop(null, wt), wt, 'χωρίς εγγραφή: το cwd της κλήσης');
  });
  const kaleseMeta = (f, session_id, command, tool_response = {}) => f('meta', { session_id, tool_name: 'Bash', tool_input: { command }, tool_response });
  const prin = (f, session_id, command) => f('prin', { session_id, tool_name: 'Bash', tool_input: { command } });
  test('δύο συνομιλίες στην ίδια λωρίδα δεν αθροίζονται: συμπτύξεις, ίδιες κλήσεις, ίδιες αποτυχίες, σφάλματα API', () => {
    const { sm, f } = fakelosErgou();
    for (let i = 0; i < ORIA.symptyxi.stop - 1; i++) for (const session_id of ['s-1', 's-2']) f('symptyxi', { session_id });
    for (let i = 0; i < ORIA.idiaKlisi.stop - 2; i++) for (const s of ['s-1', 's-2']) kaleseMeta(f, s, 'ls');
    for (let i = 0; i < ORIA.idiaApotyxia.stop - 1; i++) for (const s of ['s-1', 's-2']) kaleseMeta(f, s, 'false', { is_error: true });
    for (let i = 0; i < ORIA.sfalmaApi.stop - 1; i++) for (const session_id of ['s-1', 's-2']) f('sfalma', { session_id });
    for (const s of ['s-1', 's-2']) {
      assert.equal(sm.paradosi('Β', s), null, s);
      assert.equal(prin(f, s, 'ls'), null, s); assert.equal(prin(f, s, 'false'), null, s);
    }
  });
  test('βρόχος στη μία συνομιλία πιάνεται και όταν η άλλη δουλεύει ανάμεσα', () => {
    const { f } = fakelosErgou();
    for (let i = 0; i < ORIA.idiaKlisi.stop - 1; i++) { kaleseMeta(f, 's-1', 'ls'); kaleseMeta(f, 's-2', `echo ${i}`); }
    assert.match(prin(f, 's-1', 'ls').permissionDecisionReason, /ίδια κλήση/);
    assert.equal(prin(f, 's-2', 'ls'), null);
    for (let i = 0; i < ORIA.idiaApotyxia.stop; i++) { kaleseMeta(f, 's-1', 'false', { is_error: true }); kaleseMeta(f, 's-2', 'false'); }
    assert.match(prin(f, 's-1', 'false').permissionDecisionReason, /απέτυχε/, 'η επιτυχία της άλλης δεν μηδενίζει τη μέτρηση');
    assert.equal(prin(f, 's-2', 'false'), null);
  });
  test('στοπ από σφάλματα API: μόνο η συνομιλία που τα είχε, και μόνο το δικό της μήνυμα το λύνει', () => {
    const { f, hook, m } = fakelosErgou();
    for (let i = 0; i < ORIA.sfalmaApi.stop; i++) f('sfalma', {});
    assert.match(prin(f, 's-1', 'ls').permissionDecisionReason, /frouros-sfalmaApi/);
    assert.equal(prin(f, 's-2', 'ls'), null);
    f('xekina', { session_id: 's-2', prompt: 'συνέχισε' });
    assert.match(prin(f, 's-1', 'ls').permissionDecisionReason, /frouros-sfalmaApi/);
    hook('lorides.mjs', 'stop');
    assert.match(m.diavase('Β').logos, /φρουρός: frouros-sfalmaApi/, 'το Stop την αφήνει να σταματήσει');
    f('xekina', { prompt: 'συνέχισε' });
    assert.equal(prin(f, 's-1', 'ls'), null);
  });
  test('χωρίς session_id: μία κοινή κατάσταση ανά λωρίδα, όπως πριν', () => {
    const { f } = fakelosErgou();
    for (let i = 0; i < ORIA.idiaKlisi.stop - 1; i++) kaleseMeta(f, undefined, 'ls');
    assert.match(prin(f, undefined, 'ls').permissionDecisionReason, /ίδια κλήση/);
    assert.equal(prin(f, 's-1', 'ls'), null, 'η κοινή δεν κλειδώνει συνομιλία με ταυτότητα');
  });
  test('η συνέχεια ρωτά τον φρουρό για τη συνομιλία που έκλεισε, όχι για όλη τη λωρίδα', () => {
    const { f, local } = fakelosErgou();
    for (let i = 0; i < ORIA.sfalmaApi.stop; i++) f('sfalma', { session_id: 's-2' });
    const palio = process.env.PAGONIS_FROUROS_FAKELOS;
    process.env.PAGONIS_FROUROS_FAKELOS = join(local, 'Pagonis', 'frouros');
    try {
      assert.equal(katastasiFrourou('B', 's-1').stop, null);
      for (const [sid, anamenetai] of [['s-1', 'trexe'], ['s-2', 'stasi']]) {
        const s = stisimo({ sid }); delete s.d.frouros;
        assert.equal(synexeiaOriou('Β', s.d), anamenetai, sid);
      }
    } finally { if (palio === undefined) delete process.env.PAGONIS_FROUROS_FAKELOS; else process.env.PAGONIS_FROUROS_FAKELOS = palio; }
  });
  test('παλιές καταστάσεις συνομιλιών σβήνονται μετά από 7 ημέρες', () => {
    const { f, local } = fakelosErgou();
    for (const s of ['s-1', 's-2']) kaleseMeta(f, s, 'ls');
    const a = s => join(local, 'Pagonis', 'frouros', 'B', `${s}.json`);
    const palia = new Date(Date.now() - 8 * 86_400_000); utimesSync(a('s-2'), palia, palia);
    f('xekina', { prompt: 'συνέχισε' });
    assert.deepEqual([existsSync(a('s-1')), existsSync(a('s-2'))], [true, false]);
  });
  test('η εντολή εκκίνησης της αυτόματης συνομιλίας δεν σβήνει την παύση του Γιώργου', () => {
    const { m, hook } = fakelosErgou();
    m.valePausi('Β', true);
    hook('lorides.mjs', 'xekina', { prompt: 'Συνεχίζεις τη δουλειά' }, { PAGONIS_SYNEXEIA: 'nea' });
    assert.equal(m.pausi('Β'), true);
    hook('lorides.mjs', 'xekina', { prompt: 'συνέχισε' });
    assert.equal(m.pausi('Β'), false);
  });
});
