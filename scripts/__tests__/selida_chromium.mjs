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

/** Chromium του υπολογιστή: CHROME_BIN, ms-playwright, ή ο εγκατεστημένος Chrome. null αν δεν υπάρχει. */
export function vresChromium() {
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
    export const get = async p => { const r = await fetch('/__vasi/' + p); const v = await r.json(); return { exists: () => v !== null, val: () => v }; };`,
};

/** Server 127.0.0.1: public/ + η «βάση». allagi(διαδρομή, κείμενο) → κείμενο: αλλαγή αρχείου μόνο για το τεστ. */
async function server(publicRiza, vasi, allagi) {
  const zitithikan = [];
  const s = createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    zitithikan.push(p);
    const dose = (kodikos, typos, soma) => { res.writeHead(kodikos, { 'content-type': typos, 'cache-control': 'no-store' }); res.end(soma); };
    if (p === '/__/firebase/init.json') return dose(200, TYPOI['.json'], '{}');
    if (p.startsWith('/__vasi/')) return dose(200, TYPOI['.json'], JSON.stringify(vasi[p.slice('/__vasi/'.length)] ?? null));
    if (p === '/favicon.ico') return dose(204, 'image/x-icon', '');
    const f = arxeioGia(req.url, publicRiza, null);
    if (!f || !existsSync(f) || !statSync(f).isFile()) return dose(404, 'text/plain', 'δεν βρέθηκε');
    const typos = TYPOI[extname(f)] || 'application/octet-stream';
    return dose(200, typos, allagi && /\.(html|js|css)$/.test(f) ? allagi(p, readFileSync(f, 'utf8')) : readFileSync(f));
  });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${s.address().port}`, zitithikan, kleise: () => { s.closeAllConnections(); s.close(); } };
}

/** Ανοίγει τη σελίδα. Επιστρέφει { trexe, perimene, klik, pliktro, eikona, konsola, zitithikan, kleise }. Πάντα kleise() σε finally. */
export async function anoixeSelida({ publicRiza, vasi, allagi, query = '', platos = 1400, ypsos = 1000, orismata = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }) {
  const chromium = vresChromium();
  if (!chromium) throw new Error('δεν βρέθηκε Chromium (CHROME_BIN)');
  const srv = await server(publicRiza, vasi, allagi);
  const profil = mkdtempSync(join(tmpdir(), 'selida-v3-'));
  const ch = spawn(chromium, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profil}`, '--no-first-run', '--no-default-browser-check',
    '--do-not-de-elevate',   // Windows, τερματικό διαχειριστή: αλλιώς ξαναξεκινά ως άλλη διεργασία και ξεφεύγει από το kleise()
    '--disable-background-networking', '--disable-extensions', `--window-size=${platos},${ypsos}`, ...orismata,
    ...(process.platform === 'linux' ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore', detached: process.platform !== 'win32' });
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
    const klik = async (epilogeas, [dx, dy] = [0, 0]) => {
      const p = await trexe(`const e = document.querySelector(${JSON.stringify(epilogeas)}); e.scrollIntoView({block: 'center'}); const b = e.getBoundingClientRect(), x = b.left + b.width / 2 + ${dx}, y = b.top + b.height / 2 + ${dy};
        const u = document.elementFromPoint(x, y);
        window.__klikStoxos = undefined; window.__klikE = e;   // πού έπεσε ΠΡΑΓΜΑΤΙΚΑ το πάτημα (η διάταξη μπορεί να άλλαξε μετά τη μέτρηση)
        addEventListener('pointerdown', ev => { window.__klikStoxos = ev.target; }, { capture: true, once: true });
        return [x, y, !!u && (e.contains(u) || u.contains(e))];`);
      if (!p[2]) throw new Error(`κλικ στο ${epilogeas}: το σκεπάζει άλλο στοιχείο`);   // π.χ. η κολλημένη μπάρα της σελίδας
      await klikSe(p[0], p[1]);
      const pou = await trexe(`const e = window.__klikE, t = window.__klikStoxos; delete window.__klikStoxos; delete window.__klikE;
        return !t || e.contains(t) || t.contains(e) ? '' : (t.id ? '#' + t.id : t.tagName.toLowerCase() + (t.className && typeof t.className === 'string' ? '.' + t.className.trim().split(/\\s+/).join('.') : ''));`)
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

    await cdp('Page.navigate', { url: `${srv.url}/index.html${query}` });
    await perimene(`document.getElementById('eisodos')?.hidden`, 'η σελίδα φόρτωσε τα δεδομένα');
    return { trexe, perimene, klik, klikSe, pliktro, eikona, konsola, zitithikan: srv.zitithikan, cdp, kleise };
  } catch (e) { await kleise(); throw e; }
}
