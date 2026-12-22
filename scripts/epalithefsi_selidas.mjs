// ΣΥΓΧ-ΕΠΑΛ-01 (#423): επαλήθευση της ζωντανής σελίδας μετά το deploy. Κατεβάζει το index.html και το meleti.html από
// το Hosting και συγκρίνει το sha256 τους με τα τοπικά αρχεία του public/. Η επαλήθευση κρίνει αν ανέβηκαν, όχι ο
// κωδικός εξόδου του firebase: μετά το release το firebase-tools μερικές φορές αργεί να κλείσει και πιάνει το όριο χρόνου.
//   node scripts/epalithefsi_selidas.mjs     μία γραμμή «✓ …» και κωδικός 0, ή «✗ …» και κωδικός 1
// Μόνο ανάγνωση (GET), κανένα κλειδί. Το firebase.json δίνει «Cache-Control: no-cache»· για σιγουριά και cache: 'no-store'
// και παράμετρος που αλλάζει σε κάθε κλήση.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ZONTANI = 'https://pagonis-elegxoi.web.app/';
export const ARXEIA = ['index.html', 'meleti.html'];
const ORIO_LIPSIS_MS = 20_000;
const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));

const sha = b => createHash('sha256').update(b).digest('hex');

/** Η διεύθυνση ενός αρχείου στη ζωντανή σελίδα: το index.html είναι η ρίζα. */
export function diefthynsi(arxeio, vasi = ZONTANI, tora = Date.now()) {
  const u = new URL(arxeio === 'index.html' ? '' : arxeio, vasi);
  u.searchParams.set('epalithefsi', String(tora));
  return u.href;
}

/** { ok, elegxthikan: [...], logos } · ποτέ δεν πετά σφάλμα. Αρχείο που δεν υπάρχει τοπικά δεν ελέγχεται (π.χ. έργο
 *  χωρίς μελέτες)· αν δεν υπάρχει κανένα, αποτυχία. */
export async function epalitheseSelida({ fetchFn = globalThis.fetch, publicDir = PUBLIC, vasi = ZONTANI, arxeia = ARXEIA, orioMs = ORIO_LIPSIS_MS } = {}) {
  const elegxthikan = [];
  for (const a of arxeia) {
    const topiko = join(publicDir, a);
    if (!existsSync(topiko)) continue;
    const anamenomeno = sha(readFileSync(topiko));
    let soma;
    try {
      const r = await fetchFn(diefthynsi(a, vasi), { cache: 'no-store', redirect: 'follow', signal: AbortSignal.timeout(orioMs) });
      if (!r.ok) return { ok: false, elegxthikan, logos: `${a}: HTTP ${r.status}` };
      soma = Buffer.from(await r.arrayBuffer());
    } catch (e) {
      return { ok: false, elegxthikan, logos: `${a}: η λήψη απέτυχε (${e?.message || e})` };
    }
    const zontano = sha(soma);
    if (zontano !== anamenomeno) {
      return { ok: false, elegxthikan, logos: `${a}: η ζωντανή σελίδα διαφέρει (${zontano.slice(0, 8)}… αντί ${anamenomeno.slice(0, 8)}…)` };
    }
    elegxthikan.push(`${a} ${anamenomeno.slice(0, 8)}…`);
  }
  if (!elegxthikan.length) return { ok: false, elegxthikan, logos: 'κανένα από τα ' + arxeia.join(', ') + ' δεν υπάρχει στο public/' };
  return { ok: true, elegxthikan, logos: '' };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const r = await epalitheseSelida();
  if (r.ok) console.log(`✓ ίδια με το public/: ${r.elegxthikan.join(', ')}`);
  else console.error(`✗ ${r.logos}`);
  process.exit(r.ok ? 0 : 1);
}
