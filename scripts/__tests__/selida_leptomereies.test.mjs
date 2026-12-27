// Η ΑΛΗΘΙΝΗ σελίδα «Λεπτομέρειες» (public/leptomereies.html) σε Chromium, με συνθετικά σχέδια και ψεύτικο Firebase: ομάδες ανά
// συνεργείο, φίλτρα στη διεύθυνση, σήμανση πάνω στο φύλλο, προειδοποίηση παλιού μοντέλου, PDF στο μέγεθος του χαρτιού, κινητό.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const HTML = readFileSync(`${PUBLIC}/leptomereies.html`, 'utf8');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const sha = s => createHash('sha256').update(s).digest('hex');
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="Arial" font-size="5"><rect width="420" height="297" fill="white"/>
<rect x="20" y="10" width="390" height="277" fill="none" stroke="black" stroke-width=".7"/><g stroke="black" stroke-width=".5" fill="none"><path d="M120 60v150h25V60zM145 60v150h10V60zM155 60v150h60V60zM215 60v150h8V60z"/></g>
<g><text x="240" y="90">1. Επίχρισμα δοκιμής 25 mm</text><text x="240" y="105">2. Μόνωση δοκιμής 100 mm</text><text x="240" y="120">3. Τοίχος δοκιμής 250 mm</text></g></svg>`;
const IFC = { Α: 'a'.repeat(64), Β: 'b'.repeat(64) };
const lept = (id, onoma, synergeia, katigoria, ktirio, alla = {}, k = {}) => ({ id, eidos: 'kataskevi', kodikos: `DOK-${id.toUpperCase()}`, onoma, klimaka: '1:5', katastasi: 'proxeiro', anatheorisi: 'P01',
  imerominia: '2026-01-31', pigi: 'συνθετικό μοντέλο', arxeio: `${id}.svg`, sha256: sha(SVG), bytes: Buffer.byteLength(SVG),
  kataskevi: { synergeia, katigoria, ktiria: [ktirio], orofoi: ['1', '2'], thesi: 'θέση δοκιμής', montela: [{ ktirio, arxeio: `dokimi-${ktirio}.ifc`, sha256: IFC[ktirio] }], ...k }, ...alla });
const leipei = (id, onoma, synergeia, katigoria, ktirio) => ({ id, eidos: 'kataskevi', kodikos: `DOK-${id.toUpperCase()}`, onoma, katastasi: 'leipei', kataskevi: { synergeia, katigoria, ktiria: [ktirio], orofoi: [] } });

test('σελίδα λεπτομερειών: ομάδες, φίλτρα, σήμανση, παλιό μοντέλο, PDF, κινητό', EPILOGES, async () => {
  const json = JSON.stringify({ v: 1, sxedia: [
    lept('t1', 'Τοίχος με θερμοπρόσοψη', ['ktistes', 'sovades'], 'toixoi', 'Α'),
    lept('k1', 'Στήριξη κάγκελου', ['sideras'], 'skales', 'Β', { katastasi: 'etoimo', anatheorisi: 'C01' }, { egkrisi: { onoma: 'Δοκιμή Μηχανικός', imerominia: '2026-02-01', sha256: sha(SVG) } }),
    lept('m1', 'Παλιό μοντέλο', ['monoseis'], 'stegi', 'Α', {}, { montela: [{ ktirio: 'Α', arxeio: 'palio.ifc', sha256: '0'.repeat(64) }] }),
    leipei('p1', 'Αρμός πλακιδίων', ['plakas'], 'dapeda', 'Α'),
    { ...lept('ad', 'Κάτοψη άδειας', ['ktistes'], 'toixoi', 'Α'), eidos: 'katopsi', kataskevi: null },
  ] });
  const vasi = pseytikiVasi(), D = `sxedia/${PROEPILOGI}`;
  vasi[`${D}/index`] = { sha: sha(json), json };
  for (const id of ['t1', 'k1', 'm1']) vasi[`${D}/${id}`] = { sha: sha(SVG), svg: SVG };
  vasi[`montela/${PROEPILOGI}/index`] = JSON.stringify({ orofoi: [], pigi: { ktiria: ['Α', 'Β'].map(ktirio => ({ ktirio, arxeio: `dokimi-${ktirio}.ifc`, sha256: IFC[ktirio] })) } });
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  const eikona = async onoma => { if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}${onoma}.png`, await s.eikona()); };
  try {
    const origin = await s.trexe('return location.origin;');
    await s.cdp('Page.navigate', { url: `${origin}/leptomereies.html?ergo=${PROEPILOGI}&orofos=5` });
    await s.perimene(`location.pathname === '/leptomereies.html' && document.getElementById('eisodos')?.hidden && document.querySelector('#lista .k-sima--sfalma')?.textContent === 'Το μοντέλο άλλαξε'`, 'λίστα με έλεγχο μοντέλου');
    const omades = () => s.trexe(`return [...document.querySelectorAll('.sx-omada')].map(o => [o.querySelector('h2').textContent, [...o.querySelectorAll('.sx-kodikos')].map(k => k.textContent)]);`);
    assert.deepEqual(await omades(), [['Κτίστες', ['DOK-T1']], ['Σοβατζήδες και θερμοπρόσοψη', ['DOK-T1']], ['Μονώσεις', ['DOK-M1']], ['Σιδεράς και κάγκελα', ['DOK-K1']], ['Πλακάς', ['DOK-P1']]]);
    assert.equal(await s.trexe(`return document.querySelector('.k-kartela[aria-current=page]').dataset.selida;`), 'leptomereies');

    // φίλτρο: στη διεύθυνση, ώστε να στέλνεται ο σύνδεσμος· ο όροφος άλλης σελίδας δεν κρύβει τίποτα
    await s.trexe(`document.querySelector('.lp-filtra').open = true; [...document.querySelectorAll('.k-chip')].find(b => b.textContent.startsWith('Κτίστες')).click();`);
    assert.deepEqual((await omades()).map(o => o[0]), ['Κτίστες']);
    assert.equal(await s.trexe(`return new URLSearchParams(location.search).get('f_synergeio');`), 'ktistes');
    await eikona('filtra');

    // το φύλλο με τη σήμανσή του: το κείμενο είναι μέσα στην εικόνα (blob), άρα και στην εκτύπωση
    await s.klik('#lista a[href*="sxedio=t1"]');
    await s.perimene(`!document.getElementById('fyllo').hidden`, 'το φύλλο φαίνεται');
    const keimeno = () => s.trexe(`return (await fetch(document.getElementById('fyllo').src)).text();`);
    assert.match(await keimeno(), /ΠΡΟΧΕΙΡΟ, όχι για κατασκευή/);
    assert.equal(await s.trexe(`return document.getElementById('ektyposi-css').textContent.includes('420mm 297mm');`), true);
    await eikona('proxeiro');

    // PDF: μία σελίδα στο μέγεθος του φύλλου
    const pdf = await s.trexe(`return new Promise(ok => {
      const palio = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = async function () { HTMLAnchorElement.prototype.click = palio; const t = new TextDecoder('latin1').decode(await (await fetch(this.href)).arrayBuffer());
        ok({ onoma: this.download, arxi: t.slice(0, 8), selida: /MediaBox \\[([^\\]]+)\\]/.exec(t)[1], pixel: /Width (\\d+) \\/Height (\\d+)/.exec(t).slice(1).map(Number), kb: t.length / 1024 }); };
      document.getElementById('lipsi').click(); });`);
    assert.equal(pdf.onoma, 'DOK-T1_P01_ΠΡΟΧΕΙΡΟ.pdf');
    assert.deepEqual([pdf.arxi, pdf.selida], ['%PDF-1.4', '0 0 1190.55 841.89']);
    assert.deepEqual(pdf.pixel, [4960, 3507], '300 dpi');
    assert.ok(pdf.kb > 50, `όχι κενή εικόνα (${pdf.kb} KB)`);

    // εγκεκριμένο και παλιό μοντέλο
    const anoixe = async id => {
      await s.trexe(`const q = new URLSearchParams(location.search); q.set('sxedio', '${id}'); history.pushState(null, '', '?' + q); dispatchEvent(new PopStateEvent('popstate'));`);
      await s.perimene(`!document.getElementById('fyllo').hidden && document.getElementById('fyllo').alt.startsWith('DOK-${id.toUpperCase()}')`, id);
      return keimeno();
    };
    const k1 = await anoixe('k1');
    assert.match(k1, /ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ/);
    assert.doesNotMatch(k1, /ΠΡΟΧΕΙΡΟ|ΑΛΛΑΞΕ/);
    await eikona('egkrithike');
    assert.match(await anoixe('m1'), /ΤΟ ΜΟΝΤΕΛΟ ΑΛΛΑΞΕ/);
    assert.equal(await s.trexe(`return [...document.querySelectorAll('#titlos .k-sima')].map(k => k.textContent).join('|');`), 'ΠΡΟΧΕΙΡΟ, όχι για κατασκευή|Το μοντέλο άλλαξε');
    await eikona('palio_montelo');

    // κινητό 390 px, με αφή: ή η λίστα ή το σχέδιο, χωρίς οριζόντια κύλιση, στόχοι ≥ 44 px, φωτεινό και σκοτεινό
    await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    const mikroi = r => s.trexe(`return [document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('${r}')].filter(b => b.getClientRects().length).map(b => [b.textContent, b.getBoundingClientRect()]).filter(([, r]) => r.height < 44 || r.width < 44).map(([t]) => t)];`);
    assert.deepEqual(await mikroi('#piso, #ergaleia .k-btn'), [true, []]);
    await eikona('kinito_sxedio');
    await s.klik('#piso');
    assert.deepEqual(await mikroi('#lista a, #lista button, #lista summary, #lista input'), [true, []], 'με ανοιχτά φίλτρα');
    await eikona('kinito_filtra');
    await s.trexe(`[...document.querySelectorAll('#lista button')].find(b => b.textContent === 'Καθαρισμός φίλτρων').click(); document.querySelector('.lp-filtra').open = false;`);
    assert.equal((await omades()).length, 5);
    for (const value of ['light', 'dark']) {
      await s.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] });
      await eikona(`kinito_lista_${value}`);
    }
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});
