// ADR-0019, βήμα 2, στην αληθινή σελίδα μελέτης σε Chromium: ανοιχτά πάνελ, ένα «πατημένο» παντού (όχι πορτοκαλί), κουμπιά .k-btn
// με το ύψος τους, και κάθε κείμενο διαβάζεται (WCAG 1.4.3) στο φωτεινό και στο σκοτεινό θέμα, σε 1400 και 390 px.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';

const PERIOXES = ['header.top', '.hier', '#menu', '#info', '#sun', '#wv', '#cut', '#hint', '.zoom', '#tabs'];
/** Εδώ μετριούνται μόνο κείμενο και «πατημένα»: η επάνω γραμμή είναι σκούρα, οι άλλες δύο δεν έχουν δικό τους φόντο. */
const XORIS_FONTO = ['header.top', '.zoom', '#tabs'];

/** Τρέχει μέσα στη σελίδα: φόντα περιοχών, «πατημένα» και αντίθεση κάθε ορατού κειμένου των περιοχών. */
const METRISI = `
  const PERIOXES = ${JSON.stringify(PERIOXES)};
  const XORIS_FONTO = ${JSON.stringify(XORIS_FONTO)};
  const cx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgba = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const deigma = v => { const e = document.createElement('i'); e.style.color = 'var(' + v + ')'; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return String(rgba(c)); };
  const lum = c => { const f = x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const pano = (p, k) => [0, 1, 2].map(i => p[i] * p[3] + k[i] * (1 - p[3])).concat(1);
  const fonto = e => { const s = []; for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); s.push(c); if (c[3] === 1) break; } return s.reverse().reduce((k, p) => pano(p, k), [255, 255, 255, 1]); };
  const orato = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const onoma = e => (e.id ? '#' + e.id + ' ' : '') + e.textContent.trim().slice(0, 30);
  const lathi = [], koumpia = [...document.querySelectorAll('button.k-btn')].filter(orato).filter(b => b.offsetHeight < 32).map(onoma), panel = deigma('--panel'), sea = deigma('--sea'); let keimena = 0, patimena = 0;
  for (const q of PERIOXES) {
    const p = document.querySelector(q);
    if (!p || !orato(p)) continue;
    if (!XORIS_FONTO.includes(q) && String(rgba(getComputedStyle(p).backgroundColor)) !== panel) lathi.push(q + ': το φόντο δεν είναι --panel');
    for (const b of p.querySelectorAll('button[aria-pressed="true"]')) {
      if (!orato(b)) continue;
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
  return { lathi, koumpia, keimena, patimena };`;

for (const platos of [1400, 390]) {
  test(`σελίδα μελέτης ${platos} px: ανοιχτά πάνελ, ένα «πατημένο», αντίθεση ≥ 4,5:1 στα δύο θέματα`, EPILOGES, async () => {
    const s = await anoixeMeleti(platos);
    const elegxos = async pou => {
      for (const thema of ['light', 'dark']) {
        await s.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: thema }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
        const m = await s.trexe(METRISI);
        assert.deepEqual(m.lathi, [], `${pou}, θέμα ${thema}`);
        assert.deepEqual(m.koumpia, [], `${pou}: κουμπιά .k-btn κάτω από 32 px`);
        assert.ok(m.keimena > 20 && m.patimena >= 2, `${pou}: ο έλεγχος είδε ${m.keimena} κείμενα, ${m.patimena} πατημένα`);
      }
    };
    try {
      await elegxos('3D');
      await s.trexe(`document.querySelector('#v2').click(); document.querySelector('#meas').click();`);
      await s.perimene(`document.querySelector('#meas').getAttribute('aria-pressed') === 'true' && !document.querySelector('#plan').hasAttribute('hidden')`, 'κάτοψη με μέτρηση');
      await elegxos('κάτοψη με μέτρηση');
    } finally { await s.kleise(); }
  });
}
