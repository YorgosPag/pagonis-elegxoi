// Από κάθε σελίδα με μενού, χωρίς επιλεγμένο ακίνητο, η καρτέλα «Κάτοψη μελέτης» ανοίγει μελέτη με τον επιλογέα ακινήτου: την πρώτη φορά το
// πρώτο της λίστας που έχει μελέτη, μετά το τελευταίο που είδε ο χρήστης. Αληθινές σελίδες σε Chromium, φανταστικά δεδομένα.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { SELIDES } from '../../public/kelyfos.js';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida } from './selida_chromium.mjs';
import { EPILOGES, PUBLIC, synthetiki } from './selida_meleti_ypodoxi.mjs';
import { glb, pseytikiVasi } from './selida_pseytika.mjs';

test('μενού κάθε σελίδας χωρίς ακίνητο: ανοίγει μελέτη, ποτέ «λείπει ο κωδικός»', EPILOGES, async () => {
  const vasi = pseytikiVasi(), riza = `montela/${PROEPILOGI}`, ix = JSON.parse(vasi[`${riza}/index`]);
  const b = glb([1, 2, 3].map(f => ({ n: `Διαμέρισμα ${f}`, kod: `K-QQ-${f}.01`, zoni: `K-QQ-${f}.01`, gid: `akin-${f}`, f: String(Math.min(f, 2)), ifc: 'IfcSpace.INTERNAL', y: 0, bb: [0, 0, 0, 1, 1, 1] })), ix.materials);
  const sha = x => createHash('sha256').update(x).digest('hex'), json = JSON.stringify(synthetiki({}));
  vasi[`${riza}/xoroi`] = JSON.stringify({ sha: sha(b), b64: b.toString('base64') });
  vasi[`${riza}/index`] = JSON.stringify({ ...ix, xoroi: { sha256: sha(b) } });
  for (const f of [2, 3]) vasi[`meletes/${PROEPILOGI}/K-QQ-${f}_01`] = { json, sha256: sha(json) };   // το πρώτο της λίστας δεν έχει ακόμη μελέτη
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, platos: 1400, ypsos: 800 });
  const meleti = async (kwd, ti) => {
    await s.perimene(`location.pathname === '/meleti.html' && new URLSearchParams(location.search).get('akinito') === '${kwd}' && document.readyState === 'complete' && !document.getElementById('load') && document.getElementById('eisodos').hidden`, `${ti}: μελέτη ${kwd}`);
    await s.perimene(`document.querySelector('.v3-ea')`, `${ti}: επιλογέας ακινήτου`);
    assert.equal(await s.trexe(`return new URLSearchParams(location.search).get('ergo');`), PROEPILOGI);
  };
  try {
    const origin = await s.trexe('return location.origin;');
    let kwd = 'K-QQ-2.01';
    for (const [id, { diadromi }] of Object.entries(SELIDES)) {
      if (id === 'elegxoi' || id === 'meleti') continue;   // η σελίδα ελέγχων ανοίγει λίστα ακινήτων· η μελέτη είναι εδώ
      await s.cdp('Page.navigate', { url: `${origin}${diadromi}?ergo=${PROEPILOGI}` });
      await s.perimene(`location.pathname === '${diadromi}' && document.querySelector('.k-kartela[data-selida="meleti"]')`, id);
      await s.trexe(`document.querySelector('.k-kartela[data-selida="meleti"]').click();`);
      await meleti(kwd, id);
      if (kwd === 'K-QQ-2.01') {   // βλέπει άλλο ακίνητο: από εδώ και πέρα αυτό είναι το τελευταίο
        kwd = 'K-QQ-3.01';
        await s.cdp('Page.navigate', { url: `${origin}/meleti.html?ergo=${PROEPILOGI}&akinito=${kwd}` });
        await meleti(kwd, 'άλλο ακίνητο');
      }
    }
    await s.cdp('Page.navigate', { url: `${origin}/meleti.html` });
    await meleti(kwd, 'σκέτη διεύθυνση, χωρίς έργο');
  } finally { await s.kleise(); }
});
