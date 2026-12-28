// Ανάγνωση ενός φύλλου από τη βάση: συμπιεσμένη μορφή, παλιά μορφή, αλλοίωση. Συνθετικά δεδομένα, καμία σύνδεση.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { diavaseFyllo, einaiKleidiFyllou, kleidiFyllou } from '../../public/fyllo_vasis.js';
import { KLEIDI_INDEX, SXEDIO_ID } from '../../public/sxedia-koina.js';

const sha = b => createHash('sha256').update(b).digest('hex'), gz = x => gzipSync(x).toString('base64');
const SVG = '\uFEFF<svg xmlns="http://www.w3.org/2000/svg"><text>Σαλόνι</text></svg>', S = sha(SVG), K = kleidiFyllou(S);
const diavase = async (vasi, apotypoma = async x => sha(x)) => {
  const zitithikan = [];
  const svg = await diavaseFyllo({ fere: async k => { zitithikan.push(k); return vasi[k] ?? null; }, apotypoma }, 'k1', S);
  return { svg, zitithikan };
};

test('το κλειδί χωρά στους κανόνες της βάσης και δεν μπερδεύεται με σχέδιο', () => {
  assert.match(K, SXEDIO_ID);
  assert.equal(einaiKleidiFyllou(K), true);
  for (const k of ['k1', KLEIDI_INDEX, 'gz_1', `${K}0`]) assert.equal(einaiKleidiFyllou(k), false, k);
});

test('νέα μορφή πρώτα, η παλιά μόνο όταν λείπει, null όταν λείπουν και οι δύο', async () => {
  const nea = { [K]: { sha: S, svg: gz(SVG) } }, palia = { k1: { sha: S, svg: SVG } };
  assert.deepEqual(await diavase({ ...nea, k1: { sha: 'παλιό', svg: 'παλιό' } }), { svg: SVG, zitithikan: [K] }, 'αυτούσιο, μαζί με το BOM');
  assert.deepEqual(await diavase(palia), { svg: SVG, zitithikan: [K, 'k1'] });
  assert.equal((await diavase({})).svg, null);
  assert.equal((await diavase(nea, async () => null)).svg, SVG, 'browser χωρίς crypto.subtle');
});

test('ό,τι δεν είναι το φύλλο του ευρετηρίου δεν φαίνεται', async () => {
  for (const vasi of [{ [K]: { sha: S, svg: gz('άλλο') } }, { [K]: { sha: S, svg: SVG } }, { [K]: { sha: S, svg: 'AAAA' } }, { [K]: { sha: sha('άλλο'), svg: gz('άλλο') } },
    { [K]: { sha: S } }, { k1: { sha: S, svg: 'άλλο' } }, { k1: { sha: sha('άλλο'), svg: 'άλλο' } }]) await assert.rejects(diavase(vasi), /δεν ήρθαν ακέραια \(sha256\)/);
});
