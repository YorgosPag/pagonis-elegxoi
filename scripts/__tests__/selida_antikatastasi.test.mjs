// Πακέτο που αντικαθιστά στοιχεία του κτιρίου (ADR-0028) στην αληθινή σελίδα (Chromium, φανταστικά δεδομένα): ένα κέλυφος γύρω από την
// κολόνα του 1ου ορόφου στη θέση της. Ακτίνα, κλείσιμο από το μενού, σύνδεσμος προς την κολόνα, πακέτο που δεν φορτώνει.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { ftiaxeSyndesmoStoixeiou } from '../../public/v3/syndesmos_stoixeiou.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const LY = 'ΣΤΡΩΣΗ_ΚΕΛΥΦΟΣ', KOLONA = '0Pgh1x0'.padEnd(22, 'Q'), KELYFOS = '1002'.padEnd(22, 'B');
const lathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));
/** Τι χτυπά οριζόντια ακτίνα προς την κολόνα, και τι φαίνεται από τα δύο. */
const EIKONA = `const e = __v3.eswteriko, o = e.camera.position.clone().set(0.1, 1.4, 20), d = o.clone().set(0, 0, -1), kr = (f, i) => !e.FL.get(f)?.kat || e.FL.get(f).kat.get(i, e.kryfo);
  const h = e.aktina(null, o, d, { xorisTomes: true }).map(x => x.k);
  return { kelyfos: h.includes('pak#0'), kolona: h.includes('1#0'), kryfa: [kr('pak', 0), kr('1', 0)], metrimena: __v3.oratotita.katastasi().kryfa };`;

function vasi({ xalasmeno = false } = {}) {
  const v = pseytikiVasi({ dedomena3d: true }), kl = `montela/${PROEPILOGI}`, ix = JSON.parse(v[`${kl}/index`]), bb = [-1.2, 0, -6.2, 1.2, 3, -3.8];
  const ylika = [{ layer: LY, layer_rgb: '#c0c0b0', yliko_rgb: '#c0c0b0', tzami: false, kleisto: true }];
  const b = glb([{ n: 'ΚΕΛΥΦΟΣ_1', gid: KELYFOS, y: 0, bb }], ylika), sha = createHash('sha256').update(b).digest('hex');
  v[`${kl}/pak`] = JSON.stringify({ sha, b64: b.toString('base64') });
  ix.orofoi.push({ id: 'pak', onoma: 'Κέλυφος', stathmes: {}, bbox: bb, trigwna: 12, sha256: xalasmeno ? '0'.repeat(64) : sha });
  ix.materials.push(...ylika);
  ix.synoda = [{ paketo: 'pak', me: ['1'], epipeda: [LY], antikathista: [KOLONA] }];
  ix.arxika_epipeda = { [LY]: ['1'] };
  v[`${kl}/index`] = JSON.stringify(ix);
  return v;
}

test('όσο φαίνεται το πακέτο η κολόνα δεν υπάρχει για την ακτίνα· κλείνει από το μενού και γυρίζει', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasi(), query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('pak').length && __v3.stoixeia('1').length && document.querySelector('#v3layers [data-l3="${LY}"]')`, 'όροφος και πακέτο');
    assert.deepEqual(await s.trexe(EIKONA), { kelyfos: true, kolona: false, kryfa: [false, true], metrimena: 0 });
    await s.klik(`#v3layers [data-l3="${LY}"]`);
    await s.perimene(`__v3.oratotita.komvos({ ly: '${LY}' }) === 'false'`, 'το επίπεδο έκλεισε');
    const k = await s.trexe(EIKONA);
    assert.deepEqual([k.kelyfos, k.kolona, k.kryfa], [false, true, [true, false]]);
    await s.klik(`#v3layers [data-l3="${LY}"]`);
    await s.perimene(`__v3.oratotita.komvos({ ly: '${LY}' }) === 'true'`, 'το επίπεδο άνοιξε');
    await s.trexe(`await __v3.orofos('2', 'one');`);
    assert.deepEqual((await s.trexe(EIKONA)).kryfa, [false, false], 'το πακέτο έφυγε με τον όροφό του');
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('σύνδεσμος προς την κολόνα: τη δείχνει χωρίς το πακέτο· το «Δείξε όλα» το ξαναφέρνει', EPILOGES, async () => {
  const h = ftiaxeSyndesmoStoixeiou(PROEPILOGI, [KOLONA]);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasi(), query: h.slice(h.indexOf('?')), allagi });
  try {
    await s.perimene('window.__v3 && __v3.oratotita.katastasi().mono', 'η απομόνωση');
    const k = await s.trexe(EIKONA);
    assert.deepEqual([k.kelyfos, k.kolona, k.kryfa], [false, true, [true, false]]);
    assert.deepEqual(await s.trexe('return __v3.epilogi.epilegmena().map(x => [x.orofos, x.id]);'), [['1', 0]]);
    await s.trexe('__v3.epilogi.deixeOla();');
    assert.deepEqual((await s.trexe(EIKONA)).kryfa, [false, true]);
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('«Ως εδώ» με ένα πακέτο ανά όροφο: το πακέτο κόβεται στον όροφο, και κάθε κολόνα γυρίζει με το δικό της', EPILOGES, async () => {
  const v = vasi(), kl = `montela/${PROEPILOGI}`, ix = JSON.parse(v[`${kl}/index`]), bb = [-1.2, 3, -6.2, 1.2, 6, -3.8];
  const b = glb([{ n: 'ΚΕΛΥΦΟΣ_2', gid: '1003'.padEnd(22, 'B'), y: 0, bb }], ix.materials.filter(m => m.layer === LY)), sha = createHash('sha256').update(b).digest('hex');
  v[`${kl}/pak_2`] = JSON.stringify({ sha, b64: b.toString('base64') });
  ix.orofoi.push({ id: 'pak_2', onoma: 'Κέλυφος 2', stathmes: {}, bbox: bb, trigwna: 12, sha256: sha });
  ix.synoda.push({ paketo: 'pak_2', me: ['2'], epipeda: [LY], antikathista: [KOLONA.replace('h1x', 'h2x')] });
  ix.arxika_epipeda = { [LY]: ['1', '2'] };
  v[`${kl}/index`] = JSON.stringify(ix);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: v, query: '?provoli=3d', allagi });
  const deixe = (o, l) => s.trexe(`await __v3.orofos('${o}', '${l}'); const e = __v3.eswteriko;
    return [__v3.oratoiOrofoi().map(String).sort(), ['1', '2'].map(f => !!e.FL.get(f) && e.FL.get(f).group.visible && e.FL.get(f).kat.get(0, e.kryfo))];`);
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('pak').length`, 'όροφος και πακέτο');
    assert.deepEqual(await deixe('2', 'upto'), [['1', '2', 'pak', 'pak_2'], [true, true]]);
    assert.deepEqual(await deixe('1', 'upto'), [['1', 'pak'], [true, false]], 'τίποτα από τον όροφο πάνω');
    assert.deepEqual(await deixe('2', 'one'), [['2', 'pak_2'], [false, true]]);
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('πακέτο που δεν φορτώνει: η κολόνα μένει', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasi({ xalasmeno: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('1').length && !__v3.eswteriko.FL.has('pak')`, 'ο όροφος χωρίς το πακέτο');
    const k = await s.trexe(EIKONA);
    assert.deepEqual([k.kelyfos, k.kolona], [false, true]);
  } finally { await s.kleise(); }
});
