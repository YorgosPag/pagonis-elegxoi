// ΔΙΑΓ-02 (#431): κουμπί «Διαγραφή» (και πλήκτρο Delete) για το επιλεγμένο στοιχείο. ΔΕΝ σβήνει τίποτα: με επιβεβαίωση
// φτιάχνει την εντολή (entoles.js) και τη δίνει στη σελίδα (`grapse`), που γράφει το θέμα με themata_bcf.themaEntolis (όψη,
// στιγμιότυπο) στη βάση. Φέρον στοιχείο ⇒ η προειδοποίηση φαίνεται ΑΠΟ ΠΡΙΝ (title + data-fero) και μπαίνει πρώτη στην
// επιβεβαίωση. Ανενεργό χωρίς σύνδεση ή χωρίς ένα επιλεγμένο στοιχείο: aria-disabled + title με τον λόγο (WCAG 4.1.2), ώστε
// να το βρίσκει και να το διαβάζει το Tab. Το module δεν αγγίζει καθολικά της σελίδας: φτιάχνει στοιχεία με doxeio.ownerDocument.
import { mporeiNaZitisei, entoliApoStoixeio, keimenoEpivevaiosis, pliktroDiagrafis, PROEIDOPOIISI_FEROU } from './entoles.js';

export const KEIMENA_DIAGRAFIS = Object.freeze({
  koumpi: 'Διαγραφή',
  titlos: 'Αίτημα διαγραφής του στοιχείου (θέμα «Διαγραφή» για τον μελετητή)',
  egine: 'Γράφτηκε αίτημα διαγραφής.',
  apetyxe: 'Το αίτημα δεν γράφτηκε.',
});

const STYL_KOUMPI = 'font:inherit;padding:4px 10px;border-radius:4px;cursor:pointer;color:var(--ink,#1a1a1a);background:var(--paper,#ffffff);border:1px solid var(--line,#5f6368)';

/**
 * Το κουμπί μέσα στο `doxeio`.
 * @param epilegmena () => features του GLB που είναι επιλεγμένα ([{ gid, ifc, n?, fero?, ly? }])
 * @param syndedemenos () => boolean
 * @param orofos (feature) => όνομα ορόφου ή null (αλλιώς το ly του στοιχείου)
 * @param grapse async (entoli) => boolean: η σελίδα γράφει το θέμα (themaEntolis + βάση)
 * @param epivevaiosi (κείμενο) => boolean | Promise<boolean> (προεπιλογή: confirm του παραθύρου)
 * @param minima (κείμενο) => void: ανακοίνωση αποτελέσματος (π.χ. aria-live της σελίδας)
 * @returns {{ koumpi, ananeosi, pliktro, zitise, katastrofi }}
 */
export function diagrafiUI(doxeio, { epilegmena, syndedemenos, orofos = () => null, grapse, epivevaiosi, minima = () => {} }) {
  const doc = doxeio.ownerDocument;
  const win = doc.defaultView;
  const rotise = epivevaiosi ?? (k => (win?.confirm ? win.confirm(k) : false));
  const k = doc.createElement('button');
  k.type = 'button';
  k.className = 'v3-diagrafi';
  k.textContent = KEIMENA_DIAGRAFIS.koumpi;
  k.setAttribute('style', STYL_KOUMPI);
  doxeio.append(k);
  let trexei = false;

  const katastasi = () => {
    const ep = epilegmena() || [];
    const m = mporeiNaZitisei({ syndedemenos: !!syndedemenos(), epilegmena: ep });
    const entoli = m.ok ? entoliApoStoixeio(ep[0], { orofos: orofos(ep[0]) }) : null;
    return { ...m, entoli };
  };

  function ananeosi() {
    const s = katastasi();
    const energo = s.ok && !trexei;
    k.setAttribute('aria-disabled', energo ? 'false' : 'true');
    k.style.opacity = energo ? '' : '0.55';
    k.title = s.ok ? (s.entoli.fero ? `${KEIMENA_DIAGRAFIS.titlos}\n${PROEIDOPOIISI_FEROU}` : KEIMENA_DIAGRAFIS.titlos) : s.logos;
    if (s.entoli?.fero) k.dataset.fero = '1'; else delete k.dataset.fero;
    return s;
  }

  /** Ζητά διαγραφή του επιλεγμένου: επιβεβαίωση → grapse(entoli). @returns true μόνο αν γράφτηκε. */
  async function zitise() {
    const s = ananeosi();
    if (!s.ok || trexei) return false;
    if (!(await rotise(keimenoEpivevaiosis(s.entoli)))) return false;
    trexei = true;
    ananeosi();
    let ok = false;
    try { ok = (await grapse(s.entoli)) === true; } catch { ok = false; }
    trexei = false;
    ananeosi();
    minima(ok ? KEIMENA_DIAGRAFIS.egine : KEIMENA_DIAGRAFIS.apetyxe);
    return ok;
  }

  /** Για τον χειριστή πλήκτρων της σελίδας: Delete (όχι σε πεδίο κειμένου) ⇒ zitise. @returns true αν το πλήκτρο ήταν δικό μας. */
  function pliktro(ev) {
    if (!pliktroDiagrafis(ev)) return false;
    ev.preventDefault?.();
    zitise();
    return true;
  }

  const klik = () => { zitise(); };
  k.addEventListener('click', klik);
  ananeosi();
  return { koumpi: k, ananeosi, pliktro, zitise, katastrofi() { k.removeEventListener('click', klik); k.remove(); } };
}
