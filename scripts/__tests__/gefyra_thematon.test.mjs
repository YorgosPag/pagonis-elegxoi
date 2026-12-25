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
  ANOIXTES, EPANALIPSI_ANAGNOSIS, ETIKETA, KATHE_KLEISIMO_MS, KATHE_THEMATA_MS, ORIO_FIREBASE_MS, kathysterisi, perigrafiSfalmatosFirebase, ORIO_ARITHMON, ORIO_GYROU, PROS_ELEGXO, SIMANSI, UID_GEFYRAS, elegxosEnimerosis, enimerosiProsElegxo, ghThemata, guidSxoliou, kleistaApo, kleistaMePrApo, kleistaOlaApo, gyrosGefyras, ORIO_SELIDON, PERITHORIO_KLEISTON_MS, SIMANSI_ANATHEORISIS, arithmosIssue, issuesAnaGuid, katharoGh, keimenoTelegram,
  mnimiSeArxeio, mnimiStiMnimi, onomaSyntakti, pinakasPlaisiou, simansi, somaIssue, syndesmos, titlosIssue, vasiFirebase, xorisEmail,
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
    /** Όπως ο πραγματικός: ΜΙΑ ανάγνωση του κόμβου, κρατά μόνο json / katastasi / ypefthynos. */
    thema(ergo, guid) {
      zitithikan.push(`${ergo}/${guid}`);
      const t = dentro[ergo]?.[guid];
      return { json: t?.json ?? null, katastasi: t?.katastasi ?? null, ypefthynos: t?.ypefthynos ?? null };
    },
    egrapse: [],
    /** Ψεύτικο multi-path update: γράφει στο δέντρο όπως η βάση. */
    prosElegxo(ergo, guid, e) {
      elegxosEnimerosis(guid, e);
      this.egrapse.push([ergo, guid, e]);
      const t = dentro[ergo][guid];
      for (const [k, v] of Object.entries(e)) {
        if (k.startsWith('sxolia/')) t.sxolia = { ...(t.sxolia || {}), [k.slice(7)]: v }; else t[k] = v;
      }
    },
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
    kleistaPr: new Map(), kleistaAnath: new Map(), anoixtikan: [],
    kleista() {
      return new Map([...[...this.kleistaAnath].map(([nn, anatheorisi]) => [nn, { anatheorisi }]), ...[...this.kleistaPr].map(([nn, pr]) => [nn, { pr }])]);
    },
    anoixe(nn, sxolio) { this.anoixtikan.push([nn, sxolio]); },
  };
}

function rythmisi({ vasi = pseytikiVasi(), gh = pseytikoGh(), mnimi = mnimiStiMnimi(), tora = 10 * KATHE_KLEISIMO_MS } = {}) {
  const minymata = [];
  const d = { vasi, gh, mnimi, erga: ['kolokytha'], steile: async t => { minymata.push(t); }, log: () => {}, tora: () => tora };
  return { d, vasi, gh, mnimi, minymata };
}

test('νέο θέμα → ένα issue με σήμανση + ένα μήνυμα· ο δεύτερος γύρος δεν ξανακάνει τίποτα', async () => {
  const r = rythmisi({ vasi: pseytikiVasi({ kolokytha: { [GUID]: eggrafi() } }) });
  assert.deepEqual(await gyrosGefyras(r.d), { nea: 1, kleistikan: 0, prosElegxo: 0, arithmoi: 0 });
  assert.equal(r.gh.dimiourgithikan.length, 1);
  assert.equal(SIMANSI.exec(r.gh.dimiourgithikan[0].body)[1], GUID);
  assert.equal(r.minymata.length, 1);
  assert.match(r.minymata[0], /Φρεάτιο εκτός θέσης/);
  assert.match(r.minymata[0], /issues\/101/);
  assert.deepEqual(await gyrosGefyras(r.d), { nea: 0, kleistikan: 0, prosElegxo: 0, arithmoi: 0 });
  assert.equal(r.gh.dimiourgithikan.length, 1);
  assert.equal(r.minymata.length, 1);
});

test('idempotent: χαμένη μνήμη (επανεκκίνηση / διακοπή) + issue με σήμανση ⇒ κανένα δεύτερο issue', async () => {
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: eggrafi() } });
  const gh = pseytikoGh({ issues: [{ number: 7, url: 'https://github.com/x/y/issues/7', body: `${simansi(GUID)}\nπαλιό` }] });
  const r = rythmisi({ vasi, gh });
  assert.deepEqual(await gyrosGefyras(r.d), { nea: 0, kleistikan: 0, prosElegxo: 0, arithmoi: 0 });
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

test('μόνο λίστα κλειδιών + ΜΙΑ ανάγνωση ανά ΝΕΟ θέμα (ΓΕΦ-ΑΝΘ-01)· ποτέ stigmiotypo ως πεδίο', async () => {
  const G2 = guidN(2);
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: eggrafi(), [G2]: eggrafi(G2) } });
  assert.ok(vasi.dentro.kolokytha[GUID].stigmiotypo, 'η εγγραφή έχει εικόνα');
  const r = rythmisi({ vasi });
  r.mnimi.vale(`kolokytha/${GUID}`, { n: 5, telegram: true });
  await gyrosGefyras(r.d);
  assert.deepEqual(vasi.zitithikan.filter(z => !z.startsWith('lista') && !z.endsWith('/katastasi')).sort(),
    [`kolokytha/${G2}`]);
  assert.ok(!vasi.zitithikan.some(z => z.includes('stigmiotypo')));
});

test('πραγματικός πελάτης βάσης: --shallow για τη λίστα, ΕΝΑΣ κόμβος για το θέμα (το stigmiotypo πετιέται), ρητό πεδίο', async () => {
  const kliseis = [];
  const fb = (orismata, orio) => {
    kliseis.push(orismata);
    assert.equal(orio, ORIO_FIREBASE_MS);
    const ex = orismata[orismata.indexOf('--output') + 1];
    const timi = orismata.includes('--shallow') ? { [GUID]: true, 'oxi-guid': true }
      : orismata[1] === `/themata/kolokytha/${GUID}` ? eggrafi() : 'Ανοιχτό';
    writeFileSync(ex, JSON.stringify(timi));
  };
  const v = vasiFirebase(fb);
  assert.deepEqual(await v.lista('kolokytha'), [GUID, 'oxi-guid']);
  const th = await v.thema('kolokytha', GUID);
  assert.deepEqual(Object.keys(th), ['json', 'katastasi', 'ypefthynos'], 'μόνο τα μικρά πεδία· όχι stigmiotypo, όχι uid');
  assert.ok(themaApoEggrafi(GUID, th), 'το θέμα διαβάζεται από τη μία ανάγνωση');
  assert.equal(await v.pedio('kolokytha', GUID, 'katastasi'), 'Ανοιχτό');
  assert.deepEqual(kliseis[0].slice(0, 3), ['database:get', '/themata/kolokytha', '--shallow']);
  assert.equal(kliseis[1][1], `/themata/kolokytha/${GUID}`);
  assert.equal(kliseis[2][1], `/themata/kolokytha/${GUID}/katastasi`);
  assert.deepEqual(Object.keys(await vasiFirebase(o => writeFileSync(o[o.indexOf('--output') + 1], '')).thema('kolokytha', GUID)).length, 3, 'θέμα που δεν υπάρχει = κενά πεδία');
  await assert.rejects(v.pedio('kolokytha', GUID, 'stigmiotypo'), /άκυρη διαδρομή/);
  await assert.rejects(v.pedio('kolokytha', '../x', 'json'), /άκυρη διαδρομή/);
  await assert.rejects(v.thema('kolokytha', '../x'), /άκυρη διαδρομή/);
  await assert.rejects(v.lista('Κακό έργο'), /άκυρο έργο/);
  assert.equal(kliseis.length, 3, 'άκυρα ορίσματα: καμία κλήση');
  assert.ok(!kliseis.flat().some(o => String(o).includes('stigmiotypo')));
});

test('άκυρο θέμα: σημειώνεται και δεν ξαναδιαβάζεται· κλειδιά που δεν είναι guid αγνοούνται', async () => {
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: { json: '{χαλασμένο', katastasi: 'Ανοιχτό', ypefthynos: 'Α' }, 'oxi-guid': eggrafi() } });
  const r = rythmisi({ vasi });
  await gyrosGefyras(r.d);
  await gyrosGefyras(r.d);
  assert.equal(r.gh.dimiourgithikan.length, 0);
  assert.equal(vasi.zitithikan.filter(z => z === `kolokytha/${GUID}`).length, 1);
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
  assert.match(tg, /^🧩 Νέο θέμα 3D #3: Φρεάτιο εκτός θέσης/);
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

// ---------------- ΘΕΜ-BCF: «Προς έλεγχο» από συγχωνευμένο PR ----------------

test('ΘΕΜ-BCF: issue κλειστό από ΣΥΓΧΩΝΕΥΜΕΝΟ PR ⇒ «Προς έλεγχο» + σχόλιο, ΠΟΤΕ «Κλειστό»· μία φορά ανά PR', async () => {
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: eggrafi() } });
  let tora = 10 * KATHE_KLEISIMO_MS;
  const r = rythmisi({ vasi });
  r.d.tora = () => tora;
  await gyrosGefyras(r.d);   // issue #101
  r.gh.kleistaPr.set(101, 77);
  tora += KATHE_KLEISIMO_MS;
  assert.deepEqual(await gyrosGefyras(r.d), { nea: 0, kleistikan: 0, prosElegxo: 1, arithmoi: 0 });
  const t = vasi.dentro.kolokytha[GUID];
  assert.equal(t.katastasi, PROS_ELEGXO);
  assert.deepEqual(Object.values(t.sxolia).map(c => [c.uid, c.keimeno]), [[UID_GEFYRAS, 'Διορθώθηκε με PR #77 — προς έλεγχο']]);
  assert.equal(r.gh.kleistikan.length, 0, 'το issue έκλεισε ήδη από το PR· η γέφυρα δεν το ξανακλείνει');
  assert.equal(themaApoEggrafi(GUID, t).thema.katastasi, PROS_ELEGXO, 'η σελίδα το διαβάζει');
  tora += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).prosElegxo, 0, 'ίδιο PR: τίποτα ξανά');
  assert.equal(vasi.egrapse.length, 1);

  // επαναφορά στη σελίδα (Ανοιχτό) ⇒ το issue ξανανοίγει με σχόλιο· νέο PR ⇒ ξανά «Προς έλεγχο»
  t.katastasi = 'Ανοιχτό';
  r.gh.kleistaPr.delete(101);
  tora += KATHE_KLEISIMO_MS;
  await gyrosGefyras(r.d);
  assert.deepEqual(r.gh.anoixtikan.map(([n]) => n), [101]);
  assert.match(r.gh.anoixtikan[0][1], /ξανάνοιξε/);
  tora += KATHE_KLEISIMO_MS;
  await gyrosGefyras(r.d);
  assert.equal(r.gh.anoixtikan.length, 1, 'μία φορά');
  r.gh.kleistaPr.set(101, 80);
  tora += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).prosElegxo, 1);
  assert.equal(Object.keys(t.sxolia).length, 2);

  // επαλήθευση στη σελίδα (Κλειστό, από τον διαχειριστή) ⇒ σχόλιο επαλήθευσης στο issue
  t.katastasi = 'Κλειστό';
  tora += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).kleistikan, 1);
  assert.match(r.gh.kleistikan[0][1], /επαληθεύτηκε/);
  assert.equal(vasi.egrapse.length, 2, 'η γέφυρα δεν γράφει ποτέ «Κλειστό»');
  assert.ok(vasi.egrapse.every(([, , e]) => e.katastasi === PROS_ELEGXO));
});

test('ΘΕΜ-BCF: «Προς έλεγχο» μόνο από Ανοιχτό / Σε εξέλιξη· ήδη «Κλειστό» ή «Προς έλεγχο» δεν αγγίζεται· σφάλμα gh δεν σταματά τον γύρο', async () => {
  assert.deepEqual(ANOIXTES, ['Ανοιχτό', 'Σε εξέλιξη']);
  const G2 = guidN(2), G3 = guidN(3), G4 = guidN(4);
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: eggrafi(), [G2]: eggrafi(G2), [G3]: eggrafi(G3), [G4]: eggrafi(G4) } });
  let tora = 10 * KATHE_KLEISIMO_MS;
  const r = rythmisi({ vasi });
  r.d.tora = () => tora;
  await gyrosGefyras(r.d);   // #101..#104
  vasi.dentro.kolokytha[GUID].katastasi = 'Σε εξέλιξη';
  vasi.dentro.kolokytha[G2].katastasi = 'Κλειστό';
  vasi.dentro.kolokytha[G3].katastasi = PROS_ELEGXO;
  for (const n of [101, 102, 103]) r.gh.kleistaPr.set(n, 50);
  tora += KATHE_KLEISIMO_MS;
  const ap = await gyrosGefyras(r.d);
  assert.equal(ap.prosElegxo, 1);
  assert.deepEqual(vasi.egrapse.map(([, g]) => g), [GUID]);
  assert.equal(vasi.dentro.kolokytha[G2].katastasi, 'Κλειστό');
  assert.equal(ap.kleistikan, 1, 'το «Κλειστό» της σελίδας κλείνει το issue όπως πριν');
  // gh που αποτυγχάνει: ο γύρος συνεχίζει (κλείσιμο από τη σελίδα δουλεύει)
  r.gh.kleista = () => { throw new Error('δίκτυο'); };
  vasi.dentro.kolokytha[G4].katastasi = 'Κλειστό';
  tora += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).kleistikan, 1);
});

test('ΘΕΜ-BCF: η εγγραφή είναι ΑΚΡΙΒΩΣ katastasi + ένα σχόλιο· οτιδήποτε άλλο απορρίπτεται', () => {
  const e = enimerosiProsElegxo({ guid: GUID, pr: 7, tora: Date.UTC(2026, 11, 21) });
  assert.deepEqual(Object.keys(e), ['katastasi', `sxolia/${guidSxoliou(GUID, 7)}`]);
  assert.match(guidSxoliou(GUID, 7), /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/);
  assert.equal(guidSxoliou(GUID, 7), guidSxoliou(GUID, 7), 'σταθερό: επανάληψη = ίδιο κλειδί');
  assert.notEqual(guidSxoliou(GUID, 7), guidSxoliou(GUID, 8));
  assert.doesNotThrow(() => elegxosEnimerosis(GUID, e));
  const sx = Object.keys(e)[1];
  for (const kako of [
    { ...e, katastasi: 'Κλειστό' }, { ...e, ypefthynos: 'S' }, { katastasi: PROS_ELEGXO }, { ...e, json: '{}' },
    { katastasi: PROS_ELEGXO, [sx]: { ...e[sx], uid: 'u-allos' } }, { katastasi: PROS_ELEGXO, [sx]: { ...e[sx], keimeno: 'ό,τι να ναι' } },
    { katastasi: PROS_ELEGXO, [sx]: { ...e[sx], opsi: GUID } }, { katastasi: PROS_ELEGXO, 'sxolia/../json': e[sx] },
  ]) assert.throws(() => elegxosEnimerosis(GUID, kako), /ΜΟΝΟ/);
  assert.throws(() => enimerosiProsElegxo({ guid: '../x', pr: 7, tora: 0 }));
  assert.throws(() => enimerosiProsElegxo({ guid: GUID, pr: 0, tora: 0 }));
});

test('ΘΕΜ-BCF: kleistaMePrApo κρατά ΜΟΝΟ συγχωνευμένα PR (όχι χέρι, commit, κλειστό χωρίς merge)', () => {
  const issue = (number, closer) => ({ number, timelineItems: { nodes: closer === undefined ? [] : [{ closer }] } });
  const m = kleistaMePrApo({ data: { repository: { issues: { nodes: [
    issue(1, { __typename: 'PullRequest', number: 9, merged: true }),
    issue(2, null),                                                   // με το χέρι ή από τη γέφυρα
    issue(3, { __typename: 'Commit' }),
    issue(4, { __typename: 'PullRequest', number: 10, merged: false }),
    issue(5),
  ] } } } });
  assert.deepEqual([...m], [[1, 9]]);
  assert.equal(kleistaMePrApo(null).size, 0);
});

test('ΘΕΜ-BCF πραγματικοί πελάτες: ένα database:update με αρχείο και --force· gh api graphql χωρίς -R· σχόλιο και σε κλειστό issue', async () => {
  const kliseis = [];
  let katastasi = 'Ανοιχτό', grafthike = null;
  const fb = orismata => {
    kliseis.push(orismata);
    if (orismata[0] === 'database:get') writeFileSync(orismata[orismata.indexOf('--output') + 1], JSON.stringify(katastasi));
    if (orismata[0] === 'database:update') grafthike = JSON.parse(readFileSync(orismata[2], 'utf8'));
  };
  const v = vasiFirebase(fb), e = enimerosiProsElegxo({ guid: GUID, pr: 7, tora: 0 });
  await v.prosElegxo('kolokytha', GUID, e);
  assert.deepEqual(kliseis.map(k => k[0]), ['database:get', 'database:update']);
  assert.equal(kliseis[0][1], `/themata/kolokytha/${GUID}/katastasi`);
  assert.deepEqual([kliseis[1][1], kliseis[1][3]], [`/themata/kolokytha/${GUID}`, '--force']);
  assert.deepEqual(grafthike, e);
  katastasi = 'Κλειστό';
  await assert.rejects(v.prosElegxo('kolokytha', GUID, e), /δεν είναι πια ανοιχτό/);
  katastasi = null;
  await assert.rejects(v.prosElegxo('kolokytha', GUID, e), /δεν υπάρχει/);
  await assert.rejects(v.prosElegxo('kolokytha', GUID, { katastasi: 'Κλειστό' }), /ΜΟΝΟ/);
  await assert.rejects(v.prosElegxo('../x', GUID, e), /άκυρη/);
  assert.equal(kliseis.filter(k => k[0] === 'database:update').length, 1, 'καμία άλλη εγγραφή');

  const gk = [];
  const trexe = (cmd, args, opts) => {
    gk.push({ args, input: opts.input });
    if (args[0] === 'api') return { status: 0, stdout: JSON.stringify({ data: { repository: { issues: { nodes: [{ number: 5, timelineItems: { nodes: [{ closer: { __typename: 'PullRequest', number: 6, merged: true } }] } }] } } } }) };
    if (args[1] === 'close') return { status: 1, stderr: '! Issue #5 is already closed' };
    if (args[1] === 'reopen') return { status: 1, stderr: '! Issue #5 is already open' };
    return { status: 0, stdout: '' };
  };
  const g = ghThemata('YorgosPag/pagonis-elegxoi', trexe);
  assert.deepEqual([...g.kleista()], [[5, { pr: 6 }]]);
  const api = gk[0].args;
  assert.ok(!api.includes('-R') && api.includes('owner=YorgosPag') && api.includes('name=pagonis-elegxoi'));
  assert.match(api.find(a => a.startsWith('query=')), /labels: \["thema-3d"\]/);
  assert.match(api.find(a => a.startsWith('query=')), /stateReason[\s\S]*comments\(last: 1\) \{ nodes \{ body authorAssociation \} \}/, 'ΕΝΑ ερώτημα και για τις αναθεωρήσεις');
  g.kleise(5, 'επαληθεύτηκε');
  assert.deepEqual(gk.slice(1).map(k => [k.args.slice(0, 3).join(' '), k.input ?? null]), [['issue comment 5', 'επαληθεύτηκε'], ['issue close 5', null]]);
  g.anoixe(5, 'ξανάνοιξε');
  assert.deepEqual(gk.slice(3).map(k => k.args.slice(0, 3).join(' ')), ['issue reopen 5', 'issue comment 5']);
});

test('ΘΕΜ-ΠΛΑΙΣΙΟ: πίνακας «Πλαίσιο» στο issue και γραμμή 📍 στο Telegram, μόνο τεχνικά πεδία, ποτέ εικόνα', async () => {
  const plaisio = { apo: 'katopsi', orofos: '5ΟΣ', xoros: 'K-QQ-5.02 · ΣΚ-1', stoixeia: [{ gid: G1, klasi: 'IfcCovering', onoma: 'ΠΑΤΗΜΑ|5 <b>' }],
    anatheorisi: 'P05', ekdosi: '45.22.0', simeio: { x: 12.345, y: -3.21 } };
  const t = themaApoEggrafi(GUID, eggrafi(GUID, { plaisio }));
  const soma = somaIssue({ ergo: 'kolokytha', guid: GUID, t });
  for (const x of ['**Πλαίσιο**', '| Όροφος | 5ΟΣ |', '| Χώρος | K-QQ-5.02 · ΣΚ-1 |', '| Μοντέλο · σελίδα | P05 · 45.22.0 |', '| Προέλευση | Κάτοψη · x 12,35 · y −3,21 μ. |']) assert.ok(soma.includes(x), x);
  assert.ok(soma.includes('| Στοιχείο | IfcCovering · ΠΑΤΗΜΑ\\|5 &lt;b&gt; |'), 'το «|» και το HTML δεν σπάνε τον πίνακα');
  assert.ok(!soma.includes('data:image'), 'καμία εικόνα στο GitHub');
  assert.ok(soma.indexOf('**Πλαίσιο**') < soma.indexOf('**Στοιχεία (GlobalId)**'));
  const tg = keimenoTelegram({ ergo: 'kolokytha', guid: GUID, t, issue: { n: 3 } });
  assert.ok(tg.includes('📍 5ΟΣ · K-QQ-5.02 · ΣΚ-1 · IfcCovering · ΠΑΤΗΜΑ|5 <b> · P05 · 45.22.0 · Κάτοψη'), tg);
  // παλιό θέμα χωρίς πλαίσιο: ίδιο σώμα με πριν, κανένα 📍
  const paleo = themaApoEggrafi(GUID, eggrafi());
  assert.ok(!somaIssue({ ergo: 'kolokytha', guid: GUID, t: paleo }).includes('Πλαίσιο'));
  assert.ok(!keimenoTelegram({ ergo: 'kolokytha', guid: GUID, t: paleo, issue: { n: 3 } }).includes('📍'));
  assert.deepEqual(pinakasPlaisiou(null), []);
  // ο γύρος της γέφυρας διαβάζει ΜΟΝΟ json / katastasi / ypefthynos: το πλαίσιο έρχεται μέσα στο json
  const { d, gh, minymata } = rythmisi({ vasi: pseytikiVasi({ kolokytha: { [GUID]: eggrafi(GUID, { plaisio }) } }) });
  await gyrosGefyras(d);
  assert.ok(gh.dimiourgithikan[0].body.includes('| Όροφος | 5ΟΣ |'));
  assert.ok(minymata[0].includes('📍 5ΟΣ'));
});

test('ΘΕΜ-ΑΡΙΘ: το Telegram ξεκινά με τον αριθμό του issue· χωρίς αριθμό φεύγει χωρίς αυτόν', async () => {
  const t = themaApoEggrafi(GUID, eggrafi());
  const prwti = issue => keimenoTelegram({ ergo: 'kolokytha', guid: GUID, t, issue }).split('\n')[0];
  assert.equal(prwti({ n: 336, url: 'https://github.com/x/y/issues/336' }), '🧩 Νέο θέμα 3D #336: Φρεάτιο εκτός θέσης');
  assert.equal(prwti({ n: 336 }), '🧩 Νέο θέμα 3D #336: Φρεάτιο εκτός θέσης');
  for (const issue of [undefined, null, {}, { n: 0 }, { n: '7' }, { n: 1.5 }]) {
    const tg = keimenoTelegram({ ergo: 'kolokytha', guid: GUID, t, issue });
    assert.ok(tg.startsWith('🧩 Νέο θέμα 3D: Φρεάτιο εκτός θέσης'), `χωρίς αριθμό: ${JSON.stringify(issue)}`);
    assert.ok(!/#undefined|#null|GitHub #|undefined/.test(tg));
  }
  assert.equal(arithmosIssue({ n: 12 }), '#12');
  // ο γύρος: το μήνυμα φεύγει ΑΦΟΥ υπάρξει το issue, με τον αριθμό του
  const r = rythmisi({ vasi: pseytikiVasi({ kolokytha: { [GUID]: eggrafi() } }) });
  await gyrosGefyras(r.d);
  assert.match(r.minymata[0], /^🧩 Νέο θέμα 3D #101: /);
});

test('ΘΕΜ-ΑΝΑΘ: kleistaApo — PR προηγείται· αναθεώρηση μόνο COMPLETED + τελευταίο σχόλιο μέλους με τη σήμανση', () => {
  const issue = (number, { closer = null, stateReason = 'COMPLETED', body, authorAssociation = 'OWNER' } = {}) => ({
    number, stateReason, timelineItems: { nodes: [{ closer }] }, comments: { nodes: body === undefined ? [] : [{ body, authorAssociation }] },
  });
  const PRm = { __typename: 'PullRequest', number: 9, merged: true };
  const m = kleistaApo({ data: { repository: { issues: { nodes: [
    issue(1, { body: 'Εφαρμόστηκε στην αναθεώρηση P10: μετακινήθηκε το φρεάτιο' }),
    issue(2, { body: 'Εφαρμόστηκε στην αναθεώρηση P10', stateReason: 'NOT_PLANNED' }),
    issue(3, { body: 'Έγινε, εφαρμόστηκε στην αναθεώρηση P10' }),             // όχι στην αρχή
    issue(4, { body: 'Εφαρμόστηκε στην αναθεώρηση P100' }),                   // τρία ψηφία
    issue(5, { body: 'Εφαρμόστηκε στην αναθεώρηση P7' }),
    issue(6, { closer: PRm, body: 'Εφαρμόστηκε στην αναθεώρηση P11' }),       // PR προηγείται
    issue(7, { body: 'Εφαρμόστηκε στην αναθεώρηση P12', authorAssociation: 'NONE' }),
    issue(8),                                                                 // κανένα σχόλιο
    issue(9, { body: '\n  Εφαρμόστηκε στην αναθεώρηση P13.' }),
    issue(10, { body: 'Εφαρμόστηκε στην αναθεώρηση P14', stateReason: 'DUPLICATE' }),
    issue(11, { body: 'Εφαρμόστηκε στην αναθεώρηση P15', authorAssociation: 'COLLABORATOR' }),
  ] } } } });
  assert.deepEqual([...m], [[1, { anatheorisi: 'P10' }], [6, { pr: 9 }], [9, { anatheorisi: 'P13' }], [11, { anatheorisi: 'P15' }]]);
  assert.deepEqual([...kleistaMePrApo({ data: { repository: { issues: { nodes: [issue(1, { body: 'Εφαρμόστηκε στην αναθεώρηση P10' }), issue(6, { closer: PRm })] } } } })], [[6, 9]]);
  assert.equal(SIMANSI_ANATHEORISIS.source, '^Εφαρμόστηκε στην αναθεώρηση (P\\d{2})\\b');
});

test('ΘΕΜ-ΑΝΑΘ: η εγγραφή αναθεώρησης έχει το ίδιο σχήμα· ή PR ή αναθεώρηση, ακριβώς ένα', () => {
  const e = enimerosiProsElegxo({ guid: GUID, anatheorisi: 'P10', tora: 0 });
  const sx = Object.keys(e)[1];
  assert.deepEqual(Object.keys(e), ['katastasi', `sxolia/${guidSxoliou(GUID, 'P10', 'anatheorisi')}`]);
  assert.equal(e[sx].keimeno, 'Εφαρμόστηκε στην P10 — προς έλεγχο');
  assert.doesNotThrow(() => elegxosEnimerosis(GUID, e));
  assert.notEqual(guidSxoliou(GUID, 'P10', 'anatheorisi'), guidSxoliou(GUID, 'P11', 'anatheorisi'));
  assert.notEqual(guidSxoliou(GUID, 10, 'anatheorisi'), guidSxoliou(GUID, 10), 'άλλο κλειδί από PR #10');
  assert.throws(() => enimerosiProsElegxo({ guid: GUID, tora: 0 }), /ακριβώς ένα/);
  assert.throws(() => enimerosiProsElegxo({ guid: GUID, pr: 7, anatheorisi: 'P10', tora: 0 }), /ακριβώς ένα/);
  for (const an of ['P1', 'P100', 'p10', 'Π10', '../x']) assert.throws(() => enimerosiProsElegxo({ guid: GUID, anatheorisi: an, tora: 0 }), /άκυρο/);
  assert.throws(() => elegxosEnimerosis(GUID, { katastasi: PROS_ELEGXO, [sx]: { ...e[sx], keimeno: 'Εφαρμόστηκε στην P100 — προς έλεγχο' } }), /ΜΟΝΟ/);
});

test('ΘΕΜ-ΑΝΑΘ: issue κλειστό με αναθεώρηση ⇒ «Προς έλεγχο» + σχόλιο, μία φορά ανά (θέμα, αναθεώρηση), ποτέ από «Κλειστό»', async () => {
  const G2 = guidN(2);
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: eggrafi(), [G2]: eggrafi(G2) } });
  let tora = 10 * KATHE_KLEISIMO_MS;
  const r = rythmisi({ vasi });
  r.d.tora = () => tora;
  await gyrosGefyras(r.d);   // #101, #102
  vasi.dentro.kolokytha[G2].katastasi = 'Κλειστό';
  r.gh.kleistaAnath.set(101, 'P10').set(102, 'P10');
  tora += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).prosElegxo, 1);
  const t = vasi.dentro.kolokytha[GUID];
  assert.equal(t.katastasi, PROS_ELEGXO);
  assert.deepEqual(Object.values(t.sxolia).map(c => [c.uid, c.keimeno]), [[UID_GEFYRAS, 'Εφαρμόστηκε στην P10 — προς έλεγχο']]);
  assert.equal(vasi.dentro.kolokytha[G2].katastasi, 'Κλειστό', 'από «Κλειστό» ποτέ');
  assert.deepEqual(vasi.egrapse.map(([, g]) => g), [GUID]);
  tora += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).prosElegxo, 0, 'ίδια αναθεώρηση: τίποτα ξανά');
  // επαναφορά στη σελίδα ⇒ το issue ξανανοίγει· ίδια P10 δεν ξαναμετρά, νέα P11 ναι
  t.katastasi = 'Ανοιχτό';
  r.gh.kleistaAnath.delete(101);
  tora += KATHE_KLEISIMO_MS;
  await gyrosGefyras(r.d);
  assert.deepEqual(r.gh.anoixtikan.map(([n]) => n), [101]);
  r.gh.kleistaAnath.set(101, 'P10');
  tora += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).prosElegxo, 0, 'ίδιο (θέμα, αναθεώρηση)');
  r.gh.kleistaAnath.set(101, 'P11');
  tora += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).prosElegxo, 1);
  assert.equal(Object.keys(t.sxolia).length, 2);
  assert.ok(vasi.egrapse.every(([, , e]) => e.katastasi === PROS_ELEGXO && Object.keys(e).length === 2));
  assert.equal(r.gh.kleistikan.length, 1, 'μόνο το «Κλειστό» της σελίδας (#102) έκλεισε issue');
});

// ---- ΘΕΜ-ΑΡ: ο αριθμός του issue στη βάση (themata_ar/<έργο>/<guid> = n), για κάρτα και καρφίτσα ----
const meArithmous = (vasi, { sfalma = false } = {}) => Object.assign(vasi, {
  arithmoi: [],
  arithmos(ergo, guid, n) { if (sfalma) throw new Error('firebase: δίκτυο'); this.arithmoi.push([ergo, guid, n]); },
});

test('ΘΕΜ-ΑΡ: νέο θέμα ⇒ ο αριθμός γράφεται ΜΙΑ φορά, πριν από το Telegram· ο δεύτερος γύρος δεν ξαναγράφει', async () => {
  const vasi = meArithmous(pseytikiVasi({ kolokytha: { [GUID]: eggrafi() } }));
  const r = rythmisi({ vasi });
  const steile = r.d.steile;
  r.d.steile = async t => { assert.equal(vasi.arithmoi.length, 1, 'ο αριθμός πριν από το μήνυμα'); return steile(t); };
  assert.deepEqual(await gyrosGefyras(r.d), { nea: 1, kleistikan: 0, prosElegxo: 0, arithmoi: 1 });
  assert.deepEqual(vasi.arithmoi, [['kolokytha', GUID, 101]]);
  assert.equal(r.mnimi.pare(`kolokytha/${GUID}`).ar, 101);
  assert.deepEqual(await gyrosGefyras(r.d), { nea: 0, kleistikan: 0, prosElegxo: 0, arithmoi: 0 });
  assert.equal(vasi.arithmoi.length, 1);
});

test(`ΘΕΜ-ΑΡ: συμπλήρωση των παλιών θεμάτων από τη μνήμη, το πολύ ${ORIO_ARITHMON} ανά γύρο· άκυρα / ξένα έργα όχι`, async () => {
  const vasi = meArithmous(pseytikiVasi());
  const r = rythmisi({ vasi });
  for (let i = 1; i <= ORIO_ARITHMON + 3; i++) r.mnimi.vale(`kolokytha/${guidN(i)}`, { n: 200 + i, telegram: true, ...(i === 1 ? { kleisto: true } : {}) });
  r.mnimi.vale(`kolokytha/${guidN(90)}`, { akyro: true });
  r.mnimi.vale(`allo/${guidN(91)}`, { n: 5, telegram: true });
  r.mnimi.vale('kolokytha/oxi-guid', { n: 6, telegram: true });
  assert.equal((await gyrosGefyras(r.d)).arithmoi, ORIO_ARITHMON);
  assert.equal((await gyrosGefyras(r.d)).arithmoi, 3);
  assert.equal((await gyrosGefyras(r.d)).arithmoi, 0);
  assert.equal(vasi.arithmoi.length, ORIO_ARITHMON + 3);
  assert.ok(vasi.arithmoi.some(([, g, n]) => g === guidN(1) && n === 201), 'και τα κλειστά (φαίνονται με «Εμφάνιση κλειστών»)');
  assert.ok(vasi.arithmoi.every(([e, g, n]) => e === 'kolokytha' && /^[0-9a-f-]{36}$/.test(g) && n > 200));
});

test('ΘΕΜ-ΑΡ: αποτυχία εγγραφής του αριθμού δεν σταματά issue / Telegram· ξαναδοκιμάζει στον επόμενο γύρο', async () => {
  const vasi = meArithmous(pseytikiVasi({ kolokytha: { [GUID]: eggrafi() } }), { sfalma: true });
  const log = [];
  const r = rythmisi({ vasi });
  r.d.log = m => log.push(m);
  assert.deepEqual(await gyrosGefyras(r.d), { nea: 1, kleistikan: 0, prosElegxo: 0, arithmoi: 0 });
  assert.equal(r.minymata.length, 1);
  assert.ok(log.some(m => /#101 δεν γράφτηκε/.test(m)));
  vasi.arithmos = function (ergo, guid, n) { this.arithmoi.push([ergo, guid, n]); };
  assert.equal((await gyrosGefyras(r.d)).arithmoi, 1);
  assert.equal(r.minymata.length, 1, 'κανένα δεύτερο μήνυμα');
});

test('ΘΕΜ-ΑΡ πραγματικός πελάτης: ένα database:set στο /themata_ar/<έργο>/<guid> με αριθμό· τίποτε άλλο', () => {
  const kliseis = [];
  let grafthike;
  const fb = orismata => { kliseis.push(orismata); grafthike = JSON.parse(readFileSync(orismata[2], 'utf8')); };
  const v = vasiFirebase(fb);
  v.arithmos('kolokytha', GUID, 336);
  assert.deepEqual(kliseis.map(k => [k[0], k[1], k[3]]), [['database:set', `/themata_ar/kolokytha/${GUID}`, '--force']]);
  assert.equal(grafthike, 336);
  for (const [e, g, n] of [['../x', GUID, 1], ['kolokytha', 'x', 1], ['kolokytha', GUID, 0], ['kolokytha', GUID, 1.5], ['kolokytha', GUID, '7']]) {
    assert.throws(() => v.arithmos(e, g, n), /άκυρος αριθμός/);
  }
  assert.equal(kliseis.length, 1);
});

// ---- ΓΕΦ-ΑΝΘ-01 (#518): επανάληψη αναγνώσεων με backoff + jitter, όριο 120'', κωδικός + stderr του CLI ----
/** Σφάλμα όπως αυτό του firebase() στο koina.mjs (κωδικός, stderr ως πεδία). */
const sfalmaFb = (kodikos, stderr = '') => Object.assign(new Error(`firebase database:get απέτυχε:\n${stderr}`), { kodikos, sima: null, stderr, stdout: '' });
const LIXI_STDERR = "ΛΗΞΗ ΧΡΟΝΟΥ: δεν τελείωσε σε 120''· έκλεισε μαζί με ό,τι είχε ανοίξει";

/** Ψεύτικο firebase που αποτυγχάνει όσες φορές λέει το sfalmata και μετά απαντά· καταγράφει αναμονές και log. */
function pseytikoFb(sfalmata = [], timi = { [GUID]: true }) {
  const kliseis = [], anamones = [], log = [];
  const fb = (orismata, orio) => {
    kliseis.push({ orismata, orio });
    const s = sfalmata.shift();
    if (s) throw s;
    writeFileSync(orismata[orismata.indexOf('--output') + 1], JSON.stringify(timi));
  };
  const v = vasiFirebase(fb, { log: m => log.push(m), koimisou: async ms => { anamones.push(ms); }, tyxaio: () => 1 });
  return { v, kliseis, anamones, log };
}

test('ΓΕΦ-ΑΝΘ-01: όριο 120\'\' ανά κλήση· 3 προσπάθειες με exponential backoff και full jitter', () => {
  assert.equal(ORIO_FIREBASE_MS, 120_000);
  assert.deepEqual({ ...EPANALIPSI_ANAGNOSIS }, { prospatheies: 3, vasiMs: 5_000, megistoMs: 30_000 });
  assert.deepEqual([0, 1, 2, 3, 4].map(i => kathysterisi(i, () => 1)), [5_000, 10_000, 20_000, 30_000, 30_000], 'διπλασιάζεται, με ταβάνι');
  assert.equal(kathysterisi(2, () => 0), 0, 'full jitter: από 0');
  assert.equal(kathysterisi(1, () => 0.5), 5_000);
  assert.equal(kathysterisi(0, () => 7), 5_000, 'τύχη εκτός [0, 1] κόβεται');
});

test('ΓΕΦ-ΑΝΘ-01: κόλλημα → επανάληψη → επιτυχία· κάθε αποτυχία στο log με κωδικό και stderr', async () => {
  const { v, kliseis, anamones, log } = pseytikoFb([sfalmaFb(124, LIXI_STDERR), sfalmaFb(124, LIXI_STDERR)]);
  assert.deepEqual(await v.lista('kolokytha'), [GUID]);
  assert.equal(kliseis.length, 3);
  assert.ok(kliseis.every(k => k.orio === 120_000));
  assert.deepEqual(anamones, [5_000, 10_000], 'αναμονή ΑΝΑΜΕΣΑ στις προσπάθειες, όχι πριν από την πρώτη');
  assert.equal(log.length, 2);
  assert.match(log[0], /προσπάθεια 1\/3\): κωδικός 124 \(λήξη χρόνου\) · ΛΗΞΗ ΧΡΟΝΟΥ: δεν τελείωσε σε 120''/);
  assert.match(log[1], /^✗ firebase database:get \/themata\/kolokytha \(προσπάθεια 2\/3\)/);
});

test('ΓΕΦ-ΑΝΘ-01: κενό stderr → καταγράφεται ο κωδικός· μετά από 3 αποτυχίες σφάλμα με σταθερό κείμενο (για τον φύλακα του #488)', async () => {
  const { v, kliseis, log } = pseytikoFb([sfalmaFb(1), sfalmaFb(1), sfalmaFb(1)]);
  await assert.rejects(v.thema('kolokytha', GUID), e => {
    assert.equal(e.message, `firebase database:get /themata/kolokytha/${GUID} απέτυχε 3 φορές· κωδικός 1 · κενό stderr`);
    assert.equal(e.aitia.kodikos, 1);
    return true;
  });
  assert.equal(kliseis.length, 3);
  assert.equal(log.length, 3);
  assert.ok(log.every(m => m.endsWith('κωδικός 1 · κενό stderr')), 'ποτέ κενό μήνυμα');
  // ίδια αποτυχία δύο φορές = ΙΔΙΟ μήνυμα (ο φύλακας μετρά τα ίδια σφάλματα στη σειρά)
  const a = pseytikoFb([sfalmaFb(1), sfalmaFb(1), sfalmaFb(1)]), b = pseytikoFb([sfalmaFb(1), sfalmaFb(1), sfalmaFb(1)]);
  const m = async x => x.v.lista('kolokytha').catch(e => e.message);
  assert.equal(await m(a), await m(b));
});

test('ΓΕΦ-ΑΝΘ-01: οι ΕΓΓΡΑΦΕΣ δεν ξαναδοκιμάζονται (όλα ή τίποτα)· η ανάγνωση πριν από την εγγραφή ναι', async () => {
  const kliseis = [];
  let sfalmataGet = 1;
  const fb = orismata => {
    kliseis.push(orismata[0]);
    if (orismata[0] === 'database:get') {
      if (sfalmataGet-- > 0) throw sfalmaFb(124, LIXI_STDERR);
      writeFileSync(orismata[orismata.indexOf('--output') + 1], JSON.stringify('Ανοιχτό'));
      return;
    }
    throw sfalmaFb(2, 'Error: HTTP Error: 503');
  };
  const v = vasiFirebase(fb, { koimisou: async () => {}, tyxaio: () => 0 });
  await assert.rejects(v.prosElegxo('kolokytha', GUID, enimerosiProsElegxo({ guid: GUID, pr: 7, tora: 0 })), /503/);
  assert.deepEqual(kliseis, ['database:get', 'database:get', 'database:update'], 'ένα update, καμία επανάληψη');
  kliseis.length = 0;
  assert.throws(() => v.arithmos('kolokytha', GUID, 5), /503/);
  assert.deepEqual(kliseis, ['database:set']);
});

test('ΓΕΦ-ΑΝΘ-01: perigrafiSfalmatosFirebase — κωδικός πάντα, stderr σε μία γραμμή, χωρίς email', () => {
  assert.equal(perigrafiSfalmatosFirebase(sfalmaFb(124, `${LIXI_STDERR}\n`)), `κωδικός 124 (λήξη χρόνου) · ${LIXI_STDERR}`);
  assert.equal(perigrafiSfalmatosFirebase(sfalmaFb(1, '  \n ')), 'κωδικός 1 · κενό stderr');
  assert.equal(perigrafiSfalmatosFirebase(Object.assign(new Error('x'), { kodikos: null, sima: 'SIGTERM', stderr: '', stdout: 'Error: auth\nline 2' })), 'σήμα SIGTERM · Error: auth line 2');
  assert.equal(perigrafiSfalmatosFirebase(sfalmaFb(1, `Error: λογαριασμός ${EMAIL}`)), 'κωδικός 1 · Error: λογαριασμός (email κρυμμένο)');
  assert.equal(perigrafiSfalmatosFirebase(new SyntaxError('Unexpected token')), 'χωρίς κωδικό εξόδου · Unexpected token');
  assert.ok(perigrafiSfalmatosFirebase(sfalmaFb(1, 'α'.repeat(500))).length < 230);
});

test('ΓΕΦ-ΑΝΘ-01: ο γύρος — κόλλημα στη λίστα ξεπερνιέται χωρίς σφάλμα γύρου, ένα issue', async () => {
  let fores = 0;
  const fb = orismata => {
    const ex = orismata[orismata.indexOf('--output') + 1];
    if (orismata.includes('--shallow')) {
      if (fores++ === 0) throw sfalmaFb(124, LIXI_STDERR);
      return writeFileSync(ex, JSON.stringify({ [GUID]: true }));
    }
    writeFileSync(ex, JSON.stringify(eggrafi()));
  };
  const r = rythmisi({ vasi: vasiFirebase(fb, { koimisou: async () => {}, tyxaio: () => 0 }) });
  r.d.vasi.arithmos = () => {};
  assert.equal((await gyrosGefyras(r.d)).nea, 1);
  assert.equal(r.minymata.length, 1);
});

// ---------------- ΓΕΦ-ΛΥΘ-01: issues κλειστά στο GitHub · σελίδες κλειστών ----------------

test('ΓΕΦ-ΛΥΘ-01: issue κλειστό με το χέρι ⇒ kleisto χωρίς ανάγνωση της βάσης· όχι αν το θέμα είναι «Προς έλεγχο»', async () => {
  const G2 = guidN(2);
  const vasi = pseytikiVasi({ kolokytha: { [GUID]: eggrafi(), [G2]: eggrafi(G2) } });
  let tora = 10 * KATHE_KLEISIMO_MS;
  const r = rythmisi({ vasi });
  r.d.tora = () => tora;
  await gyrosGefyras(r.d);   // #101, #102
  r.mnimi.vale(`kolokytha/${G2}`, { prosElegxo: true });
  vasi.dentro.kolokytha[G2].katastasi = PROS_ELEGXO;
  r.mnimi.valeKleistaMexri(0);
  const zitithikan = [];
  r.gh.kleista = arg => { zitithikan.push(arg); return new Map([[101, { xeiro: true }], [102, { xeiro: true }]]); };
  vasi.zitithikan.length = 0;
  tora += KATHE_KLEISIMO_MS;
  assert.deepEqual(await gyrosGefyras(r.d), { nea: 0, kleistikan: 0, prosElegxo: 0, arithmoi: 0 });
  assert.equal(r.mnimi.pare(`kolokytha/${GUID}`).kleisto, true);
  assert.equal(r.mnimi.pare(`kolokytha/${GUID}`).kleistoGh, true);
  assert.ok(!r.mnimi.pare(`kolokytha/${G2}`).kleisto, '«Προς έλεγχο»: μένει στον έλεγχο, ώστε η επαναφορά να το ξανανοίγει');
  assert.ok(!vasi.zitithikan.some(z => z.startsWith(`kolokytha/${GUID}`)), 'καμία ανάγνωση της βάσης για το κλειστό');
  assert.equal(r.gh.kleistikan.length + r.gh.anoixtikan.length + vasi.egrapse.length, 0, 'ούτε κλείσιμο, ούτε άνοιγμα, ούτε εγγραφή');
  assert.equal(r.minymata.length, 2, 'κανένα νέο μήνυμα Telegram');
  // επόμενος έλεγχος: ζητά μόνο όσα άλλαξαν μετά τον προηγούμενο, με περιθώριο
  tora += KATHE_KLEISIMO_MS;
  await gyrosGefyras(r.d);
  assert.equal(zitithikan[0].since, null, 'πρώτη φορά: όλα');
  assert.equal(zitithikan[1].since, new Date(tora - KATHE_KLEISIMO_MS - PERITHORIO_KLEISTON_MS).toISOString());
});

test('ΓΕΦ-ΛΥΘ-01: κομμένη δόση ή σφάλμα ⇒ το «από τότε» δεν προχωρά', async () => {
  const gs = [1, 2, 3].map(guidN);
  const vasi = pseytikiVasi({ kolokytha: Object.fromEntries(gs.map(g => [g, eggrafi(g)])) });
  let tora = 10 * KATHE_KLEISIMO_MS;
  const r = rythmisi({ vasi });
  r.d.tora = () => tora;
  r.d.dosi = 1;
  await gyrosGefyras(r.d);
  const arxi = r.mnimi.kleistaMexri();
  assert.equal(arxi, tora, 'πρώτος γύρος χωρίς κλειστά: ολοκληρώθηκε');
  const zit = [];
  r.gh.kleista = arg => { zit.push(arg.since); return new Map([[101, { pr: 5 }], [102, { pr: 5 }]]); };
  tora += KATHE_KLEISIMO_MS;
  await gyrosGefyras(r.d);
  assert.equal(r.mnimi.kleistaMexri(), arxi, 'η δόση κόπηκε: τα υπόλοιπα ξαναζητούνται');
  tora += KATHE_KLEISIMO_MS;
  await gyrosGefyras(r.d);
  assert.equal(r.mnimi.kleistaMexri(), tora);
  r.gh.kleista = () => { throw new Error('δίκτυο'); };
  const prin = r.mnimi.kleistaMexri();
  tora += KATHE_KLEISIMO_MS;
  await gyrosGefyras(r.d);
  assert.equal(r.mnimi.kleistaMexri(), prin);
  const apo = new Date(arxi - PERITHORIO_KLEISTON_MS).toISOString();
  assert.deepEqual(zit, [apo, apo]);
});

test('ΓΕΦ-ΛΥΘ-01: kleistaOlaApo · gh.kleista διαβάζει όλες τις σελίδες (πάνω από 50) με since', () => {
  const kom = (number, extra = {}) => ({ number, stateReason: 'NOT_PLANNED', timelineItems: { nodes: [{ closer: null }] }, comments: { nodes: [] }, ...extra });
  assert.deepEqual([...kleistaOlaApo({ data: { repository: { issues: { nodes: [
    kom(1), kom(2, { timelineItems: { nodes: [{ closer: { __typename: 'PullRequest', number: 9, merged: true } }] } }),
  ] } } } })], [[2, { pr: 9 }], [1, { xeiro: true }]]);
  const selides = [Array.from({ length: 50 }, (_, i) => kom(i + 1)), Array.from({ length: 15 }, (_, i) => kom(i + 51))];
  const kl = [];
  const trexe = (cmd, args) => {
    kl.push(args);
    const s = args.includes('after=c1') ? 1 : 0;
    return { status: 0, stdout: JSON.stringify({ data: { repository: { issues: { pageInfo: { hasNextPage: s === 0, endCursor: 'c1' }, nodes: selides[s] } } } }) };
  };
  const m = ghThemata('YorgosPag/pagonis-elegxoi', trexe).kleista({ since: '2026-12-25T00:00:00.000Z' });
  assert.equal(m.size, 65);
  assert.deepEqual(m.get(65), { xeiro: true });
  assert.equal(kl.length, 2);
  assert.ok(kl.every(a => a.includes('since=2026-12-25T00:00:00.000Z')));
  assert.match(kl[0].find(a => a.startsWith('query=')), /filterBy: \{since: \$since\}/);
  assert.ok(!kl[0].some(a => a.startsWith('after=')));
  const pantaEpomeni = () => ({ status: 0, stdout: JSON.stringify({ data: { repository: { issues: { pageInfo: { hasNextPage: true, endCursor: 'x' }, nodes: [] } } } }) });
  assert.throws(() => ghThemata('a/b', pantaEpomeni).kleista(), new RegExp(String(ORIO_SELIDON * 50)));
  assert.ok(!kl.some(a => a.some(x => String(x).startsWith('since=null'))));
});

test('ΓΕΦ-ΛΥΘ-01: πελάτης βάσης — κάθε γύρο ΜΟΝΟ το /index/sha· οι όροφοι του index όλοι, αλλιώς σφάλμα', async () => {
  const G1 = 'A'.repeat(22);
  const dentro = {
    '/dedomena3d/kolokytha/index/sha': 'f'.repeat(64),
    '/dedomena3d/kolokytha/index/json': JSON.stringify({ orofoi: [{ id: 'P0' }, { id: 'P1' }] }),
    '/dedomena3d/kolokytha/orofoi/P0/json': JSON.stringify({ stoixeia: { [G1]: {} } }),
    '/dedomena3d/kolokytha/orofoi/P1/json': JSON.stringify({ stoixeia: {} }),
  };
  const kliseis = [];
  const fb = o => { kliseis.push(o[1]); writeFileSync(o[o.indexOf('--output') + 1], o[1] in dentro ? JSON.stringify(dentro[o[1]]) : ''); };
  const v = vasiFirebase(fb);
  assert.equal(await v.dedomenaSha('kolokytha'), 'f'.repeat(64));
  assert.deepEqual(kliseis, ['/dedomena3d/kolokytha/index/sha'], 'ούτε το json του index');
  assert.equal((await v.dedomenaOrofoi('kolokytha')).length, 2);
  assert.deepEqual(kliseis.slice(1), ['/dedomena3d/kolokytha/index/json', '/dedomena3d/kolokytha/orofoi/P0/json', '/dedomena3d/kolokytha/orofoi/P1/json']);
  delete dentro['/dedomena3d/kolokytha/orofoi/P1/json'];
  await assert.rejects(vasiFirebase(fb, { epanalipsi: { prospatheies: 1 } }).dedomenaOrofoi('kolokytha'), /λείπει ο όροφος «P1»/);
  await assert.rejects(v.dedomenaSha('../x'), /άκυρο έργο/);
  dentro['/dedomena3d/kolokytha/index/json'] = JSON.stringify({ orofoi: [{ id: '../x' }] });
  await assert.rejects(v.dedomenaOrofoi('kolokytha'), /άκυρος όροφος/);
});

test('ΓΕΦ-ΛΥΘ-01: ο γύρος της γέφυρας — sha μόνο κάθε KATHE_KLEISIMO_MS· βάση, μετά «λύθηκε;»· σφάλμα = log, όχι διακοπή', async () => {
  const G1 = 'A'.repeat(22), G2 = 'B'.repeat(22);
  let sha = 's1', orofoi = [JSON.stringify({ stoixeia: { [G1]: {}, [G2]: {} } })], sfalma = false, shaKliseis = 0;
  const vasi = Object.assign(pseytikiVasi(), {
    dedomenaSha: async () => { shaKliseis++; if (sfalma) throw new Error('δίκτυο'); return sha; },
    dedomenaOrofoi: async () => orofoi,
  });
  const etiketes = [], sxolia = [];
  const gh = Object.assign(pseytikoGh(), {
    anoixta: () => [{ number: 7, body: `**Στοιχεία (GlobalId)**: 1\n- \`${G1}\`\n`, labels: [] }, { number: 8, body: `**Στοιχεία (GlobalId)**: 1\n- \`${G1}\`\n`, labels: [] }],
    sxolio: (n, k) => sxolia.push([n, k]),
    etiketa: (n, e, nai) => etiketes.push([n, nai]),
  });
  const logs = [];
  let t = 10 * KATHE_KLEISIMO_MS;
  const r = rythmisi({ vasi, gh });
  r.d.log = m => logs.push(m);
  r.d.tora = () => t;
  r.mnimi.vale(`kolokytha/${GUID}`, { n: 7 });
  assert.equal((await gyrosGefyras(r.d)).lythike, 0);
  assert.equal(r.mnimi.lythike('kolokytha').sha, 's1');
  sha = 's2'; orofoi = [JSON.stringify({ stoixeia: { [G2]: {} } })];
  const prin = shaKliseis;
  t += KATHE_THEMATA_MS;
  await gyrosGefyras(r.d);
  assert.equal(shaKliseis, prin, 'γύρος μέσα στα 5 λεπτά: καμία ανάγνωση του sha');
  t += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).lythike, 1);
  assert.deepEqual(etiketes, [[7, true]], 'μόνο το issue του έργου (το 8 δεν είναι θέμα της μνήμης)');
  assert.equal(sxolia.length, 1);
  assert.equal(gh.kleistikan.length, 0, 'ποτέ κλείσιμο');
  sfalma = true;
  t += KATHE_KLEISIMO_MS;
  assert.equal((await gyrosGefyras(r.d)).lythike, 0);
  assert.ok(logs.some(m => /✗ λύθηκε; kolokytha: δίκτυο/.test(m)));
});

test('ΓΕΦ-ΛΥΘ-01: issue κλειστό στο GitHub που ξανάνοιξε ⇒ βγαίνει από το kleisto (ξανά σε έλεγχο)', async () => {
  const gh = Object.assign(pseytikoGh(), { anoixta: () => [{ number: 7, body: '', labels: [] }] });
  const r = rythmisi({ gh });
  r.mnimi.vale(`kolokytha/${GUID}`, { n: 7, kleisto: true, kleistoGh: true });
  r.mnimi.vale(`kolokytha/${guidN(2)}`, { n: 9, kleisto: true, kleistoGh: true });
  r.mnimi.vale(`kolokytha/${guidN(3)}`, { n: 7, kleisto: true });   // κλειστό από τη σελίδα: όχι
  await gyrosGefyras(r.d);
  assert.equal(r.mnimi.pare(`kolokytha/${GUID}`).kleisto, false);
  assert.equal(r.mnimi.pare(`kolokytha/${guidN(2)}`).kleisto, true, 'ακόμη κλειστό στο GitHub');
  assert.equal(r.mnimi.pare(`kolokytha/${guidN(3)}`).kleisto, true);
});
