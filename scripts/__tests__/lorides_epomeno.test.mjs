// ΟΥΡΑ-03 (#666): «lorides.mjs epomeno» — το πρώτο ελεύθερο εγκεκριμένο εισιτήριο της λωρίδας.
// Μόνο μονάδες: καθαρή συνάρτηση + ψεύτικο gh (καμία κλήση δικτύου, κανένα GraphQL, καμία εγγραφή).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  ETIKETA_GIORGOU, ORIO_PALIAS_ANALIPSIS_MS, anaferei, eidosSxoliou, epomeno, ghLoridas, grammesEpomenou, katataxiDoulion,
} from '../lorides.mjs';

const REPO = 'YorgosPag/pagonis-elegxoi';
const TORA = Date.parse('2026-12-24T20:00:00Z');
const ora = proOron => new Date(TORA - proOron * 3_600_000).toISOString();
const d = (n, extra = {}) => ({ n, titlos: `Εισιτήριο ${n}`, url: `u${n}`, ...extra });
const sx = (body, proOron = 1, author_association = 'OWNER') => ({ body, author_association, created_at: ora(proOron) });
const kat = (args, n) => katataxiDoulion({ repo: REPO, tora: TORA, ...args }).find(x => x.n === n);

describe('katataxiDoulion: ελεύθερο ή πιασμένο', () => {
  test('χωρίς τίποτα ⇒ ελεύθερο· σειρά: παλιότερο πρώτο', () => {
    const k = katataxiDoulion({ doulies: [d(30), d(12)], repo: REPO, tora: TORA });
    assert.deepEqual(k.map(x => [x.n, x.katastasi]), [[12, 'eleythero'], [30, 'eleythero']]);
  });

  test('ανοιχτό PR (και πρόχειρο) με Closes ή Refs ⇒ πιασμένο', () => {
    assert.equal(kat({ doulies: [d(12)], pr: [{ n: 50, titlos: 'x', body: 'Closes #12' }] }, 12).katastasi, 'piasmeno');
    const r = kat({ doulies: [d(12)], pr: [{ n: 51, titlos: 'x', body: 'Refs #12', draft: true }] }, 12);
    assert.equal(r.katastasi, 'piasmeno');
    assert.match(r.aitia, /#51 \(πρόχειρο\)/);
    assert.equal(kat({ doulies: [d(12)], pr: [{ n: 52, titlos: 'x', body: 'Closes #123' }] }, 12).katastasi, 'eleythero');
  });

  test('ανάθεση ή ετικέτα rotise-giorgo ⇒ πιασμένο', () => {
    assert.match(kat({ doulies: [d(12, { assignees: ['YorgosPag'] })] }, 12).aitia, /ανάθεση σε YorgosPag/);
    assert.equal(kat({ doulies: [d(12, { etiketes: [{ name: ETIKETA_GIORGOU }] })] }, 12).katastasi, 'piasmeno');
  });

  test('σχόλιο ανάληψης μέλους ⇒ πιασμένο· «το πήρε η συνεδρία» επίσης', () => {
    assert.equal(kat({ doulies: [d(12)], sxolia: { 12: [sx('Πήρα το #12, ξεκινώ.')] } }, 12).aitia, 'σχόλιο ανάληψης');
    assert.equal(kat({ doulies: [d(12)], sxolia: { 12: [sx('Το πήρε η συνεδρία «λωρίδα Β».', 1, 'MEMBER')] } }, 12).katastasi, 'piasmeno');
  });

  test('«πήρα» και μετά «αφήνω» ⇒ ελεύθερο· «αφήνω» και μετά νέο «πήρα» ⇒ πιασμένο', () => {
    assert.equal(kat({ doulies: [d(12)], sxolia: { 12: [sx('αφήνω το #12', 1), sx('πήρα το #12', 3)] } }, 12).katastasi, 'eleythero');
    assert.equal(kat({ doulies: [d(12)], sxolia: { 12: [sx('πήρα το #12', 1), sx('αφήνω το #12', 3)] } }, 12).katastasi, 'piasmeno');
  });

  test('«πήρα το #12» δεν πιάνει το #123 και ανάποδα', () => {
    assert.equal(kat({ doulies: [d(123)], sxolia: { 123: [sx('πήρα το #12')] } }, 123).katastasi, 'eleythero');
    assert.equal(kat({ doulies: [d(12)], sxolia: { 12: [sx('πήρα το #123')] } }, 12).katastasi, 'eleythero');
    assert.equal(eidosSxoliou('ΠΗΡΑ ΤΟ #12', 12), 1);
    assert.equal(eidosSxoliou('αφήνω το #120', 12), 0);
  });

  test('σκέτο «το πήρα» μετρά ως ανάληψη του εισιτηρίου όπου γράφτηκε', () => {
    const pragmatiko = 'Λωρίδα Β: το πήρα (μέρος 2 και τα τεστ του μέρους 3). Κλάδος claude/rolo-par-478.';
    assert.equal(kat({ doulies: [d(478)], sxolia: { 478: [sx(pragmatiko)] } }, 478).aitia, 'σχόλιο ανάληψης');
    for (const k of ['το πήρα', 'Το πηρα.', 'ΤΟ ΠΗΡΑ', 'το πήρα το #12', 'το πήρα (#12)', 'το πήρα· μετά το #30']) assert.equal(eidosSxoliou(k, 12), 1, k);
  });

  test('«το πήρα» δεν μετρά με άρνηση, με άλλο εισιτήριο, ως παράθεση ή μέσα σε άλλη λέξη', () => {
    for (const k of ['δεν το πήρα', 'ΔΕΝ ΤΟ ΠΗΡΑ', 'δε το πήρα ακόμα', 'δεν πήρα το #12', 'δεν το πήρα το #12', 'το πήρα το #30', 'το πήρα το #123',
      'το πήρα: #30', 'το πήρα το εισιτήριο #30', 'το πήρα το bim#12', 'η φράση «το πήρα» δεν αναγνωρίζεται', 'αυτό πήρα', 'το πήραμε'])
      assert.equal(eidosSxoliou(k, 12), 0, k);
    assert.equal(eidosSxoliou('δεν το πήρα χθες, το πήρα σήμερα', 12), 1);
  });

  test('σκέτο «το πήρα» και αποδέσμευση: μετρά το τελευταίο', () => {
    assert.equal(kat({ doulies: [d(12)], sxolia: { 12: [sx('το πήρα', 3), sx('αφήνω το #12', 1)] } }, 12).katastasi, 'eleythero');
    assert.equal(kat({ doulies: [d(12)], sxolia: { 12: [sx('αφήνω το #12', 3), sx('το πήρα', 1)] } }, 12).katastasi, 'piasmeno');
    assert.equal(eidosSxoliou('το πήρα χθες, αφήνω το #12', 12), -1);
  });

  test('σχόλιο μη μέλους αγνοείται', () => {
    assert.equal(kat({ doulies: [d(12)], sxolia: { 12: [sx('πήρα το #12', 1, 'NONE')] } }, 12).katastasi, 'eleythero');
    assert.equal(kat({ doulies: [d(12)], sxolia: { 12: [sx('πήρα το #12', 3), sx('αφήνω το #12', 1, 'CONTRIBUTOR')] } }, 12).katastasi, 'piasmeno');
  });

  test('ανάληψη χωρίς PR πάνω από το όριο ⇒ «παλιά ανάληψη», ΟΧΙ ελεύθερο· το όριο είναι παράμετρος', () => {
    const ores = ORIO_PALIAS_ANALIPSIS_MS / 3_600_000 + 1;
    const r = kat({ doulies: [d(12)], sxolia: { 12: [sx('πήρα το #12', ores)] } }, 12);
    assert.equal(r.katastasi, 'piasmeno');
    assert.match(r.aitia, /παλιά ανάληψη.*ρώτα τον συντονιστή/);
    assert.equal(kat({ doulies: [d(12)], sxolia: { 12: [sx('πήρα το #12', 5)] }, orio: 2 * 3_600_000 }, 12).aitia.startsWith('παλιά'), true);
    assert.equal(kat({ doulies: [d(12)], sxolia: { 12: [sx('πήρα το #12', 5)] } }, 12).aitia, 'σχόλιο ανάληψης');
  });

  test('anaferei: λέξεις-κλειδιά, Refs, repository, όχι άλλος αριθμός', () => {
    assert.ok(anaferei('Refs #7', 7, REPO));
    assert.ok(anaferei(`fixes ${REPO}#7`, 7, REPO));
    assert.ok(!anaferei('Closes YorgosPag/pagonis-bim#7', 7, REPO));
    assert.ok(!anaferei('Closes #70', 7, REPO));
    assert.ok(!anaferei('δες το #7', 7, REPO));
  });
});

describe('grammesEpomenou', () => {
  test('ΕΛΕΥΘΕΡΟ πρώτο, μετά τα πιασμένα με αιτία', () => {
    const k = katataxiDoulion({ doulies: [d(5), d(3)], sxolia: { 3: [sx('πήρα το #3')] }, repo: REPO, tora: TORA });
    assert.deepEqual(grammesEpomenou(k), ['ΕΛΕΥΘΕΡΟ #5 Εισιτήριο 5 u5', 'ΠΙΑΣΜΕΝΟ #3 — σχόλιο ανάληψης']);
  });
  test('κανένα ελεύθερο', () => {
    assert.deepEqual(grammesEpomenou([]), ['ΚΑΝΕΝΑ ΕΛΕΥΘΕΡΟ']);
  });
});

/** Ψεύτικο gh: απαντά με βάση τη διαδρομή του REST· κρατά τις κλήσεις και τα ορίσματα. */
function pseytikoGh(apantiseis, { apotyxia = null } = {}) {
  const kliseis = [];
  const trexe = (cmd, args) => {
    kliseis.push(args);
    const p = args.at(-1);
    if (apotyxia && apotyxia.test(p)) return { status: 1, stdout: '', stderr: 'HTTP 502' };
    for (const [re, out] of apantiseis) if (re.test(p)) return { status: 0, stdout: JSON.stringify(typeof out === 'function' ? out(p) : out) };
    return { status: 0, stdout: '[]' };
  };
  return { trexe, kliseis };
}

const ISSUES = [
  { number: 20, title: 'Νεότερο', html_url: 'u20', assignees: [], labels: [] },
  { number: 10, title: 'Παλιότερο', html_url: 'u10', assignees: [], labels: [] },
  { number: 11, title: 'Με PR', html_url: 'u11', assignees: [], labels: [] },
  { number: 99, title: 'PR, όχι εισιτήριο', pull_request: {} },
];

describe('εντολή epomeno με ψεύτικο gh', () => {
  test('μόνο REST GET, σχόλια μόνο για υποψήφια, σωστή έξοδος', () => {
    const { trexe, kliseis } = pseytikoGh([
      [/\/issues\?state=open/, ISSUES],
      [/\/pulls\?state=open/, [{ number: 60, title: 't', body: 'Refs #11', draft: true }]],
      [/\/issues\/10\/comments/, [{ body: 'πήρα το #10', author_association: 'OWNER', created_at: ora(1) }]],
    ]);
    const out = [];
    const k = epomeno('Β', { gh: ghLoridas('Β', trexe), tora: TORA, log: x => out.push(x), sfalma: x => out.push(`ERR ${x}`) });
    assert.equal(k, 0);
    assert.deepEqual(out, ['ΕΛΕΥΘΕΡΟ #20 Νεότερο u20', 'ΠΙΑΣΜΕΝΟ #10 — σχόλιο ανάληψης', 'ΠΙΑΣΜΕΝΟ #11 — ανοιχτό PR #60 (πρόχειρο)']);
    const paths = kliseis.map(a => a.at(-1));
    assert.ok(kliseis.every(a => a[0] === 'api' && !a.includes('graphql') && !a.includes('-X') && !a.includes('--method')), 'μόνο REST GET');
    assert.ok(!paths.some(p => /\/issues\/11\/comments/.test(p)), 'όχι σχόλια για εισιτήριο με PR');
    assert.ok(paths.some(p => /\/issues\/10\/comments\?per_page=100&page=1/.test(p)));
  });

  test('σελιδοποίηση: πλήρης σελίδα ⇒ ζητά την επόμενη', () => {
    const polla = Array.from({ length: 100 }, (_, i) => ({ body: 'σχόλιο', author_association: 'OWNER', created_at: ora(10) }));
    const { trexe, kliseis } = pseytikoGh([
      [/\/issues\?state=open/, [ISSUES[1]]],
      [/\/issues\/10\/comments.*page=1$/, polla],
      [/\/issues\/10\/comments.*page=2$/, [{ body: 'πήρα το #10', author_association: 'OWNER', created_at: ora(1) }]],
    ]);
    const out = [];
    epomeno('Β', { gh: ghLoridas('Β', trexe), tora: TORA, log: x => out.push(x) });
    assert.deepEqual(out, ['ΚΑΝΕΝΑ ΕΛΕΥΘΕΡΟ', 'ΠΙΑΣΜΕΝΟ #10 — σχόλιο ανάληψης']);
    assert.ok(kliseis.some(a => /page=2$/.test(a.at(-1))));
  });

  test('σφάλμα gh ⇒ καθαρό μήνυμα, μη μηδενικός κωδικός, ΠΟΤΕ «ΚΑΝΕΝΑ ΕΛΕΥΘΕΡΟ»', () => {
    for (const apotyxia of [/\/issues\?state=open/, /\/pulls/, /\/comments/]) {
      const { trexe } = pseytikoGh([[/\/issues\?state=open/, ISSUES]], { apotyxia });
      const out = [], err = [];
      const k = epomeno('Β', { gh: ghLoridas('Β', trexe), tora: TORA, log: x => out.push(x), sfalma: x => err.push(x) });
      assert.notEqual(k, 0);
      assert.deepEqual(out, []);
      assert.match(err.join('\n'), /δεν διαβάστηκε το GitHub/);
    }
  });
});
