// ADR-0018: και οι ίδιες οι δύο σελίδες (index.html, meleti.html) και τα css τους ντύνονται μόνο από το koino.css.
// Ό,τι ξεφεύγει σήμερα είναι μετρημένο ανά αρχείο και κατηγορία στο scripts/koino_selides_orio.json. Ο αριθμός ΜΟΝΟ μικραίνει:
// το τεστ κοκκινίζει όταν μεγαλώσει. Κάθε PR που καθαρίζει μια κατηγορία κατεβάζει και το όριό της.
// Το koino_yiothetisi.test.mjs (ADR-0017) ελέγχει τα .js· αυτό εδώ τα .html και .css.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const PUBLIC = new URL('../../public/', import.meta.url);
const ORIO = JSON.parse(readFileSync(new URL('../koino_selides_orio.json', import.meta.url), 'utf8'));
// koino.css: εκεί ορίζονται τα tokens (koino_css.test.mjs). ektyposi.css: χαρτί, μεγέθη σε pt.
const EKTOS = new Set(['koino.css', 'ektyposi.css']);

const PATIMENO = /\[aria-(?:pressed|selected|checked)="?true"?\]/;
const EIKONIDIO = /[\u{1F300}-\u{1FAFF}☰▤☀☾✣▸▾▼▲◄►]/gu;

/** Μετρά ανά κατηγορία ό,τι δεν περνά από το koino.css. */
function metrise(keimeno, einaiHtml) {
  const s = keimeno.replace(/data:[\w/+.-]+;base64,[\w+/=]+/g, '');
  const css = (einaiHtml ? [...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n') : s)
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/:root\s*\{[\s\S]*?\}/g, '');
  const m = { megethi: 0, gonies: 0, xromata: 0, patimena: 0 };
  for (const [, epilogeas, soma] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const d of soma.split(';')) {
      const i = d.indexOf(':');
      if (i < 0) continue;
      const idiotita = d.slice(0, i).trim(), timi = d.slice(i + 1);
      const xorisVar = timi.replace(/var\([^()]*\)/g, '');
      if (/^font(?:-size)?$/.test(idiotita) && /\d(?:px|rem|em)\b/.test(xorisVar)) m.megethi++;
      if (/^border(?:-\w+)*-radius$/.test(idiotita) && /[1-9]\d*(?:\.\d+)?px/.test(xorisVar)) m.gonies++;
      if (/#[0-9a-f]{3,8}\b|\brgba?\(/i.test(timi)) m.xromata++;
      if (/^background(?:-color)?$/.test(idiotita) && PATIMENO.test(epilogeas)) m.patimena++;
    }
  }
  if (!einaiHtml) return m;
  const xorisKlasi = (etiketa, klasi) => (s.match(new RegExp(`<${etiketa}\\b[^>]*>`, 'g')) || []).filter(x => !klasi.test(x)).length;
  return {
    ...m,
    koumpia: xorisKlasi('button', /\bk-[a-z]/),
    pinakes: xorisKlasi('table', /\bk-pinakas\b/),
    eikonidia: (s.match(EIKONIDIO) || []).length,
    grammata_ektos: (s.match(/<link[^>]*fonts\.googleapis\.com[^>]*stylesheet/g) || []).length,
  };
}

const arxeia = readdirSync(PUBLIC).filter(f => /\.(?:html|css)$/.test(f) && !EKTOS.has(f)).sort();
const metrisi = Object.fromEntries(arxeia.map(f => [f, metrise(readFileSync(new URL(f, PUBLIC), 'utf8'), f.endsWith('.html'))]));

test('ο μετρητής πιάνει κάθε κατηγορία και αφήνει ό,τι περνά από tokens', () => {
  const kako = `<style>:root{--a:#fff;--fs-sm:14px}/* #123 */
    #fdet{font-size:13px;border-radius:7px;color:#fff}
    .a[aria-pressed=true]{background:var(--pink)}</style>
    <link href="https://fonts.googleapis.com/css2" rel="stylesheet">
    <button id="x">☰</button><table class="t"></table>`;
  assert.deepEqual(metrise(kako, true), { megethi: 1, gonies: 1, xromata: 1, patimena: 1, koumpia: 1, pinakes: 1, eikonidia: 1, grammata_ektos: 1 });
  const kalo = `<style>.a{font:var(--fw-regular) var(--fs-sm)/1.2 var(--font);border-radius:var(--r-md);color:var(--ink)}</style>
    <button class="k-btn">Ναι</button><table class="k-pinakas"></table>`;
  assert.ok(Object.values(metrise(kalo, true)).every(n => n === 0));
});

test('οι σελίδες δεν απομακρύνονται από το koino.css: κάθε αριθμός ≤ όριο (scripts/koino_selides_orio.json)', () => {
  const lathi = [];
  for (const [f, m] of Object.entries(metrisi)) {
    for (const [k, n] of Object.entries(m)) {
      const orio = ORIO[f]?.[k] ?? 0;
      if (n > orio) lathi.push(`public/${f}: ${k} ${n}, όριο ${orio}`);
    }
  }
  assert.deepEqual(lathi, [], 'Χρησιμοποίησε token ή κλάση του koino.css (ADR-0018). Το όριο δεν μεγαλώνει.');
});
