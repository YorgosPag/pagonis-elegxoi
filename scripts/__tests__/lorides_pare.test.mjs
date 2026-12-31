// ΟΥΡΑ-05: «lorides.mjs pare» — ανάληψη εισιτηρίου που δεν γίνεται διπλή. Ψεύτικο gh με κοινά σχόλια για όλες τις συνεδρίες
// (καμία κλήση δικτύου). Κλάδοι, αριθμοί και ώρες είναι συνθετικά.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ORIO_PALIAS_ANALIPSIS_MS, REPO_LORIDAS, energesAnalipseis, ghLoridas, katataxiDoulion, loridaApoRemote, pare } from '../lorides.mjs';

const TORA = Date.parse('2026-01-10T12:00:00Z');
const A = 'claude/ergasia-a-10', B = 'claude/ergasia-b-10';
const ora = proMs => new Date(TORA - proMs).toISOString();
const piraSxolio = (klados, id, proMs = 0) => ({ id, body: `Πήρα το #10, κλάδος \`${klados}\`.`, author_association: 'OWNER', created_at: ora(proMs) });

/** Ένα GitHub για όλους: δύο εγκεκριμένα εισιτήρια (10, 20), τα σχόλια του 10. Το ρολόι μένει ακίνητο ⇒ κάθε νέα ανάληψη ισοπαλεί στην ώρα. */
function kosmos({ L = 'Β', sxolia = [], sxolia20 = [], pr = [], issue = {}, alla = {} } = {}) {
  const k = { sxolia: [...sxolia], prinGrapsei: null, apotyxia: null, anapoda: false, sxesi: 'OWNER', egrapsan: 0 };
  const labels = [{ name: L === 'Α' ? 'lorida-a' : 'lorida-b' }, { name: 'egkekrimeni-doulia' }];
  const issues = [10, 20].map(n => ({ number: n, title: `Εισιτήριο ${n}`, html_url: `u${n}`, state: 'open', assignees: [], labels, ...(n === 10 ? issue : {}) }));
  k.paths = [];
  k.egrafes = [];
  const trexe = (cmd, args) => {
    const p = args.at(-1);
    k.paths.push(p);
    const ok = x => ({ status: 0, stdout: JSON.stringify(x) });
    if (args.includes('POST')) {
      k.egrafes.push(p);
      const prin = k.prinGrapsei; k.prinGrapsei = null; prin?.();
      const c = { id: 100 + ++k.egrapsan, body: args.find(a => a.startsWith('body=')).slice(5), author_association: k.sxesi, created_at: ora(0) };
      k.sxolia.push(c);
      return ok(c);
    }
    if (k.apotyxia?.(p, k)) return { status: 1, stdout: '', stderr: 'HTTP 502' };
    // alla: { 'owner/repo': { issues: { n: { state, sxolia } }, pr } } — εισιτήρια χωρίς ετικέτες ή στο άλλο repository
    const [, r, ypol] = /^repos\/([^/]+\/[^/]+)\/(.*)$/.exec(p);
    const [, arithmos, sx] = /^issues\/(\d+)(\/comments)?/.exec(ypol) || [];
    const allo = alla[r]?.issues?.[arithmos];
    if (allo) return ok(sx ? allo.sxolia : { number: Number(arithmos), state: 'open', labels: [], ...allo });
    if (ypol.startsWith('issues/comments?')) {
      return ok(Object.entries(alla[r]?.issues || {}).flatMap(([n, i]) => i.sxolia.map(c => ({ ...c, issue_url: `https://api/repos/${r}/issues/${n}` }))));
    }
    if (r !== REPO_LORIDAS[L]) return ok(ypol.startsWith('pulls?') ? alla[r]?.pr || [] : []);
    if (/\/issues\/10\/comments/.test(p)) return ok(k.anapoda ? [...k.sxolia].reverse() : k.sxolia);
    if (/\/issues\/20\/comments/.test(p)) return ok(sxolia20);
    if (/\/issues\/10$/.test(p)) return ok(issues[0]);
    if (/\/issues\?/.test(p)) return ok(issues);
    if (/\/pulls\?/.test(p)) return ok(pr);
    return ok([]);
  };
  k.pare = klados => {
    const out = [], err = [];
    const kod = pare(L, 10, { klados, gh: ghLoridas(L, trexe), tora: () => TORA, log: x => out.push(x), sfalma: x => err.push(x) });
    return { kod, out, err: err.join('\n') };
  };
  return k;
}
const keimena = k => k.sxolia.map(c => c.body);

describe('pare: ένας παίρνει το εισιτήριο', () => {
  test('ελεύθερο ⇒ δικό σου, με τον κλάδο στο σχόλιο· δεύτερη φορά από τον ίδιο κλάδο ⇒ δικό σου χωρίς νέο σχόλιο', () => {
    const k = kosmos();
    assert.equal(k.pare(A).kod, 0);
    const r = k.pare(A);
    assert.equal(r.kod, 0);
    assert.match(r.out[0], /^ΔΙΚΟ ΣΟΥ #10/);
    assert.deepEqual(keimena(k), [`Πήρα το #10 (λωρίδα Β), κλάδος \`${A}\`.`]);
  });

  for (const anapoda of [false, true]) {
    test(`δύο ταυτόχρονα, ίδια ώρα ⇒ κρατά το μικρότερο id (σχόλια ${anapoda ? 'ανάποδα' : 'στη σειρά'})`, () => {
      const k = kosmos();
      k.anapoda = anapoda;
      let b;
      k.prinGrapsei = () => { b = k.pare(B); };   // ο Α έχει ήδη δει «ελεύθερο»· ο Β προλαβαίνει να γράψει πριν από αυτόν
      const a = k.pare(A);
      assert.equal(b.kod, 0);
      assert.equal(a.kod, 3);
      assert.match(a.out[0], /^ΤΟ ΕΧΕΙ ΑΛΛΟΣ #10.*claude\/ergasia-b-10/);
      assert.match(a.out[1], /^ΕΛΕΥΘΕΡΟ #20/);
      assert.match(keimena(k).at(-1), /^Αφήνω το #10, κλάδος `claude\/ergasia-a-10`/);
      assert.equal(k.pare(B).kod, 0, 'το «αφήνω» του ενός δεν ελευθερώνει τον άλλο');
      assert.equal(k.pare('claude/tritos-10').kod, 3);
      assert.equal(k.egrapsan, 3, 'ο τρίτος δεν έγραψε τίποτα');
    });
  }

  test('διαφορετική ώρα ⇒ κρατά η παλιότερη, και με μεγαλύτερο id', () => {
    const k = kosmos();
    k.prinGrapsei = () => k.sxolia.push(piraSxolio(B, 999, 5_000));
    assert.equal(k.pare(A).kod, 3);
  });

  test('ανοιχτό PR, ανάθεση, κλειστό ή χωρίς έγκριση ⇒ όχι, και κανένα σχόλιο', () => {
    for (const x of [{ pr: [{ number: 5, title: 't', body: 'Closes #10' }] }, { issue: { assignees: [{ login: 'melos' }] } },
      { issue: { state: 'closed' } }, { issue: { labels: [{ name: 'lorida-b' }] } }]) {
      const k = kosmos(x);
      assert.equal(k.pare(A).kod, 3);
      assert.equal(k.egrapsan, 0);
    }
  });

  test('παλιά ξένη ανάληψη χωρίς PR ⇒ ρώτα τον συντονιστή, όπως στο epomeno', () => {
    const k = kosmos({ sxolia: [piraSxolio(B, 1, ORIO_PALIAS_ANALIPSIS_MS + 1)] });
    const r = k.pare(A);
    assert.equal(r.kod, 3);
    assert.match(r.out[0], /παλιά ανάληψη.*ρώτα τον συντονιστή/);
    assert.equal(k.egrapsan, 0);
  });

  test('η λωρίδα Α γράφει στο δικό της repository', () => {
    const k = kosmos({ L: 'Α' });
    assert.equal(k.pare(A).kod, 0);
    assert.deepEqual(k.egrafes, [`repos/${REPO_LORIDAS['Α']}/issues/10/comments`]);
  });
});

describe('ΡΟΗ-13: ένα εισιτήριο τη φορά', () => {
  const sto20 = (body, id = 1, proMs = 0) => ({ id, body, author_association: 'OWNER', created_at: ora(proMs) });
  const pira20 = sto20(`Πήρα το #20, κλάδος \`${A}\`.`, 1, 5_000);

  test('ο ίδιος κλάδος έχει άλλη ανάληψη χωρίς PR ⇒ όχι, κανένα σχόλιο, και δεν προτείνεται άλλο εισιτήριο', () => {
    for (const proMs of [5_000, ORIO_PALIAS_ANALIPSIS_MS + 1]) {
      const k = kosmos({ sxolia20: [sto20(pira20.body, 1, proMs)] });
      const r = k.pare(A);
      assert.equal(r.kod, 3);
      assert.equal(r.out.length, 1);
      assert.match(r.out[0], /^ΟΧΙ #10 — έχεις ήδη το #20 χωρίς PR \(ΡΟΗ-13/);
      assert.equal(k.egrapsan, 0);
    }
  });

  test('με ανοιχτό PR (και πρόχειρο), που κλείνει το εισιτήριο ή είναι από τον ίδιο κλάδο ⇒ παίρνει το επόμενο (ΡΟΗ-03)', () => {
    for (const p of [{ body: 'Closes #20', head: { ref: 'claude/allos' } }, { body: 'Closes #20', draft: true }, { body: 'Μέρος', head: { ref: A } }]) {
      assert.equal(kosmos({ sxolia20: [pira20], pr: [{ number: 5, title: 't', ...p }] }).pare(A).kod, 0);
    }
  });

  test('PR άλλου κλάδου για άλλο εισιτήριο δεν ξεκλειδώνει', () => {
    assert.equal(kosmos({ sxolia20: [pira20], pr: [{ number: 5, title: 't', body: 'Closes #99', head: { ref: B } }] }).pare(A).kod, 3);
  });

  test('καταγεγραμμένος λόγος («Αφήνω το #20 …») ή ανάληψη άλλου κλάδου ⇒ παίρνει το επόμενο', () => {
    assert.equal(kosmos({ sxolia20: [pira20, sto20(`Αφήνω το #20, κλάδος \`${A}\`: λείπει απόφαση.`, 2)] }).pare(A).kod, 0);
    assert.equal(kosmos({ sxolia20: [sto20(`Πήρα το #20, κλάδος \`${B}\`.`)] }).pare(A).kod, 0);
  });

  test('το ήδη δικό του εισιτήριο το συνεχίζει, ό,τι άλλο κι αν κρατά', () => {
    assert.equal(kosmos({ sxolia: [piraSxolio(A, 1)], sxolia20: [pira20] }).pare(A).kod, 0);
  });

  test('δεν διαβάστηκαν οι άλλες αναλήψεις ⇒ 2, κανένα σχόλιο', () => {
    const k = kosmos();
    k.apotyxia = p => /\/issues\/20\/comments/.test(p);
    assert.equal(k.pare(A).kod, 2);
    assert.equal(k.egrapsan, 0);
  });
});

describe('ΡΟΗ-13: ανάληψη με το χέρι και στο άλλο repository', () => {
  const BIM = REPO_LORIDAS['Α'], ELEGXOI = REPO_LORIDAS['Β'];
  const sxolio = (body, id = 1, sxesi = 'OWNER') => ({ id, body, author_association: sxesi, created_at: ora(5_000) });
  const pira = (n, klados = A) => sxolio(`πήρα το #${n}, μόνο ένα κομμάτι. Κλάδος \`${klados}\`.`);
  const me = (repo, issue, pr) => ({ alla: { [repo]: { issues: { 30: { sxolia: [pira(30)], ...issue } }, pr } } });

  test('εισιτήριο χωρίς ετικέτες λωρίδας ή στο άλλο repository ⇒ όχι, κανένα σχόλιο, και το μήνυμα λέει ποιο', () => {
    for (const [repo, onoma] of [[ELEGXOI, '#30'], [BIM, 'pagonis-bim#30']]) {
      const k = kosmos(me(repo));
      const r = k.pare(A);
      assert.equal(r.kod, 3);
      assert.ok(r.out[0].startsWith(`ΟΧΙ #10 — έχεις ήδη το ${onoma} χωρίς PR (ΡΟΗ-13`), r.out[0]);
      assert.equal(k.egrapsan, 0);
    }
  });

  test('ίδιος αριθμός στο άλλο repository είναι άλλο εισιτήριο', () => {
    assert.equal(kosmos({ alla: { [BIM]: { issues: { 10: { sxolia: [pira(10)] } } } } }).pare(A).kod, 3);
  });

  test('μετρά και όταν το ίδιο εισιτήριο το μοιράζονται πολλοί κλάδοι', () => {
    assert.equal(kosmos(me(ELEGXOI, { sxolia: [pira(30, B), { ...pira(30), id: 2 }] })).pare(A).kod, 3);
  });

  test('κλειστό, «Αφήνω», άλλος κλάδος, όχι μέλος ή απλή αναφορά του κλάδου ⇒ παίρνει το επόμενο', () => {
    const afino = sxolio(`Αφήνω το #30, κλάδος \`${A}\`: λείπει απόφαση.`, 2);
    for (const issue of [{ state: 'closed' }, { sxolia: [pira(30), afino] }, { sxolia: [pira(30, B)] },
      { sxolia: [{ ...pira(30), author_association: 'NONE' }] }, { sxolia: [sxolio(`Ο κλάδος \`${A}\` έχει τεστ.`)] }]) {
      assert.equal(kosmos(me(ELEGXOI, issue)).pare(A).kod, 0, JSON.stringify(issue));
    }
  });

  test('ανοιχτό PR στο άλλο repository: μετρά ο ίδιος κλάδος ή η πλήρης μορφή, όχι το σκέτο #30', () => {
    const p = x => ({ alla: { [ELEGXOI]: { issues: { 30: { sxolia: [pira(30)] } } }, [BIM]: { pr: [{ number: 5, title: 't', ...x }] } } });
    assert.equal(kosmos(p({ body: 'Μέρος', head: { ref: A } })).pare(A).kod, 0);
    assert.equal(kosmos(p({ body: `Closes ${ELEGXOI}#30` })).pare(A).kod, 0);
    assert.equal(kosmos(p({ body: 'Closes #30' })).pare(A).kod, 3);
  });

  test('δεν διαβάστηκε το άλλο repository ⇒ 2, κανένα σχόλιο', () => {
    const k = kosmos();
    k.apotyxia = path => path.startsWith(`repos/${BIM}/issues/comments`);
    assert.equal(k.pare(A).kod, 2);
    assert.equal(k.egrapsan, 0);
  });
});

describe('pare: αποτυχία ⇒ δεν ξεκινά δουλειά', () => {
  test('αποτυχία πριν από την εγγραφή ⇒ 2, κανένα σχόλιο', () => {
    for (const re of [/\/issues\/10$/, /comments/, /pulls/]) {
      const k = kosmos();
      k.apotyxia = p => re.test(p);
      const r = k.pare(A);
      assert.equal(r.kod, 2);
      assert.deepEqual(r.out, []);
      assert.match(r.err, /ΜΗΝ ξεκινήσεις/);
      assert.equal(k.egrapsan, 0);
    }
  });

  test('αποτυχία στην ανάγνωση μετά την εγγραφή ⇒ 2· η επανάληψη δεν γράφει δεύτερη ανάληψη', () => {
    const k = kosmos();
    k.apotyxia = (p, x) => /comments/.test(p) && x.egrapsan > 0;
    assert.equal(k.pare(A).kod, 2);
    k.apotyxia = null;
    assert.equal(k.pare(A).kod, 0);
    assert.equal(k.egrapsan, 1);
  });

  test('το δικό του σχόλιο δεν μετρά (όχι μέλος) ⇒ 2', () => {
    const k = kosmos();
    k.sxesi = 'NONE';
    assert.equal(k.pare(A).kod, 2);
  });

  test('main ή άγνωστος κλάδος ⇒ 1, καμία κλήση', () => {
    for (const klados of ['main', null, 'allo/x']) {
      const k = kosmos();
      assert.equal(k.pare(klados).kod, 1);
      assert.equal(k.paths.length, 0);
    }
  });
});

test('αποδέσμευση: με κλάδο φεύγει μόνο αυτός, χωρίς κλάδο όλοι· το βλέπει και το epomeno', () => {
  const afino = (keimeno, id) => ({ id, body: keimeno, author_association: 'OWNER', created_at: ora(0) });
  const dyo = [piraSxolio(A, 1), piraSxolio(B, 2)];
  const kladoi = s => energesAnalipseis(s, 10).flatMap(x => x.kladoi);
  const kat = s => katataxiDoulion({ doulies: [{ n: 10, titlos: 't' }], sxolia: { 10: s }, tora: TORA })[0].katastasi;
  const enas = [...dyo, afino(`Αφήνω το #10, κλάδος \`${B}\``, 3)];
  assert.deepEqual(kladoi(enas), [A]);
  assert.equal(kat(enas), 'piasmeno');
  assert.equal(kat([...dyo, afino('Αφήνω το #10', 3)]), 'eleythero');
});

test('λωρίδα από το git remote: https, ssh, μεσολαβητής του cloud· άλλο repository ⇒ null', () => {
  const apo = url => loridaApoRemote('.', () => ({ status: 0, stdout: `${url}\n` }));
  assert.equal(apo('https://github.com/YorgosPag/pagonis-elegxoi.git'), 'Β');
  assert.equal(apo('git@github.com:YorgosPag/pagonis-bim.git'), 'Α');
  assert.equal(apo('http://proxy@127.0.0.1:4000/git/YorgosPag/pagonis-bim'), 'Α');
  assert.equal(apo('https://github.com/allos/pagonis-bim'), null);
});
