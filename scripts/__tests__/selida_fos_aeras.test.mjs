// ΦΩΣ-ΑΕΡΑΣ-01 στις ΑΛΗΘΙΝΕΣ σελίδες (Chromium, φανταστικά δεδομένα), σε πλάτος κινητού και υπολογιστή:
//   σελίδα ελέγχων: «Χρωματισμός» → χώροι κατά κατάσταση, υπόμνημα μέσα στην οθόνη, κατάσταση → λίστα → τιμή, όριο, άρθρο·
//   σελίδα μελέτης: καρτέλα «Φωτισμός και αερισμός» με πίνακα ανά χώρο, κλικ = λεπτομέρειες· χωρίς δεδομένα, τίποτα.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { enose } from '../../public/v3/fos_aeras.js';
import { SHA_PSI, SHA_X, aerismos, fotismos, gid } from './fos_aeras_pseytika.mjs';
import { anoixeSelida, iremia3D, vresChromium } from './selida_chromium.mjs';
import { anoixeMeleti } from './selida_meleti_ypodoxi.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const sha = b => createHash('sha256').update(b).digest('hex'), kl = `montela/${PROEPILOGI}`;
/** Μηνύματα της κονσόλας που αφορούν αυτή τη λειτουργία ή είναι σφάλμα κώδικα. */
const dikaMas = s => s.konsola.filter(k => /fos_aeras|φωτισμός|TypeError|ReferenceError/.test(k));
const PINAKAS = '.fa-3d', EIKONA = process.env.EIKONA;

/** Οι δύο μελέτες στη βάση, όπως τις γράφει το montela.mjs. */
function valeFosAera(vasi, { allo = null, meletes = [fotismos(), aerismos()] } = {}) {
  const json = JSON.stringify(enose(...meletes).dedomena);
  vasi[`${kl}/fos_aeras`] = JSON.stringify({ sha: allo ?? sha(json), json });
  return sha(json);
}
function vasiMeXorous() {
  const vasi = pseytikiVasi(), ix = JSON.parse(vasi[`${kl}/index`]);
  const ylika = ['1', '2'].map(() => ({ layer: 'ΧΩΡΟΙ_ΔΩΜΑΤΙΩΝ', layer_rgb: '#5aa0e6', yliko_rgb: '#5aa0e6', tzami: false, kleisto: true }));   // ένα πλέγμα ανά όροφο
  const b = glb([['SALONI', 'Σαλόνι', '1', [-4.6, 0, -9.8, 0, 2.9, -0.2]], ['LOUTRO', 'Λουτρό', '1', [0, 0, -9.8, 4.8, 2.9, -0.2]],
    ['SKALA', 'Σκάλα', '2', [-4.6, 3, -9.8, 0, 5.9, -0.2]], ['APOTHIKI', 'Αποθήκη', '2', [0, 3, -9.8, 4.8, 5.9, -0.2]]]
    .map(([g, n, f, bb]) => ({ n, gid: gid(g), f, ifc: 'IfcSpace.INTERNAL', y: Number(f) - 1, bb })), ylika, { kvantismeno: true });   // όπως η αληθινή εξαγωγή: θέση και κλίμακα στον κόμβο
  vasi[`${kl}/domatia`] = JSON.stringify({ sha: sha(b), b64: b.toString('base64') });
  const s = valeFosAera(vasi);
  vasi[`${kl}/index`] = JSON.stringify({ ...ix, domatia: { sha256: sha(b) }, fos_aeras: { sha256: s, meletes: { fotismos: '2026-01-31', aerismos: '2026-01-31' }, xoroi: 4 },
    pigi: { ...ix.pigi, ktiria: [{ ktirio: 'Χ', sha256: SHA_X }, { ktirio: 'Ψ', sha256: SHA_PSI }] } });
  return vasi;
}
const DIALEXE = id => `const e = document.querySelector('#v3xr .v3-ypomnima-synolo'); e.value = '${id}'; e.dispatchEvent(new Event('change'));`;

for (const platos of [390, 1400]) {
  test(`σελίδα ελέγχων ${platos} px: χρωματισμός χώρων, υπόμνημα, λίστα, καρτέλα χώρου, κλείσιμο`, EPILOGES, async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: vasiMeXorous(), query: '?provoli=3d', platos, ypsos: 844, allagi });
    const zitithike = k => s.zitithikan.filter(p => p.endsWith(`/${k}`)).length;
    try {
      await s.perimene(`window.__v3 && __v3.stoixeia('2')?.length > 1 && document.querySelector('#v3xr .v3-ypomnima-synolo')`);
      assert.deepEqual([zitithike('fos_aeras'), zitithike('domatia')], [0, 0], 'τίποτα πριν ζητηθεί');
      assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#v3xr optgroup')].filter(g => /Χώροι/.test(g.label)).map(g => [g.label, g.children.length]);`), [['Χώροι: φωτισμός και αερισμός', 7]]);
      const prin = await s.trexe('return __v3.emfanisi();');
      await s.trexe(DIALEXE('f:ola'));
      await s.perimene(`document.querySelectorAll('${PINAKAS} [data-fa^="k:"]').length === 4`);
      assert.deepEqual([zitithike('fos_aeras'), zitithike('domatia')], [1, 1]);
      assert.equal(await s.trexe('return __v3.emfanisi();'), 'xray');
      assert.notEqual(await s.trexe(`return new URL(location.href).searchParams.get('emfanisi');`), 'xray', 'μετά από ανανέωση το 3D δεν ανοίγει ημιδιάφανο');
      assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('${PINAKAS} [data-fa^="k:"]')].map(b => b.textContent);`), ['Εκτός ορίου1', 'Προσοχή1', 'Δεν ελέγχθηκε1', 'Εντάξει1'], 'λέξη και πλήθος, όχι μόνο χρώμα');
      await iremia3D(s);
      if (EIKONA) writeFileSync(`${EIKONA}_3d_${platos}.png`, await s.eikona());
      // Όλο μέσα στην οθόνη, χωρίς πλάγια κύλιση, και με στόχους αφής στο κινητό
      const b = await s.trexe(`const r = document.querySelector('${PINAKAS}').getBoundingClientRect(), c = document.querySelector('${PINAKAS}').parentElement.parentElement.getBoundingClientRect();
        return [r.left >= c.left, r.right <= c.right, r.width, document.documentElement.scrollWidth <= innerWidth];`);
      assert.deepEqual([b[0], b[1], b[3]], [true, true, true], `θέση ${b}`); assert.ok(b[2] >= 240 && b[2] <= platos - 60, `πλάτος ${b[2]}`);

      await s.klik(`${PINAKAS} [data-fa="k:ektos"]`);
      assert.match(await s.trexe(`return document.querySelector('${PINAKAS} [data-fa="x:${gid('SALONI')}"]').textContent;`), /Σαλόνι.*Χ · 1ος.* · K-QQ-1\.01/);
      await s.klik(`${PINAKAS} [data-fa="x:${gid('SALONI')}"]`);
      const k = await s.trexe(`return document.querySelector('${PINAKAS} [data-kodikos="fysikos_fotismos"]').textContent;`);
      assert.match(k, /Φυσικός φωτισμός.*Εκτός ορίου.*Τιμή: 8,8 % · Όριο: τουλάχιστον 10 %.*Κάτω από εξώστη: 8,8 %.*Διάταξη: άρθρο 0 §1, Φανταστικός κανονισμός/);
      if (EIKONA) writeFileSync(`${EIKONA}_karta_${platos}.png`, await s.eikona());
      // Πληκτρολόγιο: από τη λίστα στην καρτέλα και πίσω η εστίαση δεν χάνεται στο body
      const estiasi = () => s.trexe('return document.activeElement?.dataset?.fa ?? document.activeElement?.tagName;');
      assert.equal(await estiasi(), 'piso');
      await s.klik(`${PINAKAS} [data-fa="piso"]`);
      assert.equal(await estiasi(), `x:${gid('SALONI')}`);

      // Από τη λίστα σε χώρο άλλου ορόφου: το 3D και η σελίδα δείχνουν τον ίδιο όροφο
      const orofos = () => s.trexe(`return [__v3.trexonOrofos, document.querySelector('#v3name').textContent];`);
      await s.trexe(`await __v3.orofos('1', 'one');`);
      await s.klik(`${PINAKAS} [data-fa="k:entaxei"]`); await s.klik(`${PINAKAS} [data-fa="x:${gid('SKALA')}"]`);
      await s.perimene(`/2ος/.test(document.querySelector('#v3name').textContent)`, 'η σελίδα έμαθε τον όροφο');
      const [f, onoma] = await orofos(); assert.equal(String(f), '2'); assert.match(onoma, /2ος/);
      await s.klik(`${PINAKAS} [data-fa="piso"]`); await s.klik(`${PINAKAS} [data-fa="k:entaxei"]`);
      await s.klik(`${PINAKAS} [data-fa="k:ektos"]`);

      // Κλικ πάνω στον χώρο στο 3D, σε κάτοψη του 1ου: το σημείο το δίνει η κάμερα, όχι σταθερές συντεταγμένες
      await s.klik(`${PINAKAS} [data-fa="k:ektos"]`);   // χωρίς φίλτρο
      await s.trexe(`await __v3.orofos('1', 'one'); __v3.kamera.pano?.();`); await iremia3D(s);
      const p = await s.trexe(`const c = __v3.eswteriko.camera, e = __v3.eswteriko.renderer.domElement, k = e.getBoundingClientRect();
        for (let x = 0.4; x < 4.6; x += 0.3) for (let z = -9.5; z < -0.4; z += 0.3) {   // σημείο του λουτρού που δεν το σκεπάζει κουμπί ή το υπόμνημα
          const v = c.position.clone().set(x, 2.9, z).project(c), s = [k.left + (v.x + 1) / 2 * k.width, k.top + (1 - v.y) / 2 * k.height];
          if (document.elementFromPoint(...s) === e) return s;
        } return null;`);
      assert.ok(p, 'το λουτρό φαίνεται στο 3D');
      await s.klikSe(...p);
      await s.perimene(`/Λουτρό/.test(document.querySelector('${PINAKAS} strong')?.textContent)`, 'το κλικ άνοιξε τον χώρο');
      assert.match(await s.trexe(`return document.querySelector('${PINAKAS} [data-kodikos="stathmi_fotismou"]').textContent;`), /Προσοχή \(σύσταση\).*σύσταση, δεν επιβάλλεται · θέλει επιβεβαίωση/);

      await s.klik(`${PINAKAS} [data-fa="kleise"]`);
      assert.deepEqual(await s.trexe(`return [document.querySelector('${PINAKAS}'), __v3.emfanisi(), document.querySelector('#v3xr .v3-ypomnima-synolo').value];`), [null, prin, '']);
      assert.deepEqual(dikaMas(s), []);
    } finally { await s.kleise(); }
  });
}

test('σελίδα ελέγχων: αλλοιωμένα δεδομένα δεν εμφανίζονται, το μήνυμα διαβάζεται, το 3D μένει', EPILOGES, async () => {
  const vasi = vasiMeXorous(); valeFosAera(vasi, { allo: 'c'.repeat(64) });
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d', platos: 390, ypsos: 844, allagi });
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('2')?.length > 1 && document.querySelector('#v3xr .v3-ypomnima-synolo')`);
    await s.trexe(DIALEXE('f:fysiko_fos'));
    await s.perimene(`document.querySelector('${PINAKAS} [role="alert"]')`);
    assert.match(await s.trexe(`return document.querySelector('${PINAKAS} [role="alert"]').textContent;`), /ακέραια \(sha256\)/);
    assert.equal(await s.trexe(`return __v3.fosAeras.sxima();`), null);
  } finally { await s.kleise(); }
});

const KARTELA = '#tab-fos-aeras', meMeleti = m => ({ ...m, rooms: m.rooms.map((r, i) => ({ ...r, ...(i ? {} : { global_id: gid('APOTHIKI') }) })), paragogi: { sha256_ifc: SHA_X, ifc: 'PSI.ifc' } });
for (const platos of [390, 1400]) {
  test(`μελέτη ${platos} px: πίνακας ανά χώρο, κλικ = τιμή, όριο και άρθρο· οι άλλες καρτέλες δουλεύουν όπως πριν`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos, meMeleti, undefined, { vasi: v => valeFosAera(v) });
    try {
      await s.perimene(`document.querySelector('${KARTELA}')`);
      const n = await s.trexe(`return document.querySelectorAll('#tabs > button').length;`);
      await s.klik(KARTELA);
      assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('.fa-pinakas tbody tr')].map(r => r.querySelector('.fa-xoros').textContent);`), ['Αποθήκη'], 'μόνο οι χώροι του ακινήτου');
      assert.match(await s.trexe(`return document.querySelector('#tbl .fa-proeid').textContent;`), /άλλη έκδοση του μοντέλου \(κτίριο Ψ\)/);
      assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#tabs > button')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.id);`), [KARTELA.slice(1)]);
      await s.klik('.fa-pinakas .fa-xoros');
      assert.match(await s.trexe(`return document.querySelector('.fa-lept [data-kodikos="nopos_aeras"]').textContent;`), /Εντάξει.*Τιμή: 10 m³\/h · Όριο: τουλάχιστον 8 m³\/h.*πίνακας 2/);
      assert.equal(await s.trexe(`return document.querySelector('.fa-pinakas .fa-xoros').getAttribute('aria-expanded');`), 'true');
      const xoraei = await s.trexe(`const r = document.querySelector('.fa-pinakas').getBoundingClientRect(); return [r.left >= 0, r.right <= innerWidth + 0.5, document.documentElement.scrollWidth <= innerWidth];`);
      assert.deepEqual(xoraei, [true, true, true]);
      if (EIKONA) { await s.trexe(`document.querySelector('${KARTELA}').scrollIntoView();`); writeFileSync(`${EIKONA}_meleti_${platos}.png`, await s.eikona()); }
      await s.klik('.fa-pinakas .fa-xoros');
      assert.equal(await s.trexe(`return document.querySelector('.fa-lept');`), null, 'δεύτερο κλικ κλείνει');
      await s.klik('#tab0');
      assert.deepEqual(await s.trexe(`return [!!document.querySelector('.fa-pinakas'), document.querySelector('#tab0').getAttribute('aria-pressed'), document.querySelector('${KARTELA}').getAttribute('aria-pressed'), document.querySelectorAll('#tabs > button').length];`), [false, 'true', 'false', n]);
      assert.deepEqual(dikaMas(s), []);
    } finally { await s.kleise(); }
  });
}

test('μελέτη μεζονέτας: κάθε χώρος γράφει τον όροφό του, στη γραμμή και στις λεπτομέρειες· λείπει ο αερισμός → το λέει, όχι πράσινο', EPILOGES, async () => {
  const f = fotismos();
  for (const n of ['SALONI', 'LOUTRO', 'APOTHIKI', 'SKALA']) if (n !== 'LOUTRO') Object.assign(f.xoroi[gid(n)], { akinito: 'K-QQ-2.03', koinoxristo: false, ktirio: n === 'SKALA' ? 'ψ' : 'Ψ', onoma: 'Χώρος' });
  const s = await anoixeMeleti(390, m => ({ ...m, epipeda: [{ orofos: '1', onoma: 'Κάτω επίπεδο' }, { orofos: '02', onoma: 'Πάνω επίπεδο', meleti: { ...m } }], paragogi: { sha256_ifc: SHA_X, ifc: 'PSI.ifc' } }), undefined, { vasi: v => valeFosAera(v, { meletes: [f, null] }) });
  try {
    await s.perimene(`document.querySelector('${KARTELA}')`);
    await s.klik(KARTELA);
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('.fa-pinakas tbody tr td:first-child .fa-mute')].map(e => e.textContent.trim().split(' · ')[1]);`), ['Κάτω επίπεδο', 'Πάνω επίπεδο', 'Πάνω επίπεδο']);
    assert.match(await s.trexe(`return document.querySelector('#tbl .fa-selida').textContent;`), /Λείπει η μελέτη αερισμού.*Λείπει ο αερισμός: 1/);
    assert.match(await s.trexe(`return document.querySelector('#tbl').textContent;`), /άλλη έκδοση του μοντέλου \(κτίριο [Ψψ]\)/, 'ίδιο κτίριο με άλλη γραφή: μία φορά στο μήνυμα');
    await s.klik('.fa-pinakas .fa-xoros');
    assert.match(await s.trexe(`return document.querySelector('.fa-lept .fa-karta').textContent;`), /^Κάτω επίπεδο.*Λείπει ο αερισμός/);
    assert.deepEqual(dikaMas(s), []);
  } finally { await s.kleise(); }
});

test('μελέτη: αλλοιωμένα δεδομένα φωτισμού / αερισμού φαίνονται ως σφάλμα στην καρτέλα· βάση που δεν απάντησε, καμία καρτέλα', EPILOGES, async () => {
  for (const [allo, ektos] of [['c'.repeat(64), false], [null, true]]) {
    const kopsimo = (p, k) => (ektos && p === '/v3/fos_aeras.js' ? k.replace('t = await pigi(KLEIDI_FOS_AERA);', `throw new Error('Client is offline');`) : k);
    const s = await anoixeMeleti(390, meMeleti, kopsimo, { vasi: v => valeFosAera(v, { allo }) });
    try {
      for (const telos = Date.now() + 20_000; !dikaMas(s).length && Date.now() < telos;) await s.trexe('await new Promise(r => setTimeout(r, 100));');
      assert.equal(dikaMas(s).length, 1); assert.match(dikaMas(s)[0], ektos ? /Client is offline/ : /ακέραια \(sha256\)/);
      assert.equal(await s.trexe(`return !!document.querySelector('${KARTELA}');`), !ektos);
      if (!ektos) { await s.klik(KARTELA); assert.match(await s.trexe(`return document.querySelector('#tbl').textContent;`), /ακέραια \(sha256\)/); }
    } finally { await s.kleise(); }
  }
});

test('μελέτη χωρίς sha256_ifc: η καρτέλα γράφει ότι η έκδοση δεν επιβεβαιώνεται· με το ίδιο IFC, τίποτα', EPILOGES, async () => {
  for (const [paragogi, prepei] of [[{ ifc: 'PSI.ifc' }, true], [undefined, true], [{ ifc: 'PSI.ifc', sha256_ifc: SHA_PSI }, false]]) {
    const s = await anoixeMeleti(390, m => ({ ...meMeleti(m), paragogi }), undefined, { vasi: v => valeFosAera(v) });
    try {
      await s.perimene(`document.querySelector('${KARTELA}')`);
      await s.klik(KARTELA);
      const minima = await s.trexe(`return [...document.querySelectorAll('#tbl .fa-proeid')].map(e => e.textContent).join();`);
      if (prepei) assert.match(minima, /Δεν επιβεβαιώνεται .*\(κτίριο Ψ\)/); else assert.equal(minima, '');
    } finally { await s.kleise(); }
  }
});

test('μελέτη χωρίς δεδομένα φωτισμού / αερισμού: καμία καρτέλα, κανένα μήνυμα', EPILOGES, async () => {
  const s = await anoixeMeleti(390);
  try {
    await s.perimene(`document.querySelectorAll('#tabs > button').length > 1`);
    await s.trexe(`await import(new URL('v3/fos_aeras_ui.js', location.href)); await new Promise(r => setTimeout(r, 500));`);
    assert.ok(s.zitithikan.some(p => p.endsWith('/fos_aeras')), 'ζητήθηκε από τη βάση');
    assert.deepEqual([await s.trexe(`return document.querySelector('${KARTELA}');`), dikaMas(s)], [null, []]);
  } finally { await s.kleise(); }
});
