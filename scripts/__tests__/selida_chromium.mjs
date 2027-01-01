// Βοηθός των τεστ: ανοίγει την ΑΛΗΘΙΝΗ σελίδα (public/index.html + fortotis.js) σε Chromium χωρίς παράθυρο, χωρίς εξαρτήσεις
// npm (DevTools Protocol μέσω του WebSocket του node 22). Η Google / Firebase ΔΕΝ καλείται ποτέ: τα τρία αρχεία του gstatic
// αντικαθίστανται με ψεύτικα, που διαβάζουν τη «βάση» από το αντικείμενο vasi. Κάθε άλλη κλήση εκτός 127.0.0.1 κόβεται.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { arxeioGia } from '../v3_dokimi.mjs';

const TYPOI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const ypnos = ms => new Promise(r => setTimeout(r, ms));

/** Chromium: CHROME_BIN, ms-playwright, ή ο εγκατεστημένος Chrome. null αν δεν υπάρχει, και σε υπολογιστή γραφείου: τα τεστ με
 *  browser τρέχουν μόνο στο CI (κανόνας του Γιώργου). Ρητή εξαίρεση για έναν υπολογιστή: SELIDA_TOPIKA=1. */
export function vresChromium() {
  if (!process.env.CI && process.env.SELIDA_TOPIKA !== '1') return null;
  const pw = process.platform === 'win32' ? join(process.env.LOCALAPPDATA || '', 'ms-playwright') : join(homedir(), '.cache/ms-playwright');
  const apoPw = existsSync(pw)
    ? readdirSync(pw).filter(f => /^chromium-\d+$/.test(f)).sort().reverse()
      .flatMap(f => ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe', 'chrome-linux64/chrome', 'chrome-linux/chrome'].map(x => join(pw, f, x)))
    : [];
  return [process.env.CHROME_BIN, ...apoPw, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f => f && existsSync(f)) || null;
}

const PSEYTIKA = {
  'firebase-app.js': 'export const initializeApp = () => ({});',
  'firebase-auth.js': `export const getAuth = () => ({}); export class GoogleAuthProvider { setCustomParameters() {} }
    export const signInWithPopup = async () => {}; export const signOut = async () => {};
    export const onAuthStateChanged = (a, f) => { setTimeout(() => f({ uid: 'dokimi', email: 'dokimi@example.com' })); };`,
  'firebase-database.js': `export const getDatabase = () => ({}); export const ref = (db, p) => p;
    export const onValue = () => () => {}; export const set = async () => {}; export const update = async () => {}; export const serverTimestamp = () => ({ '.sv': 'timestamp' });
    export const push = r => r + '/-pseytiko'; export const onDisconnect = () => ({ remove: async () => {} });
    export const get = async p => { const r = await fetch('/__vasi/' + p); const v = await r.json(); return { exists: () => v !== null, val: () => v }; };`,
};

// Φύλακας: ξεχωριστή διεργασία που ζει όσο το τεστ. Όταν το τεστ τελειώσει, πέσει ή κοπεί (και με βίαιο τερματισμό, όπου κανένα
// finally δεν τρέχει), κλείνει ο σωλήνας της και σβήνει τον browser και τον φάκελό του. Επανάληψη, γιατί στα Windows ο Chrome κρατά
// για λίγο τα αρχεία. «ok» στον σωλήνα = ο browser έκλεισε ήδη, άρα δεν αγγίζει το pid.
const FYLAKAS = `const { spawnSync } = require('node:child_process'), { rmSync } = require('node:fs'), [pid, profil] = process.argv.slice(1);
  let k = ''; process.stdin.on('data', d => { k += d; }); process.stdin.on('error', () => {});
  process.stdin.on('close', () => {
    if (!k.includes('ok')) {
      if (process.platform === 'win32') spawnSync('taskkill', ['/PID', pid, '/T', '/F'], { stdio: 'ignore', timeout: 15000, windowsHide: true });
      else try { process.kill(-Number(pid), 'SIGKILL'); } catch {}
    }
    try { rmSync(profil, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); } catch {}
  });`;
export function fylakas(pid, profil) {
  const f = spawn(process.execPath, ['-e', FYLAKAS, String(pid), profil], { stdio: ['pipe', 'ignore', 'ignore'], detached: true, windowsHide: true });
  f.unref(); f.stdin.unref?.(); f.stdin.on('error', () => {}); f.on('error', () => {});
  return { ekleise: () => f.stdin.end('ok') };
}

/** Server 127.0.0.1: public/ + η «βάση». allagi(διαδρομή, κείμενο) → κείμενο: αλλαγή αρχείου μόνο για το τεστ. */
async function server(publicRiza, vasi, allagi, apantisi = null) {
  const zitithikan = [];
  const s = createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    zitithikan.push(p);
    const dose = (kodikos, typos, soma) => { res.writeHead(kodikos, { 'content-type': typos, 'cache-control': 'no-store' }); res.end(soma); };
    if (p === '/__/firebase/init.json') return dose(200, TYPOI['.json'], '{}');
    if (p.startsWith('/__vasi/')) {   // μια εγγραφή, ή ένα πεδίο της (π.χ. sxedia/<έργο>/index/sha)
      const d = p.slice('/__vasi/'.length), i = d.lastIndexOf('/');
      return dose(200, TYPOI['.json'], JSON.stringify(vasi[d] ?? vasi[d.slice(0, i)]?.[d.slice(i + 1)] ?? null));
    }
    if (p === '/favicon.ico') return dose(204, 'image/x-icon', '');
    const f = arxeioGia(req.url, publicRiza, null);
    if (!f || !existsSync(f) || !statSync(f).isFile()) return dose(404, 'text/plain', 'δεν βρέθηκε');
    const typos = TYPOI[extname(f)] || 'application/octet-stream';
    if (apantisi?.(req, res, { p, f, typos })) return;   // το τεστ απαντά μόνο του (π.χ. με τις κεφαλίδες του Hosting)
    return dose(200, typos, allagi && /\.(html|js|css)$/.test(f) ? allagi(p, readFileSync(f, 'utf8')) : readFileSync(f));
  });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${s.address().port}`, zitithikan, kleise: () => { s.closeAllConnections(); s.close(); } };
}

/** Ανοίγει τη σελίδα. prin(cdp): ό,τι πρέπει να ξεκινήσει πριν από τη φόρτωσή της (π.χ. μέτρηση). Επιστρέφει { trexe, perimene, klik, anoixeErgaleio, stathero, pliktro, eikona, konsola, zitithikan, kleise }. Πάντα kleise() σε finally. */
export async function anoixeSelida({ publicRiza, vasi, allagi, apantisi, prin = async () => {}, query = '', poiotita = 'kanoniki', platos = 1400, ypsos = 1000, orismata = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }) {
  const chromium = vresChromium();
  if (!chromium) throw new Error('δεν βρέθηκε Chromium (CHROME_BIN)');
  const srv = await server(publicRiza, vasi, allagi, apantisi);
  const profil = mkdtempSync(join(tmpdir(), 'selida-v3-'));
  const ch = spawn(chromium, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profil}`, '--no-first-run', '--no-default-browser-check',
    '--do-not-de-elevate',   // Windows, τερματικό διαχειριστή: αλλιώς ξαναξεκινά ως άλλη διεργασία και ξεφεύγει από το kleise()
    '--disable-background-networking', '--disable-extensions', `--window-size=${platos},${ypsos}`, ...orismata,
    ...(process.platform === 'linux' ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore', detached: process.platform !== 'win32' });
  const fyl = fylakas(ch.pid, profil);
  let ws = null;
  // Κ-102: ό,τι άνοιξε κλείνει, με όλο το δέντρο του και μόνο το δικό του
  const kleise = async () => {
    try { ws?.close(); } catch { /* ήδη κλειστό */ }
    srv.kleise();
    if (ch.exitCode === null) {
      const telos = new Promise(r => ch.once('exit', r));
      if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(ch.pid), '/T', '/F'], { stdio: 'ignore', timeout: 15_000 });
      else try { process.kill(-ch.pid, 'SIGKILL'); } catch { /* έκλεισε μόνο του */ }
      await Promise.race([telos, ypnos(10_000)]);
    }
    if (ch.exitCode !== null || ch.signalCode !== null) fyl.ekleise();   // αλλιώς ο φύλακας ξαναδοκιμάζει όταν τελειώσει το τεστ
    // στα Windows τα αρχεία ελευθερώνονται λίγο μετά το κλείσιμο· προσωρινός φάκελος που έμεινε δεν κρύβει το αποτέλεσμα του τεστ
    for (let i = 0; i < 25; i++) {
      try { rmSync(profil, { recursive: true, force: true }); return; } catch { await ypnos(200); }
    }
    console.error(`έμεινε ο προσωρινός φάκελος ${profil}`);
  };
  try {
    const thyra = join(profil, 'DevToolsActivePort');
    const ews = Date.now() + 30_000;
    // Windows: όσο το Chromium γράφει το αρχείο, η ανάγνωση μπορεί να δώσει EBUSY ⇒ «όχι ακόμη», όχι αποτυχία
    const diavase = () => { try { return readFileSync(thyra, 'utf8'); } catch (e) { if (['ENOENT', 'EBUSY', 'EPERM', 'EACCES'].includes(e.code)) return ''; throw e; } };
    let grammes = '';
    while (!(grammes = diavase()).includes('\n')) {
      if (ch.exitCode !== null || Date.now() > ews) throw new Error('το Chromium δεν ξεκίνησε');
      await ypnos(100);
    }
    const lista = await (await fetch(`http://127.0.0.1:${grammes.split('\n')[0]}/json/list`)).json();
    ws = new WebSocket(lista.find(t => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });

    let n = 0;
    const anamoni = new Map(), konsola = [];
    const cdp = (method, params = {}) => new Promise((ok, no) => {
      const id = ++n, t = setTimeout(() => { anamoni.delete(id); no(new Error(`${method}: καμία απάντηση σε 60''`)); }, 60_000);
      anamoni.set(id, m => { clearTimeout(t); if (m.error) no(new Error(`${method}: ${m.error.message}`)); else ok(m.result); });
      ws.send(JSON.stringify({ id, method, params }));
    });
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) { anamoni.get(m.id)?.(m); anamoni.delete(m.id); return; }
      if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) konsola.push(m.params.args.map(a => a.value ?? a.description).join(' '));
      if (m.method === 'Runtime.exceptionThrown') konsola.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params, u = new URL(request.url);
        const js = u.hostname === 'www.gstatic.com' ? PSEYTIKA[u.pathname.split('/').pop()] : null;
        const ap = js ? cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, body: Buffer.from(js).toString('base64'),
          responseHeaders: [{ name: 'content-type', value: 'text/javascript' }, { name: 'access-control-allow-origin', value: '*' }] })
          : u.hostname === '127.0.0.1' || !/^https?:$/.test(u.protocol) ? cdp('Fetch.continueRequest', { requestId })
            : cdp('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' });
        ap.catch(() => {});
      }
    };
    await cdp('Runtime.enable');
    await cdp('Page.enable');
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    await cdp('Emulation.setDeviceMetricsOverride', { width: platos, height: ypsos, deviceScaleFactor: 1, mobile: false });

    const trexe = async kodikas => {
      const r = await cdp('Runtime.evaluate', { expression: `(async () => { ${kodikas} })()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    const perimene = async (synthiki, ti = synthiki, orio = 45_000) => {
      for (const telos = Date.now() + orio; ;) {
        if (await trexe(`return !!(${synthiki});`)) return;
        if (Date.now() > telos) throw new Error(`δεν έγινε σε ${orio / 1000}'': ${ti}\nκονσόλα: ${konsola.join('\n')}`);
        await ypnos(100);
      }
    };
    /** Πραγματικό κλικ: σε στοιχείο (στο κέντρο του, ή σε [x, y] από το κέντρο). */
    // περιμένει ώσπου η θέση και το μέγεθος του στοιχείου μείνουν ίδια για 3 διαδοχικά frames (ως ~1,5″)
    const stathero = epilogeas => trexe(`const e = document.querySelector(${JSON.stringify(epilogeas)}); if (!e) return;
      let p = '', idia = 0; for (let i = 0; i < 90 && idia < 3; i++) { await new Promise(r => requestAnimationFrame(r));
        const b = e.getBoundingClientRect(), k = [b.left, b.top, b.width, b.height].join(); idia = k === p ? idia + 1 : 0; p = k; }`);
    /** Ανοίγει το εργαλείο της γραμμής του 3D που έχει το στοιχείο, με κλικ στο εικονίδιό του, όπως ο χρήστης. Ανοιχτό: τίποτα. */
    const anoixeErgaleio = async epilogeas => {
      const EIK = `[...document.querySelectorAll('.v3-fylla-grammi [data-ergaleio][aria-controls]')].find(k => k.getClientRects().length
        && document.getElementById(k.getAttribute('aria-controls'))?.contains(document.querySelector(${JSON.stringify(epilogeas)})))`;
      await perimene(EIK, `εικονίδιο της γραμμής για το ${epilogeas}`);
      const id = await trexe(`const b = ${EIK}; return b.getAttribute('aria-expanded') === 'true' ? '' : b.dataset.ergaleio;`);
      if (id) await klik(`.v3-fylla-grammi [data-ergaleio="${id}"]`);
    };
    const klik = async (epilogeas, [dx, dy] = [0, 0]) => {
      // Στόχος μέσα σε κλειστό αναδυόμενο μενού (menou.js: «Τομή», «Εμφάνιση», «Όροφοι»), σε κλειστό πάνελ ή σε μη επιλεγμένη
      // καρτέλα (διάταξη 3D, #k5pan): ο χρήστης ανοίγει πρώτα, από έξω προς τα μέσα, ό,τι τον κρύβει, με το κουμπί που το
      // ελέγχει (WAI-ARIA: aria-controls + aria-expanded / aria-selected). Ίδιο κλικ με του χρήστη, όχι αλλαγή κατάστασης.
      const anoigma = await trexe(`const e = document.querySelector(${JSON.stringify(epilogeas)});
        let kryfo = null;   // το εξωτερικότερο: ανοίγει πρώτο, τα εσωτερικά στο επόμενο πέρασμα
        for (let x = e && e.parentElement; x; x = x.parentElement) {
          const k = x.id && [...document.querySelectorAll('[aria-controls="' + x.id + '"]')].find(b => !x.contains(b) && b.getClientRects().length);   // μόνο ορατό κουμπί: κρυφό δεν πατιέται
          if (k && (x.hidden || k.getAttribute('aria-expanded') === 'false' || k.getAttribute('aria-selected') === 'false')) kryfo = k;
        }
        return !kryfo ? '' : kryfo.id ? '#' + kryfo.id : '[aria-controls="' + kryfo.getAttribute('aria-controls') + '"]';`);
      if (anoigma && anoigma !== epilogeas) {
        await klik(anoigma);
        await klik(epilogeas, [dx, dy]);
        // αναδυόμενο μενού (aria-haspopup) που μένει ανοιχτό μετά την επιλογή (menou.js «Τομή», με πεδία): ο χρήστης το κλείνει
        // με το ίδιο κουμπί, ώστε να μη σκεπάζει το 3D ούτε να κρατά την εστίαση στα επόμενα βήματα του τεστ· όχι όταν ο στόχος
        // είναι πεδίο (ο χρήστης θα γράψει μέσα του)
        const anoixto = await trexe(`const k = document.querySelector(${JSON.stringify(anoigma)}); const e = document.querySelector(${JSON.stringify(epilogeas)});
          return !!k && k.hasAttribute('aria-haspopup') && k.getAttribute('aria-expanded') === 'true' && !(e && e.matches('input, textarea, select, [contenteditable]'));`).catch(() => false);
        if (anoixto) await klik(anoigma);
        return;
      }
      await stathero(epilogeas);   // η διάταξη ησυχάζει πρώτα (π.χ. η μπάρα #k2bar ψηλώνει καθώς γεμίζει και τα κουμπιά ζουμ ακολουθούν ένα frame μετά)
      const p = await trexe(`const e = document.querySelector(${JSON.stringify(epilogeas)}); e.scrollIntoView({block: 'center'}); const b = e.getBoundingClientRect(), x = b.left + b.width / 2 + ${dx}, y = b.top + b.height / 2 + ${dy};
        const u = document.elementFromPoint(x, y);
        window.__klikStoxos = undefined; window.__klikE = e;   // πού έπεσε ΠΡΑΓΜΑΤΙΚΑ το πάτημα (η διάταξη μπορεί να άλλαξε μετά τη μέτρηση)
        // κρίνεται ΤΗ ΣΤΙΓΜΗ του πατήματος: η σελίδα μπορεί μετά να ξαναχτίσει το περιεχόμενο του κουμπιού (π.χ. marks() στο #floors)
        addEventListener('pointerdown', ev => { const t = ev.target; window.__klikStoxos = e.contains(t) || t.contains(e) ? ''
          : (t.id ? '#' + t.id : t.tagName.toLowerCase() + (t.className && typeof t.className === 'string' ? '.' + t.className.trim().split(/\\s+/).join('.') : '')); }, { capture: true, once: true });
        const ok = !!u && (e.contains(u) || u.contains(e));
        return [x, y, ok, ok || !u ? '' : (u.id ? '#' + u.id : u.tagName.toLowerCase() + (typeof u.className === 'string' && u.className.trim() ? '.' + u.className.trim().split(/\\s+/).join('.') : ''))];`);
      if (!p[2]) throw new Error(`κλικ στο ${epilogeas}: το σκεπάζει άλλο στοιχείο${p[3] ? ` (${p[3]})` : ''}`);   // π.χ. η κολλημένη μπάρα της σελίδας
      await klikSe(p[0], p[1]);
      const pou = await trexe(`const t = window.__klikStoxos; delete window.__klikStoxos; delete window.__klikE; return t || '';`)
        .catch(() => '');   // το κλικ άλλαξε σελίδα (πλοήγηση): δεν υπάρχει τίποτα να ελεγχθεί
      if (pou) throw new Error(`κλικ στο ${epilogeas}: το πάτημα έπεσε στο ${pou} (η σελίδα άλλαξε διάταξη ανάμεσα στη μέτρηση και στο κλικ)`);
    };
    const klikSe = async (x, y) => {
      const b = { x, y, button: 'left', clickCount: 1 };
      await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', buttons: 1, ...b });
      await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...b });
    };
    const pliktro = async k => {
      await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k });
      await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k });
    };
    const eikona = async () => Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64');

    // «Ποιότητα 3D»: τα γραφικά λογισμικού του CI θα άνοιγαν στην ελαφριά, χωρίς ακμές. Τα τεστ βλέπουν ό,τι ένας κανονικός υπολογιστής· null = δεν ορίζεται
    if (poiotita) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('v3-poiotita', localStorage.getItem('v3-poiotita') ?? '${JSON.stringify({ epilogi: poiotita })}'); } catch {}` });
    await prin(cdp);
    await cdp('Page.navigate', { url: `${srv.url}/index.html${query}` });
    await perimene(`document.getElementById('eisodos')?.hidden`, 'η σελίδα φόρτωσε τα δεδομένα');
    return { trexe, perimene, klik, klikSe, anoixeErgaleio, stathero, pliktro, eikona, konsola, zitithikan: srv.zitithikan, cdp, kleise };
  } catch (e) { await kleise(); throw e; }
}
/** Χωρίς νέο καρέ τόσα ms = ηρέμησε. Πάνω από τα 300 ms του apodosi.js, που μετά την κίνηση ξαναφέρνει ακμές και πλήρη
 *  ανάλυση με νέο καρέ· ίδιο νήμα, άρα ο δικός του χρονοδιακόπτης τρέχει πρώτος όσο αργός κι αν είναι ο υπολογιστής. */
export const IREMIA_MS = 500;
/** Αναμονή ώσπου το 3D να ηρεμήσει: η κάμερα έφτασε και το τελευταίο καρέ σχεδιάστηκε. Κάθε κίνηση ζητά νέο καρέ, άρα ηρεμία =
 *  ο μετρητής καρέ και η κάμερα μένουν ίδια για IREMIA_MS, με δύο τουλάχιστον requestAnimationFrame στο τέλος.
 *  Θέλει window.__v3 (παράμετρος allagi). Στο όριο: σφάλμα που λέει τι κινείται ακόμη. */
export async function iremia3D(s, orio = 30_000) {
  const l = await s.trexe(`const r = __v3.eswteriko.renderer, t0 = performance.now(), kare = () => new Promise(f => requestAnimationFrame(f));
    const eikona = () => [r.info.render.frame, JSON.stringify(__v3.kamera.katastasi())];
    await __v3.akmesEtoimes?.();   // 3D-ΕΛΑΦ-03: οι ακμές έρχονται από worker, χωρίς καρέ ως τότε
    for (let p = eikona(); ;) {
      await kare(); await new Promise(f => setTimeout(f, ${IREMIA_MS})); await kare(); await kare();
      const n = eikona();
      if (n[0] === p[0] && n[1] === p[1]) return '';
      if (performance.now() - t0 > ${orio}) return (n[1] === p[1] ? 'σχεδιάζονται ακόμη καρέ' : 'η κάμερα κινείται ακόμη') + ' (καρέ ' + p[0] + ' → ' + n[0] + ')';
      p = n;
    }`);
  if (l) throw new Error(`το 3D δεν ηρέμησε σε ${orio / 1000}″: ${l}`);
}
export async function klasiko3D(s) {
  const allaxe = await s.trexe(`const p = [['#v3modes', 'm', 'upto'], ['#v3cols', 'k', 'layer'], ['#v3kam', 'v', 'orthografiki']]
      .map(([g, d, v]) => document.querySelector(g + ' [data-' + d + '="' + v + '"]')).filter(b => b && b.getAttribute('aria-pressed') !== 'true');
    p.forEach(b => b.click()); return p.length;`);
  if (allaxe) {
    await s.perimene(`['#v3modes [data-m=upto]', '#v3cols [data-k=layer]', '#v3kam [data-v=orthografiki]'].every(e => document.querySelector(e).getAttribute('aria-pressed') === 'true')
      && document.querySelector('#v3msg').hidden`, 'κλασική κατάσταση 3D');
    await new Promise(r => setTimeout(r, 600));
  }
  return allaxe;
}
/** Η σελίδα έχει τις προεπιλογές του V3-ΠΡΟΕΠ-01 (το 3D άνοιξε σε προοπτική);  μεταβατικό, ώσπου το public/index.html να ξαναφτιαχτεί από την πηγή. */
export const neesProepiloges = s => s.trexe(`return document.querySelector('#v3kam [data-v=prooptiki]')?.getAttribute('aria-pressed') === 'true';`);
/** Ανοίγει το δέντρο μοντέλου όπως ο χρήστης. Με τη διάταξη k5 το δέντρο είναι στην καρτέλα «Δέντρο» του πάνελ (#k5pan), που το ανοίγει μόνη της·
 *  ένα τυφλό κλικ στο «summary» θα το ΕΚΛΕΙΝΕ. Χωρίς k5: κλικ στο «summary» μόνο αν είναι κλειστό. */
export async function anoixeDentro(s) {
  if (await s.trexe(`return !!document.querySelector('#k5t-dentro');`)) await s.klik('#k5t-dentro');
  if (!(await s.trexe(`return document.querySelector('#v3tree').open;`))) await s.klik('#v3tree summary');
}
