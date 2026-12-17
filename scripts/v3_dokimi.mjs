// Τοπικός server για τη σελίδα-δοκιμή του viewer 3D (Φ1), ΜΟΝΟ στον υπολογιστή (127.0.0.1), χωρίς εξαρτήσεις:
//   node scripts/v3_dokimi.mjs kolokytha [θύρα]   →   http://127.0.0.1:8137/v3/dokimi.html?pigi=/_montelo/
// Σερβίρει το public/ και, στο /_montelo/, ΜΟΝΟ το montelo_3d_index.json και τα montelo_3d_*.glb του φακέλου "montela"
// του config.json. Τα μοντέλα ΔΕΝ μπαίνουν ποτέ στο public/ (ούτε αντίγραφο): διαβάζονται από τον φάκελό τους.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { RIZA, fakelosMontelon, kyrio } from './koina.mjs';

const TYPOI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.glb': 'model/gltf-binary', '.png': 'image/png', '.svg': 'image/svg+xml' };
export const MONTELO_ARXEIO = /^montelo_3d_(index\.json|[A-Za-z0-9_-]{1,20}\.glb)$/;

/** Διαδρομή URL → αρχείο, ή null (έξω από τη ρίζα, κρυφό, ή μη επιτρεπτό αρχείο μοντέλου). */
export function arxeioGia(url, publicRiza, fMontelon) {
  let p;
  try { p = decodeURIComponent(new URL(url, 'http://x').pathname); } catch { return null; }
  if (p.startsWith('/_montelo/')) {
    const onoma = p.slice('/_montelo/'.length);
    return fMontelon && MONTELO_ARXEIO.test(onoma) ? join(fMontelon, onoma) : null;
  }
  if (p.endsWith('/')) p += 'index.html';
  const f = normalize(join(publicRiza, p));
  if (!f.startsWith(publicRiza + sep)) return null;
  // κρυφά (.git, .katastasi, …): ΜΕΤΑ το normalize και με ΚΑΙ τα δύο διαχωριστικά (στα Windows και το «\» χωρίζει)
  return f.slice(publicRiza.length + 1).split(/[\\/]/).some(m => m.startsWith('.')) ? null : f;
}

// μόνο όταν τρέχει ως πρόγραμμα (τα τεστ εισάγουν το arxeioGia χωρίς να ξεκινά server)
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) kyrio(([ergo, thyra = '8137']) => {
  const PUBLIC = join(RIZA, 'public'), fM = fakelosMontelon(ergo);
  if (!fM) throw new Error(`το έργο «${ergo}» δεν έχει "montela" στο config.json`);
  createServer((req, res) => {
    const f = arxeioGia(req.url, PUBLIC, fM);
    let st = null;
    try { st = f && statSync(f); } catch { st = null; }
    if (!st?.isFile()) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('δεν βρέθηκε'); return; }
    res.writeHead(200, { 'content-type': TYPOI[extname(f).toLowerCase()] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-cache' });
    createReadStream(f).pipe(res);
  }).listen(Number(thyra), '127.0.0.1', () => console.log(`✓ http://127.0.0.1:${thyra}/v3/dokimi.html?pigi=/_montelo/   (Ctrl+C για τέλος)`));
});
