import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ETIKETA_LYTHIKE, apofasi, gyrosLythike, keimenoLythike, stoixeiaApoSoma } from '../gefyra_lythike.mjs';

const A = 'A'.repeat(22), B = 'B'.repeat(21) + '$', C = 'c'.repeat(21) + '_';
const soma = (st, extra = []) => ['<!-- x -->', '', `**Στοιχεία (GlobalId)**: ${st.length}`, ...st.map(g => `- \`${g}\``), ...extra, '', '**Άνοιγμα στη σελίδα**: x'].join('\n');

test('ΓΕΦ-ΛΥΘ-01: stoixeiaApoSoma — μόνο ολόκληρη λίστα', () => {
  assert.deepEqual(stoixeiaApoSoma(soma([A, B])), [A, B]);
  assert.equal(stoixeiaApoSoma(soma([A], ['- … και άλλα 3'])), null, 'κομμένη λίστα: κανένα συμπέρασμα');
  assert.equal(stoixeiaApoSoma(soma([])), null);
  assert.equal(stoixeiaApoSoma('χωρίς λίστα'), null);
  assert.equal(stoixeiaApoSoma(null), null);
  assert.deepEqual(stoixeiaApoSoma(soma([A]).replaceAll('\n', '\r\n')), [A]);
});

test('ΓΕΦ-ΛΥΘ-01: apofasi — ετικέτα μόνο όταν λείπουν ΟΛΑ· φεύγει όταν ξαναεμφανιστεί κάποιο', () => {
  const s = new Set([C]);
  assert.equal(apofasi({ stoixeia: [A, B], exeiEtiketa: false }, s), 'vale');
  assert.equal(apofasi({ stoixeia: [A, B], exeiEtiketa: true }, s), null, 'μία φορά');
  assert.equal(apofasi({ stoixeia: [A, C], exeiEtiketa: false }, s), null, 'ένα υπάρχει ακόμη');
  assert.equal(apofasi({ stoixeia: [A, C], exeiEtiketa: true }, s), 'vgale');
  assert.equal(apofasi({ stoixeia: null, exeiEtiketa: false }, s), null);
  assert.equal(apofasi({ stoixeia: [A], exeiEtiketa: false }, new Set()), null, 'άδεια έκδοση: κανένα συμπέρασμα');
});

function rythmisi({ sha = 'a'.repeat(64), ids = [C], issues = [] } = {}) {
  const kliseis = [];
  let mnimiSha = null;
  const d = {
    pigi: { sha: () => sha, globalIds: () => { kliseis.push(['globalIds']); return ids; } },
    gh: {
      anoixta: () => issues,
      sxolio: (n, k) => kliseis.push(['sxolio', n, k]),
      etiketa: (n, e, nai) => kliseis.push(['etiketa', n, e, nai]),
      kleise: () => { throw new Error('ΠΟΤΕ κλείσιμο'); },
    },
    mnimi: { lythikeSha: () => mnimiSha, valeLythikeSha: s => { mnimiSha = s; } },
  };
  return { d, kliseis, setSha: s => { d.pigi.sha = () => s; } };
}

test('ΓΕΦ-ΛΥΘ-01: γύρος — σχόλιο + ετικέτα μία φορά, ποτέ κλείσιμο· ίδια έκδοση = καμία ανάγνωση', async () => {
  const issues = [
    { number: 1, body: soma([A, B]), labels: [] },
    { number: 2, body: soma([A, C]), labels: [] },
    { number: 3, body: soma([A], ['- … και άλλα 60']), labels: [] },
    { number: 4, body: soma([C]), labels: [{ name: ETIKETA_LYTHIKE }] },
  ];
  const r = rythmisi({ issues });
  assert.deepEqual(await gyrosLythike(r.d), { mpikan: 1, vgikan: 1 });
  assert.deepEqual(r.kliseis.map(k => k.slice(0, 2).concat(k[0] === 'etiketa' ? [k[3]] : [])), [['globalIds'], ['sxolio', 1], ['etiketa', 1, true], ['etiketa', 4, false]]);
  assert.match(r.kliseis[1][2], /δεν\*\* κλείνει/);
  assert.match(r.kliseis[1][2], new RegExp(A));
  r.kliseis.length = 0;
  assert.equal(await gyrosLythike(r.d), null, 'ίδιο sha');
  assert.equal(r.kliseis.length, 0, 'ούτε ανάγνωση GlobalId');
});

test('ΓΕΦ-ΛΥΘ-01: έκδοση χωρίς GlobalId = σφάλμα, χωρίς ετικέτες και χωρίς να κρατηθεί το sha', async () => {
  const r = rythmisi({ ids: ['όχι-guid'], issues: [{ number: 1, body: soma([A]), labels: [] }] });
  await assert.rejects(gyrosLythike(r.d), /κανένα GlobalId/);
  assert.equal(r.d.mnimi.lythikeSha(), null);
  assert.equal(r.kliseis.filter(k => k[0] !== 'globalIds').length, 0);
});

test('ΓΕΦ-ΛΥΘ-01: keimenoLythike χωρίς πραγματικά στοιχεία έργου, μόνο sha και GlobalId', () => {
  const k = keimenoLythike({ ekdosi: 'sha 0123456789ab', stoixeia: [A] });
  assert.match(k, /^Λύθηκε;/);
  assert.match(k, /sha 0123456789ab/);
});

test('ΓΕΦ-ΛΥΘ-01: globalIdsApoOrofous — κλειδιά του stoixeia· χαλασμένος όροφος = σφάλμα', async () => {
  const { globalIdsApoOrofous } = await import('../gefyra_lythike.mjs');
  const s = globalIdsApoOrofous([JSON.stringify({ stoixeia: { [A]: {}, x: {} } }), JSON.stringify({ stoixeia: { [B]: {} } })]);
  assert.deepEqual([...s].sort(), [A, B].sort());
  assert.throws(() => globalIdsApoOrofous(['{']), /μη έγκυρο JSON/);
  assert.throws(() => globalIdsApoOrofous([JSON.stringify({ stoixeia: [] })]), /λείπουν τα stoixeia/);
});
