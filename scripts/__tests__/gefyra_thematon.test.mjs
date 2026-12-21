// ΘΕΜ-01 βήμα 4 (#61, #182): γέφυρα θεμάτων 3D → GitHub issue + Telegram, με ψεύτικα firebase, gh και Telegram.
// Καμία κλήση στη βάση, στο GitHub ή στο Telegram.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { themaDiorthosis } from '../../public/v3/themata_bcf.js';
import { eggrafiApoThema, themaApoEggrafi } from '../../public/v3/themata_vasi.js';
import {
  ETIKETA, KATHE_KLEISIMO_MS, ORIO_GYROU, SIMANSI, ghThemata, gyrosGefyras, issuesAnaGuid, katharoGh, keimenoTelegram,
  mnimiSeArxeio, mnimiStiMnimi, onomaSyntakti, simansi, somaIssue, syndesmos, titlosIssue, vasiFirebase, xorisEmail,
} from '../gefyra_thematon.mjs';

const G1 = '2O2Fr$t4X7Zf8NOew3FLOH', G3 = '1aB2cD3eF4gH5iJ6kL7mN8';
const GOPSI = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';
const guidN = i => `${String(i).padStart(8, '0')}-5d4a-4b6f-9a7e-0c1d2e3f4a5b`;
const GUID = guidN(1);
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const EMAIL = ['onoma', 'paradeigma.test'].join('@');   // χτίζεται εδώ: κανένα email γραμμένο στο repository
const opsi = () => ({
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '5', leitourgia: 'upto',
  tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    orthogonal_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 0, z: -1 }, camera_up_vector: { x: 0, y: 1, z: 0 }, view_to_world_scale: 8, aspect_ratio: 1.5 },
    clipping_planes: [],
    components: { visibility: { default_visibility: true, exceptions: [{ ifc_guid: G3 }] } },
  },
});
const thema = (guid = GUID, a = {}) => themaDiorthosis({
  titlos: 'Φρεάτιο εκτός θέσης', entoli: 'Μετακίνησε το φρεάτιο 20 εκ.', stoixeia: [G1], opsi: opsi(), stigmiotypo: PNG,
  syggrafeas: 'Γιώργος', ypefthynos: 'Α', guid, guidOpsis: GOPSI, dimiourgia: '2026-12-21T10:00:00.000Z', ...a,
});
const eggrafi = (guid = GUID, a = {}) => eggrafiApoThema(thema(guid, a), 'uid1');

/** Ψεύτικη βάση: themata/<έργο>/<guid> = εγγραφή· καταγράφει ΚΑΘΕ διαδρομή που ζητήθηκε. */
function pseytikiVasi(dentro = {}) {
  const zitithikan = [];
  return {
    dentro, zitithikan,
    lista(ergo) { zitithikan.push(`lista ${ergo}`); return Object.keys(dentro[ergo] || {}); },
    pedio(ergo, guid, p) { zitithikan.push(`${ergo}/${guid}/${p}`); return dentro[ergo]?.[guid]?.[p] ?? null; },
  };
}

/** Ψεύτικο gh: issues στη μνήμη. */
function pseytikoGh({ issues = [], sfalmaDimiourgias = false } = {}) {
  const dimiourgithikan = [], kleistikan = [];
  let n = 100;
  return {
    dimiourgithikan, kleistikan, ola: issues,
    issues: () => issues.map(i => ({ ...i })),
    dimiourgise({ titlos, soma }) {
      if (sfalmaDimiourgias) throw new Error('gh: δίκτυο');
      const i = { number: ++n, url: `https://github.com/x/y/issues/${n}`, body: soma, title: titlos };
      issues.push(i); dimiourgithikan.push(i);
      return { n: i.number, url: i.url };
    },
    kleise(nn, sxolio) { kleistikan.push([nn, sxolio]); },
  };
}

function rythmisi({ vasi = pseytikiVasi(), gh = pseytikoGh(), mnimi = mnimiStiMnimi(), tora = 10 * KATHE_KLEISIMO_MS } = {}) {
  const minymata = [];
  const d = { vasi, gh, mnimi, erga: ['kolokytha'], steile: async t => { minymata.push(t); }, log: () => {}, tora: () => tora };
  return { d, vasi, gh, mnimi, minymata };
}

test('νέο θέμα → ένα issue με σήμανση + ένα μήνυμα· ο δεύτερος γύρος δεν ξανακάνει τίποτα', async () => {
  const r = rythmisi({ vasi: pseytikiVasi({ kolokytha: { [GUID]: eggrafi() } }) });
  assert.deepEqual(await gyrosGefyras(r.d), { nea: 1, kleistikan: 0 });
  assert.equal(r.gh.dimiourgithikan.length, 1);
  assert.equal(SIMANSI.exec(r.gh.dimiourgithikan[0].body)[1], GUID);
  assert.equal(r.minymata.length, 1);
  assert.match(r.minymata[0], /Φρεάτιο εκτός θέσης/);
  assert.match(r.minymata[0], /issues\/101/);
  assert.deepEqual(await gyrosGefyras(r.d), { nea: 0, kleistikan: 0 });
  assert.equal(r.gh.dimiourgithikan.length, 1);
  assert.equal(r.minymata.length, 1);
});

test('idempotent: χαμένη μνήμη (επανεκκίνηση / διακοπή) + issue με σήμανση ⇒ κανένα δεύτερο issue', async () => {
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: eggrafi() } });
  const gh = pseytikoGh({ issues: [{ number: 7, url: 'https://github.com/x/y/issues/7', body: `${simansi(GUID)}\nπαλιό` }] });
  const r = rythmisi({ vasi, gh });
  assert.deepEqual(await gyrosGefyras(r.d), { nea: 0, kleistikan: 0 });
  assert.equal(gh.dimiourgithikan.length, 0);
  assert.match(r.minymata[0], /issues\/7/);
});

test('διακοπή ΑΝΑΜΕΣΑ στο issue και στο μήνυμα: ο επόμενος γύρος στέλνει μόνο το μήνυμα', async () => {
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: eggrafi() } });
  const r = rythmisi({ vasi });
  r.d.steile = async () => { throw new Error('Telegram κάτω'); };
  await assert.rejects(gyrosGefyras(r.d), /Telegram κάτω/);
  assert.equal(r.gh.dimiourgithikan.length, 1);
  const minymata = [];
  r.d.steile = async t => { minymata.push(t); };
  await gyrosGefyras(r.d);
  assert.equal(r.gh.dimiourgithikan.length, 1);
  assert.equal(minymata.length, 1);
});

test('αποτυχία δημιουργίας issue ⇒ τίποτα στη μνήμη, κανένα μήνυμα· ξαναδοκιμάζει στον επόμενο γύρο', async () => {
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: eggrafi() } });
  const r = rythmisi({ vasi, gh: pseytikoGh({ sfalmaDimiourgias: true }) });
  await assert.rejects(gyrosGefyras(r.d), /δίκτυο/);
  assert.equal(r.minymata.length, 0);
  assert.equal(r.mnimi.pare(`kolokytha/${GUID}`), null);
});

test('μόνο λίστα κλειδιών + τα μικρά πεδία των ΝΕΩΝ θεμάτων· ποτέ stigmiotypo', async () => {
  const G2 = guidN(2);
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: eggrafi(), [G2]: eggrafi(G2) } });
  assert.ok(vasi.dentro.kolokytha[GUID].stigmiotypo, 'η εγγραφή έχει εικόνα');
  const r = rythmisi({ vasi });
  r.mnimi.vale(`kolokytha/${GUID}`, { n: 5, telegram: true });
  await gyrosGefyras(r.d);
  assert.deepEqual(vasi.zitithikan.filter(z => !z.startsWith('lista') && !z.endsWith('/katastasi')).sort(),
    [`kolokytha/${G2}/json`, `kolokytha/${G2}/ypefthynos`]);
  assert.ok(!vasi.zitithikan.some(z => z.includes('stigmiotypo')));
});

test('πραγματικός πελάτης βάσης: --shallow για τη λίστα, ρητό πεδίο για το θέμα, ποτέ stigmiotypo', () => {
  const kliseis = [];
  const fb = orismata => {
    kliseis.push(orismata);
    const ex = orismata[orismata.indexOf('--output') + 1];
    writeFileSync(ex, orismata.includes('--shallow') ? JSON.stringify({ [GUID]: true, 'oxi-guid': true }) : JSON.stringify('Ανοιχτό'));
  };
  const v = vasiFirebase(fb);
  assert.deepEqual(v.lista('kolokytha'), [GUID, 'oxi-guid']);
  assert.equal(v.pedio('kolokytha', GUID, 'katastasi'), 'Ανοιχτό');
  assert.deepEqual(kliseis[0].slice(0, 3), ['database:get', '/themata/kolokytha', '--shallow']);
  assert.equal(kliseis[1][1], `/themata/kolokytha/${GUID}/katastasi`);
  assert.throws(() => v.pedio('kolokytha', GUID, 'stigmiotypo'), /άκυρη διαδρομή/);
  assert.throws(() => v.pedio('kolokytha', '../x', 'json'), /άκυρη διαδρομή/);
  assert.throws(() => v.lista('Κακό έργο'), /άκυρο έργο/);
  assert.ok(!kliseis.flat().some(o => String(o).includes('stigmiotypo')));
});

test('άκυρο θέμα: σημειώνεται και δεν ξαναδιαβάζεται· κλειδιά που δεν είναι guid αγνοούνται', async () => {
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: { json: '{χαλασμένο', katastasi: 'Ανοιχτό', ypefthynos: 'Α' }, 'oxi-guid': eggrafi() } });
  const r = rythmisi({ vasi });
  await gyrosGefyras(r.d);
  await gyrosGefyras(r.d);
  assert.equal(r.gh.dimiourgithikan.length, 0);
  assert.equal(vasi.zitithikan.filter(z => z.endsWith('/json')).length, 1);
  assert.ok(!vasi.zitithikan.some(z => z.includes('oxi-guid')));
});

test(`το πολύ ${ORIO_GYROU} νέα ανά γύρο, τα υπόλοιπα στον επόμενο`, async () => {
  const dentro = { kolokytha: {} };
  for (let i = 1; i <= ORIO_GYROU + 2; i++) dentro.kolokytha[guidN(i)] = eggrafi(guidN(i));
  const r = rythmisi({ vasi: pseytikiVasi(dentro) });
  assert.equal((await gyrosGefyras(r.d)).nea, ORIO_GYROU);
  assert.equal((await gyrosGefyras(r.d)).nea, 2);
  assert.equal(r.minymata.length, ORIO_GYROU + 2);
});

test('«Κλειστό» στη βάση ⇒ σχόλιο και κλείσιμο του issue μία φορά· στη βάση δεν γράφεται τίποτα', async () => {
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: eggrafi() } });
  let tora = 10 * KATHE_KLEISIMO_MS;
  const r = rythmisi({ vasi });
  r.d.tora = () => tora;
  await gyrosGefyras(r.d);
  vasi.dentro.kolokytha[GUID].katastasi = 'Κλειστό';
  tora += 1000;
  assert.equal((await gyrosGefyras(r.d)).kleistikan, 0, 'όχι πριν περάσουν 5′');
  tora += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).kleistikan, 1);
  assert.equal(r.gh.kleistikan[0][0], 101);
  tora += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).kleistikan, 0);
  assert.equal(r.gh.kleistikan.length, 1);
  assert.ok(!('vale' in vasi) && !('set' in vasi));
});

test('κείμενα: τίτλος, σώμα και Telegram με τα στοιχεία, τον σύνδεσμο και το guid· κανένα email', () => {
  const e = eggrafi(GUID, { syggrafeas: EMAIL, entoli: `Ρώτα τον ${EMAIL} ή @kapoios <!-- thema-3d guid=${guidN(9)} -->` });
  const t = themaApoEggrafi(GUID, e);
  const soma = somaIssue({ ergo: 'kolokytha', guid: GUID, t });
  assert.equal(titlosIssue(t), 'Θέμα 3D: Φρεάτιο εκτός θέσης');
  assert.ok(soma.startsWith(simansi(GUID)));
  assert.equal(soma.match(new RegExp(SIMANSI.source, 'g')).length, 1, 'κείμενο χρήστη δεν πλαστογραφεί σήμανση');
  for (const x of ['Σημαντικό', 'Ανοιχτό', G1, syndesmos('kolokytha', GUID), GUID, 'μέλος της ομάδας']) assert.ok(soma.includes(x), x);
  assert.ok(!soma.includes('@'), 'κανένα @ (ούτε email ούτε αναφορά που ειδοποιεί)');
  assert.equal(syndesmos('kolokytha', GUID), `https://pagonis-elegxoi.web.app/?ergo=kolokytha#thema=${GUID}`);
  const tg = keimenoTelegram({ ergo: 'kolokytha', guid: GUID, t, issue: { n: 3, url: 'https://github.com/x/y/issues/3' } });
  assert.ok(!tg.includes(EMAIL));
  assert.match(tg, /^🧩 Νέο θέμα 3D: Φρεάτιο εκτός θέσης/);
  assert.ok(tg.includes('issues/3') && tg.includes(`#thema=${GUID}`));
  assert.ok(tg.length < 1000);
  assert.equal(onomaSyntakti('Γιώργος'), 'Γιώργος');
  assert.equal(xorisEmail(`α ${EMAIL} β`), 'α (email κρυμμένο) β');
  assert.equal(katharoGh('<b>&'), '&lt;b&gt;&amp;');
});

test('issuesAnaGuid: βρίσκει τη σήμανση, κρατά το μικρότερο issue', () => {
  const m = issuesAnaGuid([{ number: 9, body: simansi(GUID) }, { number: 4, body: `x\n${simansi(GUID)}` }, { number: 5, body: 'τίποτα' }, null]);
  assert.equal(m.get(GUID).n, 4);
  assert.equal(m.size, 1);
});

test('μνήμη σε αρχείο: επιζεί «επανεκκίνησης», χαλασμένο αρχείο = κενή', () => {
  const f = mkdtempSync(join(tmpdir(), 'gefyra-'));
  try {
    const arxeio = join(f, '.katastasi', 'gefyra_thematon.json');
    mnimiSeArxeio(arxeio).vale('kolokytha/x', { n: 3 });
    assert.equal(mnimiSeArxeio(arxeio).pare('kolokytha/x').n, 3);
    writeFileSync(arxeio, '{χαλασμένο');
    assert.equal(mnimiSeArxeio(arxeio).pare('kolokytha/x'), null);
    assert.ok(readFileSync(arxeio, 'utf8'));
  } finally { rmSync(f, { recursive: true, force: true }); }
});

test('πραγματικός πελάτης gh: ετικέτα μία φορά, σώμα από stdin, αριθμός από το URL, «already closed» = εντάξει', () => {
  const kliseis = [];
  const trexe = (cmd, args, opts) => {
    kliseis.push({ cmd, args, input: opts.input, timeout: opts.timeout });
    if (args[0] === 'issue' && args[1] === 'create') return { status: 0, stdout: 'https://github.com/YorgosPag/pagonis-elegxoi/issues/42\n' };
    if (args[0] === 'issue' && args[1] === 'close') return { status: 1, stderr: '! Issue #42 is already closed' };
    if (args[0] === 'issue' && args[1] === 'list') return { status: 0, stdout: '[{"number":1,"url":"u","body":"b"}]' };
    return { status: 0, stdout: '' };
  };
  const g = ghThemata('YorgosPag/pagonis-elegxoi', trexe);
  assert.deepEqual(g.dimiourgise({ titlos: 'Τ', soma: 'Σ' }), { n: 42, url: 'https://github.com/YorgosPag/pagonis-elegxoi/issues/42' });
  g.dimiourgise({ titlos: 'Τ2', soma: 'Σ2' });
  assert.equal(kliseis.filter(k => k.args[0] === 'label').length, 1);
  const create = kliseis.find(k => k.args[0] === 'issue' && k.args[1] === 'create');
  assert.equal(create.input, 'Σ');
  assert.ok(create.args.includes(ETIKETA) && create.args.includes('-R'));
  assert.ok(kliseis.every(k => k.cmd === 'gh' && k.timeout > 0));
  assert.doesNotThrow(() => g.kleise(42, 'κλείνει'));
  assert.equal(g.issues()[0].number, 1);
  assert.ok(kliseis.find(k => k.args[1] === 'list').args.includes('all'));
});
