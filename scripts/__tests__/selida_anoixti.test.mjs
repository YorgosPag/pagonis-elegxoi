// ADR-0021, βήμα 1, στην αληθινή σελίδα ελέγχων σε Chromium: σκούρο μπλε φόντο έχει μόνο η επάνω γραμμή, ένα «πατημένο» παντού,
// και κάθε κείμενο στις γραμμές διαβάζεται (WCAG 1.4.3) στο φωτεινό και στο σκοτεινό θέμα, σε 1400 και 390 px.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const PERIOXES = ['.synopsi', '.bar', '#lyp', '.k2bar', '.v3bar', '.pod'];

/** Τρέχει μέσα στη σελίδα: φόντα περιοχών, «πατημένα» και αντίθεση κάθε ορατού κειμένου των περιοχών. */
const METRISI = `
  const PERIOXES = ${JSON.stringify(PERIOXES)};
  const cx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgba = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const deigma = v => { const e = document.createElement('i'); e.style.color = 'var(' + v + ')'; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return String(rgba(c)); };
  const lum = c => { const f = x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const pano = (p, k) => [0, 1, 2].map(i => p[i] * p[3] + k[i] * (1 - p[3])).concat(1);
  const fonto = e => { const s = []; for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); s.push(c); if (c[3] === 1) break; } return s.reverse().reduce((k, p) => pano(p, k), [255, 255, 255, 1]); };
  const orato = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const onoma = e => (e.id ? '#' + e.id + ' ' : '') + e.textContent.trim().slice(0, 30);
  const lathi = [], panel = deigma('--panel'), sea = deigma('--sea'); let keimena = 0, patimena = 0;
  for (const q of PERIOXES) {
    const p = document.querySelector(q);
    if (!p || !orato(p)) continue;
    if (String(rgba(getComputedStyle(p).backgroundColor)) !== panel) lathi.push(q + ': το φόντο δεν είναι --panel');
    for (const b of p.querySelectorAll('button[aria-pressed="true"]')) {
      if (!orato(b) || b.closest('.ly')) continue;   // τα «Επίπεδα» δείχνουν ορατότητα, όχι επιλογή (ADR-0021, σημείο 6)
      patimena++;
      if (String(rgba(getComputedStyle(b).backgroundColor)) !== sea) lathi.push(q + ' ' + onoma(b) + ': πατημένο χωρίς --sea');
    }
    for (const e of p.querySelectorAll('*')) {
      if (![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || !orato(e) || e.closest('svg,:disabled,[aria-disabled="true"]')) continue;
      const f = fonto(e), g = pano(rgba(getComputedStyle(e).color), f), [a, b] = [lum(f), lum(g)].sort((x, y) => y - x), r = (a + .05) / (b + .05);
      keimena++;
      if (r < 4.5) lathi.push(q + ' ' + onoma(e) + ': αντίθεση ' + r.toFixed(2));
    }
  }
  return { lathi, keimena, patimena };`;

for (const platos of [1400, 390]) {
  test(`σελίδα ελέγχων ${platos} px: ανοιχτές γραμμές, ένα «πατημένο», αντίθεση ≥ 4,5:1 στα δύο θέματα`, EPILOGES, async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos, ypsos: 900 });
    const elegxos = async pou => {
      for (const thema of ['light', 'dark']) {
        await s.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: thema }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
        const m = await s.trexe(METRISI);
        assert.deepEqual(m.lathi, [], `${pou}, θέμα ${thema}`);
        assert.ok(m.keimena > 10 && m.patimena >= 2, `${pou}: ο έλεγχος είδε ${m.keimena} κείμενα, ${m.patimena} πατημένα`);
      }
    };
    try {
      await s.perimene(`document.querySelector('.v3bar .k-perissotera')`, 'η γραμμή εργαλείων συνδέθηκε');
      await elegxos('κάτοψη');
      await s.klik('[data-p="3d"]');
      await s.perimene(`!document.querySelector('#v3p').hidden && document.querySelector('#v3msg').hidden && !document.querySelector('#v3kam').hidden`);
      await elegxos('3D');
      // τα κουμπιά του πάνελ 3D που γράφονται στη σελίδα έχουν κλάση του koino.css, όχι το ντύσιμο του browser
      assert.deepEqual(await s.trexe(`return ['k5anoixe','v3thk','v3thn','v3thb','v3thi','v3thc','v3thmic','v3thfa'].filter(i => !document.getElementById(i).classList.contains('k-btn'));`), []);
    } finally { await s.kleise(); }
  });
}
