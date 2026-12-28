// Η ΑΛΗΘΙΝΗ σελίδα «Σχέδια άδειας» (public/sxedia.html) σε Chromium, με συνθετικά σχέδια και ψεύτικο Firebase: λίστα, άνοιγμα,
// ζουμ με πλήκτρα, άκυρο αποτύπωμα, κενό έργο, κινητό.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { kleidiFyllou } from '../../public/fyllo_vasis.js';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { gid } from './statika_fantastika.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));   // χωρίς τελική κάθετο: έτσι συγκρίνει διαδρομές ο server
const HTML = readFileSync(`${PUBLIC}/sxedia.html`, 'utf8');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const sha = s => createHash('sha256').update(s).digest('hex');
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><rect width="420" height="297" fill="none" stroke="black"/></svg>';
const sxedio = (id, eidos, alla = {}) => ({ id, eidos, kodikos: id.toUpperCase(), onoma: `Δοκιμή ${id}`, klimaka: '1:100', katastasi: 'etoimo', anatheorisi: '01',
  imerominia: '2026-01-31', pigi: 'συνθετικό', nomos: 'άρθρο δοκιμής', arxeio: `${id}.svg`, sha256: sha(SVG), bytes: SVG.length, ...alla });

test('σελίδα σχεδίων: λίστα, προβολή ως εικόνα, ζουμ, σφάλμα αποτυπώματος, κενό έργο, κινητό', EPILOGES, async () => {
  const koino = sxedio('l1', 'leptomereia', { anatheorisi: 'P01', kataskevi: { synergeia: ['ktistes'], katigoria: 'toixoi', ktiria: ['Α'], orofoi: [], thesi: 'δοκιμή',
    montela: [{ ktirio: 'Α', arxeio: 'dokimi.ifc', sha256: 'a'.repeat(64) }], egkrisi: null } });
  const json = JSON.stringify({ v: 1, sxedia: [sxedio('a1', 'katopsi'), sxedio('b1', 'opsi'), koino,
    sxedio('t1', 'tomi', { katastasi: 'leipei', arxeio: null, sha256: null, bytes: null })] });
  const vasi = pseytikiVasi(), D = `sxedia/${PROEPILOGI}`;
  vasi[`${D}/index`] = { sha: sha(json), json };
  vasi[`${D}/a1`] = { sha: sha(SVG), svg: SVG };
  vasi[`${D}/b1`] = { sha: sha(SVG), svg: `${SVG} ` };   // αλλοιωμένο
  vasi[`${D}/l1`] = { sha: sha(SVG), svg: SVG };
  vasi[`montela/${PROEPILOGI}/index`] = JSON.stringify({ orofoi: [], pigi: { ktiria: [{ ktirio: 'Α', arxeio: 'neo.ifc', sha256: 'b'.repeat(64) }] } });
  // ο βοηθός ανοίγει πρώτα το /index.html: παίρνει την ίδια ελαφριά σελίδα, όχι τους ελέγχους με το 3D
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  try {
    const origin = await s.trexe('return location.origin;');
    const pigaine = async (q, synthiki) => {
      await s.cdp('Page.navigate', { url: `${origin}/sxedia.html${q}` });
      await s.perimene(`location.pathname === '/sxedia.html' && document.getElementById('eisodos')?.hidden && (${synthiki})`, synthiki);
    };
    await pigaine(`?ergo=${PROEPILOGI}`, `document.querySelector('#lista a')`);
    const arxi = await s.trexe(`return { metrisi: document.querySelector('.sx-metrisi strong').textContent, syndesmoi: document.querySelectorAll('#lista a').length,
      kartela: document.querySelector('.k-kartela[aria-current=page]').dataset.selida, kleista: [...document.querySelectorAll('#ergaleia button:not(.v3-diakoptis)')].every(b => b.disabled) };`);
    assert.deepEqual(arxi, { metrisi: '3 από 4 έτοιμα', syndesmoi: 3, kartela: 'sxedia', kleista: true });

    await s.klik('#lista a[href*="sxedio=a1"]');
    await s.perimene(`!document.getElementById('fyllo').hidden`, 'το φύλλο φαίνεται');
    const metra = () => s.trexe(`const f = document.getElementById('fyllo').getBoundingClientRect(), k = document.getElementById('skini').getBoundingClientRect();
      return { w: f.width, analogia: f.width / f.height, mesa: f.left >= k.left - 1 && f.right <= k.right + 1 && f.top >= k.top - 1 && f.bottom <= k.bottom + 1 };`);
    const m = await metra();
    assert.ok(m.mesa && Math.abs(m.analogia - 420 / 297) < 0.01, JSON.stringify(m));
    const st = await s.trexe(`return { q: new URLSearchParams(location.search).get('sxedio'), blob: document.getElementById('fyllo').src.startsWith('blob:'), svg: document.querySelectorAll('svg:not(.v3-eik)').length,
      lipsi: document.getElementById('lipsi').download, css: document.getElementById('ektyposi-css').textContent.includes('420mm 297mm') };`);
    assert.deepEqual(st, { q: 'a1', blob: true, svg: 0, lipsi: 'a1.svg', css: true });
    await s.trexe(`document.getElementById('skini').focus();`);
    await s.pliktro('+');
    assert.ok(Math.abs((await metra()).w / m.w - 1.25) < 0.01, 'το + μεγεθύνει');
    await s.pliktro('0');
    assert.ok(Math.abs((await metra()).w - m.w) < 1, 'το 0 δείχνει όλο το φύλλο');
    assert.deepEqual(s.konsola, []);

    // ADR-0017: κοινά εικονίδια και υπόδειξη· Συμπαγής = μόνο εικονίδιο, με το όνομα για τον αναγνώστη οθόνης
    const koumpia = () => s.trexe(`return ['prosarmogi', 'ektyposi', 'lipsi'].map(id => { const b = document.getElementById(id), t = b.querySelector('.v3-et');
      return { onoma: b.textContent.trim(), eik: !!b.querySelector('svg.v3-eik'), lexi: t.getBoundingClientRect().width > 1, title: b.hasAttribute('title') }; });`);
    const perimeno = lexi => ['Προσαρμογή', 'Εκτύπωση / PDF', 'Λήψη SVG'].map(onoma => ({ onoma, eik: true, lexi, title: false }));
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
    await s.perimene(`!document.documentElement.classList.contains('v3-etiketes-syntomi')`, 'ετικέτες σε φαρδιά οθόνη');
    assert.deepEqual(await koumpia(), perimeno(true));
    if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}1600.png`, await s.eikona());
    await s.trexe(`document.activeElement.blur(); document.getElementById('skini').dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true }));`);
    const prin = (await metra()).w;
    await s.pliktro('f');
    assert.ok((await metra()).w < prin, 'F: όλο το φύλλο, χωρίς εστίαση στο σχέδιο');
    await s.trexe(`document.getElementById('megalytera').focus();`);
    assert.equal(await s.trexe(`return document.getElementById('v3-tip').innerText.trim();`), 'Μεγέθυνση (+)');
    await s.trexe(`document.activeElement.blur();`);

    await s.klik('#lista a[href*="sxedio=b1"]');
    await s.perimene(`/δεν ήρθαν ακέραια/.test(document.getElementById('minima').textContent)`, 'αλλοιωμένο σχέδιο: μήνυμα');
    assert.equal(await s.trexe(`return document.getElementById('fyllo').hidden && document.getElementById('lipsi').getAttribute('href') === null;`), true);
    await s.trexe('history.back();');
    await s.perimene(`!document.getElementById('fyllo').hidden`, 'πίσω: ξανά το πρώτο σχέδιο');

    // το χαρτί από το μενού του browser: σχέδιο μόνο της άδειας ως φύλλο, σχέδιο για συνεργείο μόνο ως μήνυμα
    const xarti = async () => {
      await s.cdp('Emulation.setEmulatedMedia', { media: 'print' });
      const x = await s.trexe(`return [document.getElementById('fyllo').getBoundingClientRect().height > 0, /Πάτησε «Εκτύπωση»/.test(getComputedStyle(document.getElementById('skini'), '::after').content)];`);
      await s.cdp('Emulation.setEmulatedMedia', { media: '' });
      return x;
    };
    assert.deepEqual(await xarti(), [true, false], 'σχέδιο μόνο της άδειας');

    // η βάση δεν απαντά ποτέ (χωρίς σήμα): το σχέδιο μόνο της άδειας τυπώνεται, και το χαρτί γράφει ότι δεν έγινε έλεγχος
    s.konsola.length = 0;
    const typose = () => s.trexe(`window.typomena = 0; window.print = () => { window.typomena++; }; document.getElementById('ektyposi').click();
      while (document.getElementById('ektyposi').disabled) await new Promise(r => setTimeout(r, 20)); return [window.typomena, document.getElementById('eidopoiisi').textContent];`);
    const perithorio = async () => {
      await s.cdp('Emulation.setEmulatedMedia', { media: 'print', features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
      const [x, xroma] = await s.trexe(`const c = getComputedStyle(document.getElementById('skini'), '::before'); return [c.content, c.color];`);
      assert.ok(xroma.match(/\d+/g).slice(0, 3).every(v => v < 80), `σκούρα γράμματα στο λευκό χαρτί και με σκοτεινό θέμα: ${xroma}`);
      if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}xarti_${x === 'none' ? 'elegkto' : 'anelegkto'}.png`, await s.eikona());
      await s.cdp('Emulation.setEmulatedMedia', { media: '', features: [] });
      return x;
    };
    await s.trexe(`window.fetchAlithino = window.fetch; window.setTimeoutAlithino = window.setTimeout;
      window.fetch = (u, ...a) => (String(u).startsWith('/__vasi/') ? new Promise(() => {}) : window.fetchAlithino(u, ...a));
      window.setTimeout = (f, ms, ...a) => window.setTimeoutAlithino(f, ms >= 1000 ? ms / 20 : ms, ...a);`);
    const [n, minima] = await typose();
    assert.equal(n, 1);
    assert.match(minima, /Δεν έγινε έλεγχος ότι το σχέδιο ισχύει ακόμη\. Τυπώνεται/);
    assert.match(await perithorio(), /χωρίς έλεγχο ότι το σχέδιο ισχύει ακόμη/);
    assert.deepEqual(await xarti(), [true, false]);
    assert.equal(s.konsola.length, 1);
    await s.trexe(`window.fetch = window.fetchAlithino; window.setTimeout = window.setTimeoutAlithino;`);
    assert.deepEqual(await typose(), [1, ''], 'με σύνδεση ξανά');
    assert.equal(await perithorio(), 'none');

    // φύλλο που δίνεται και σε συνεργείο: «έτοιμο» για την άδεια, αλλά σε οθόνη, εκτύπωση και λήψη γράφει ότι δεν είναι για κατασκευή
    // το πρώτο κοινό φύλλο φορτώνει ανοίγοντας το ευρετήριο του 3D, ενώ τρέχει ήδη ο έλεγχος του κλικ: δεν άλλαξε τίποτα, δεν λέει «άλλαξε».
    // Το αρχείο του αργεί επίτηδες, ώστε ο έλεγχος να προλαβαίνει πάντα.
    s.konsola.length = 0;
    await s.trexe(`window.minimata = []; new MutationObserver(() => window.minimata.push(document.getElementById('eidopoiisi').textContent)).observe(document.getElementById('eidopoiisi'), { childList: true, characterData: true, subtree: true });
      window.fetch = async (u, ...a) => { if (String(u).endsWith('/l1')) await new Promise(r => setTimeout(r, 400)); return window.fetchAlithino(u, ...a); };`);
    await s.klik('#lista a[href*="sxedio=l1"]');
    await s.perimene(`!document.getElementById('fyllo').hidden && document.getElementById('fyllo').alt.startsWith('L1')`, 'το κοινό φύλλο');
    const SIMANSI = /ΠΡΟΧΕΙΡΟ, όχι για κατασκευή[^]*ΤΟ ΜΟΝΤΕΛΟ ΑΛΛΑΞΕ/;
    assert.match(await s.trexe(`return (await fetch(document.getElementById('fyllo').src)).text();`), SIMANSI, 'οθόνη');
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#titlos .k-sima')].map(k => k.textContent);`), ['Έτοιμο', 'ΠΡΟΧΕΙΡΟ, όχι για κατασκευή', 'Το μοντέλο άλλαξε']);
    if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}koino.png`, await s.eikona());
    assert.deepEqual(await xarti(), [false, true], 'σχέδιο για συνεργείο');
    assert.equal((await typose())[0], 1, 'ο έλεγχος της εκτύπωσης γίνεται μετά τον έλεγχο του κλικ');
    assert.doesNotMatch((await s.trexe(`window.fetch = window.fetchAlithino; return window.minimata;`)).join('|'), /άλλαξε από τότε/);
    assert.match(await s.trexe(`return new Promise(ok => { window.print = async () => ok(await (await fetch(document.getElementById('fyllo').src)).text()); document.getElementById('ektyposi').click(); });`), SIMANSI, 'εκτύπωση');
    await s.perimene(`!document.getElementById('ektyposi').disabled`, 'τέλος εκτύπωσης');
    const lipsi = await s.trexe(`return new Promise(ok => { const palio = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = async function () { HTMLAnchorElement.prototype.click = palio; ok([this.download, await (await fetch(this.href)).text()]); };
      document.getElementById('lipsi').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });`);
    assert.equal(lipsi[0], 'l1.svg');
    assert.match(lipsi[1], SIMANSI, 'λήψη');
    assert.deepEqual(s.konsola, []);

    // δύο γρήγορα κλικ, το δεύτερο στο πρώτο φύλλο συνεργείου: τίποτα δεν άλλαξε, δεν λέει «άλλαξε»
    await pigaine(`?ergo=${PROEPILOGI}`, `document.querySelector('#lista a')`);
    await s.trexe(`window.minimata = []; new MutationObserver(() => window.minimata.push(document.getElementById('eidopoiisi').textContent)).observe(document.getElementById('eidopoiisi'), { childList: true, characterData: true, subtree: true });
      const alithino = window.fetch, argei = { a1: 300, l1: 600 };
      window.fetch = async (u, ...a) => { await new Promise(r => setTimeout(r, argei[String(u).split('/').pop()] ?? 0)); return alithino(u, ...a); };
      const klik = id => document.querySelector('#lista a[href*="sxedio=' + id + '"]').click();
      klik('a1'); await new Promise(r => setTimeout(r, 150)); klik('l1');`);
    await s.perimene(`document.getElementById('fyllo').alt.startsWith('L1') && !document.getElementById('fyllo').hidden && document.getElementById('anepivevaioto').hidden`, 'το δεύτερο κλικ');
    await s.trexe(`await new Promise(r => setTimeout(r, 300));`);
    assert.doesNotMatch((await s.trexe(`return window.minimata;`)).join('|'), /άλλαξε από τότε/);
    assert.deepEqual(s.konsola, []);

    // κινητό: ή η λίστα ή το σχέδιο, χωρίς οριζόντια κύλιση
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 700, deviceScaleFactor: 1, mobile: true });
    const orati = () => s.trexe(`const o = id => document.getElementById(id).getBoundingClientRect().height > 0;
      return [o('lista'), o('provoli'), document.documentElement.scrollWidth <= innerWidth];`);
    assert.deepEqual(await orati(), [false, true, true]);
    await s.perimene(`document.documentElement.classList.contains('v3-etiketes-syntomi')`, 'συμπαγής στο κινητό');
    assert.deepEqual(await koumpia(), perimeno(false), 'κινητό: μόνο εικονίδια');
    const stoxoi = await s.trexe(`return [...document.querySelectorAll('#piso, #ergaleia .k-btn')].filter(b => b.getClientRects().length).map(b => { const r = b.getBoundingClientRect(); return [b.id, r.width, r.height]; });`);
    assert.ok(stoxoi.length === 7 && stoxoi.every(([, w, h]) => w >= 24 && h >= 24), JSON.stringify(stoxoi));
    if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}375.png`, await s.eikona());
    await s.klik('#piso');
    assert.deepEqual(await orati(), [true, false, true]);

    await pigaine('?ergo=adeio', `document.body.dataset.provoli === 'keno'`);
    assert.equal(await s.trexe(`return document.getElementById('keno').getBoundingClientRect().height > 0;`), true);
  } finally { await s.kleise(); }
});

test('σελίδα σχεδίων: συμπιεσμένα φύλλα, και κλικ με παλιό ευρετήριο αφού το ανέβασμα έσβησε τα φύλλα του', EPILOGES, async () => {
  const vasi = pseytikiVasi(), D = `sxedia/${PROEPILOGI}`, svg = n => SVG.replace('</svg>', `<path d="M0 0h${n}"/></svg>`);
  const vale = (a, b) => {   // ό,τι αφήνει το scripts/sxedia.mjs
    for (const k of Object.keys(vasi).filter(x => x.startsWith(`${D}/`))) delete vasi[k];
    const f = [['a1', svg(a)], ['b1', svg(b)]], json = JSON.stringify({ v: 1, sxedia: f.map(([id, x]) => sxedio(id, 'katopsi', { sha256: sha(x), bytes: Buffer.byteLength(x) })) });
    vasi[`${D}/index`] = { sha: sha(json), json };
    for (const [, x] of f) vasi[`${D}/${kleidiFyllou(sha(x))}`] = { sha: sha(x), svg: gzipSync(x).toString('base64') };
  };
  vale(1, 2);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  try {
    const origin = await s.trexe('return location.origin;');
    await s.cdp('Page.navigate', { url: `${origin}/sxedia.html?ergo=${PROEPILOGI}&sxedio=a1` });
    const fainetai = id => s.perimene(`location.pathname === '/sxedia.html' && document.getElementById('fyllo')?.hidden === false && document.getElementById('fyllo').alt.startsWith('${id.toUpperCase()}')`, id);
    const keimeno = () => s.trexe(`return (await fetch(document.getElementById('fyllo').src)).text();`);
    await fainetai('a1');
    assert.equal(await keimeno(), svg(1));
    vale(3, 4);
    await s.trexe(`document.querySelector('#lista a[href*="sxedio=b1"]').click();`);
    await fainetai('b1');
    assert.equal(await keimeno(), svg(4), 'το νέο φύλλο, χωρίς ανανέωση της σελίδας');
  } finally { await s.kleise(); }
});

test('στοιχείο φύλλου άδειας: τονισμός, όνομα και κλικ προς το 3D, όπως στις «Λεπτομέρειες»· φύλλο χωρίς γνωρίσματα όπως πριν', EPILOGES, async () => {
  const me = SVG.replace('</svg>', `<path data-onoma="Τοίχος δοκιμής" data-paxos="250" data-ifc="${gid(7)}" d="M155 60L215 60L215 210L155 210Z" fill="#ddd"/></svg>`);
  const json = JSON.stringify({ v: 1, sxedia: [sxedio('a1', 'katopsi', { sha256: sha(me), bytes: Buffer.byteLength(me) }), sxedio('b1', 'opsi')] });
  const vasi = pseytikiVasi(), D = `sxedia/${PROEPILOGI}`;
  vasi[`${D}/index`] = { sha: sha(json), json };
  vasi[`${D}/a1`] = { sha: sha(me), svg: me };
  vasi[`${D}/b1`] = { sha: sha(SVG), svg: SVG };
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  const pontiki = (type, x, y, alla = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, ...alla });
  try {
    const origin = await s.trexe('return location.origin;');
    const pigaine = async id => {
      await s.cdp('Page.navigate', { url: `${origin}/sxedia.html?ergo=${PROEPILOGI}&sxedio=${id}` });
      await s.perimene(`location.pathname === '/sxedia.html' && document.getElementById('fyllo')?.hidden === false && document.getElementById('fyllo').alt.startsWith('${id.toUpperCase()}')`, id);
    };
    await pigaine('b1');
    assert.equal(await s.trexe(`return document.querySelectorAll('.lp-tonismos,.lp-ypodeixi').length;`), 0, 'χωρίς γνωρίσματα δεν φτιάχνεται τίποτα');
    await pigaine('a1');
    const [x, y] = await s.trexe(`const r = document.getElementById('fyllo').getBoundingClientRect(); return [r.left + r.width * 185 / 420, r.top + r.height * 130 / 297];`);
    await pontiki('mouseMoved', x, y);
    await s.perimene(`document.querySelector('.lp-ypodeixi')?.hidden === false`, 'το όνομα του στοιχείου');
    assert.deepEqual(await s.trexe(`return [...document.querySelector('.lp-ypodeixi').children].map(e => e.textContent);`), ['Τοίχος δοκιμής', 'Πάχος 250 mm', `IFC ${gid(7)}`, 'Κλικ: δείξ’ το στο 3D']);
    assert.deepEqual(await s.trexe(`const k = q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); };
      return [k('.lp-tonismos') === k('#fyllo'), getComputedStyle(document.querySelector('.lp-tonismos')).position, getComputedStyle(document.getElementById('skini')).cursor];`), [true, 'absolute', 'pointer']);
    if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}stoixeio.png`, await s.eikona());
    await s.cdp('Emulation.setEmulatedMedia', { media: 'print' });
    assert.deepEqual(await s.trexe(`return ['.lp-ypodeixi', '.lp-tonismos'].map(q => getComputedStyle(document.querySelector(q)).display);`), ['none', 'none']);
    await s.cdp('Emulation.setEmulatedMedia', { media: '' });
    for (const [type, buttons] of [['mouseMoved', 0], ['mousePressed', 1], ['mouseReleased', 0]]) await pontiki(type, x, y, type === 'mouseMoved' ? {} : { button: 'left', buttons, clickCount: 1 });
    let pige = '';
    for (let i = 0; i < 100 && !pige; i++) {
      await new Promise(r => setTimeout(r, 50));
      const istoriko = await s.cdp('Page.getNavigationHistory').catch(e => { if (/Not attached to an active page/.test(e.message)) return null; throw e; });
      const u = istoriko && istoriko.entries[istoriko.currentIndex].url;
      if (u && new URL(u).pathname === '/') pige = u;
    }
    assert.match(pige, /#stoixeio=/, 'το 3D με το στοιχείο');
  } finally { await s.kleise(); }
});
