// ΕΚΔ-02 (εισιτήριο 139): δεύτερη ένδειξη έκδοσης, για τον ΚΩΔΙΚΑ της σελίδας.
//  · «Δεδομένα: …» = η έκδοση του μοντέλου (όπως σήμερα, από τα δεδομένα του έργου).
//  · «Κώδικας: ηη/μμ ωω:λλ · abc1234» = ώρα του deploy και commit, από το ekdosi.json που γράφει αυτόματα
//    το sygxronismos.mjs πριν από κάθε deploy (scripts/ekdosi_kodika.mjs)· τίποτα με το χέρι.
// Το πλήρες SHA στο title του κουμπιού, και στον διάλογο «Ιστορικό εκδόσεων» σύνδεσμος στο commit.
// Χωρίς ekdosi.json (π.χ. τοπικά) ή με λάθος περιεχόμενο: καμία ένδειξη, κανένα σφάλμα. Καμία καθολική μεταβλητή.

export const ARXEIO = 'ekdosi.json';
export const URL_COMMIT = 'https://github.com/YorgosPag/pagonis-elegxoi/commit/';
const SHA_RE = /^[0-9a-f]{40}$/;
const ORA = new Intl.DateTimeFormat('el-GR', {
  timeZone: 'Europe/Athens', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** Έγκυρο περιεχόμενο του ekdosi.json; (sha 40 δεκαεξαδικοί, ώρα που διαβάζεται) */
export function egkyri(e) {
  return !!e && typeof e === 'object' && SHA_RE.test(e.sha ?? '') && typeof e.ora === 'string' && !Number.isNaN(Date.parse(e.ora));
}

/** «ηη/μμ ωω:λλ» σε ώρα Ελλάδας. */
export function oraKeimeno(iso) {
  const m = Object.fromEntries(ORA.formatToParts(new Date(iso)).map(p => [p.type, p.value]));
  return `${m.day}/${m.month} ${m.hour}:${m.minute}`;
}

/** «Κώδικας: ηη/μμ ωω:λλ · abc1234» */
export function keimenoKodika({ sha, ora }) {
  return `Κώδικας: ${oraKeimeno(ora)} · ${sha.slice(0, 7)}`;
}

/** Γράφει την ένδειξη στη σελίδα (κουμπί #ver και διάλογος #vd). Επιστρέφει true αν μπήκε. */
export function deixeEkdosi(doc, e) {
  if (!egkyri(e)) return false;
  const ver = doc.getElementById('ver');
  if (!ver) return false;
  const keim = keimenoKodika(e);
  let s = doc.getElementById('verk');
  if (!s) { s = doc.createElement('small'); s.id = 'verk'; ver.append(s); }
  s.textContent = keim;
  ver.title = `Κώδικας: commit ${e.sha}${e.kladi ? ` (${e.kladi})` : ''}`;
  const vdf = doc.getElementById('vdf');
  if (vdf) {
    let p = doc.getElementById('vdk');
    if (!p) { p = doc.createElement('p'); p.id = 'vdk'; p.className = 'vdf'; vdf.after(p); }
    const a = doc.createElement('a');
    a.href = URL_COMMIT + e.sha;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = e.sha;
    p.replaceChildren(`${keim} — commit `, a);
  }
  return true;
}

/** Διαβάζει το ekdosi.json (χωρίς cache) και δείχνει την ένδειξη. Αποτυχία = σιωπηλά false. */
export async function ekdosiKodika(doc, { fortose } = {}) {
  try {
    const f = fortose ?? (async () => {
      const r = await doc.defaultView.fetch(new URL(ARXEIO, doc.baseURI), { cache: 'no-store' });
      return r.ok ? r.json() : null;
    });
    return deixeEkdosi(doc, await f());
  } catch { return false; }
}
