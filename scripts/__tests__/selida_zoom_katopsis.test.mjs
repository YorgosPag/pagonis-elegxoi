// #453 (3D-ZOOM-01, #47): η σελίδα ελέγχων χρησιμοποιεί το κοινό ζουμ κατόψεων (public/v3/zoom_katopsis.js) για ροδέλα,
// κουμπιά / διπλό κλικ / τσίμπημα (όλα περνούν από το zoomAt) και «Παράθυρο ζουμ», με την παλιά συμπεριφορά όταν λείπει (file://).
// Στατικός έλεγχος του παραγόμενου public/index.html, χωρίς browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const HTML = readFileSync(join(PUBLIC, 'index.html'), 'utf8');
const MOD = await import('../../public/v3/zoom_katopsis.js');

test('#453: το index.html φορτώνει το zoom_katopsis.js μόνο σε http(s), μία φορά', () => {
  const m = HTML.match(/import\('\.\/v3\/zoom_katopsis\.js'\)/g) || [];
  assert.equal(m.length, 1);
  assert.match(HTML, /if \(\/\^https\?:\$\/\.test\(location\.protocol\)\) import\('\.\/v3\/zoom_katopsis\.js'\)/);
});

test('#453: ροδέλα, zoomAt και «Παράθυρο ζουμ» καλούν συναρτήσεις που υπάρχουν στο module', () => {
  for (const f of ['syntelestisRodelas', 'zoomSeSimeio', 'parathyroZoom', 'einaiParathyro']) {
    assert.ok(HTML.includes(`ZK.${f}(`), `λείπει η κλήση ZK.${f}`);
    assert.equal(typeof MOD[f], 'function', `το module δεν εξάγει ${f}`);
  }
  // κάθε ZK.x( της σελίδας είναι εξαγωγή του module (όχι τυπογραφικό λάθος)
  for (const [, f] of HTML.matchAll(/\bZK\.(\w+)\(/g)) assert.equal(typeof MOD[f], 'function', `ZK.${f}`);
});

test('#453: χωρίς το module μένει η παλιά συμπεριφορά (βήμα 0,85 και ελάχιστο παράθυρο 6 px)', () => {
  assert.match(HTML, /ZK \? ZK\.syntelestisRodelas\(e\.deltaY, e\.deltaMode\) : e\.deltaY < 0 \? \.85 : 1 \/ \.85/);
  assert.match(HTML, /ZK \? !ZK\.einaiParathyro\(w, h\) : w < 6 \|\| h < 6/);
});
