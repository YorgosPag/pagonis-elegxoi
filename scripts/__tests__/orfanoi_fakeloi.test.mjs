// Ορφανοί προσωρινοί φάκελοι: σβήνεται μόνο ό,τι είναι δικό μας, παλιό και χωρίς ζωντανή διεργασία.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { test } from 'node:test';
import { mePrososrino } from '../koina.mjs';
import { prothemaPrososrinou, svisePalious, zeiDiergasia } from '../orfanoi_fakeloi.mjs';

const ORIO = 60_000;
function meRiza(fn) {
  const riza = mkdtempSync(join(tmpdir(), 'orfanoi-'));
  const palio = (onoma, ms = 2 * ORIO) => { const f = join(riza, onoma), t = new Date(Date.now() - ms); mkdirSync(f); writeFileSync(join(f, 'pano.json'), '{}'); utimesSync(f, t, t); };
  try { return fn(riza, palio); } finally { rmSync(riza, { recursive: true, force: true }); }
}

test('σβήνονται οι παλιοί ορφανοί· μένουν ο πρόσφατος, της ζωντανής διεργασίας και κάθε άλλο όνομα', () => meRiza((riza, palio) => {
  const nekri = spawnSync(process.execPath, ['-e', '0']).pid;   // υπήρξε και έκλεισε
  palio(`elegxoi-${nekri}-aaaaaa`);
  palio('elegxoi-bbbbbb');
  palio(`elegxoi-${nekri}-cccccc`, 0);
  palio(`elegxoi-${process.pid}-dddddd`);
  for (const allo of ['elegxoi-dedomena', 'elegxoi-1-ab', 'mitroo-eeeeee', 'xelegxoi-ffffff']) palio(allo);
  writeFileSync(join(riza, 'elegxoi-gggggg'), 'αρχείο');
  const { svistikan, emeinan } = svisePalious(ORIO, { riza, tora: Date.now() + 1000 });
  assert.deepEqual([svistikan.sort(), emeinan], [[`elegxoi-${nekri}-aaaaaa`, 'elegxoi-bbbbbb'].sort(), []]);
  assert.deepEqual(readdirSync(riza).sort(), [`elegxoi-${nekri}-cccccc`, `elegxoi-${process.pid}-dddddd`, 'elegxoi-1-ab', 'elegxoi-dedomena', 'elegxoi-gggggg', 'mitroo-eeeeee', 'xelegxoi-ffffff'].sort());
}));

test('φάκελος που δεν σβήνεται δεν σταματά τους άλλους· φάκελος Temp που λείπει δεν πετά σφάλμα', () => meRiza((riza, palio) => {
  palio('elegxoi-aaaaaa'); palio('elegxoi-bbbbbb');
  const svise = f => { if (basename(f) === 'elegxoi-aaaaaa') throw new Error('σε χρήση'); rmSync(f, { recursive: true }); };
  assert.deepEqual(svisePalious(ORIO, { riza, svise }), { svistikan: ['elegxoi-bbbbbb'], emeinan: ['elegxoi-aaaaaa: σε χρήση'] });
  assert.equal(svisePalious(ORIO, { riza: join(riza, 'den-yparxei') }).emeinan.length, 1);
}));

test('το mePrososrino γράφει τη διεργασία του στο όνομα και σβήνει μόνο του', () => {
  let f;
  mePrososrino(x => { f = x; assert.ok(basename(x).startsWith(prothemaPrososrinou())); assert.ok(existsSync(x)); });
  assert.equal(existsSync(f), false);
  assert.deepEqual([zeiDiergasia(process.pid), zeiDiergasia(spawnSync(process.execPath, ['-e', '0']).pid)], [true, false]);
});
