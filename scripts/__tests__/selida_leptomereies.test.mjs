// Η ΑΛΗΘΙΝΗ σελίδα «Λεπτομέρειες» (public/leptomereies.html) σε Chromium, με συνθετικά σχέδια και ψεύτικο Firebase: ομάδες που
// ανοιγοκλείνουν, φίλτρα στη διεύθυνση, σήμανση πάνω στο φύλλο, προειδοποίηση παλιού μοντέλου, PDF στο μέγεθος του χαρτιού, κινητό.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { KLEISIMO_MS } from '../../public/leptomereies-plirofories.js';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { ftiaxeSyndesmoStoixeiou } from '../../public/v3/syndesmos_stoixeiou.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { gid } from './statika_fantastika.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const HTML = readFileSync(`${PUBLIC}/leptomereies.html`, 'utf8');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const sha = s => createHash('sha256').update(s).digest('hex');
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="Arial" font-size="5"><rect width="420" height="297" fill="white"/>
<rect x="20" y="10" width="390" height="277" fill="none" stroke="black" stroke-width=".7"/><g stroke="black" stroke-width=".5" fill="none"><path d="M120 60v150h25V60zM145 60v150h10V60zM155 60v150h60V60zM215 60v150h8V60z"/></g>
<g><text x="240" y="90">1. Επίχρισμα δοκιμής 25 mm</text><text x="240" y="105">2. Μόνωση δοκιμής 100 mm</text><text x="240" y="120">3. Τοίχος δοκιμής 250 mm</text></g></svg>`;
// Τα όρια της εκτύπωσης σε ms, από τον ίδιο τον κώδικα: σε γεμάτο μηχάνημα μια κανονική απάντηση κάνει και μισό δευτερόλεπτο
const ORIA = [...readFileSync(`${PUBLIC}/sxedia-fortotis.js`, 'utf8').matchAll(/\bORIO_(?:SYNDESIS|EURETIRIOU)_MS = ([\d_]+)/g)].map(m => Number(m[1].replaceAll('_', '')));
assert.equal(ORIA.length, 2, 'τα όρια της εκτύπωσης άλλαξαν όνομα');
const IFC = { Α: 'a'.repeat(64), Β: 'b'.repeat(64) };
const lept = (id, onoma, synergeia, katigoria, ktirio, alla = {}, k = {}) => ({ id, eidos: 'kataskevi', kodikos: `DOK-${id.toUpperCase()}`, onoma, klimaka: '1:5', katastasi: 'proxeiro', anatheorisi: 'P01',
  imerominia: '2026-01-31', pigi: 'συνθετικό μοντέλο', arxeio: `${id}.svg`, sha256: sha(SVG), bytes: Buffer.byteLength(SVG),
  kataskevi: { synergeia, katigoria, ktiria: [ktirio], orofoi: ['1', '2'], thesi: 'θέση δοκιμής', montela: [{ ktirio, arxeio: `dokimi-${ktirio}.ifc`, sha256: IFC[ktirio] }], apotypoma: sha(SVG), ...k }, ...alla });
/** Η έγκριση αυτού ακριβώς του σχεδίου: ό,τι λέει για αυτό το ευρετήριο. */
const egkrisiGia = ({ kodikos, anatheorisi, klimaka, kataskevi: { ktiria, orofoi, thesi, montela, apotypoma } }) => ({ onoma: 'Δοκιμή Μηχανικός', imerominia: '2026-02-01', montela, apotypoma, kodikos, anatheorisi, ktiria, orofoi, thesi, klimaka });
const leipei = (id, onoma, synergeia, katigoria, ktirio) => ({ id, eidos: 'kataskevi', kodikos: `DOK-${id.toUpperCase()}`, onoma, katastasi: 'leipei', kataskevi: { synergeia, katigoria, ktiria: [ktirio], orofoi: [] } });

test('σελίδα λεπτομερειών: ομάδες, φίλτρα, σήμανση, παλιό μοντέλο, PDF, κινητό', EPILOGES, async () => {
  const sxedia = [
    lept('t1', 'Τοίχος με θερμοπρόσοψη', ['ktistes', 'sovades'], 'toixoi', 'Α'),
    lept('k1', 'Στήριξη κάγκελου', ['sideras'], 'skales', 'Β', { katastasi: 'etoimo', anatheorisi: 'C01' }),
    lept('m1', 'Παλιό μοντέλο', ['monoseis'], 'stegi', 'Α', {}, { montela: [{ ktirio: 'Α', arxeio: 'palio.ifc', sha256: '0'.repeat(64) }] }),
    leipei('p1', 'Αρμός πλακιδίων', ['plakas'], 'dapeda', 'Α'),
    { ...lept('ad', 'Κάτοψη άδειας', ['ktistes'], 'toixoi', 'Α'), eidos: 'katopsi', kataskevi: null },
  ];
  sxedia[1].kataskevi.egkrisi = egkrisiGia(sxedia[1]);
  const vasi = pseytikiVasi(), D = `sxedia/${PROEPILOGI}`;
  const anevase = () => { const json = JSON.stringify({ v: 1, sxedia }); vasi[`${D}/index`] = { sha: sha(json), json }; };
  const montelo = ifc => { vasi[`montela/${PROEPILOGI}/index`] = JSON.stringify({ orofoi: [], pigi: { ktiria: Object.entries(ifc).map(([ktirio, sha256]) => ({ ktirio, arxeio: `dokimi-${ktirio}.ifc`, sha256 })) } }); };
  anevase();
  for (const id of ['t1', 'k1', 'm1']) vasi[`${D}/${id}`] = { sha: sha(SVG), svg: SVG };
  montelo(IFC);
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  const eikona = async onoma => { if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}${onoma}.png`, await s.eikona()); };
  /** Πλήκτρο με τη δική του ενέργεια στον browser (το s.pliktro γράφει χαρακτήρα). */
  const patima = async (key, windowsVirtualKeyCode, text) => {
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode, ...(type === 'keyDown' && text ? { text } : {}) });
  };
  const tab = () => patima('Tab', 9), enter = () => patima('Enter', 13, '\r');
  try {
    const origin = await s.trexe('return location.origin;');
    await s.cdp('Page.navigate', { url: `${origin}/leptomereies.html?ergo=${PROEPILOGI}&orofos=5` });
    await s.perimene(`location.pathname === '/leptomereies.html' && document.getElementById('eisodos')?.hidden && document.querySelector('#lista .k-sima--sfalma')?.textContent === 'Το μοντέλο άλλαξε'`, 'λίστα με έλεγχο μοντέλου');
    const omades = () => s.trexe(`return [...document.querySelectorAll('.sx-omada')].map(o => [o.querySelector('h2').textContent, [...o.querySelectorAll('.sx-kodikos')].map(k => k.textContent)]);`);
    assert.deepEqual(await omades(), [['Στέγη, δώμα, στεγάνωση · 1', ['DOK-M1']], ['Τοιχοποιία και θερμοπρόσοψη · 1', ['DOK-T1']], ['Δάπεδα, πλακάκια, μάρμαρα · 1, λείπει 1', ['DOK-P1']], ['Σκάλες και κάγκελα · 1', ['DOK-K1']]]);
    assert.equal(await s.trexe(`return document.querySelector('.k-kartela[aria-current=page]').dataset.selida;`), 'leptomereies');

    // φίλτρο: στη διεύθυνση, ώστε να στέλνεται ο σύνδεσμος· ο όροφος άλλης σελίδας δεν κρύβει τίποτα
    await s.trexe(`document.querySelector('.lp-filtra').open = true; [...document.querySelectorAll('.k-chip')].find(b => b.textContent.startsWith('Κτίστες')).click();`);
    assert.deepEqual((await omades()).map(o => o[0]), ['Τοιχοποιία και θερμοπρόσοψη · 1']);
    assert.equal(await s.trexe(`return new URLSearchParams(location.search).get('f_synergeio');`), 'ktistes');
    await eikona('filtra');

    // αναζήτηση που βρίσκει κάτι που λείπει: φαίνεται αμέσως, χωρίς άλλο πάτημα
    await s.trexe(`const p = document.querySelector('#lista input'); p.value = 'αρμός πλακιδίων'; p.dispatchEvent(new Event('input')); `);
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('.sx-titlos')].map(e => [e.textContent, e.getClientRects().length > 0]);`), [], 'με φίλτρο «Κτίστες» δεν υπάρχει');
    await s.trexe(`[...document.querySelectorAll('#lista button')].find(b => b.textContent === 'Καθαρισμός φίλτρων').click();
      const p = document.querySelector('#lista input'); p.value = 'αρμός πλακιδίων'; p.dispatchEvent(new Event('input'));`);
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('.sx-titlos')].map(e => [e.textContent, e.checkVisibility()]);`), [['DOK-P1Αρμός πλακιδίων', true]]);
    await eikona('anazitisi_leipei');
    await s.trexe(`const p = document.querySelector('#lista input'); p.value = ''; p.dispatchEvent(new Event('input'));`);
    assert.equal(await s.trexe(`return getComputedStyle(document.querySelector('.lp-leipoun summary'), '::before').content;`), '"+"', 'φαίνεται ότι ανοίγει');

    // «Ομάδες ανά»: στη διεύθυνση, σχέδιο για δύο συνεργεία και στα δύο
    const ana = v => s.trexe(`const e = document.querySelector('.lp-ana select'); e.value = '${v}'; e.dispatchEvent(new Event('change')); return new URLSearchParams(location.search).get('f_omades');`);
    assert.equal(await ana('synergeio'), 'synergeio');
    assert.deepEqual((await omades()).map(o => o[0]), ['Κτίστες · 1', 'Σοβατζήδες και θερμοπρόσοψη · 1', 'Μονώσεις · 1', 'Σιδεράς και κάγκελα · 1', 'Πλακάς · 1, λείπει 1']);
    assert.equal(await ana('katigoria'), null);

    // μόνο με πληκτρολόγιο: Tab ως τον τίτλο της πρώτης ομάδας, Enter την κλείνει, Tab ως τον σύνδεσμο της επόμενης, Enter ανοίγει το σχέδιο
    await s.trexe(`document.querySelector('.lp-filtra').open = false; document.querySelector('.lp-ana select').focus();`);
    await tab();
    const omada = () => s.trexe(`const e = document.activeElement; return [e.textContent, e.getAttribute('aria-expanded'), getComputedStyle(e).outlineStyle, document.querySelector('#lista a[href*="sxedio=m1"]').checkVisibility()];`);
    assert.deepEqual(await omada(), ['Στέγη, δώμα, στεγάνωση · 1', 'true', 'solid', true]);
    await enter();
    assert.deepEqual(await omada(), ['Στέγη, δώμα, στεγάνωση · 1', 'false', 'solid', false]);
    await tab(); await tab();
    assert.deepEqual(await s.trexe(`const e = document.activeElement; return [e.tagName, new URL(e.href).searchParams.get('sxedio'), getComputedStyle(e).outlineStyle];`), ['A', 't1', 'solid']);
    await enter();
    await s.perimene(`!document.getElementById('fyllo').hidden`, 'Enter: το φύλλο φαίνεται');
    await s.trexe(`document.querySelector('.lp-leipoun summary').focus();`);
    await enter();
    assert.equal(await s.trexe(`return document.querySelector('.lp-leipoun').open;`), true);

    // το φύλλο με τη σήμανσή του: το κείμενο είναι μέσα στην εικόνα (blob), άρα και στην εκτύπωση
    await s.klik('#lista a[href*="sxedio=t1"]');
    await s.perimene(`!document.getElementById('fyllo').hidden`, 'το φύλλο φαίνεται');
    const keimeno = () => s.trexe(`return (await fetch(document.getElementById('fyllo').src)).text();`);
    const simansi = () => s.trexe(`const d = new DOMParser().parseFromString(await (await fetch(document.getElementById('fyllo').src)).text(), 'image/svg+xml');
      return d.querySelector('parsererror') ? 'χαλασμένο' : d.documentElement.lastElementChild.textContent;`);   // παιδί της ρίζας, όπως το διαβάζει ο browser
    assert.match(await simansi(), /ΠΡΟΧΕΙΡΟ, όχι για κατασκευή.*DOK-T1 · P01.*έλεγχος \d\d\/\d\d\/\d{4} \d\d:\d\d$/);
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

    // DWG: μόνο αυτό που βγήκε από αυτό το φύλλο· αλλιώς μήνυμα, χωρίς αρχείο
    const DWG = 'AC1032 δοκιμή', dwg = async (stoixeia, arxeio) => {
      vasi[`sxedia_dwg/${PROEPILOGI}/stoixeia/t1`] = stoixeia;
      vasi[`sxedia_dwg/${PROEPILOGI}/arxeia/t1`] = arxeio;
      return s.trexe(`const palio = HTMLAnchorElement.prototype.click, k = document.getElementById('lipsi-dwg'); let arxeio = null;
        HTMLAnchorElement.prototype.click = function () { arxeio = fetch(this.href).then(r => r.text()).then(t => [this.download, t]); };
        k.click(); while (k.disabled) await new Promise(r => setTimeout(r, 20));
        HTMLAnchorElement.prototype.click = palio; return [k.hidden, await arxeio, document.getElementById('eidopoiisi').textContent];`);
    };
    const stoixeiaDwg = { svg_sha: sha(SVG), anatheorisi: 'P01', sha: sha(DWG), bytes: Buffer.byteLength(DWG) }, arxeioDwg = { sha: sha(DWG), dwg: Buffer.from(DWG).toString('base64') };
    assert.deepEqual(await dwg(undefined, undefined), [false, null, 'Δεν ολοκληρώθηκε: δεν υπάρχει ακόμη αρχείο DWG για αυτό το φύλλο']);
    assert.deepEqual(await dwg({ ...stoixeiaDwg, svg_sha: 'f'.repeat(64), anatheorisi: 'P00' }, arxeioDwg),
      [false, null, 'Δεν ολοκληρώθηκε: το αρχείο DWG είναι της αναθεώρησης P00 και το φύλλο P01. Δεν δίνεται ώσπου να βγει το νέο']);
    assert.ok(s.konsola.length === 2 && s.konsola.every(k => /αρχείο DWG/.test(k)), JSON.stringify(s.konsola));
    s.konsola.length = 0;
    assert.deepEqual(await dwg(stoixeiaDwg, arxeioDwg), [false, ['DOK-T1_P01_ΠΡΟΧΕΙΡΟ.dwg', DWG], '']);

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
    assert.equal(await s.trexe(`return document.querySelector('#lista a[aria-current]').checkVisibility();`), true, 'η κλειστή ομάδα του άνοιξε μόνη της');
    await s.trexe(`localStorage.removeItem('leptomereies.kleistes');`);
    assert.equal(await s.trexe(`return [...document.querySelectorAll('#titlos .k-sima')].map(k => k.textContent).join('|');`), 'ΠΡΟΧΕΙΡΟ, όχι για κατασκευή|Το μοντέλο άλλαξε');
    await eikona('palio_montelo');

    // η σελίδα μένει ανοιχτή ενώ στη βάση αλλάζουν πράγματα: κανένα χαρτί και κανένα PDF από παλιά κατάσταση
    await s.trexe(`window.typomena = []; window.print = () => { window.typomena.push(document.getElementById('fyllo').src); };`);
    const typose = () => s.trexe(`document.getElementById('ektyposi').click(); while (document.getElementById('ektyposi').disabled) await new Promise(r => setTimeout(r, 20));
      return [window.typomena.length, document.getElementById('eidopoiisi').textContent];`);
    // τι θα έβγαινε στο χαρτί αυτή τη στιγμή: [φαίνεται το φύλλο, μήνυμα]
    const xarti = async () => {
      await s.cdp('Emulation.setEmulatedMedia', { media: 'print' });
      const x = await s.trexe(`return [document.getElementById('fyllo').getBoundingClientRect().height > 0, getComputedStyle(document.getElementById('skini'), '::after').content];`);
      await s.cdp('Emulation.setEmulatedMedia', { media: '' });
      return x;
    };
    const mono = async () => { const [fyllo, minima] = await xarti(); return !fyllo && /Πάτησε «Εκτύπωση» μέσα στη σελίδα/.test(minima); };
    await anoixe('k1');
    assert.ok(await mono(), 'εγκεκριμένο, από το μενού του browser: μόνο μήνυμα');
    await anoixe('t1');
    assert.ok(await mono(), 'πρόχειρο, από το μενού του browser: μόνο μήνυμα');
    assert.deepEqual(await typose(), [1, ''], 'τίποτα δεν άλλαξε: τυπώνεται');
    assert.deepEqual(await xarti(), [true, 'none'], 'από το κουμπί: το φύλλο');
    await anoixe('k1');
    assert.ok(await mono(), 'άλλο φύλλο: ο έλεγχος του προηγούμενου δεν ισχύει');
    await anoixe('t1');
    montelo({ ...IFC, Α: 'c'.repeat(64) });
    const [n, minima] = await typose();
    assert.equal(n, 1, 'το μοντέλο άλλαξε στο μεταξύ: πρώτα το βλέπει ο χρήστης');
    assert.match(minima, /άλλαξε από τότε που το άνοιξες/);
    assert.match(await simansi(), /ΤΟ ΜΟΝΤΕΛΟ ΑΛΛΑΞΕ/);
    await eikona('allaxe_anoixto');
    assert.deepEqual(await typose(), [2, ''], 'δεύτερο πάτημα: τυπώνεται με την προειδοποίηση πάνω του');
    montelo(IFC);
    await anoixe('k1');
    sxedia[1].katastasi = 'proxeiro'; sxedia[1].kataskevi.egkrisi = null;   // ο ιδιοκτήτης πήρε πίσω την έγκριση
    anevase();
    await s.trexe(`document.dispatchEvent(new Event('visibilitychange'));`);
    await s.perimene(`/ΠΡΟΣ ΕΓΚΡΙΣΗ/.test(document.getElementById('titlos').textContent) && !document.getElementById('fyllo').hidden`, 'η σελίδα γύρισε στο προσκήνιο: νέα κατάσταση');
    assert.match(await simansi(), /ΠΡΟΣ ΕΓΚΡΙΣΗ, όχι για κατασκευή/);
    assert.match(await s.trexe(`return document.querySelector('.sx-metrisi').textContent;`), /^0 από 4 .*1 προς έγκριση/);
    await eikona('pros_egkrisi');
    assert.deepEqual(s.konsola, []);

    // Εγκεκριμένο φύλλο ανοιχτό, ανάκληση, και το κινητό ξυπνά με κακό σήμα. Τα δευτερόλεπτα τρέχουν εδώ 20 φορές πιο γρήγορα.
    const egkrisi = egkrisiGia(sxedia[1]);
    const egkrine = nai => { Object.assign(sxedia[1], { katastasi: nai ? 'etoimo' : 'proxeiro' }).kataskevi.egkrisi = nai ? egkrisi : null; anevase(); };
    const xypna = () => s.trexe(`document.dispatchEvent(new Event('visibilitychange'));`);
    const sima = () => s.trexe(`const e = document.getElementById('anepivevaioto'), a = e.getBoundingClientRect(), b = document.getElementById('skini').getBoundingClientRect();
      return e.checkVisibility() && a.height > 20 && a.width > b.width * 0.9 && a.top >= b.top && a.bottom <= b.bottom ? e.textContent : null;`);
    const katastasi = () => s.trexe(`return document.querySelector('#titlos .k-sima').textContent;`);
    const SIMA = 'Η κατάσταση δεν ελέγχθηκε, μη χτίσεις από αυτό το φύλλο';
    const elegmeno = perigrafi => s.perimene(`document.getElementById('anepivevaioto').hidden && !document.getElementById('fyllo').hidden`, perigrafi);
    /** Από εδώ και πέρα κάθε κλήση στη βάση: apantisi(αύξων αριθμός, η αληθινή κλήση). */
    const diktyo = apantisi => s.trexe(`window.fetchAlithino ??= window.fetch; window.setTimeoutAlithino ??= window.setTimeout; window.kliseis = 0; window.oria = [];
      window.setTimeout = (f, ms, ...a) => { if (ms >= 1000) window.oria.push(ms); return window.setTimeoutAlithino(f, ms >= 1000 ? ms / 20 : ms, ...a); };
      window.fetch = (u, ...a) => (String(u).startsWith('/__vasi/') ? (${apantisi})(++window.kliseis, () => window.fetchAlithino(u, ...a)) : window.fetchAlithino(u, ...a));`);
    const kanoniko = () => s.trexe(`window.fetch = window.fetchAlithino; window.setTimeout = window.setTimeoutAlithino;`);
    const POTE = '() => new Promise(() => {})', EKTOS = `() => Promise.reject(new Error('εκτός σύνδεσης'))`;
    const egkekrimeno = async () => {
      egkrine(true);
      await xypna();
      await s.perimene(`/ΕΓΚΡΙΘΗΚΕ/.test(document.getElementById('titlos').textContent) && document.getElementById('anepivevaioto').hidden && !document.getElementById('fyllo').hidden`, 'εγκεκριμένο και ελεγμένο');
    };
    await egkekrimeno();
    assert.equal(await sima(), null);
    egkrine(false);
    await diktyo('(n, y) => new Promise(ok => setTimeout(ok, 12_000)).then(y)');   // απαντά σε 12″, μετά το όριο της εκτύπωσης
    await xypna();
    assert.equal(await sima(), SIMA, 'ώσπου να απαντήσει η βάση το γράφει πάνω στο φύλλο');
    assert.match(await katastasi(), /ΕΓΚΡΙΘΗΚΕ/);
    await eikona('anepivevaioto');
    await elegmeno('απάντηση σε 12″');
    assert.match(await katastasi(), /ΠΡΟΣ ΕΓΚΡΙΣΗ/, 'το φύλλο διορθώθηκε μόνο του');
    assert.match(await simansi(), /ΠΡΟΣ ΕΓΚΡΙΣΗ, όχι για κατασκευή/);
    assert.match(await s.trexe(`return document.getElementById('eidopoiisi').textContent;`), /άλλαξε από τότε/);

    // η σύνδεση κόβεται, και επιστρέφει: με το σήμα του browser, και χωρίς αυτό (νέα δοκιμή κάθε τόσο, ακόμη κι αν η πρώτη κλήση χάθηκε)
    for (const [onoma, apantisi, epistrofi] of [
      ['εκτός σύνδεσης και σήμα επιστροφής', EKTOS, () => s.trexe(`window.dispatchEvent(new Event('online'));`)],
      ['εκτός σύνδεσης χωρίς σήμα επιστροφής', EKTOS, () => {}],
      ['κλήσεις που δεν απαντήθηκαν ποτέ', POTE, () => {}],
    ]) {
      await kanoniko();
      await egkekrimeno();
      egkrine(false);
      await diktyo(apantisi);
      await xypna();
      await s.trexe(`await new Promise(r => setTimeout(r, 10_000));`);
      assert.deepEqual([await sima(), /ΕΓΚΡΙΘΗΚΕ/.test(await katastasi())], [SIMA, true], onoma);
      await s.trexe(`window.fetch = window.fetchAlithino;`);
      await epistrofi();
      await elegmeno(onoma);
      assert.match(await katastasi(), /ΠΡΟΣ ΕΓΚΡΙΣΗ/, onoma);
    }
    await kanoniko();
    assert.ok(s.konsola.length && s.konsola.every(k => /εκτός σύνδεσης/.test(k)), JSON.stringify(s.konsola));
    s.konsola.length = 0;

    // η εκτύπωση δεν περιμένει ήσυχους ελέγχους που κόλλησαν (τα δευτερόλεπτα εδώ είναι αληθινά)
    await s.trexe(`window.kliseis = 0; window.fetch = (u, ...a) => (String(u).startsWith('/__vasi/') && ++window.kliseis <= 3 ? new Promise(() => {}) : window.fetchAlithino(u, ...a));`);
    for (let i = 0; i < 3; i++) await xypna();
    const t0 = Date.now();
    assert.deepEqual(await typose(), [3, ''], 'με τρεις ελέγχους σε αναμονή');
    assert.ok(Date.now() - t0 < 5_000, `η εκτύπωση άργησε ${Date.now() - t0} ms`);
    assert.equal(await sima(), null, 'ο έλεγχος της εκτύπωσης επιβεβαίωσε το φύλλο');

    await diktyo(EKTOS);
    const ektos = await typose();
    assert.equal(ektos[0], 3, 'χωρίς σύνδεση δεν βγαίνει χαρτί για συνεργείο');
    assert.match(ektos[1], /Δεν έγινε έλεγχος/);
    assert.equal(await sima(), SIMA);
    await kanoniko();
    await xypna();
    await elegmeno('με σύνδεση ξανά');
    assert.equal(await s.trexe(`return document.getElementById('eidopoiisi').textContent;`), '', 'το μήνυμα δεν μένει αφού ελέγχθηκε');
    s.konsola.length = 0;
    // χωρίς σήμα η βάση δεν απαντά ποτέ: μετά από λίγα δευτερόλεπτα μήνυμα, όχι χαρτί
    await diktyo(POTE);
    const siopi = await typose();
    assert.equal(siopi[0], 3, 'η βάση δεν απαντά: δεν βγαίνει χαρτί για συνεργείο');
    assert.match(siopi[1], /Δεν έγινε έλεγχος.*δεν βγήκε/);
    assert.ok(await mono(), 'ούτε από το μενού του browser');
    const oria = await s.trexe(`return window.oria;`);
    await kanoniko();
    assert.ok(oria[0] <= 10_000 && oria.slice(1).every(ms => ms > 10_000), `η εκτύπωση περίμενε ένα όριο, λίγα δευτερόλεπτα: ${oria}`);
    assert.equal(s.konsola.length, 1);
    s.konsola.length = 0;
    assert.deepEqual(await typose(), [4, ''], 'με σύνδεση ξανά');

    // κινητό 390 px, με αφή: ή η λίστα ή το σχέδιο, χωρίς οριζόντια κύλιση, στόχοι ≥ 44 px, φωτεινό και σκοτεινό
    await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    const mikroi = r => s.trexe(`return [document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('${r}')].filter(b => b.getClientRects().length).map(b => [b.textContent, b.getBoundingClientRect()]).filter(([, r]) => r.height < 44 || r.width < 44).map(([t]) => t)];`);
    assert.deepEqual(await mikroi('#piso, #ergaleia .k-btn'), [true, []]);
    await eikona('kinito_sxedio');
    await s.klik('#piso');
    // επιστροφή εκεί που ήταν η λίστα, με την εστίαση στο ίδιο σχέδιο
    const y0 = await s.trexe(`document.querySelector('#lista a[href*="sxedio=k1"]').scrollIntoView({ block: 'center' }); return scrollY;`);
    assert.ok(y0 > 100, `η λίστα κυλά (${y0})`);
    await s.klik('#lista a[href*="sxedio=k1"]');
    await s.perimene(`!document.getElementById('fyllo').hidden`, 'το σχέδιο από τη μέση της λίστας');
    const y1 = await s.trexe(`document.getElementById('piso').click(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return [scrollY, new URL(document.activeElement.href).searchParams.get('sxedio')];`);
    assert.ok(Math.abs(y1[0] - y0) <= 2 && y1[1] === 'k1', JSON.stringify([y0, y1]));
    assert.deepEqual(await mikroi('#lista a, #lista button, #lista summary, #lista input, #lista select'), [true, []], 'με ανοιχτά φίλτρα');
    await eikona('kinito_filtra');
    await s.trexe(`[...document.querySelectorAll('#lista button')].find(b => b.textContent === 'Καθαρισμός φίλτρων').click(); document.querySelector('.lp-filtra').open = false;`);
    assert.equal((await omades()).length, 4);
    // κάθε κείμενο της λίστας διαβάζεται και στα δύο θέματα: αντίθεση ≥ 4,5 με το φόντο που έχει πραγματικά από πίσω του
    const fonta = [];
    for (const value of ['light', 'dark']) {
      await s.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] });
      const { fonto, metrimena, kaka } = await s.trexe(`await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        await Promise.allSettled(document.getAnimations().map(a => a.finished));   // τα κουμπιά αλλάζουν χρώμα με μετάβαση
        const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const rgba = c => { x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; };
        const fot = c => { const [r, g, b] = c.slice(0, 3).map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const piso = e => { for (let p = e; p; p = p.parentElement) { const c = rgba(getComputedStyle(p).backgroundColor); if (c[3] === 255) return c; } return [255, 255, 255, 255]; };
        const me = [...document.querySelectorAll('#lista *')].filter(e => e.checkVisibility() && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()));
        const l = me.map(e => { const [a, b] = [fot(rgba(getComputedStyle(e).color)), fot(piso(e))].sort((p, q) => q - p); return [e.textContent.slice(0, 40), (a + 0.05) / (b + 0.05)]; });
        return { fonto: piso(document.querySelector('#lista')).join(), metrimena: l.length, kaka: l.filter(([, r]) => r < 4.5) };`);
      assert.ok(metrimena > 30, `μετρήθηκαν ${metrimena} κείμενα`);
      assert.deepEqual(kaka, [], value);
      fonta.push(fonto);
      await eikona(`kinito_lista_${value}`);
    }
    assert.notEqual(fonta[0], fonta[1], 'το θέμα άλλαξε στ’ αλήθεια');
    assert.deepEqual(s.konsola, []);
  } finally { await s.kleise(); }
});

/**
 * Η σελίδα με δύο φύλλα συνεργείου και ένα μόνο της άδειας, και το 3D να κάνει όσα δευτερόλεπτα πει το τεστ. trexe: το τεστ, με τα
 * εργαλεία του. mikro: η βάση έχει και το μικρό κλειδί με τα IFC του 3D· αλλιώς η σελίδα διαβάζει ολόκληρο το ευρετήριό του.
 */
async function meArgo3D(trexe, { mikro = false } = {}) {
  const D = `sxedia/${PROEPILOGI}`, MONTELO = `montela/${PROEPILOGI}/index`, vasi = pseytikiVasi();
  /** Το ευρετήριο με το k1 εγκεκριμένο ή όχι. allo: τι λέει αλλιώς η έγκριση· kai: κι άλλα σχέδια· k: τι λέει αλλιώς το ευρετήριο. */
  const egkrine = (nai, allo = {}, kai = [], k = {}) => {
    const k1 = lept('k1', 'Στήριξη δοκιμής', ['sideras'], 'skales', 'Β', { katastasi: nai ? 'etoimo' : 'proxeiro', anatheorisi: 'C01' }, k);
    if (nai) k1.kataskevi.egkrisi = { ...egkrisiGia(k1), ...allo };
    const json = JSON.stringify({ v: 1, sxedia: [lept('t1', 'Τοίχος δοκιμής', ['ktistes'], 'toixoi', 'Α'), k1,
      { ...lept('a1', 'Κάτοψη άδειας', ['ktistes'], 'toixoi', 'Α', { katastasi: 'etoimo' }), eidos: 'katopsi', kataskevi: null }, ...kai] });
    vasi[`${D}/index`] = { sha: sha(json), json };
  };
  const montelo = ifc => {
    const pigi = { ktiria: Object.entries(ifc).map(([ktirio, sha256]) => ({ ktirio, arxeio: `dokimi-${ktirio}.ifc`, sha256 })) };
    vasi[MONTELO] = JSON.stringify({ orofoi: [], pigi });
    if (mikro) vasi[`montela/${PROEPILOGI}/pigi`] = JSON.stringify(pigi);
  };
  egkrine(true);
  montelo(IFC);
  for (const id of ['t1', 'k1', 'a1']) vasi[`${D}/${id}`] = { sha: sha(SVG), svg: SVG };
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  try {
    // Το όριο της σύνδεσης μένει ολόκληρο όσο το τεστ δεν κρατά το αποτύπωμα: αλλιώς σε αργό υπολογιστή λήγει χωρίς να λείπει απάντηση.
    // Τα δευτερόλεπτα τρέχουν 20 φορές πιο γρήγορα, τα όρια της εκτύπωσης μόνο 5, και τα λεπτά όσο πει το ?lepta=. argei: πόσο κάνει το 3D (−1 = σφάλμα)· kratei: όταν
    // αργεί πάνω από 20″, δεν έρχεται πριν το αφήσει το τεστ (afise), ώστε να μη μετρά η ταχύτητα του υπολογιστή. Φέρνει ό,τι είχε η βάση
    // όταν ζητήθηκε. lipseis: πόσες φορές ζητήθηκε κάθε ευρετήριο (d3 του 3D, sxedia ολόκληρο, sha μόνο το αποτύπωμα), και πόσες έφτασε
    // του 3D· ora: μετακίνηση του ρολογιού· typomena: πόσα χαρτιά βγήκαν· lorides: πόσες φορές φάνηκε η λωρίδα «δεν ελέγχθηκε»
    await s.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `{
      const { fetch, setTimeout } = window, tora = Date.now.bind(Date);
      const q = new URLSearchParams(location.search), argei = Number(q.get('argei')), lepta = Number(q.get('lepta')) || 20;
      const MIDEN = { d3: 0, eftasan: 0, sxedia: 0, sha: 0 };
      Object.assign(window, { argei, kratei: argei > 20, krateiSxedia: false, krateiSha: false, kratoymena: [], lipseis: { ...MIDEN }, midenise: () => { window.lipseis = { ...MIDEN }; }, ora: 0, typomena: 0, lorides: 0,
        print: () => { window.typomena++; } });
      Date.now = () => tora() + window.ora;
      window.setTimeout = (f, ms, ...a) => setTimeout(f, ms >= 120_000 ? ms / lepta : ms >= 1000 ? ms / (ms === ${ORIA[0]} && !window.krateiSha ? 1 : ${JSON.stringify(ORIA)}.includes(ms) ? 5 : 20) : ms, ...a);
      const kratise = () => new Promise(ok => window.kratoymena.push(ok));
      window.fetch = async (u, ...a) => {
        const [, eidos] = /^\\/__vasi\\/(sxedia\\/[^/]+\\/index(?:\\/sha)?|montela\\/[^/]+\\/${mikro ? 'pigi' : 'index'})$/.exec(u) ?? [];
        if (!eidos) return fetch(u, ...a);
        if (eidos.startsWith('sxedia')) {
          const olo = eidos.endsWith('/index');
          window.lipseis[olo ? 'sxedia' : 'sha']++;
          const kratei = olo ? window.krateiSxedia : window.krateiSha, r = await fetch(u, ...a);
          if (kratei) await kratise();
          return r;
        }
        window.lipseis.d3++;
        const { argei, kratei } = window;
        if (argei < 0) throw new Error('το 3D δεν διαβάζεται');
        const afethike = kratei ? kratise() : null, r = await fetch(u, ...a);
        await new Promise(ok => { if (argei < Infinity) setTimeout(ok, kratei ? 0 : argei * 50); });
        await afethike;
        window.lipseis.eftasan++;
        return r;
      };
      document.addEventListener('DOMContentLoaded', () => { const l = document.getElementById('anepivevaioto'); if (l) new MutationObserver(() => { if (!l.hidden) window.lorides++; }).observe(l, { attributes: true, attributeFilter: ['hidden'] }); });
    }` });
    const origin = await s.trexe('return location.origin;');
    const anoixe = (argei, { selida = 'leptomereies', sxedio = 'k1', lepta = 20 } = {}) => s.cdp('Page.navigate', { url: `${origin}/${selida}.html?ergo=${PROEPILOGI}&sxedio=${sxedio}&argei=${argei}&lepta=${lepta}` });
    /** Η σελίδα γυρίζει στο προσκήνιο ώρα μετά, και το ευρετήριο του 3D κάνει τώρα τόσα δευτερόλεπτα. */
    const xypna = argei => s.trexe(`window.argei = ${argei}; window.kratei = ${argei > 20}; window.midenise(); window.ora += 10 * 60_000; document.dispatchEvent(new Event('visibilitychange'));`);
    /** Αφήνει να έρθουν οι n παλιότερες από τις λήψεις που κρατά, ή όλες· από εδώ και πέρα δεν κρατά άλλη. */
    const AFISE = 'window.argei = 0; window.kratei = window.krateiSxedia = window.krateiSha = false; for (const ok of window.kratoymena.splice(0, N)) ok();';
    const afise = (n = Infinity) => s.trexe(AFISE.replace('N', n));
    const deytera = n => s.trexe(`await new Promise(r => setTimeout(r, ${n * 1000}));`);
    const lipseis = () => s.trexe('return window.lipseis;');
    const lorida = () => s.trexe(`return !document.getElementById('anepivevaioto').hidden;`);
    const simata = () => s.trexe(`return [...document.querySelectorAll('#titlos .k-sima')].map(k => k.textContent).join('|');`);
    const fainetai = (kodikos, keimeno, ms) => s.perimene(`document.getElementById('fyllo')?.hidden === false && document.getElementById('fyllo').alt.startsWith('${kodikos}') && document.getElementById('titlos').textContent.includes('${keimeno}')`, `${kodikos}: ${keimeno}`, ms);
    const elegmeno = perigrafi => s.perimene(`document.getElementById('anepivevaioto').hidden && !document.getElementById('fyllo').hidden`, perigrafi, 15_000);
    /** Πατά «Εκτύπωση»· meAfisma: και την ίδια στιγμή αφήνει να έρθει ό,τι κρατά. → [πόσα χαρτιά βγήκαν ως τώρα, το μήνυμα] */
    const typose = ({ meAfisma = false } = {}) => s.trexe(`document.getElementById('ektyposi').click(); ${meAfisma ? AFISE.replace('N', Infinity) : ''}
      while (document.getElementById('ektyposi').disabled) await new Promise(r => setTimeout(r, 20));
      return [window.typomena, document.getElementById('eidopoiisi').textContent];`);
    const minima = () => s.trexe(`return document.getElementById('eidopoiisi').textContent;`);
    const fyllo = () => s.trexe(`return (await fetch(document.getElementById('fyllo').src)).text();`);
    await trexe({ s, vasi, MONTELO, egkrine, montelo, anoixe, xypna, afise, deytera, lipseis, lorida, simata, fainetai, elegmeno, typose, minima, fyllo });
  } finally { await s.kleise(); }
}

test('αργό 3D στο πρώτο άνοιγμα, αλλαγμένο μοντέλο: δεν βγαίνει χαρτί, και το φύλλο το μαθαίνει μόλις έρθει', EPILOGES, () => meArgo3D(async ({ s, montelo, anoixe, afise, deytera, lipseis, lorida, fainetai, elegmeno, typose }) => {
  montelo({ ...IFC, Β: 'c'.repeat(64) });
  for (const argei of [30, 90]) {
    await anoixe(argei);
    await fainetai('DOK-K1', 'ΕΓΚΡΙΣΗ ΠΟΥ ΔΕΝ ΕΠΙΒΕΒΑΙΩΝΕΤΑΙ');
    assert.deepEqual([await lorida(), (await lipseis()).eftasan], [true, 0], `3D σε ${argei}″: ανοιχτό πριν έρθει`);
    const [n, minima] = await typose({ meAfisma: argei < 40 });   // στα 30″ προλαβαίνει την εκτύπωση, στα 90″ όχι
    await afise();
    assert.equal(n, 0, `3D σε ${argei}″: κανένα χαρτί`);
    assert.match(minima, argei < 40 ? /άλλαξε από τότε/ : /Δεν έγινε έλεγχος/);
    await fainetai('DOK-K1', 'Το μοντέλο άλλαξε');
    await elegmeno(`πρώτο άνοιγμα, 3D σε ${argei}″`);
    // Το φύλλο ξανάνοιξε, με ενεργό κουμπί, ίσως πριν τελειώσει ο έλεγχος της εκτύπωσης: η δική του λήψη ίσως ξεκινά τώρα
    await s.perimene('window.lipseis.d3 >= 2', `3D σε ${argei}″: η εκτύπωση ζητά δικό της 3D`, 15_000);
    await deytera(20);
    assert.deepEqual([(await lipseis()).d3, await s.trexe(`return document.querySelectorAll('#lista .k-sima--sfalma').length;`), await s.trexe('return window.typomena;')], [2, 1, 0], 'μία λήψη στο άνοιγμα, μία για την εκτύπωση, η λίστα το δείχνει, και χαρτί ούτε αργότερα');
  }
}));

test('αργό 3D σε ανοιχτό φύλλο: μία λήψη, και η ανάκληση δεν το περιμένει', EPILOGES, () => meArgo3D(async ({ s, egkrine, anoixe, xypna, afise, deytera, lipseis, lorida, simata, fainetai, elegmeno }) => {
  await anoixe(0);
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  for (const argei of [25, 30, 40]) {
    for (const anaklisi of [false, true]) {
      const onoma = `3D σε ${argei}″, ${anaklisi ? 'με ανάκληση' : 'χωρίς αλλαγή'}`;
      egkrine(true);
      await xypna(0);
      await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
      await elegmeno(onoma);
      egkrine(!anaklisi);
      await xypna(argei);
      assert.equal(await lorida(), true, `${onoma}: ώσπου να απαντήσει το γράφει`);
      if (anaklisi) {
        await fainetai('DOK-K1', 'ΠΡΟΣ ΕΓΚΡΙΣΗ');
        assert.deepEqual([(await lipseis()).eftasan, await lorida()], [0, true], `${onoma}: έφτασε στο φύλλο πριν έρθει το 3D, και μένει ανεπιβεβαίωτο`);
      }
      await afise();
      await elegmeno(onoma);
      await deytera(60);
      const { sha: _, ...olokliros } = await lipseis();
      assert.deepEqual(olokliros, { d3: 1, eftasan: 1, sxedia: anaklisi ? 1 : 0 }, `${onoma}: πόσες φορές κατέβηκε κάθε ευρετήριο`);
      assert.equal(await lorida(), false, onoma);
      assert.match(await simata(), anaklisi ? /^ΠΡΟΣ ΕΓΚΡΙΣΗ[^|]*\|Τρέχον μοντέλο$/ : /^ΕΓΚΡΙΘΗΚΕ[^|]*\|Τρέχον μοντέλο$/, onoma);
    }
  }
  assert.deepEqual(s.konsola, []);
}));

test('3D που δεν διαβάζεται ή δεν απαντά: η ανάκληση φτάνει, τίποτε δεν επιβεβαιώνεται, και άλλο φύλλο ανοίγει', EPILOGES, () => meArgo3D(async ({ s, egkrine, anoixe, xypna, deytera, lorida, fainetai, elegmeno }) => {
  await anoixe(0);
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  await elegmeno('πριν χαθεί το 3D');
  egkrine(false);
  await xypna(-1);
  await fainetai('DOK-K1', 'ΠΡΟΣ ΕΓΚΡΙΣΗ');
  await deytera(20);
  assert.equal(await lorida(), true, 'χωρίς 3D δεν επιβεβαιώνεται');
  // δεν απαντά ποτέ: άλλο φύλλο ανοίγει με ό,τι ξέρουμε, δεν μένει στη «Φόρτωση»
  await xypna(Infinity);
  await s.trexe(`document.querySelector('#lista a[href*="sxedio=t1"]').click();`);
  await fainetai('DOK-T1', 'ΠΡΟΧΕΙΡΟ');
  assert.equal(await lorida(), true);
  assert.ok(s.konsola.length && s.konsola.every(k => /το 3D δεν διαβάζεται|3D δεν διαβάστηκε/.test(k)), JSON.stringify(s.konsola));
}));

test('έργο χωρίς 3D στη βάση: το φύλλο τυπώνεται, και γράφει ότι το μοντέλο δεν επιβεβαιώνεται', EPILOGES, () => meArgo3D(async ({ s, vasi, MONTELO, anoixe, lorida, simata, fainetai, typose, fyllo }) => {
  delete vasi[MONTELO];
  await anoixe(0);
  await fainetai('DOK-K1', 'ΕΓΚΡΙΣΗ ΠΟΥ ΔΕΝ ΕΠΙΒΕΒΑΙΩΝΕΤΑΙ');
  assert.match(await simata(), /Μοντέλο: δεν επιβεβαιώνεται/);
  assert.equal(await lorida(), false);
  assert.deepEqual(await typose(), [1, '']);
  assert.doesNotMatch(await fyllo(), /ΕΓΚΡΙΘΗΚΕ/, 'χαρτί χωρίς γνωστό μοντέλο: ποτέ πράσινο');
  assert.deepEqual(s.konsola, []);
}));

// ---------- η σελίδα ελέγχεται μόνη της, με τη σειρά των λήψεων και όχι με το ρολόι ----------
test('έγκριση που δεν ταιριάζει: πέφτει μόνο εκείνο το φύλλο, και οι δύο σελίδες ανοίγουν', EPILOGES, () => meArgo3D(async ({ s, egkrine, anoixe, fainetai, fyllo }) => {
  egkrine(true, { klimaka: '1:10' });
  await anoixe(0);
  await fainetai('DOK-K1', 'ΠΡΟΣ ΕΓΚΡΙΣΗ');
  assert.match(await fyllo(), /ΠΡΟΣ ΕΓΚΡΙΣΗ, όχι για κατασκευή/);
  await anoixe(0, { sxedio: 't1' });
  await fainetai('DOK-T1', 'ΠΡΟΧΕΙΡΟ');
  await anoixe(0, { selida: 'sxedia', sxedio: 'a1' });
  await fainetai('DOK-A1', 'Κάτοψη άδειας');
  assert.ok(s.konsola.length && s.konsola.every(k => /η έγκριση δόθηκε για άλλη κλίμακα/.test(k)), JSON.stringify(s.konsola));
}));

test('ανοιχτό φύλλο που δεν το αγγίζει κανείς: η ανάκληση και το νέο μοντέλο φτάνουν μόνα τους, χωρίς να αναβοσβήνει η λωρίδα', EPILOGES, () => meArgo3D(async ({ s, egkrine, montelo, anoixe, deytera, lipseis, lorida, simata, fainetai, elegmeno }) => {
  await anoixe(0, { lepta: 300 });   // ο έλεγχος των 5 λεπτών γίνεται εδώ κάθε 1″
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  await elegmeno('πρώτο άνοιγμα');
  await s.trexe('window.midenise(); window.lorides = 0;');
  await deytera(70);
  const { sha, sxedia } = await lipseis();
  assert.ok(sha >= 2 && sxedia === 0, `ελέγχεται κάθε τόσο, με λίγα bytes: ${JSON.stringify(await lipseis())}`);
  assert.equal(await s.trexe('return window.lorides;'), 0, 'όσο η βάση απαντά, η λωρίδα δεν φαίνεται');
  egkrine(false);
  await fainetai('DOK-K1', 'ΠΡΟΣ ΕΓΚΡΙΣΗ');
  assert.match(await s.trexe(`return document.getElementById('eidopoiisi').textContent;`), /άλλαξε από τότε/);
  montelo({ ...IFC, Β: 'c'.repeat(64) });
  await fainetai('DOK-K1', 'Το μοντέλο άλλαξε');
  // κρυμμένη σελίδα δεν ρωτά τη βάση· βάση που σωπαίνει φαίνεται στη λωρίδα χωρίς κανένα πάτημα
  await s.trexe(`Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); await new Promise(r => setTimeout(r, 6_000)); window.midenise();`);
  await deytera(50);
  assert.equal((await lipseis()).sha, 0, 'κρυμμένη');
  await s.trexe(`delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange'));`);
  await elegmeno('μπροστά ξανά');
  await s.trexe('window.krateiSha = true;');
  await s.perimene(`!document.getElementById('anepivevaioto').hidden`, 'η βάση σώπασε', 15_000);
  assert.match(await simata(), /^ΠΡΟΣ ΕΓΚΡΙΣΗ[^|]*\|Το μοντέλο άλλαξε$/);
  assert.equal(await lorida(), true);
  assert.deepEqual(s.konsola, []);
}, { mikro: true }));

test('συσκευή που ξύπνησε με τη σελίδα ήδη μπροστά: με το που ξαναβρίσκει σύνδεση ελέγχει, αν πέρασαν 5 λεπτά', EPILOGES, () => meArgo3D(async ({ s, egkrine, anoixe, deytera, lipseis, fainetai, elegmeno }) => {
  const syndethike = lepta => s.trexe(`window.midenise(); window.ora += ${lepta} * 60_000; window.dispatchEvent(new Event('online'));`);
  await anoixe(0, { lepta: 1 });   // τα λεπτά εδώ είναι αληθινά: ο έλεγχος των 5 λεπτών δεν προλαβαίνει να γίνει μόνος του
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  await elegmeno('πρώτο άνοιγμα');
  await syndethike(1);
  await deytera(20);
  assert.equal((await lipseis()).sha, 0, 'μόλις ελέγχθηκε: δεν ξαναρωτά');
  egkrine(false);
  await syndethike(6);
  await fainetai('DOK-K1', 'ΠΡΟΣ ΕΓΚΡΙΣΗ', 15_000);
  await elegmeno('με σύνδεση ξανά');
}));

test('ευρετήριο που αυτή η σελίδα δεν ξέρει, με ανοιχτό φύλλο: ζητά ανανέωση, δεν βγάζει χαρτί και δεν το ξανακατεβάζει', EPILOGES, () => meArgo3D(async ({ s, egkrine, anoixe, xypna, deytera, lipseis, lorida, fainetai, elegmeno, typose, minima }) => {
  await anoixe(0);
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  await elegmeno('πρώτο άνοιγμα');
  egkrine(true, {}, [lept('n1', 'Νέο είδος', ['ktistes'], 'toixoi', 'Α', { eidos: 'neo' })]);
  await xypna(0);
  await s.perimene(`/Ανανέωσε τη σελίδα/.test(document.getElementById('eidopoiisi').textContent)`, 'μήνυμα', 15_000);
  assert.deepEqual(await typose().then(([n, m]) => [n, /Ανανέωσε τη σελίδα/.test(m), /σύνδεσή σου/.test(m)]), [0, true, false]);
  await deytera(60);
  const { sxedia, sha } = await lipseis();
  assert.ok(sxedia === 1 && sha >= 3, `μία λήψη, και συνεχίζει να ρωτά: ${JSON.stringify(await lipseis())}`);
  assert.equal(await lorida(), true);
  egkrine(false);
  await fainetai('DOK-K1', 'ΠΡΟΣ ΕΓΚΡΙΣΗ', 15_000);
  await elegmeno('έγκυρο ευρετήριο ξανά');
  assert.doesNotMatch(await minima(), /Ανανέωσε/);
  assert.ok(s.konsola.length && s.konsola.every(k => /άγνωστο eidos|Ανανέωσε τη σελίδα/.test(k)), JSON.stringify(s.konsola));
}));

test('ρολόι που γυρίζει πίσω, και 3D που είχε ζητηθεί πριν από την αλλαγή: κανένα χαρτί από παλιό μοντέλο', EPILOGES, () => meArgo3D(async ({ s, montelo, anoixe, xypna, afise, deytera, lipseis, simata, fainetai, elegmeno, typose, fyllo }) => {
  await anoixe(0);
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  await elegmeno('πρώτο άνοιγμα');
  await xypna(30);   // ζητήθηκε το 3D, και η απάντηση με το παλιό μοντέλο είναι στον δρόμο
  await s.perimene('window.lipseis.d3 === 1', 'ζητήθηκε το 3D');
  montelo({ ...IFC, Β: 'c'.repeat(64) });
  await s.trexe('window.argei = 0; window.kratei = false; window.ora -= 3 * 3600_000;');   // οι επόμενες έρχονται αμέσως, το ρολόι τρεις ώρες πίσω
  assert.deepEqual(await typose().then(([n, m]) => [n, /άλλαξε από τότε/.test(m)]), [0, true], 'πρώτο πάτημα');
  assert.match(await simata(), /Το μοντέλο άλλαξε/);
  assert.deepEqual(await typose(), [1, ''], 'δεύτερο πάτημα: με την προειδοποίηση πάνω του');
  assert.match(await fyllo(), /ΕΓΚΡΙΣΗ ΓΙΑ ΠΑΛΙΟ ΜΟΝΤΕΛΟ, όχι για κατασκευή.*ΤΟ ΜΟΝΤΕΛΟ ΑΛΛΑΞΕ/s);
  assert.doesNotMatch(await fyllo(), /ΕΓΚΡΙΘΗΚΕ/, 'παλιό μοντέλο: ποτέ πράσινο στο χαρτί');
  assert.ok((await lipseis()).d3 >= 3, 'νέα λήψη για κάθε πάτημα');
  await afise();   // τώρα φτάνει και η παλιά απάντηση: δεν γυρίζει το φύλλο πίσω
  await deytera(20);
  assert.match(await simata(), /Το μοντέλο άλλαξε/);
  montelo(IFC);
  await s.trexe('window.ora -= 3600_000;');
  assert.deepEqual(await typose().then(([n, m]) => [n, /άλλαξε από τότε/.test(m)]), [1, true], 'και πάλι πίσω: ξαναδιαβάστηκε');
  assert.deepEqual(s.konsola, []);
}));

test('ίδιο σχέδιο από νέο μοντέλο: μένει εγκεκριμένο, και το γράφει στη λίστα, στο φύλλο και στο χαρτί', EPILOGES, () => meArgo3D(async ({ s, egkrine, anoixe, simata, fainetai, elegmeno, typose, fyllo }) => {
  const SIMEIOSI = 'Ίδιο σχέδιο, βγήκε από νέο μοντέλο: Β (bbbbbbbb), 31/01/2026', palio = [{ ktirio: 'Β', arxeio: 'dokimi-Β.ifc', sha256: 'e'.repeat(64) }];
  egkrine(true, { montela: palio });
  await anoixe(0);
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  await elegmeno('πρώτο άνοιγμα');
  assert.equal(await simata(), `ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ|Τρέχον μοντέλο|${SIMEIOSI}`);
  assert.equal(await s.trexe(`return document.querySelector('#lista').textContent.includes('${SIMEIOSI}');`), true, 'λίστα');
  assert.deepEqual(await typose(), [1, '']);
  assert.ok((await fyllo()).includes(SIMEIOSI) && /ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ/.test(await fyllo()), 'χαρτί');
  // ίδιο ευρετήριο, αλλά το φύλλο της βάσης δεν είναι το σχέδιο που λέει το αποτύπωμα: δεν ανοίγει
  egkrine(true, { montela: palio, apotypoma: 'f'.repeat(64) }, [], { apotypoma: 'f'.repeat(64) });
  await anoixe(0);
  await s.perimene(`/το αποτύπωμα του σχεδίου δεν είναι αυτό του ευρετηρίου/.test(document.getElementById('minima')?.textContent)`, 'δεν ανοίγει');
  assert.equal(await s.trexe(`return document.getElementById('fyllo').hidden && document.getElementById('ektyposi').disabled;`), true);
}));

test('ανάκληση όσο η εκτύπωση περιμένει το 3D: κανένα χαρτί με την παλιά έγκριση', EPILOGES, () => meArgo3D(async ({ s, egkrine, anoixe, afise, fainetai, elegmeno, typose }) => {
  await anoixe(0);
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  await elegmeno('πρώτο άνοιγμα');
  await s.trexe(`window.midenise(); window.kratei = true; document.getElementById('ektyposi').click();`);
  await s.perimene('window.lipseis.d3 === 1', 'το αποτύπωμα διαβάστηκε, και η εκτύπωση ζήτησε το 3D');
  egkrine(false);
  await afise();
  await fainetai('DOK-K1', 'ΠΡΟΣ ΕΓΚΡΙΣΗ', 15_000);
  await s.perimene(`!document.getElementById('ektyposi').disabled`, 'τελείωσε η εκτύπωση');
  assert.equal(await s.trexe('return window.typomena;'), 0);
  assert.deepEqual(await typose(), [1, ''], 'δεύτερο πάτημα: με τη νέα κατάσταση');
}));

test('εκτύπωση που δεν ελέγχθηκε: η λωρίδα μένει ώσπου να έρθει 3D που ζητήθηκε μετά το πάτημα', EPILOGES, () => meArgo3D(async ({ s, montelo, anoixe, xypna, afise, deytera, lorida, fainetai, elegmeno, typose, minima }) => {
  await anoixe(0);
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  await elegmeno('πρώτο άνοιγμα');
  await xypna(90);
  await s.perimene('window.lipseis.d3 === 1', 'ζητήθηκε το 3D');
  montelo({ ...IFC, Β: 'c'.repeat(64) });
  assert.deepEqual(await typose().then(([n, m]) => [n, /Δεν έγινε έλεγχος/.test(m)]), [0, true]);
  await afise(1);   // έρχεται μόνο η λήψη που είχε ζητηθεί πριν από την αλλαγή
  await deytera(20);
  assert.deepEqual([await lorida(), /Δεν έγινε έλεγχος/.test(await minima())], [true, true], 'παλιά απάντηση: δεν επιβεβαιώνει τίποτα');
  await afise();
  await fainetai('DOK-K1', 'Το μοντέλο άλλαξε');
  await elegmeno('νέα απάντηση');
  assert.ok(s.konsola.every(k => /3D|η βάση δεν απάντησε/.test(k)), JSON.stringify(s.konsola));
}));

test('η άδεια για το μενού του browser λήγει και με το ρολόι: συσκευή που κοιμήθηκε μετά την εκτύπωση', EPILOGES, () => meArgo3D(async ({ s, anoixe, fainetai, elegmeno, typose }) => {
  await anoixe(0);
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  await elegmeno('πρώτο άνοιγμα');
  const adeia = (ora, gegonos) => s.trexe(`window.ora += ${ora}; ${gegonos}; return document.body.hasAttribute('data-elegxthike');`);
  const PRIN = `window.dispatchEvent(new Event('beforeprint'))`, XYPNA = `document.dispatchEvent(new Event('visibilitychange'))`;
  let n = 0;
  for (const gegonos of [PRIN, XYPNA]) {
    for (const [ora, menei] of [[5_000, true], [61_000, false], [-3600_000, false]]) {
      assert.deepEqual(await typose(), [++n, '']);
      assert.equal(await adeia(ora, gegonos), menei, `${gegonos}, ${ora} ms`);
      await elegmeno('ξανά ελεγμένο');
    }
  }
}));

test('ευρετήριο που κατέβηκε αφού έπαψε να το περιμένει ο έλεγχος δεν ξανακατεβαίνει', EPILOGES, () => meArgo3D(async ({ s, egkrine, anoixe, afise, lipseis, simata, fainetai, elegmeno }) => {
  await anoixe(0);
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  await elegmeno('πρώτο άνοιγμα');
  egkrine(false);
  const xypna = kratei => s.trexe(`window.${kratei} = true; document.dispatchEvent(new Event('visibilitychange'));`);
  await s.trexe('window.midenise();');
  await xypna('krateiSxedia');
  await s.perimene('window.kratoymena.length === 1', 'κατεβαίνει το ευρετήριο');
  await xypna('krateiSha');                       // νεότερος έλεγχος: ο πρώτος δεν χρειάζεται πια
  await s.trexe('window.kratoymena.splice(0, 1)[0](); await new Promise(r => setTimeout(r, 200));');   // το ευρετήριο έφτασε, δεν το περιμένει κανείς
  assert.match(await simata(), /^ΕΓΚΡΙΘΗΚΕ/);
  await afise();
  await fainetai('DOK-K1', 'ΠΡΟΣ ΕΓΚΡΙΣΗ');
  await elegmeno('ελεγμένο');
  assert.equal((await lipseis()).sxedia, 1);
  assert.deepEqual(s.konsola, []);
}));

test('DWG που αργεί: μία λήψη όσα πατήματα κι αν γίνουν, ξανά έλεγχος πριν δοθεί, κουμπιά μόνο από την τελευταία ενέργεια, και βάση που αρνείται', EPILOGES, () => meArgo3D(async ({ s, vasi, egkrine, anoixe, fainetai, minima }) => {
  /** Νέο DWG για ένα φύλλο. bytes: μόνο για το πόσο περιμένει η σελίδα. */
  const dwg = (id, onoma, bytes) => {
    const arxeio = `AC1032 ${onoma}`, t = { sha: sha(arxeio), dwg: Buffer.from(arxeio).toString('base64') };
    vasi[`sxedia_dwg/${PROEPILOGI}/stoixeia/${id}`] = { svg_sha: sha(SVG), anatheorisi: 'P01', sha: t.sha, bytes };
    vasi[`sxedia_dwg/${PROEPILOGI}/arxeia/${id}`] = t;
  };
  dwg('k1', 'πρώτο', 20);
  await anoixe(0, { lepta: 1 });   // κανένας ήσυχος έλεγχος όσο κρατά το τεστ
  await fainetai('DOK-K1', 'ΕΓΚΡΙΘΗΚΕ');
  // Κρατά κάθε αρχείο DWG ώσπου να το αφήσει το τεστ. dothikan: τα αρχεία που πήρε ο χρήστης· zitithikan: ό,τι ζητήθηκε από τον κόμβο των DWG
  await s.trexe(`const { fetch } = window, { click } = HTMLAnchorElement.prototype;
    Object.assign(window, { dothikan: [], zitithikan: [], kratoymena: [], arneitai: true });
    HTMLAnchorElement.prototype.click = function () { if (this.download) window.dothikan.push(this.download); else click.call(this); };
    window.fetch = async (u, ...a) => {
      const [, k] = /^\\/__vasi\\/sxedia_dwg\\/[^/]+\\/(.+)$/.exec(u) ?? [];
      if (String(u).startsWith('/__vasi/')) await window.mprosta;   // mprosta: μία σύνδεση, όλα περιμένουν το αρχείο που κατεβαίνει
      if (!k) return fetch(u, ...a);
      window.zitithikan.push(k);
      if (window.arneitai) throw Object.assign(new Error('Permission denied'), { code: 'PERMISSION_DENIED' });
      if (k.startsWith('arxeia/')) await new Promise(ok => window.kratoymena.push(ok));
      return fetch(u, ...a);
    };`);
  const pata = () => s.trexe(`document.getElementById('lipsi-dwg').click();`);
  const afise = () => s.trexe(`window.kratoymena.shift()();`);
  const telos = () => s.perimene(`!document.getElementById('lipsi-dwg').disabled`, 'τέλος της λήψης');
  const kratoyntai = n => s.perimene(`window.kratoymena.length === ${n}`, `κατεβαίνουν ${n}`);
  const dothikan = () => s.trexe('return window.dothikan;');
  const fores = id => s.trexe(`return window.zitithikan.filter(k => k === 'arxeia/${id}').length;`);

  // οι κανόνες της βάσης δεν ανέβηκαν ακόμη
  await pata();
  await telos();
  assert.equal(await minima(), 'Δεν ολοκληρώθηκε: η βάση δεν δίνει ακόμη αρχεία DWG για αυτό το έργο');
  assert.deepEqual(await dothikan(), []);
  await s.trexe('window.arneitai = false;');

  // αργό δίκτυο: η σελίδα παύει να περιμένει, η λήψη συνεχίζει, και τα επόμενα πατήματα παίρνουν την ίδια
  await pata();
  await telos();
  const AKOMI = 'Δεν ολοκληρώθηκε: το αρχείο DWG κατεβαίνει ακόμη. Ξαναπάτησε σε λίγο, δεν αρχίζει από την αρχή';
  assert.equal(await minima(), AKOMI);
  await s.trexe('window.mprosta = new Promise(ok => { window.eleythero = ok; });');
  await pata();
  await telos();
  assert.deepEqual([await minima(), await s.trexe(`return document.getElementById('anepivevaioto').hidden;`)], [AKOMI, true], 'η σύνδεση είναι πιασμένη: δεν λέει ότι δεν έγινε έλεγχος');
  assert.deepEqual(await dothikan(), []);
  await s.trexe('window.eleythero(); window.mprosta = null;');
  await afise();
  for (const n of [1, 2]) {
    await pata();
    await telos();
    assert.deepEqual([await dothikan(), await minima(), await fores('k1')], [Array(n).fill('DOK-K1_C01_ΓΙΑ-ΚΑΤΑΣΚΕΥΗ.dwg'), '', 1]);
  }

  // ανάκληση όσο κατεβαίνει: δεν δίνεται αρχείο με όνομα «ΓΙΑ ΚΑΤΑΣΚΕΥΗ»
  dwg('k1', 'δεύτερο', 6_000_000);
  await pata();
  await kratoyntai(1);
  egkrine(false);
  await afise();
  await fainetai('DOK-K1', 'ΠΡΟΣ ΕΓΚΡΙΣΗ');
  await telos();
  await s.perimene(`/άλλαξε από τότε/.test(document.getElementById('eidopoiisi').textContent)`, 'το λέει');
  assert.equal((await dothikan()).length, 2);

  // δεύτερη λήψη από άλλο φύλλο, όσο κατεβαίνει η πρώτη: η πρώτη τελειώνει, και τα κουμπιά μένουν κλειστά για τη δεύτερη
  dwg('k1', 'τρίτο', 6_000_000);
  dwg('t1', 'άλλο φύλλο', 6_000_000);
  await pata();
  await kratoyntai(1);
  await s.trexe(`document.querySelector('#lista a[href*="sxedio=t1"]').click();`);
  await fainetai('DOK-T1', 'ΠΡΟΧΕΙΡΟ');
  await telos();
  await pata();
  await kratoyntai(2);
  await afise();
  await s.trexe('await new Promise(r => setTimeout(r, 400));');
  assert.equal(await s.trexe(`return document.getElementById('lipsi-dwg').disabled;`), true, 'η δεύτερη λήψη τρέχει ακόμη');
  assert.equal((await dothikan()).length, 2, 'το φύλλο της πρώτης δεν είναι πια ανοιχτό');
  await afise();
  await telos();
  assert.deepEqual([(await dothikan()).slice(2), await fores('t1')], [['DOK-T1_P01_ΠΡΟΧΕΙΡΟ.dwg'], 1]);
  assert.ok(s.konsola.length === 3 && s.konsola.every(k => /αρχεία DWG για αυτό το έργο|DWG κατεβαίνει ακόμη/.test(k)), JSON.stringify(s.konsola));
}));

/**
 * Οι προθεσμίες των `ms` της σελίδας με ρολόι του τεστ: __roloi.arxi() το πιάνει, proxora(ms) περνά χρόνο, telos() το αφήνει. Οι κινήσεις του
 * δείκτη έρχονται μία μία από άλλη διεργασία· με το αληθινό ρολόι, φορτωμένο μηχάνημα που τις καθυστερεί μοιάζει με δείκτη που σταμάτησε.
 */
const ROLOI = ms => `window.__roloi = (() => {
  const vale = window.setTimeout.bind(window), svise = window.clearTimeout.bind(window), ola = new Map();
  let tora = 0, n = 0, energo = false;
  window.setTimeout = (f, m, ...a) => { if (!energo || m !== ${ms}) return vale(f, m, ...a); ola.set(--n, { f: () => f(...a), stis: tora + m }); return n; };
  window.clearTimeout = id => { if (!ola.delete(id)) svise(id); };
  return {
    arxi() { energo = true; }, ekkremoun: () => ola.size,
    proxora(m) { tora += m; for (const [id, x] of [...ola]) if (x.stis <= tora && ola.delete(id)) x.f(); },
    telos() { energo = false; for (const x of ola.values()) vale(x.f, ${ms}); ola.clear(); },
  };
})();`;

test('πληροφορίες στο πέρασμα του δείκτη: πάνω στο σχέδιο και στη λίστα, με ποντίκι και πληκτρολόγιο, χωρίς λήψη και χωρίς ίχνος στο χαρτί', EPILOGES, async () => {
  const me = SVG.replace('<g stroke="black"', `<path data-onoma="Τοίχος δοκιμής" data-paxos="250" data-ifc="${gid(7)}" d="M155 60L215 60L215 210L155 210Z" fill="#ddd"/><g stroke="black"`);
  assert.notEqual(me, SVG);
  const alla = [{ sha256: sha(me), bytes: Buffer.byteLength(me) }, { apotypoma: sha(me), kokkina: [{ poios: 'Στατικός', plithos: 3 }], sto3d: [{ ktirio: 'Α', orofos: '1', stoixeia: [gid(7), gid(8)] }] }];
  const sxedia = [lept('t1', 'Τοίχος δοκιμής ένα', ['ktistes'], 'toixoi', 'Α', ...alla), lept('t2', 'Τοίχος δοκιμής δύο', ['ktistes'], 'toixoi', 'Α', ...alla)];
  const vasi = pseytikiVasi(), D = `sxedia/${PROEPILOGI}`, json = JSON.stringify({ v: 1, sxedia });
  vasi[`${D}/index`] = { sha: sha(json), json };
  for (const id of ['t1', 't2']) vasi[`${D}/${id}`] = { sha: sha(me), svg: me };
  vasi[`montela/${PROEPILOGI}/index`] = JSON.stringify({ orofoi: [], pigi: { ktiria: [{ ktirio: 'Α', arxeio: 'dokimi-Α.ifc', sha256: IFC.Α }] } });
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  const pontiki = (x, y) => s.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  const pliktro = async (key, windowsVirtualKeyCode) => { for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode }); };
  const anoixto = k => `document.querySelector('${k}')?.hidden === false`;
  try {
    const origin = await s.trexe('return location.origin;');
    await s.cdp('Page.addScriptToEvaluateOnNewDocument', { source: ROLOI(KLEISIMO_MS) });
    await s.cdp('Page.navigate', { url: `${origin}/leptomereies.html?ergo=${PROEPILOGI}&sxedio=t1` });
    await s.perimene(`location.pathname === '/leptomereies.html' && document.getElementById('fyllo')?.hidden === false && !!document.querySelector('.lp-tonismos')`, 'το φύλλο με τα ονόματά του');
    const [x, y] = await s.trexe(`const r = document.getElementById('fyllo').getBoundingClientRect(); return [r.left + r.width * 213 / 420, r.top + r.height * 130 / 297];`);   // λίγο πριν από τη δεξιά άκρη του
    await pontiki(x, y);
    await s.perimene(anoixto('.lp-ypodeixi'), 'το όνομα του στοιχείου');
    assert.deepEqual(await s.trexe(`return [...document.querySelector('.lp-ypodeixi').children].map(e => e.textContent);`), ['Τοίχος δοκιμής', 'Πάχος 250 mm', `IFC ${gid(7)}`, 'Κλικ: δείξ’ το στο 3D']);
    assert.deepEqual(await s.trexe(`const k = q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
      return [k('.lp-tonismos').join() === k('#fyllo').join(), document.querySelectorAll('#skini path[data-onoma]').length];`), [true, 0], 'ο τονισμός ακριβώς πάνω στην εικόνα, και το SVG έξω από τη σελίδα');
    const [ex, ey] = await s.trexe(`const r = document.querySelector('.lp-ypodeixi').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`);
    // σε κάθε βήμα περνά λίγο λιγότερο από την προθεσμία, άρα μένει ανοιχτή μόνο αν την ξαναρχίζει κάθε βήμα που πλησιάζει
    const vima = ms => s.trexe(`await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const n = __roloi.ekkremoun(); __roloi.proxora(${ms}); return [n, document.querySelector('.lp-ypodeixi').hidden];`);
    await s.trexe('__roloi.arxi();');
    let ektos = 0;   // βήματα έξω και από τον τοίχο και από την ετικέτα
    for (let i = 1; i <= 20; i++) {
      await pontiki(x + (ex - x) * i / 20, y + (ey - y) * i / 20);
      const [n, kryfi] = await vima(KLEISIMO_MS - 1);
      ektos += n;
      assert.equal(kryfi, false, `ο δείκτης πλησιάζει την ετικέτα, βήμα ${i} από 20: μένει`);
    }
    assert.ok(ektos >= 2, `η προθεσμία μέτρησε στη διαδρομή: ${ektos} βήματα`);
    assert.deepEqual(await vima(10 * KLEISIMO_MS), [0, false], 'ο δείκτης πάνω στην ετικέτα: μένει όσο κι αν περάσει');
    await s.trexe('__roloi.telos();');
    await pliktro('Escape', 27);
    assert.equal(await s.trexe(`return document.querySelector('.lp-ypodeixi').hidden;`), true, 'Esc');

    // κουμπί «i», όπως σε οθόνη αφής: το κρυφό κείμενό του ανήκει στο ίδιο το κουμπί, αλλιώς μεγαλώνει τη σελίδα
    assert.equal(await s.trexe(`const b = [...document.querySelectorAll('.lp-info')]; for (const x of b) x.style.display = 'inline-flex';
      const ok = b.length === 2 && b.every(x => x.querySelector('.lp-foni').offsetParent === x); for (const x of b) x.style.display = ''; return ok;`), true);

    // λίστα: άλλο φύλλο, που δεν έχει ανοίξει ποτέ: στοιχεία χωρίς εικόνα και χωρίς λήψη
    const [lx, ly] = await s.trexe(`const r = document.querySelector('#lista a[href*="sxedio=t2"]').getBoundingClientRect(); return [r.left + 20, r.top + 10];`);
    await pontiki(lx, ly);
    await s.perimene(anoixto('.lp-parathyro'), 'το παράθυρο της γραμμής');
    assert.match(await s.trexe(`return document.querySelector('.lp-parathyro').textContent;`), /^DOK-T2Τοίχος δοκιμής δύοΠΡΟΧΕΙΡΟ, όχι για κατασκευή.*P01.*1:5.*3, απαντά: Στατικός$/);
    assert.deepEqual(await s.trexe(`return [document.querySelectorAll('.lp-parathyro img').length, performance.getEntriesByType('resource').filter(e => e.name.endsWith('/t2')).length];`), [0, 0]);
    await pliktro('Escape', 27);
    assert.equal(await s.trexe(`return document.querySelector('.lp-parathyro').hidden;`), true, 'Esc');
    await s.trexe(`document.querySelector('.lp-anoigma').focus();`);
    await pliktro('Tab', 9);
    await s.perimene(anoixto('.lp-parathyro'), 'με την εστίαση του πληκτρολογίου');
    assert.deepEqual(await s.trexe(`return [document.activeElement.getAttribute('aria-describedby'), document.querySelector('.lp-parathyro b').textContent];`), ['lp-parathyro', 'DOK-T1']);
    await s.cdp('Emulation.setEmulatedMedia', { media: 'print' });
    assert.deepEqual(await s.trexe(`return ['.lp-ypodeixi', '.lp-tonismos', '.lp-parathyro'].map(q => getComputedStyle(document.querySelector(q)).display);`), ['none', 'none', 'none']);
    await s.cdp('Emulation.setEmulatedMedia', { media: '' });

    // προς το 3D: το κουμπί του φύλλου με όλα του τα στοιχεία, και αληθινό κλικ πάνω στον τοίχο με το δικό του
    assert.equal(await s.trexe(`return document.querySelector('.lp-sto3d a').getAttribute('href');`), ftiaxeSyndesmoStoixeiou(PROEPILOGI, [gid(7), gid(8)]));
    // μετά την εκτύπωση το φύλλο ξαναπαίρνει το μέγεθός του και σβήνει τον τονισμό: ο δείκτης ξανακουνιέται ώσπου να ανάψει
    for (const telos = Date.now() + 45_000; ;) {
      await pontiki(x + 1, y); await pontiki(x, y);
      if (await s.trexe(`return getComputedStyle(document.getElementById('skini')).cursor === 'pointer';`)) break;
      assert.ok(Date.now() < telos, 'ο δείκτης δείχνει ότι πατιέται');
      await new Promise(r => setTimeout(r, 100));
    }
    const koumpi = (type, dx = 0, clickCount = 1) => s.cdp('Input.dispatchMouseEvent', { type, x: x + dx, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount });
    const menei = ti => s.trexe('await new Promise(r => setTimeout(r, 900)); return location.pathname;').then(p => assert.equal(p, '/leptomereies.html', ti));
    for (const n of [1, 2]) for (const type of ['mousePressed', 'mouseReleased']) await koumpi(type, 0, n);
    await menei('διπλό κλικ: όλο το φύλλο, όχι 3D');
    await koumpi('mousePressed'); for (const dx of [-10, -40]) await koumpi('mouseMoved', dx); await koumpi('mouseReleased', -40);
    await menei('σύρσιμο που αρχίζει πάνω στον τοίχο');
    await s.trexe(`document.getElementById('skini').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); await new Promise(r => setTimeout(r, 900));`);   // το φύλλο πάλι στη θέση του· αμέσως μετά από διπλό το κλικ δεν μετράει
    await pontiki(x, y);
    for (const type of ['mousePressed', 'mouseReleased']) await koumpi(type);
    // από το ιστορικό του browser: κώδικας μέσα σε σελίδα που φεύγει κόβεται στη μέση
    let pige = '';
    for (let i = 0; i < 100 && !pige; i++) {
      await new Promise(r => setTimeout(r, 50));
      // τη στιγμή που αλλάζει η σελίδα ο browser δεν απαντά: ξαναδοκιμή· κάθε άλλο σφάλμα ρίχνει το τεστ
      const istoriko = await s.cdp('Page.getNavigationHistory').catch(e => { if (/Not attached to an active page/.test(e.message)) return null; throw e; });
      if (!istoriko) continue;
      const { currentIndex, entries } = istoriko;
      if (new URL(entries[currentIndex].url).pathname === '/') pige = entries[currentIndex].url;
    }
    assert.match(pige, /#stoixeio=/, 'το 3D με το στοιχείο');
  } finally { await s.kleise(); }
});

test('φύλλα που πάνε μαζί: κάτω από το ανοιχτό, με τη σήμανσή τους, κατεβαίνουν όταν φανούν, το πάτημα τα ανοίγει πάνω', EPILOGES, async () => {
  const vasi = pseytikiVasi(), D = `sxedia/${PROEPILOGI}`, mazi = ['Σκάλα δοκιμής'];
  const sxedia = [...['x1', 'x2', 'x3'].map(id => lept(id, `Φύλλο ${id}`, ['ktistes'], 'skales', 'Α', {}, { mazi })), lept('mono', 'Μόνο του', ['ktistes'], 'toixoi', 'Α')], json = JSON.stringify({ v: 1, sxedia });
  vasi[`${D}/index`] = { sha: sha(json), json };
  for (const { id } of sxedia) vasi[`${D}/${id}`] = { sha: sha(SVG), svg: SVG };
  vasi[`montela/${PROEPILOGI}/index`] = JSON.stringify({ orofoi: [], pigi: { ktiria: Object.entries(IFC).map(([ktirio, sha256]) => ({ ktirio, arxeio: `dokimi-${ktirio}.ifc`, sha256 })) } });
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  const karta = n => `document.querySelectorAll('#mazi .lp-mazi-fyllo')[${n}]`, titloi = () => s.trexe(`return [...document.querySelectorAll('#mazi h3')].map(h => h.textContent);`);
  try {
    const origin = await s.trexe('return location.origin;');
    await s.cdp('Page.navigate', { url: `${origin}/leptomereies.html?ergo=${PROEPILOGI}&sxedio=x1` });
    await s.perimene(`location.pathname === '/leptomereies.html' && document.getElementById('fyllo')?.hidden === false && document.querySelectorAll('#mazi h3').length === 2`, 'το φύλλο και τα δύο διπλανά του');
    assert.deepEqual(await titloi(), ['DOK-X2 · P01 · Φύλλο x2', 'DOK-X3 · P01 · Φύλλο x3']);
    assert.equal(await s.trexe(`return ${karta(1)}.querySelectorAll('img').length;`), 0, 'το τελευταίο δεν κατέβηκε, δεν φαίνεται ακόμη');
    if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}mazi.png`, await s.eikona());

    // κουμπί «πήγαινε στο φύλλο»: κυλά η στήλη, κατεβαίνει, και γράφει την κατάστασή του μέσα του
    await s.trexe(`document.querySelectorAll('#mazi-lista button')[1].click();`);
    await s.perimene(`${karta(1)}.querySelector('img')?.complete`, 'η εικόνα του τελευταίου');
    assert.equal(await s.trexe(`const p = document.getElementById('provoli').getBoundingClientRect(), k = ${karta(1)}.getBoundingClientRect(); return k.top < p.bottom && k.bottom > p.top;`), true);
    assert.match(await s.trexe(`return (await fetch(${karta(1)}.querySelector('img').src)).text();`), /ΠΡΟΧΕΙΡΟ/);

    // στο χαρτί μόνο το ανοιχτό
    await s.cdp('Emulation.setEmulatedMedia', { media: 'print' });
    assert.deepEqual(await s.trexe(`return ['#mazi', '#mazi-lista'].map(q => getComputedStyle(document.querySelector(q)).display).concat(getComputedStyle(document.getElementById('provoli')).overflow);`), ['none', 'none', 'visible']);
    await s.cdp('Emulation.setEmulatedMedia', { media: '' });

    // πάτημα πάνω του: γίνεται το ανοιχτό, και η στήλη γυρίζει στην αρχή
    await s.trexe(`${karta(1)}.querySelector('.lp-mazi-eikona').click();`);
    await s.perimene(`new URLSearchParams(location.search).get('sxedio') === 'x3' && document.getElementById('fyllo').hidden === false`, 'το τρίτο ανοιχτό');
    assert.deepEqual([await titloi(), await s.trexe(`return document.getElementById('provoli').scrollTop;`)], [['DOK-X1 · P01 · Φύλλο x1', 'DOK-X2 · P01 · Φύλλο x2'], 0]);

    // φύλλο χωρίς σύνολο: η σελίδα όπως ήταν
    await s.trexe(`document.querySelector('#lista a[href*="sxedio=mono"]').click();`);
    await s.perimene(`new URLSearchParams(location.search).get('sxedio') === 'mono' && document.getElementById('fyllo').hidden === false`, 'το μόνο του');
    assert.deepEqual(await s.trexe(`return [document.body.hasAttribute('data-mazi'), document.getElementById('mazi').hidden, document.querySelectorAll('#mazi *').length];`), [false, true, 0]);
  } finally { await s.kleise(); }
});
