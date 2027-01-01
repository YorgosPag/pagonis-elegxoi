// Σελίδα προς συζήτηση: ένα πλήρες HTML μέσα σε φύλλο του /sxedia (ADR-0045). Καθαρές συναρτήσεις: χωρίς DOM, χωρίς Firebase.
//   <metadata id="selida-html" data-sha256="<sha256 του HTML>">gzip του HTML σε base64</metadata>
// Το HTML δείχνεται μόνο σε iframe χωρίς allow-same-origin: δεν φτάνει τη σύνδεση του χρήστη, τη βάση ή τη σελίδα γύρω του.

export const ID_SELIDAS = 'selida-html';
/** Το αποσυμπιεσμένο HTML. Το συμπιεσμένο το περιορίζει ήδη το όριο του φύλλου. */
export const ORIO_HTML = 30_000_000;

/** Ποτέ allow-same-origin. Οι σύνδεσμοι (π.χ. προς νόμο) ανοίγουν σε νέα καρτέλα, ως κανονική σελίδα. */
export const SANDBOX = 'allow-scripts allow-popups allow-popups-to-escape-sandbox';
/** Κανένα δίκτυο: ό,τι χρειάζεται η σελίδα είναι μέσα της. */
export const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'";

const ALLOIOMENO = 'η σελίδα δεν ήρθε ακέραια (sha256)· δοκίμασε ανανέωση';

/** Το κρυμμένο κομμάτι του SVG. → { sha, b64 }, ή null όταν το φύλλο δεν έχει σελίδα. Σφάλμα όταν έχει, αλλά δεν διαβάζεται. */
export function vresSelida(svg) {
  const ola = [...svg.matchAll(/<metadata\b([^<>]*)>([^<]*)<\/metadata\s*>/g)].filter(([, id]) => new RegExp(`\\sid\\s*=\\s*["']${ID_SELIDAS}["']`).test(id));
  if (!ola.length) return null;
  const [, idiotites, soma] = ola[0], sha = /\sdata-sha256\s*=\s*["']([0-9a-f]{64})["']/.exec(idiotites)?.[1];
  const b64 = soma.replace(/\s+/g, '');
  if (ola.length > 1 || !sha || !b64) throw new Error('η σελίδα μέσα στο φύλλο δεν είναι σωστά γραμμένη');
  return { sha, b64 };
}

async function aposympiese(b64, orio) {
  const bytes = Uint8Array.from(atob(b64), x => x.charCodeAt(0));
  const roi = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), komatia = [];
  for (let synolo = 0; ;) {
    const { done, value } = await roi.read();
    if (done) return new Uint8Array(await new Blob(komatia).arrayBuffer());
    synolo += value.length;
    if (synolo > orio) { await roi.cancel(); return null; }
    komatia.push(value);
  }
}

/** SVG → το HTML της σελίδας, ελεγμένο με το sha256 του. null = το φύλλο δεν έχει σελίδα. */
export async function diavaseSelida(svg, { orio = ORIO_HTML } = {}) {
  const s = vresSelida(svg);
  if (!s) return null;
  if (typeof DecompressionStream !== 'function' || !globalThis.crypto?.subtle) throw new Error('η σελίδα θέλει νεότερη έκδοση του browser');
  let bytes;
  try { bytes = await aposympiese(s.b64, orio); } catch { throw new Error(ALLOIOMENO); }
  if (!bytes) throw new Error('η σελίδα είναι πολύ μεγάλη');
  const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (sha !== s.sha) throw new Error(ALLOIOMENO);
  return new TextDecoder().decode(bytes);
}

/** Το HTML με το CSP πρώτο από όλα, άρα ισχύει για ό,τι ακολουθεί. Το δεύτερο doctype της ίδιας της σελίδας το αγνοεί ο browser. */
export const meCsp = html => `<!doctype html><meta http-equiv="Content-Security-Policy" content="${CSP}">${html}`;

/** Το iframe της σελίδας, έτοιμο να μπει στο έγγραφο. Το sandbox μπαίνει πριν από το περιεχόμενο. */
export function plaisio(doc, html, titlos) {
  const f = doc.createElement('iframe');
  f.setAttribute('sandbox', SANDBOX);
  f.setAttribute('referrerpolicy', 'no-referrer');
  f.title = titlos;
  f.srcdoc = meCsp(html);
  return f;
}
