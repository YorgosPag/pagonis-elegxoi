// Ο φύλακας του selida_chromium.mjs: ο φάκελος και η διεργασία φεύγουν και όταν το τεστ κοπεί βίαια. Χωρίς browser: στη θέση του ένα node.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { vresChromium } from './selida_chromium.mjs';

const MODULE = new URL('./selida_chromium.mjs', import.meta.url).href;
const zei = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
const perimene = async f => { for (let i = 0; i < 300 && !f(); i++) await new Promise(r => setTimeout(r, 100)); return f(); };

test('βίαιος τερματισμός του τεστ: σβήνουν η διεργασία και ο φάκελος', async () => {
  const profil = mkdtempSync(join(tmpdir(), 'selida-v3-'));
  writeFileSync(join(profil, 'arxeio'), 'x');
  const gonios = spawn(process.execPath, ['--input-type=module', '-e', `import { spawn } from 'node:child_process'; import { fylakas } from ${JSON.stringify(MODULE)};
    const c = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore', detached: process.platform !== 'win32' });
    fylakas(c.pid, ${JSON.stringify(profil)}); console.log(c.pid); setInterval(() => {}, 1000);`], { stdio: ['ignore', 'pipe', 'inherit'] });
  const pid = Number(await new Promise(r => gonios.stdout.once('data', d => r(String(d)))));
  assert.ok(pid > 0 && zei(pid) && existsSync(profil));
  gonios.kill('SIGKILL');
  assert.ok(await perimene(() => !existsSync(profil)), 'ο φάκελος έσβησε');
  assert.ok(await perimene(() => !zei(pid)), 'η διεργασία έκλεισε');
});

test('υπολογιστής γραφείου: κανένα τεστ δεν ανοίγει browser', () => {
  const { CI, SELIDA_TOPIKA } = process.env;
  try { delete process.env.CI; delete process.env.SELIDA_TOPIKA; assert.equal(vresChromium(), null); } finally { if (CI !== undefined) process.env.CI = CI; if (SELIDA_TOPIKA !== undefined) process.env.SELIDA_TOPIKA = SELIDA_TOPIKA; }
});
