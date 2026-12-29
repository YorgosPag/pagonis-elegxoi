// Πρόχειρο 3D (ADR-0044): φράγματα, μία εγγραφή, και ο γύρος του αυτόματου. Φτιαχτά αρχεία, βάση στη μνήμη, καμία σύνδεση.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { afterEach, describe, test } from 'node:test';
import { KLEIDI_PROXEIROU, idiaVasi, proxeiroPouIsxyei, shaZontanis } from '../../public/proxeiro_sxima.js';
import { anevaseDiafora } from '../diafora_montelou.mjs';
import { ANEVASMA_MS, orioPaketou, trexePaketo } from '../proxeiro_ektelesi.mjs';
import { KODIKOS_FRAGMATOS, gyrosProxeirou } from '../proxeiro_gyros.mjs';
import { Fragma, anevaseProxeiro, rythmiseisProxeirou } from '../proxeiro_paketo.mjs';
import { trexeAsygxrona } from '../ektelesi_asygxrona.mjs';
import { mePrososrinoAsync } from '../proxeiro_rythmiseis.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
const fakeloi = [];
afterEach(() => { for (const f of fakeloi.splice(0)) rmSync(f, { recursive: true, force: true }); });

/** Βάση στη μνήμη, με διαδρομές κάτω από το έργο όπως στο vasi_montelou.mjs. */
function vasi() {
  const o = {}, grafes = [];
  const vale = (d, v) => { const m = d.split('/'), t = m.pop(); let x = o; for (const k of m) x = x[k] ??= {}; if (v === null) delete x[t]; else x[t] = structuredClone(v); };
  return {
    o, grafes,
    diavase: d => structuredClone(d.split('/').reduce((x, k) => x?.[k], o) ?? null),
    async diavaseMazi(d) { return this.diavase(d); },
    kleidia: d => Object.keys(d.split('/').reduce((x, k) => x?.[k], o) ?? {}),
    orise: (d, v) => { grafes.push(['orise', d]); vale(d, v); },
    enimerose: a => { grafes.push(['enimerose', ...Object.keys(a)]); for (const [d, v] of Object.entries(a)) vale(d, v); },
  };
}

function stisimo() {
  const F = mkdtempSync(join(tmpdir(), 'prox-')), p = a => join(F, a), b = vasi();
  fakeloi.push(F);
  const ifc = { 'zA.ifc': 'ζωντανό Α', 'zB.ifc': 'ζωντανό Β', 'nA.ifc': 'νέο Α', 'nB.ifc': 'νέο Β' };
  for (const [a, t] of Object.entries(ifc)) writeFileSync(p(a), t);
  const pigi = (A, B) => ({ ktiria: [{ ktirio: 'Α', arxeio: 'a', sha256: sha(A) }, { ktirio: 'Β', arxeio: 'b', sha256: sha(B) }] });
  const t = {
    F, p, b, kliseis: [], r: { fakelos: F, python: 'x', pagonis_bim: 'x', orio_efygan: 300, orio_mb: 8 },
    synopsi: { nea: 1, efygan: 2, allaxan: 3, idia: 9 }, status: 0, n: 0, glb: 'glb',
    zontani: (A = ifc['zA.ifc'], B = ifc['zB.ifc']) => anevaseDiafora({ index: '{}', pigi: JSON.stringify(pigi(A, B)) }, b, { onoma: `m${t.n++}` }),
    // κάθε κτίριο με αναφορά της πύλης που περνά· `pyli` αλλάζει ό,τι γράφει
    etoimo: (ktiria = [{ ktirio: 'Α', arxeio: 'nA.ifc', sha256: sha(ifc['nA.ifc']), zontano: 'zA.ifc' }], etoimo = true, pyli = {}) => {
      for (const k of ktiria) writeFileSync(p(`pyli_${k.arxeio.replace(/\W/g, '')}.json`), JSON.stringify({ vathmida: 'procheiri', perna: true, sha256_ifc: k.sha256, vasi: { sha256_ifc: sha(readFileSync(p(k.zontano))) }, synolo: { stamatoun: 0 }, ...pyli }));
      writeFileSync(p('etoimo.json'), JSON.stringify({ etoimo, ktiria: ktiria.map(k => ({ pyli: `pyli_${k.arxeio.replace(/\W/g, '')}.json`, ...k })) }));
    },
    paketo: ({ ktiria, exodos }) => {
      t.kliseis.push(ktiria);
      if (t.status) return { status: t.status, minima: 'λόγος', synexizetai: t.synexizetai };
      mkdirSync(exodos, { recursive: true });
      const orofoi = [{ arxeio: `${ktiria[0].onoma}_-1.glb`, sha256: sha(t.glb) }];
      writeFileSync(join(exodos, orofoi[0].arxeio), t.glb);
      writeFileSync(join(exodos, 'paketo.json'), JSON.stringify({ v: 1, ktiria: [{ ktirio: ktiria[0].onoma, synopsi: t.synopsi, orofoi, simeio: t.simeio }] }));
      return { status: 0 };
    },
    anevase: () => anevaseProxeiro(t.r, b, { exodos: p(`ex${t.n++}`), paketo: t.paketo }),
  };
  t.zontani(); t.etoimo();
  b.grafes.length = 0;
  return t;
}
const fragma = re => e => e instanceof Fragma && re.test(e.message);

describe('ανέβασμα', () => {
  test('μία εγγραφή, μόνο στο δικό του κλειδί, με τα sha256 και των δύο κτιρίων', async () => {
    const t = stisimo(), prin = structuredClone(t.b.o);
    const a = await t.anevase();
    assert.equal(a.katastasi, 'anevike');
    assert.deepEqual(a.synopsi, { nea: 1, efygan: 2, allaxan: 3 });
    assert.deepEqual(t.b.grafes, [['orise', KLEIDI_PROXEIROU]]);
    const { proxeiro, ...alla } = t.b.o;
    assert.deepEqual(alla, prin, 'η εγκεκριμένη έκδοση δεν αλλάζει');
    const info = JSON.parse(proxeiro.info);
    assert.deepEqual(info.vasi, { Α: sha('ζωντανό Α'), Β: sha('ζωντανό Β') });
    assert.deepEqual(info.neo, { Α: sha('νέο Α'), Β: sha('ζωντανό Β') });
    assert.deepEqual(info.onomata, { Α: 'K1' });
    assert.deepEqual(Object.keys(info.kommatia), ['paketo', 'K1_-1']);
    const glb = JSON.parse(proxeiro.k['k_K1_-1']);
    assert.equal(gunzipSync(Buffer.from(glb.gz, 'base64')).toString(), 'glb');
    assert.equal(glb.sha, info.kommatia['K1_-1']);
  });

  test('το ίδιο πρόχειρο δεν ξαναγράφεται, το πιο νέο αντικαθιστά το παλιό', async () => {
    const t = stisimo();
    await t.anevase();
    t.b.grafes.length = 0;
    assert.equal((await t.anevase()).katastasi, 'idio');
    assert.deepEqual(t.b.grafes, []);
    t.simeio = [1, 2, 3];   // ίδια IFC και ίδια πλήθη, άλλο περιεχόμενο: νεότερο pagonis-bim
    assert.equal((await t.anevase()).katastasi, 'anevike');
    assert.match(gunzipSync(Buffer.from(JSON.parse(t.b.o.proxeiro.k.k_paketo).gz, 'base64')).toString(), /"simeio":\[1,2,3\]/);
    t.glb = 'άλλο glb';
    assert.equal((await t.anevase()).katastasi, 'anevike');
    assert.equal((await t.anevase()).katastasi, 'idio');
    t.etoimo([{ ktirio: 'Β', arxeio: 'nB.ifc', sha256: sha('νέο Β'), zontano: 'zB.ifc' }]);
    assert.equal((await t.anevase()).katastasi, 'anevike');
    assert.deepEqual(Object.keys(t.b.o.proxeiro.k).sort(), ['k_K1_-1', 'k_paketo']);
    assert.deepEqual(JSON.parse(t.b.o.proxeiro.info).onomata, { Β: 'K1' });
  });

  test('το πακέτο δεν περιμένει την ανάγνωση της βάσης, και τίποτα δεν γράφεται πριν τελειώσουν και τα δύο', async () => {
    const t = stisimo(), diavase = t.b.diavaseMazi.bind(t.b);
    let vgike, afise;
    const paketo = new Promise(ok => { vgike = ok; }), vasi = new Promise(ok => { afise = ok; }), p = t.paketo;
    t.paketo = x => { const r = p(x); vgike(); return r; };
    t.b.diavaseMazi = async d => { await vasi; return diavase(d); };
    const a = t.anevase();
    await paketo;
    assert.deepEqual(t.b.grafes, []);
    afise();
    assert.equal((await a).katastasi, 'anevike');
  });

  test('ανάγνωση που αποτυγχάνει: περιμένει το πακέτο να κλείσει, δεν γράφει τίποτα και ξαναδοκιμάζεται', async () => {
    const t = stisimo(), p = t.paketo;
    let ekleise = false;
    t.paketo = async x => { await new Promise(ok => setTimeout(ok, 30)); ekleise = true; return p(x); };
    t.b.diavaseMazi = async () => { throw new Error('χωρίς δίκτυο'); };
    await assert.rejects(t.anevase(), e => !(e instanceof Fragma) && /χωρίς δίκτυο/.test(e.message));
    assert.ok(ekleise);
    assert.deepEqual(t.b.grafes, []);
  });

  test('όταν η πλήρης έκδοση είναι το ίδιο IFC, το πρόχειρο φεύγει', async () => {
    const t = stisimo();
    await t.anevase();
    t.zontani('νέο Α');
    assert.equal((await t.anevase()).katastasi, 'keno');
    assert.equal(t.b.o.proxeiro, undefined);
  });

  test('καμία αλλαγή: δεν μένει πρόχειρο', async () => {
    const t = stisimo();
    await t.anevase();
    writeFileSync(t.p('nB.ifc'), 'νέο Β');
    t.etoimo([{ ktirio: 'Β', arxeio: 'nB.ifc', sha256: sha('νέο Β'), zontano: 'zB.ifc' }]);
    t.synopsi = { nea: 0, efygan: 0, allaxan: 0, idia: 9 };
    assert.equal((await t.anevase()).katastasi, 'keno');
    assert.equal(t.b.o.proxeiro, undefined);
  });
});

describe('φράγματα: δεν ανεβαίνει, μένει ό,τι φαινόταν', () => {
  const A = { ktirio: 'Α', arxeio: 'nA.ifc', sha256: sha('νέο Α'), zontano: 'zA.ifc' };
  const periptoseis = [
    ['νέο IFC που δεν αντιγράφτηκε ολόκληρο', t => writeFileSync(t.p('nA.ifc'), 'νέο'), /άλλο sha256/],
    ['νέο IFC που λείπει', t => rmSync(t.p('nA.ifc')), /λείπει το νέο IFC/],
    ['πύλη που δεν γράφτηκε', t => t.etoimo([{ ...A, pyli: undefined }]), /δεν γράφει την αναφορά/],
    ['πύλη που λείπει', t => rmSync(t.p('pyli_nAifc.json')), /λείπει η αναφορά/],
    ['πύλη που δεν διαβάζεται', t => writeFileSync(t.p('pyli_nAifc.json'), '{'), /δεν διαβάζεται/],
    ['πύλη με νέα λάθη', t => t.etoimo(undefined, true, { perna: false, synolo: { stamatoun: 7 } }), /δεν το περνά, νέα λάθη 7/],
    ['πύλη χωρίς απάντηση', t => t.etoimo(undefined, true, { perna: undefined, synolo: undefined }), /άγνωστο πόσα/],
    ['πύλη για άλλο IFC', t => t.etoimo(undefined, true, { sha256_ifc: sha('x') }), /για άλλο IFC/],
    ['πύλη με άλλη βάση', t => t.etoimo(undefined, true, { vasi: { sha256_ifc: sha('x') } }), /δεν συγκρίθηκε με τη ζωντανή/],
    ['πύλη άλλης βαθμίδας', t => t.etoimo(undefined, true, { vathmida: 'episimi', vasi: null }), /πρόχειρη βαθμίδα/],
    ['βάση που δεν είναι η ζωντανή έκδοση', t => { writeFileSync(t.p('zA.ifc'), 'παλιό'); t.etoimo(); }, /δεν είναι το IFC της ζωντανής/],
    ['πολλά στοιχεία που έφυγαν', t => { t.status = 3; }, /λόγος/],
    ['πολύ μεγάλο πρόχειρο', t => { t.r.orio_mb = 0; }, /όριο 0 MB/],
    ['κτίριο που δεν υπάρχει', t => t.etoimo([{ ktirio: 'Γ', arxeio: 'nA.ifc', sha256: sha('νέο Α'), zontano: 'zA.ifc' }]), /δεν υπάρχει στο ζωντανό/],
    ['αρχείο έξω από τον φάκελο', t => writeFileSync(t.p('etoimo.json'), JSON.stringify({ etoimo: true, ktiria: [{ ...A, arxeio: '../nA.ifc' }] })), /δεν είναι όνομα αρχείου/],
  ];
  for (const [onoma, xalase, re] of periptoseis) {
    test(onoma, async () => {
      const t = stisimo();
      t.etoimo([{ ktirio: 'Β', arxeio: 'nB.ifc', sha256: sha('νέο Β'), zontano: 'zB.ifc' }]);
      await t.anevase();
      const prin = structuredClone(t.b.o);
      t.etoimo(); xalase(t);
      await assert.rejects(t.anevase(), fragma(re));
      assert.deepEqual(t.b.o, prin);
    });
  }

  test('αποτυχία της εντολής δεν είναι φράγμα: ξαναδοκιμάζεται', async () => {
    const t = stisimo();
    t.status = 2;
    await assert.rejects(t.anevase(), e => !(e instanceof Fragma) && /λόγος/.test(e.message));
    assert.equal(t.b.o.proxeiro, undefined);
  });

  test('πακέτο που κόπηκε αλλά προχώρησε: ούτε φράγμα ούτε εγγραφή, βγαίνει ως «συνεχίζεται»', async () => {
    const t = stisimo();
    t.status = 124;
    t.synexizetai = true;
    await assert.rejects(t.anevase(), e => e.synexizetai === true && !(e instanceof Fragma));
    assert.equal(t.b.o.proxeiro, undefined);
  });

  test('χωρίς «έτοιμο» δεν διαβάζεται ούτε η βάση', async () => {
    const t = stisimo();
    t.etoimo(undefined, false);
    t.b.diavase = t.b.diavaseMazi = () => assert.fail('διάβασε τη βάση');
    assert.equal((await t.anevase()).katastasi, 'kanena');
  });
});

test('η σελίδα δέχεται το πρόχειρο μόνο πάνω στα δικά του IFC, και για τα δύο κτίρια', async () => {
  const t = stisimo(), pigi = (A, B) => ({ ktiria: [{ ktirio: 'Α', sha256: sha(A) }, { ktirio: 'Β', sha256: sha(B) }] });
  await t.anevase();
  const { info } = t.b.o.proxeiro;
  assert.equal(proxeiroPouIsxyei(info, pigi('ζωντανό Α', 'ζωντανό Β')).onomata.Α, 'K1');
  assert.equal(proxeiroPouIsxyei(info, pigi('ζωντανό Α', 'άλλο')), null);
  assert.equal(proxeiroPouIsxyei(info, pigi('άλλο', 'ζωντανό Β')), null);
  for (const x of [null, undefined, '', '{', '{"v":99}', 'null']) assert.equal(proxeiroPouIsxyei(x, pigi('ζωντανό Α', 'ζωντανό Β')), null);
  assert.equal(shaZontanis({ sha256: 'x' }), null);
  assert.equal(idiaVasi({}, {}), false);
});

describe('ρυθμίσεις', () => {
  const p = process.execPath, r = { fakelos: p, python: p, pagonis_bim: p };
  test('κλειστό από προεπιλογή, ανοίγει μόνο με true', () => {
    for (const x of [null, r, { ...r, energo: false }, { ...r, energo: 'true' }]) assert.equal(rythmiseisProxeirou(x), null);
    assert.equal(rythmiseisProxeirou({ ...r, energo: true }).orio_efygan, 300);
    assert.equal(rythmiseisProxeirou(r, null, { kleisto: true }).fakelos, p);
  });
  test('Python από το glb_klasi, όρια από το config, λάθος τιμή = σφάλμα', () => {
    const t = rythmiseisProxeirou({ energo: true, fakelos: p, orio_efygan: 5 }, { python: p, pagonis_bim: p });
    assert.deepEqual([t.python, t.orio_efygan, t.orio_mb], [p, 5, 8]);
    assert.throws(() => rythmiseisProxeirou({ energo: true, fakelos: 'x' }), /fakelos/);
    assert.throws(() => rythmiseisProxeirou({ ...r, energo: true, orio_mb: '8' }), /orio_mb/);
    assert.equal(t.orio_paketou_s, 240);
    assert.equal(rythmiseisProxeirou({ ...r, energo: true, orio_paketou_s: 90, orio_paketou_logos: 'δοκιμή' }).orio_paketou_s, 90);
    for (const orio_paketou_logos of [undefined, ' ', 5]) assert.throws(() => rythmiseisProxeirou({ ...r, energo: true, orio_paketou_s: 90, orio_paketou_logos }), /orio_paketou_logos/);
  });
});

describe('αυτόματο', () => {
  function gyros() {
    const F = mkdtempSync(join(tmpdir(), 'proxg-')), logs = [];
    fakeloi.push(F);
    const t = { F, logs, n: 0, tora: 1e9, r: { energo: true, fakelos: F }, script: () => { t.n++; return '✓ Ανέβηκε'; } };
    t.trexe = () => gyrosProxeirou({ id: 'dokimi', r: t.r, indexMontelou: join(F, 'index.json'), fakelosKatastasis: F, kodikas: t.kodikas, script: () => t.script(), log: m => logs.push(m), tora: t.tora });
    return t;
  }
  const etoimo = (t, x) => writeFileSync(join(t.F, 'etoimo.json'), x);

  test('κλειστός διακόπτης ή κανένα πρόχειρο: δεν τρέχει τίποτα', () => {
    const t = gyros();
    assert.equal(t.trexe(), 'kanena');
    etoimo(t, 'α');
    t.r = { ...t.r, energo: false };
    assert.equal(t.trexe(), 'kleisto');
    t.r = null;
    assert.equal(t.trexe(), 'kleisto');
    assert.equal(t.n, 0);
  });

  test('νέα αναφορά της πύλης για το ίδιο πρόχειρο: δοκιμάζεται ξανά', () => {
    const t = gyros();
    etoimo(t, JSON.stringify({ etoimo: true, ktiria: [{ pyli: 'p.json' }, {}] }));
    assert.deepEqual([t.trexe(), t.trexe()], ['etrexe', 'idio']);
    writeFileSync(join(t.F, 'p.json'), '{"perna":true}');
    assert.deepEqual([t.trexe(), t.trexe()], ['etrexe', 'idio']);
  });

  test('μία φορά για κάθε πρόχειρο, και ξανά όταν αλλάξει το πρόχειρο ή η ζωντανή έκδοση', () => {
    const t = gyros();
    etoimo(t, 'α');
    assert.deepEqual([t.trexe(), t.trexe()], ['etrexe', 'idio']);
    etoimo(t, 'β');
    assert.equal(t.trexe(), 'etrexe');
    writeFileSync(join(t.F, 'index.json'), 'νέα έκδοση');
    assert.equal(t.trexe(), 'etrexe');
    assert.equal(t.n, 3);
  });

  test('ξανά όταν αλλάξει ο κώδικας που φτιάχνει το πακέτο, όχι για άσχετα αρχεία', () => {
    const t = gyros();
    etoimo(t, 'α');
    t.kodikas = join(t.F, 'src');
    mkdirSync(join(t.kodikas, 'paketo'), { recursive: true });
    writeFileSync(join(t.kodikas, 'paketo', 'a.py'), '1');
    assert.deepEqual([t.trexe(), t.trexe()], ['etrexe', 'idio']);
    writeFileSync(join(t.kodikas, 'paketo', 'a.pyc'), 'x');
    assert.equal(t.trexe(), 'idio');
    writeFileSync(join(t.kodikas, 'paketo', 'a.py'), '12');
    assert.deepEqual([t.trexe(), t.trexe()], ['etrexe', 'idio']);
  });

  test('κόπηκε αλλά προχώρησε: συνεχίζει στον επόμενο γύρο, ως έξι φορές στη σειρά', () => {
    const t = gyros();
    etoimo(t, 'α');
    const kopike = () => { t.n++; throw Object.assign(new Error('συνεχίζεται'), { synexizetai: 'x' }); };
    t.script = kopike;
    assert.deepEqual([1, 2, 3, 4, 5, 6].map(() => t.trexe()), Array(6).fill('synexizetai'));
    assert.deepEqual([t.trexe(), t.trexe()], ['apetyxe', 'anamoni']);
    etoimo(t, 'β');
    assert.equal(t.trexe(), 'synexizetai', 'νέο πρόχειρο μετρά από την αρχή');
    t.script = () => '✓ Ανέβηκε';
    assert.deepEqual([t.trexe(), t.trexe()], ['etrexe', 'idio']);
  });

  test('φράγμα: γράφεται μία φορά και δεν ξαναδοκιμάζεται· άλλη αποτυχία: κάθε 10 λεπτά', () => {
    const t = gyros();
    etoimo(t, 'α');
    t.script = () => { t.n++; throw Object.assign(new Error('έφυγαν πολλά'), { kodikos: KODIKOS_FRAGMATOS }); };
    assert.deepEqual([t.trexe(), t.trexe()], ['apetyxe', 'idio']);
    assert.equal(t.logs.length, 1);
    etoimo(t, 'β');
    t.script = () => { t.n++; throw new Error('δίκτυο'); };
    assert.deepEqual([t.trexe(), t.trexe()], ['apetyxe', 'anamoni']);
    t.tora += 11 * 60_000;
    assert.equal(t.trexe(), 'apetyxe');
    assert.equal(t.logs.length, 2, 'ίδιο μήνυμα δεν ξαναγράφεται');
  });
});

test('ο γύρος καλεί το πρόχειρο τελευταίο, και κανένα άλλο script δεν γράφει στο κλειδί του', () => {
  const s = a => readFileSync(new URL(`../${a}`, import.meta.url), 'utf8'), g = s('sygxronismos.mjs');
  assert.ok(g.indexOf('gyrosProxeirou({') > g.indexOf('const ti = ergo(id, id === selida)'));
  assert.ok(existsSync(new URL('../proxeiro.mjs', import.meta.url)));
  assert.doesNotMatch(s('montela.mjs') + s('diafora_montelou.mjs'), /proxeiro/i);
});

test('προσωρινός φάκελος: ζει όσο τρέχει η δουλειά και σβήνεται και σε σφάλμα', async () => {
  let f;
  await assert.rejects(mePrososrinoAsync(async x => { f = x; await null; assert.ok(existsSync(x)); throw new Error('δοκιμή'); }), /δοκιμή/);
  assert.ok(!existsSync(f));
});

test('ασύγχρονη εκτέλεση: κωδικός, έξοδος και όριο χρόνου όπως στη σύγχρονη', async () => {
  const r = await trexeAsygxrona(process.execPath, ['-e', 'console.log("ναι");console.error("όχι");process.exitCode=4'], 20_000);
  assert.deepEqual([r.status, r.stdout.trim(), r.stderr.trim()], [4, 'ναι', 'όχι']);
  assert.equal((await trexeAsygxrona(process.execPath, ['-e', 'setInterval(()=>{},1000)'], 300)).status, 124);
});

describe('όριο χρόνου του πακέτου', () => {
  const r = { orio_paketou_s: 240, orio_efygan: 300, python: 'python', pagonis_bim: 'src' }, eisodos = { exodos: 'x', ktiria: [{ onoma: 'K1', zontano: 'a', neo: 'b' }] };
  function apothiki() { const F = mkdtempSync(join(tmpdir(), 'proxa-')); fakeloi.push(F); return F; }
  const trexe = (F, x, epiloges = {}) => trexePaketo(r, F, { trexe: async (...a) => { x.orismata = a; x.kane?.(); return x; }, orio: () => 100_000, log: () => {}, ...epiloges })(eisodos);

  test('η παράμετρος, και ποτέ περισσότερο από όσο μένει στον γύρο', () => {
    assert.equal(orioPaketou(r, { orioGyrou: NaN, perase: 1e9 }), 240_000);
    assert.equal(orioPaketou(r, { orioGyrou: 300_000, perase: 5_000 }), 240_000);
    assert.equal(orioPaketou(r, { orioGyrou: 300_000, perase: 100_000 }), 300_000 - 100_000 - ANEVASMA_MS);
  });

  test('λήξη με κάτι νέο στην αποθήκη = συνεχίζεται· χωρίς τίποτα νέο, ή με μισή εγγραφή = αποτυχία', async () => {
    const F = apothiki();
    const p = await trexe(F, { status: 124, stderr: 'ΛΗΞΗ', kane: () => { mkdirSync(join(F, 'ktiria', 'k1'), { recursive: true }); } });
    assert.deepEqual([p.status, p.synexizetai], [124, true]);
    assert.equal((await trexe(F, { status: 124, stderr: 'ΛΗΞΗ' })).synexizetai, undefined);
    const misi = await trexe(F, { status: 124, stderr: 'ΛΗΞΗ', kane: () => { mkdirSync(join(F, 'ktiria', '_miso', 'k'), { recursive: true }); writeFileSync(join(F, 'a.tmp'), ''); } });
    assert.deepEqual([misi.synexizetai, misi.minima], [undefined, 'ΛΗΞΗ']);
  });

  test('άλλος κωδικός περνά όπως είναι, και χωρίς χρόνο δεν ξεκινά', async () => {
    const x = { status: 3, stderr: 'έφυγαν πολλά', kane: () => {} };
    assert.deepEqual(await trexe(apothiki(), x), { status: 3, minima: 'έφυγαν πολλά' });
    assert.equal(x.orismata[2], 100_000);
    const y = { status: 0 };
    assert.equal((await trexe(apothiki(), y, { orio: () => -1 })).status, 124);
    assert.equal(y.orismata, undefined);
  });
});
