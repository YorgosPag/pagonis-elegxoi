// Αυτόματος συγχρονισμός (GitOps) του φακέλου C:\pagonis-elegxoi με το origin/main (ΡΟΗ-01).
// Τον καλεί το egkriseis_telegram.mjs αμέσως μετά από κάθε έγκριση και κάθε 15' (φύλακας: ένα merge από το GitHub Mobile
// δεν περνά από το bot). Κάνει ΜΟΝΟ fast-forward, όπως ένα `git pull --ff-only`: ποτέ merge commit, rebase, reset ή stash.
// Ενημερώνει ΜΟΝΟ αν ισχύουν όλα:
//   · κλάδος = main
//   · καμία αλλαγή σε αρχείο του git. Τα αρχεία εκτός git (π.χ. HANDOFF.md) ΔΕΝ μετρούν, όπως στο git, στο Flux και στο
//     Argo CD. Αν κάποιο από αυτά θα σβηνόταν από αρχείο του main, το git αρνείται το fast-forward χωρίς να αλλάξει τίποτα,
//     και αυτό αναφέρεται ως εμπόδιο.
//   · κανένας γύρος του αυτόματου ανεβάσματος (.katastasi/lock). Τον ίδιο φάκελο κλειδώνει και ο συγχρονισμός όσο τρέχει,
//     άρα το sygxronismos.mjs δεν ξεκινά ποτέ πάνω σε μισό pull.
//   · το τοπικό main είναι πρόγονος του origin/main (κανένα τοπικό commit).
// Αλλιώς δεν αλλάζει τίποτα και στέλνεται ΜΙΑ ειδοποίηση ανά αιτία· ίδια αιτία στον επόμενο γύρο → κανένα νέο μήνυμα.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const KLADOS = 'main';
/** Ίδιο όριο με το KLEIDARIA_MS του sygxronismos.mjs (το ελέγχει τεστ): πιο παλιά κλειδαριά = κόλλησε, αγνοείται. */
export const KLEIDARIA_MS = 15 * 60_000;
export const KATHE_MS = 15 * 60_000;
/** Όταν ο γύρος βρήκε κλειδαριά (τρέχει ανέβασμα) δεν μετρά ως συγχρονισμός: ξαναδοκιμάζει μετά από τόσο, δηλαδή στον επόμενο γύρο του
 *  bot. Αλλάζει με το `sygxronismos_kleidaria_s` (5–900) στο egkriseis_telegram.json. */
export const META_KLEIDARIA_MS = 30_000;
export const metaKleidariaApoRythmiseis = rythmiseis => {
  const s = Number(rythmiseis?.sygxronismos_kleidaria_s);
  return Number.isFinite(s) && s >= 5 && s <= 900 ? Math.round(s * 1000) : META_KLEIDARIA_MS;
};
/** Σε πόσο ξανατρέχει, από το αποτέλεσμα του sygxronise (null = σφάλμα). */
export const diastimaMeta = (s, metaKleidaria = META_KLEIDARIA_MS) => (s?.apotelesma === 'kleidaria' ? metaKleidaria : KATHE_MS);

/** Πότε τρέχει ο συγχρονισμός: αμέσως μετά από έγκριση, και αλλιώς αν πέρασε το διάστημα από τον τελευταίο (0 = ποτέ → τώρα). */
export const prepeiSygxronismos = (apotelesmata, teleytaio, tora = Date.now(), diastima = KATHE_MS) =>
  apotelesmata.includes('egkrithike') || tora - teleytaio >= diastima;

/** Ήρθε νέος κώδικας των scripts; Τότε η διεργασία που τρέχει κρατά τον ΠΑΛΙΟ στη μνήμη και πρέπει να ξαναξεκινήσει. */
export const xreiazetaiEpanekkinisi = allaxan => (allaxan || []).some(f => /^scripts\/[^/]+\.mjs$/.test(f));

/** BOT-ΕΠΑΝ-01: αποτύπωμα (sha256) του κώδικα που φορτώνει το bot = όλα τα scripts/*.mjs (όνομα + περιεχόμενο,
 *  ταξινομημένα). Τα τεστ (scripts/__tests__) δεν μετρούν, όπως στο xreiazetaiEpanekkinisi. */
export function apotypomaKodika(riza) {
  const fakelos = join(riza, 'scripts');
  const h = createHash('sha256');
  for (const f of readdirSync(fakelos).filter(f => f.endsWith('.mjs')).sort()) {
    h.update(f); h.update('\0');
    try { h.update(readFileSync(join(fakelos, f))); } catch { h.update('?'); }   // σβήστηκε στο μεταξύ: μετρά ως αλλαγή
    h.update('\0');
  }
  return h.digest('hex');
}

/** BOT-ΕΠΑΝ-01: φύλακας του κώδικα, όπως το «watch» του nodemon / PM2. Κρατά το αποτύπωμα της εκκίνησης· allaxe() = true
 *  όταν τα scripts/*.mjs στον δίσκο διαφέρουν από αυτά που φορτώθηκαν, ΟΠΟΙΟΣ κι αν τα άλλαξε (ο συγχρονισμός του bot, άλλη
 *  διεργασία ή χειροκίνητο pull). Γιατί χρειάζεται: τον φάκελο τον προωθούσε άλλη διεργασία, το bot έβλεπε μόνο «ενήμερος» /
 *  «αλλαγές» και δεν ξαναξεκινούσε ποτέ. Ζητά το ΙΔΙΟ νέο αποτύπωμα σε `stathera` συνεχόμενους ελέγχους, ώστε να μην
 *  ξαναξεκινήσει πάνω σε μισό pull. apotypoma = συνάρτηση (για τα τεστ). */
export function fylakasKodika({ apotypoma, stathera = 2 }) {
  const arxiko = apotypoma();
  let teleytaio = arxiko, fores = 0;
  return {
    allaxe() {
      let tora;
      try { tora = apotypoma(); } catch { return false; }   // φάκελος που δεν διαβάζεται τώρα: ξαναδοκιμάζει στον επόμενο γύρο
      if (tora === arxiko) { teleytaio = tora; fores = 0; return false; }
      fores = tora === teleytaio ? fores + 1 : 1;
      teleytaio = tora;
      return fores >= stathera;
    },
  };
}

/** git μέσα στον φάκελο. Επιστρέφει { ok, out, err }· δεν πετά ποτέ. */
export const gitSe = riza => args => {
  const r = spawnSync('git', args, { cwd: riza, encoding: 'utf8', windowsHide: true });
  // trimEnd, όχι trim: το porcelain ξεκινά με κενό (« M a.txt») και το trim έκοβε το όνομα του αρχείου
  return { ok: r.status === 0, out: (r.stdout || '').trimEnd(), err: (r.stderr || r.error?.message || '').trim() };
};

/** Μνήμη της τελευταίας αιτίας που ειδοποιήθηκε, σε αρχείο JSON. */
export function mnimiArxeio(arxeio) {
  return {
    diavase: () => { try { return JSON.parse(readFileSync(arxeio, 'utf8')).aitia || null; } catch { return null; } },
    grapse: aitia => writeFileSync(arxeio, JSON.stringify({ aitia, pote: new Date().toISOString() })),
  };
}

/** Η κλειδαριά του αυτόματου ανεβάσματος· null = την κρατά άλλος. */
function pareKleidaria(kl) {
  mkdirSync(join(kl, '..'), { recursive: true });
  if (existsSync(kl) && Date.now() - statSync(kl).mtimeMs > KLEIDARIA_MS) rmSync(kl, { force: true });
  try { return openSync(kl, 'wx'); } catch (e) {
    if (e.code === 'EEXIST') return null;
    throw e;
  }
}

const empodio = (aitia, keimeno) => ({ apotelesma: 'empodio', aitia, keimeno });

/** Οι έλεγχοι και το fast-forward, με την κλειδαριά ήδη στο χέρι. */
export function elegxeKaiProothise(git) {
  const k = git(['symbolic-ref', '--quiet', '--short', 'HEAD']);
  if (!k.ok || k.out !== KLADOS) return empodio('klados', `δεν είναι στον κλάδο ${KLADOS} (είναι: ${k.out || 'αποσυνδεδεμένο HEAD'})`);
  const st = git(['status', '--porcelain', '--untracked-files=no']);
  if (!st.ok) return empodio('git', `git status: ${st.err}`);
  if (st.out) {
    const arxeia = st.out.split('\n').map(g => g.slice(3));
    return empodio('allages', `έχει αδέσμευτες αλλαγές σε αρχεία του git: ${arxeia.slice(0, 5).join(', ')}${arxeia.length > 5 ? ` (+${arxeia.length - 5})` : ''}`);
  }
  const f = git(['fetch', '--quiet', 'origin', KLADOS]);
  if (!f.ok) return empodio('fetch', `το git fetch απέτυχε: ${f.err.slice(0, 200)}`);
  const topiko = git(['rev-parse', 'HEAD']).out;
  const apomakro = git(['rev-parse', `origin/${KLADOS}`]).out;
  if (!topiko || !apomakro) return empodio('git', 'δεν διαβάστηκε το HEAD ή το origin/main');
  if (topiko === apomakro) return { apotelesma: 'enimeros', commit: topiko };
  if (!git(['merge-base', '--is-ancestor', 'HEAD', `origin/${KLADOS}`]).ok) {
    return empodio('apoklisi', `το τοπικό main έχει commits που δεν είναι στο GitHub (${topiko.slice(0, 7)})`);
  }
  const m = git(['merge', '--ff-only', '--quiet', `origin/${KLADOS}`]);
  if (!m.ok) return empodio('merge', `το git αρνήθηκε το fast-forward: ${m.err.slice(0, 300)}`);
  const allaxan = git(['diff', '--name-only', topiko, apomakro]).out.split('\n').filter(Boolean);
  return { apotelesma: 'enimerothike', apo: topiko, commit: apomakro, titlos: git(['log', '-1', '--format=%s']).out, allaxan };
}

/** Ένας γύρος συγχρονισμού. d = { riza, git?, kleidaria?, mnimi: {diavase, grapse}, steile: async text, log }. */
export async function sygxronise(d) {
  const git = d.git || gitSe(d.riza);
  const kl = d.kleidaria || join(d.riza, '.katastasi', 'lock');
  const fd = pareKleidaria(kl);
  if (fd === null) {
    d.log('συγχρονισμός φακέλου: τρέχει ανέβασμα, αναβάλλεται για τον επόμενο γύρο');
    return { apotelesma: 'kleidaria' };
  }
  let r;
  try { r = elegxeKaiProothise(git); } finally { closeSync(fd); rmSync(kl, { force: true }); }
  if (r.apotelesma === 'enimeros') { if (d.mnimi.diavase()) d.mnimi.grapse(null); return r; }
  if (r.apotelesma === 'enimerothike') {
    d.mnimi.grapse(null);
    d.log(`συγχρονισμός φακέλου: ${r.apo.slice(0, 7)} → ${r.commit.slice(0, 7)}`);
    await d.steile(`🔄 Ο φάκελος ενημερώθηκε στο ${r.commit.slice(0, 7)}: ${r.titlos}`).catch(e => d.log(`✗ ειδοποίηση: ${e.message}`));
    return r;
  }
  d.log(`συγχρονισμός φακέλου: δεν έγινε (${r.aitia}) — ${r.keimeno}`);
  if (d.mnimi.diavase() === r.aitia) return { ...r, eidopoiithike: false };
  try {
    await d.steile(`⚠️ Ο φάκελος ${d.riza} ΔΕΝ ενημερώθηκε με το GitHub: ${r.keimeno}.\nΔεν άλλαξε τίποτα· ξαναδοκιμάζω κάθε 15'.`);
  } catch (e) { d.log(`✗ ειδοποίηση: ${e.message}`); return { ...r, eidopoiithike: false }; }
  d.mnimi.grapse(r.aitia);   // μόνο αφού έφυγε το μήνυμα: αν το Telegram δεν απάντησε, ξαναστέλνεται στον επόμενο γύρο
  return { ...r, eidopoiithike: true };
}
