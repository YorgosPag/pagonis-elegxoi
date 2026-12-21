// ΕΚΔ-02 (εισιτήριο 139): η έκδοση του ΚΩΔΙΚΑ της σελίδας, γραμμένη αυτόματα στο deploy, τίποτα με το χέρι.
// Πριν από κάθε `firebase deploy` του hosting, το sygxronismos.mjs γράφει το public/ekdosi.json:
//   { "sha": <commit του repository, 40 χαρακτήρες>, "kladi": <κλάδος ή null>, "ora": <ώρα του deploy, ISO> }
// Το ekdosi.json δεν μπαίνει στο git (.gitignore) και δεν μετρά στο «άλλαξε το public/;» (αλλιώς κάθε γύρος θα έκανε deploy).
// Το commit διαβάζεται από τα αρχεία του .git, χωρίς διεργασία (Κ-102): κατάλογος .git ή αρχείο «gitdir:» (worktree),
// HEAD → ref → αρχείο του ref ή packed-refs· HEAD χωρίς κλάδο (detached) = το sha του ίδιου.
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const ARXEIO_EKDOSIS = 'ekdosi.json';
const SHA_RE = /^[0-9a-f]{40}$/;

const diavase = a => { try { return readFileSync(a, 'utf8'); } catch { return null; } };

/** Ο φάκελος git του repository (για worktree: ο δικός του φάκελος και ο κοινός). null = δεν είναι repository. */
function fakeloiGit(riza) {
  const g = join(riza, '.git');
  if (!existsSync(g)) return null;
  if (statSync(g).isDirectory()) return { idios: g, koinos: g };
  const m = /^gitdir:\s*(.+?)\s*$/m.exec(diavase(g) ?? '');
  if (!m) return null;
  const idios = resolve(riza, m[1]);
  const k = diavase(join(idios, 'commondir'));
  return { idios, koinos: k ? resolve(idios, k.trim()) : idios };
}

/** Το sha ενός ref (π.χ. refs/heads/main): πρώτα το αρχείο του, μετά το packed-refs. */
function shaRef(f, ref) {
  for (const fak of [f.idios, f.koinos]) {
    const s = diavase(join(fak, ref))?.trim();
    if (s && SHA_RE.test(s)) return s;
  }
  for (const grammi of (diavase(join(f.koinos, 'packed-refs')) ?? '').split(/\r?\n/)) {
    const [s, r] = grammi.trim().split(/\s+/);
    if (r === ref && SHA_RE.test(s ?? '')) return s;
  }
  return null;
}

/** Το commit του HEAD και ο κλάδος του: { sha, kladi } ή null (όχι repository / άγνωστο ref). */
export function shaApoGit(riza) {
  const f = fakeloiGit(riza);
  if (!f) return null;
  const head = diavase(join(f.idios, 'HEAD'))?.trim();
  if (!head) return null;
  if (SHA_RE.test(head)) return { sha: head, kladi: null };
  const m = /^ref:\s*(refs\/\S+)$/.exec(head);
  if (!m) return null;
  const sha = shaRef(f, m[1]);
  return sha ? { sha, kladi: m[1].replace(/^refs\/heads\//, '') } : null;
}

/** Γράφει το public/ekdosi.json πριν από το deploy. Άγνωστο commit ⇒ σβήνει το παλιό (καμία λάθος ένδειξη) και επιστρέφει null. */
export function grapseEkdosiKodika(publicF, riza, tora = new Date()) {
  const arxeio = join(publicF, ARXEIO_EKDOSIS);
  const g = shaApoGit(riza);
  if (!g) { rmSync(arxeio, { force: true }); return null; }
  const ekdosi = { sha: g.sha, kladi: g.kladi, ora: tora.toISOString() };
  writeFileSync(arxeio, `${JSON.stringify(ekdosi, null, 2)}\n`);
  return ekdosi;
}

/** Όπως η `grapseEkdosiKodika`, αλλά ποτέ δεν ρίχνει: αποτυχία εγγραφής ⇒ {ekdosi: null, sfalma} και το deploy γίνεται χωρίς ένδειξη
 *  (αλλιώς το `ekkremei_selida` θα μπλόκαρε το deploy σε κάθε γύρο για ένα βοηθητικό αρχείο). */
export function asfalesGrapseEkdosiKodika(publicF, riza, tora = new Date()) {
  try { return { ekdosi: grapseEkdosiKodika(publicF, riza, tora), sfalma: null }; }
  catch (e) {
    try { rmSync(join(publicF, ARXEIO_EKDOSIS), { force: true }); } catch { /* καμία λάθος (παλιά) ένδειξη */ }
    return { ekdosi: null, sfalma: e?.message ?? String(e) };
  }
}
