import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ETIKETA_LYTHIKE, apofasi, globalIdsApoOrofous, gyrosLythike, keimenoLythike, stoixeiaApoSoma } from '../gefyra_lythike.mjs';

const A = 'A'.repeat(22), B = 'B'.repeat(21) + '$', C = 'c'.repeat(21) + '_', X = 'x'.repeat(22);
const soma = (st, extra = []) => ['<!-- x -->', '', `**Στοιχεία (GlobalId)**: ${st.length}`, ...st.map(g => `- \`${g}\``), ...extra, '', '**Άνοιγμα στη σελίδα**: x'].join('\n');
const orofos = ids => JSON.stringify({ stoixeia: Object.fromEntries(ids.map(g => [g, {}])) });

test('ΓΕΦ-ΛΥΘ-01: stoixeiaApoSoma — μόνο ολόκληρη λίστα', () => {
  assert.deepEqual(stoixeiaApoSoma(soma([A, B])), [A, B]);
  assert.equal(stoixeiaApoSoma(soma([A], ['- … και άλλα 3'])), null, 'κομμένη λίστα: κανένα συμπέρασμα');
  assert.equal(stoixeiaApoSoma(soma([])), null);
  assert.equal(stoixeiaApoSoma('χωρίς λίστα'), null);
  assert.equal(stoixeiaApoSoma(null), null);
  assert.deepEqual(stoixeiaApoSoma(soma([A]).replaceAll('\n', '\r\n')), [A]);
});

test('ΓΕΦ-ΛΥΘ-01: apofasi — σήμανση μόνο για ό,τι υπήρχε πριν και λείπει τώρα· φεύγει όταν ξαναφανεί', () => {
  const proin = new Set([A, B, C]), neo = new Set([C]);
  assert.equal(apofasi({ stoixeia: [A, B], exeiEtiketa: false }, proin, neo), 'vale');
  assert.equal(apofasi({ stoixeia: [A, X], exeiEtiketa: false }, proin, neo), null, 'X δεν υπήρξε ποτέ στο 3D');
  assert.equal(apofasi({ stoixeia: [X], exeiEtiketa: false }, proin, neo), null);
  assert.equal(apofasi({ stoixeia: [A, B], exeiEtiketa: true }, proin, neo), null, 'μία φορά');
  assert.equal(apofasi({ stoixeia: [A, C], exeiEtiketa: false }, proin, neo), null, 'ένα υπάρχει ακόμη');
  assert.equal(apofasi({ stoixeia: [A, C], exeiEtiketa: true }, proin, neo), 'vgale');
  assert.equal(apofasi({ stoixeia: null, exeiEtiketa: false }, proin, neo), null);
  assert.equal(apofasi({ stoixeia: [A], exeiEtiketa: false }, proin, new Set()), null, 'άδεια δημοσίευση');
  assert.equal(apofasi({ stoixeia: [A], exeiEtiketa: false }, null, neo), null, 'χωρίς προηγούμενη');
});

function rythmisi({ shas = ['s1'], orofoi = [orofos([A, B, C])], issues = [], arithmoi = [1, 2, 3, 4], mnimi = null } = {}) {
  const kliseis = [];
  let m = mnimi, i = 0;
  const d = {
    ergo: 'e1',
    pigi: {
      sha: () => { kliseis.push(['sha']); return shas[Math.min(i++, shas.length - 1)]; },
      orofoi: () => { kliseis.push(['orofoi']); return orofoi; },
    },
    gh: {
      anoixta: () => issues,
      sxolio: (n, k) => kliseis.push(['sxolio', n, k]),
      etiketa: (n, e, nai) => kliseis.push(['etiketa', n, nai]),
      kleise: () => { throw new Error('ΠΟΤΕ κλείσιμο'); },
    },
    arithmoi: new Set(arithmoi),
    mnimi: { lythike: () => m, valeLythike: (ergo, sha, ids) => { m = { sha, ids }; } },
  };
  return { d, kliseis, mnimi: () => m, setShas: s => { shas = s; i = 0; }, setOrofoi: o => { orofoi = o; } };
}

test('ΓΕΦ-ΛΥΘ-01: πρώτη δημοσίευση = μόνο βάση, καμία σήμανση', async () => {
  const r = rythmisi({ issues: [{ number: 1, body: soma([X]), labels: [] }] });
  assert.deepEqual(await gyrosLythike(r.d), { vasi: true });
  assert.deepEqual(r.mnimi().sha, 's1');
  assert.equal(r.kliseis.filter(k => k[0] === 'sxolio' || k[0] === 'etiketa').length, 0);
});

test('ΓΕΦ-ΛΥΘ-01: νέα δημοσίευση — σχόλιο + ετικέτα μία φορά, ποτέ κλείσιμο· ίδιο sha = μόνο ανάγνωση του sha', async () => {
  const issues = [
    { number: 1, body: soma([A, B]), labels: [] },
    { number: 2, body: soma([A, C]), labels: [] },
    { number: 3, body: soma([A], ['- … και άλλα 60']), labels: [] },
    { number: 4, body: soma([C]), labels: [{ name: ETIKETA_LYTHIKE }] },
    { number: 5, body: soma([A]), labels: [] },
    { number: 6, body: soma([X]), labels: [] },
  ];
  const r = rythmisi({ shas: ['s2'], orofoi: [orofos([C]), orofos([X])], issues, arithmoi: [1, 2, 3, 4, 6], mnimi: { sha: 's1', ids: [A, B, C] } });
  assert.deepEqual(await gyrosLythike(r.d), { mpikan: 1, vgikan: 1 });
  const praxeis = r.kliseis.filter(k => k[0] === 'sxolio' || k[0] === 'etiketa').map(k => k.slice(0, 2).concat(k[0] === 'etiketa' ? [k[2]] : []));
  assert.deepEqual(praxeis, [['sxolio', 1], ['etiketa', 1, true], ['etiketa', 4, false]], 'το 5 είναι άλλου έργου, το 6 (X) δεν υπήρχε πριν');
  assert.match(r.kliseis.find(k => k[0] === 'sxolio')[2], /^Λείπει από το δημοσιευμένο 3D, ίσως λύθηκε/);
  assert.deepEqual(r.mnimi(), { sha: 's2', ids: [C, X] });
  r.kliseis.length = 0;
  assert.equal(await gyrosLythike(r.d), null, 'ίδιο sha');
  assert.deepEqual(r.kliseis, [['sha']], 'ούτε όροφοι, ούτε issues');
});

test('ΓΕΦ-ΛΥΘ-01: sha που αλλάζει την ώρα της ανάγνωσης = τίποτα, ξανά στον επόμενο γύρο', async () => {
  const r = rythmisi({ shas: ['s2', 's3'], orofoi: [orofos([C])], issues: [{ number: 1, body: soma([A]), labels: [] }], mnimi: { sha: 's1', ids: [A, C] } });
  assert.equal(await gyrosLythike(r.d), null);
  assert.equal(r.mnimi().sha, 's1');
  assert.equal(r.kliseis.filter(k => k[0] === 'sxolio' || k[0] === 'etiketa').length, 0);
});

test('ΓΕΦ-ΛΥΘ-01: χαλασμένος όροφος ή άδεια δημοσίευση = σφάλμα, χωρίς σήμανση και χωρίς να κρατηθεί το sha', async () => {
  for (const orofoi of [['{'], [orofos([])], [JSON.stringify({ stoixeia: [] })]]) {
    const r = rythmisi({ shas: ['s2'], orofoi, issues: [{ number: 1, body: soma([A]), labels: [] }], mnimi: { sha: 's1', ids: [A] } });
    await assert.rejects(gyrosLythike(r.d));
    assert.equal(r.mnimi().sha, 's1');
    assert.equal(r.kliseis.filter(k => k[0] === 'sxolio' || k[0] === 'etiketa').length, 0);
  }
});

test('ΓΕΦ-ΛΥΘ-01: globalIdsApoOrofous — κλειδιά του stoixeia· χαλασμένος όροφος = σφάλμα', () => {
  const s = globalIdsApoOrofous([JSON.stringify({ stoixeia: { [A]: {}, x: {} } }), orofos([B])]);
  assert.deepEqual([...s].sort(), [A, B].sort());
  assert.throws(() => globalIdsApoOrofous(['{']), /μη έγκυρο JSON/);
  assert.throws(() => globalIdsApoOrofous([JSON.stringify({ stoixeia: [] })]), /λείπουν τα stoixeia/);
});

test('ΓΕΦ-ΛΥΘ-01: keimenoLythike — μόνο sha και GlobalId', () => {
  const k = keimenoLythike({ ekdosi: 'sha 0123456789ab', stoixeia: [A] });
  assert.match(k, /ίσως λύθηκε/);
  assert.match(k, /sha 0123456789ab/);
  assert.match(k, /\*\*δεν\*\* κλείνει/);
});
