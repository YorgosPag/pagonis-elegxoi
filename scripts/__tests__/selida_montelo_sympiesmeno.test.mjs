// Κάθε σελίδα που διαβάζει το μοντέλο 3D, απέναντι σε βάση που το έχει ΜΟΝΟ στη συμπιεσμένη μορφή (ADR-0042). Η «3D Κατασκευής» έχει το ίδιο
// τεστ στο selida_kataskevi.test.mjs. Τα υπόλοιπα τεστ των σελίδων τρέχουν με τα παλιά κλειδιά, άρα ελέγχονται και οι δύο μορφές.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida } from './selida_chromium.mjs';
import { EPILOGES, PUBLIC, synthetiki } from './selida_meleti_ypodoxi.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';
import { KTIRIA_3D, fantastiko } from './statika_fantastika.mjs';
import { monoSympiesmena } from './sympiesmeni_vasi.mjs';
import { FANTASTIKA } from './xiliosta_fantastika.mjs';

const sha = x => createHash('sha256').update(x).digest('hex'), M = `montela/${PROEPILOGI}`;
const eggrafi = r => { const json = JSON.stringify(r); return { sha: sha(json), json, anevike: '2030-02-01T11:00:00.000Z' }; };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);

/** Ανοίγει τη σελίδα με μόνο τα συμπιεσμένα, περιμένει ό,τι φαίνεται μόνο αν διαβάστηκε το μοντέλο, και δίνει ποια κλειδιά ζήτησε. */
async function anoixe(vasi, diadromi, synthiki, meta = async () => {}) {
  // η σύνδεση γίνεται στη σελίδα ελέγχων: θέλει τα δικά της δεδομένα, όχι όμως το δικό της μοντέλο
  const elegxoi = Object.fromEntries(Object.entries(pseytikiVasi()).filter(([k]) => !k.startsWith('montela/')));
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: monoSympiesmena({ ...elegxoi, ...vasi }, PROEPILOGI), allagi, platos: 1400, ypsos: 900 });
  try {
    const origin = await s.trexe('return location.origin;');
    await s.cdp('Page.navigate', { url: `${origin}${diadromi}` });
    await s.perimene(`location.pathname === ${JSON.stringify(diadromi.split('?')[0])} && document.readyState === 'complete' && (${synthiki})`, `${diadromi}: μοντέλο από τα συμπιεσμένα`);
    await meta(s);
    const kleidia = [...new Set(s.zitithikan.filter(p => p.startsWith(`/__vasi/${M}/`)).map(p => p.slice(`/__vasi/${M}/`.length)))];
    assert.ok(kleidia.includes('xartis'));
    // το πρόχειρο (ADR-0044) έχει δικό του κλειδί, όχι παλιά μορφή του μοντέλου· το 3D ρωτά αν υπάρχει
    assert.deepEqual(kleidia.filter(k => !['xartis', 'proxeiro/info'].includes(k) && !k.startsWith('m/')), [], 'κανένα παλιό κλειδί δεν ζητήθηκε');
  } finally { await s.kleise(); }
}

test('σελίδα ελέγχων, 3D: όροφοι από τα συμπιεσμένα', EPILOGES, () =>
  anoixe(pseytikiVasi(), `/index.html?ergo=${PROEPILOGI}&provoli=3d`, `window.__v3 && document.querySelector('#v3msg').hidden && __v3.stoixeia('1')?.length > 1 && __v3.stoixeia('2')?.length > 1`));

test('κάτοψη μελέτης: ο επιλογέας ακινήτου διαβάζει τους χώρους από τα συμπιεσμένα', EPILOGES, () => {
  const vasi = pseytikiVasi(), ix = JSON.parse(vasi[`${M}/index`]), json = JSON.stringify(synthetiki({}));
  const b = glb([1, 2].map(f => ({ n: `Διαμέρισμα ${f}`, kod: `K-QQ-${f}.01`, zoni: `K-QQ-${f}.01`, gid: `akin-${f}`, f: String(f), ifc: 'IfcSpace.INTERNAL', y: 0, bb: [0, 0, 0, 1, 1, 1] })), ix.materials);
  vasi[`${M}/xoroi`] = JSON.stringify({ sha: sha(b), b64: b.toString('base64') });
  vasi[`${M}/index`] = JSON.stringify({ ...ix, xoroi: { sha256: sha(b) } });
  vasi[`meletes/${PROEPILOGI}/K-QQ-2_01`] = { json, sha256: sha(json) };
  return anoixe(vasi, `/meleti.html?ergo=${PROEPILOGI}&akinito=K-QQ-2.01`, `document.querySelector('.v3-ea')`);
});

test('χιλιοστά: ο σύνδεσμος προς το 3D βρίσκει το ακίνητο στα συμπιεσμένα', EPILOGES, () => {
  const b = glb(['Α-0'].map(kod => ({ n: kod, kod, ifc: 'IfcSpace', y: 0, bb: [0, 0, 0, 1, 1, 1] })));
  return anoixe({ [`xiliosta/${PROEPILOGI}`]: eggrafi(FANTASTIKA.xorista), [`${M}/xoroi`]: JSON.stringify({ sha: sha(b), b64: b.toString('base64') }) },
    `/xiliosta.html?ergo=${PROEPILOGI}`, `document.querySelector('#pinakas .xi-akinito')`, async s => {
      await s.klik('#pinakas [data-akinito="Α-0"]');
      await s.perimene(`document.querySelectorAll('#xi-menou a[href]').length === 2`, 'και οι δύο σύνδεσμοι ενεργοί');
    });
});

test('στατικά: το μοντέλο της επίλυσης συγκρίνεται με τα συμπιεσμένα', EPILOGES, () =>
  anoixe({ [`statika/${PROEPILOGI}`]: eggrafi(fantastiko()), [`${M}/pigi`]: JSON.stringify({ ktiria: KTIRIA_3D }) },
    `/statika.html?ergo=${PROEPILOGI}`, `document.querySelector('.sk-orofos') && document.querySelector('main').textContent.includes('Ίδιο μοντέλο με το 3D')`));

test('λεπτομέρειες: το «Το μοντέλο άλλαξε» βγαίνει από τα συμπιεσμένα', EPILOGES, () => {
  const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><rect width="420" height="297" fill="white"/></svg>';
  const montela = [{ ktirio: 'Α', arxeio: 'dokimi.ifc', sha256: 'a'.repeat(64) }], tora = [{ ...montela[0], sha256: 'b'.repeat(64) }];   // η λίστα γράφει μόνο τη διαφορά
  const json = JSON.stringify({ v: 1, sxedia: [{ id: 't1', eidos: 'kataskevi', kodikos: 'DOK-T1', onoma: 'Τοίχος', klimaka: '1:5', katastasi: 'proxeiro', anatheorisi: 'P01', imerominia: '2026-01-31',
    pigi: 'συνθετικό μοντέλο', arxeio: 't1.svg', sha256: sha(SVG), bytes: Buffer.byteLength(SVG), kataskevi: { synergeia: ['ktistes'], katigoria: 'toixoi', ktiria: ['Α'], orofoi: ['1'], thesi: 'θέση', montela, apotypoma: sha(SVG) } }] });
  return anoixe({ [`sxedia/${PROEPILOGI}/index`]: { sha: sha(json), json }, [`sxedia/${PROEPILOGI}/t1`]: { sha: sha(SVG), svg: SVG }, [`${M}/index`]: JSON.stringify({ orofoi: [], pigi: { ktiria: tora } }), [`${M}/pigi`]: JSON.stringify({ ktiria: tora }) },
    `/leptomereies.html?ergo=${PROEPILOGI}`, `document.querySelector('#lista .k-sima--sfalma')?.textContent === 'Το μοντέλο άλλαξε'`);
});
