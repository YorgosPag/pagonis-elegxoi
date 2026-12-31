// Στατικά στο 3D (ADR-0041), στις ΑΛΗΘΙΝΕΣ σελίδες σε Chromium με φανταστικά δεδομένα: κλικ σε στοιχείο στο κοινό 3D και στην «3D Κατασκευής»,
// και ο σύνδεσμος ως την ανοιχτή γραμμή της σελίδας «Στατικά».
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { GID, fantastikoMontelo } from './kataskevi_fantastika.mjs';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { KTIRIA_3D, fantastiko, gid, psetStatika, sha } from './statika_fantastika.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const eggrafi = d => { const json = JSON.stringify(d); return { sha: sha(json), json }; };
const KARTA = q => `const k = document.querySelector('${q} .v3-statika'); return k && { keimeno: k.innerText, sima: k.querySelector('.k-sima').className, href: k.querySelector('a').getAttribute('href'), platos: k.scrollWidth <= k.clientWidth };`;

test('κοινό 3D: η ομάδα «Στατικά» μόνο στο στοιχείο που την έχει', EPILOGES, async () => {
  const vasi = pseytikiVasi({ klasi: true, dedomena3d: true }), riza = `dedomena3d/${PROEPILOGI}`;
  const d = JSON.parse(vasi[`${riza}/orofoi/1`].json), ix = JSON.parse(vasi[`${riza}/index`].json), [kolona] = Object.keys(d.stoixeia);
  d.stoixeia[kolona].psets.PGE_Statika = psetStatika({ Katastasi: 'πορτοκαλί', Vathmos: 0.95 });
  vasi[`${riza}/orofoi/1`] = eggrafi(d);
  ix.orofoi.find(o => o.id === '1').sha256 = vasi[`${riza}/orofoi/1`].sha;
  vasi[`${riza}/index`] = eggrafi(ix);
  const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d', allagi });
  const epilexe = id => s.trexe(`__v3.epilogi.polla([{ orofos: '1', id: ${id} }], 'nea'); return true;`);
  try {
    await s.perimene(`window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`);
    await epilexe(0);
    await s.perimene(`document.querySelector('#info .v3-statika')`);
    const k = await s.trexe(KARTA('#info'));
    assert.match(k.keimeno, /Προμελέτη, προς έλεγχο και υπογραφή από τον στατικό[^]*Κ92[^]*Προσοχή[^]*40\/40[^]*4Φ20[^]*95 % του ορίου[^]*L1\.tek/);
    assert.match(k.sima, /k-sima--prosoxi/);
    assert.equal(k.platos, true);
    await epilexe(1);
    await s.perimene(`[...document.querySelectorAll('#info .k5-ifc summary')].some(e => e.textContent.includes('Pset_WallCommon'))`);
    assert.equal(await s.trexe(`return document.querySelectorAll('#info .v3-statika').length;`), 0);
  } finally { await s.kleise(); }
});

test('«3D Κατασκευής»: ο όροφος κατεβαίνει στο κλικ, η κάρτα δείχνει τα στατικά', EPILOGES, async () => {
  const { vasi } = fantastikoMontelo('dokimi'), HTML = readFileSync(`${PUBLIC}/kataskevi.html`, 'utf8');
  const orofos = eggrafi({ ekdosi_sxhmatos: 1, orofos: { id: '0' }, stoixeia: { [GID('0', 0)]: { klasi: 'IfcColumn', onoma: 'x', psets: { PGE_Statika: psetStatika({ Katastasi: 'κόκκινο', Vathmos: 1.1 }) }, qtos: {} } } });
  vasi['dedomena3d/dokimi/orofoi/0'] = orofos;
  vasi['dedomena3d/dokimi/index'] = eggrafi({ ekdosi_sxhmatos: 1, orofoi: [{ id: '0', sha256: orofos.sha }] });
  const allagi = (d, k) => (d === '/index.html' ? HTML : d === '/kataskevi-fortotis.js' ? k.replace('  selidaKataskevis(document', '  window.__s = selidaKataskevis(document') : k);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi, query: '?ergo=dokimi&ktirio=T1&orofos=0' });
  const zitise = () => s.zitithikan.filter(p => p.includes('/dedomena3d/')).length;
  try {
    await s.perimene(`window.__s && __s.v3.trexonOrofos === '0' && __s.v3.stoixeia('0').length && document.getElementById('minima').hidden`);
    assert.equal(zitise(), 0, 'πριν από το κλικ τίποτα');
    await s.trexe(`__s.v3.epilogi.polla([{ orofos: '0', id: 0 }], 'nea'); return true;`);
    await s.perimene(`document.querySelector('#stoixeio .v3-statika')`);
    const k = await s.trexe(KARTA('#stoixeio'));
    assert.match(k.keimeno, /Κ92[^]*Εκτός ορίου[^]*110 % του ορίου/);
    assert.match(k.href, /^\/statika\.html\?ergo=dokimi#stoixeio=/);
    assert.equal(k.platos, true);
    await s.trexe(`__s.v3.epilogi.polla([{ orofos: 'kal_T1_0', id: 0 }], 'nea'); return true;`);
    await s.perimene(`/Καλούπι κολόνας/.test(document.getElementById('stoixeio').innerText)`);
    assert.equal(await s.trexe(`return document.querySelectorAll('.v3-statika').length;`), 0);
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

test('σύνδεσμος: η σελίδα «Στατικά» ανοίγει στη γραμμή του μέλους, μέσα στην οθόνη', EPILOGES, async () => {
  const HTML = readFileSync(`${PUBLIC}/statika.html`, 'utf8');
  const vasi = { 'statika/dokimi': { ...eggrafi(fantastiko()), anevike: '2030-02-01T11:00:00.000Z' }, 'montela/dokimi/pigi': JSON.stringify({ ktiria: KTIRIA_3D }) };
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  try {
    const origin = await s.trexe('return location.origin;');
    await s.cdp('Page.navigate', { url: `${origin}/statika.html?ergo=dokimi#stoixeio=${encodeURIComponent(gid(101))}&melos=${encodeURIComponent('Κ92')}` });
    await s.perimene(`location.pathname === '/statika.html' && document.querySelector('.sk-melos[aria-expanded=true]')`);
    assert.deepEqual(await s.trexe(`const b = document.activeElement, r = b.getBoundingClientRect(); return [b.textContent, r.top >= 0 && r.bottom <= innerHeight, document.querySelectorAll('.sk-melos[aria-expanded=true]').length];`), ['Κ92', true, 1]);
  } finally { await s.kleise(); }
});
