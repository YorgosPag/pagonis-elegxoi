// 3D-ΟΡΟΦ-04 (#344): κουμπί «Αχνός όροφος» της γραμμής εργαλείων 3D, με επιλογή Πάνω / Κάτω.
// Απόφαση Γιώργου 22/12/2026: ο αχνός όροφος «γεμίζει πάλι από πάνω» → ΚΛΕΙΣΤΟΣ από προεπιλογή, ανοίγει με κουμπί. Όπως η
// απομόνωση του Revit (δεν δείχνει τίποτε άλλο) και το Ghost Story του ArchiCAD (ένας όροφος, πάνω ή κάτω, με διακόπτη).
// Η σχεδίαση είναι του fantasmata.js (v3.fantasmataTropos)· εδώ μόνο η κατάσταση, η αποθήκευση και τα κουμπιά.
// Ενεργό μόνο σε «Μόνο» / «Ως εδώ»· σε «Όλο» δεν υπάρχει όροφος από πάνω ή από κάτω που να λείπει. Σε «Ως εδώ» ο όροφος από
// κάτω φαίνεται ήδη, οπότε το «Κάτω» δεν έχει νόημα. Η επιλογή μένει στο localStorage (ίδια σε κάθε άνοιγμα της σελίδας).

export const KLEIDI_AXNOU = 'pagonis:axnosOrofos';
export const ARXIKO_AXNOU = Object.freeze({ energo: false, kateuthynsi: 'panw' });

/** Η αποθηκευμένη κατάσταση από το κείμενο του localStorage· ό,τι άκυρο → αρχική (κλειστό, Πάνω). */
export function diavaseAxno(keimeno) {
  let o = null;
  try { o = JSON.parse(keimeno ?? 'null'); } catch { o = null; }
  if (!o || typeof o !== 'object') return { ...ARXIKO_AXNOU };
  return { energo: o.energo === true, kateuthynsi: o.kateuthynsi === 'kato' ? 'kato' : 'panw' };
}

/** Ο τρόπος του fantasmata.js: 'off' όταν είναι κλειστό, αλλιώς 'panw' / 'kato'. */
export function troposAxnou(k) {
  return k?.energo === true ? (k.kateuthynsi === 'kato' ? 'kato' : 'panw') : 'off';
}

/** Ό,τι χρειάζεται κάθε κουμπί: πατημένο, ανενεργό, τίτλος. Σε «Όλο» όλα ανενεργά· σε «Ως εδώ» ανενεργό το «Κάτω». */
export function koumpiaAxnou(k, leitourgia) {
  const olo = leitourgia === 'all', energo = k.energo === true && !olo;
  const giaOlo = 'Με «Όλο» φαίνονται όλοι οι όροφοι: ο αχνός όροφος χρειάζεται «Μόνο» ή «Ως εδώ»';
  return {
    on: {
      pressed: k.energo === true, disabled: olo,
      title: olo ? giaOlo : 'Αχνός όροφος: δείχνει αχνά, με λίγες γραμμές, τον όροφο ακριβώς από πάνω ή από κάτω (όπως το Ghost Story)',
    },
    panw: { pressed: k.kateuthynsi !== 'kato', disabled: !energo, title: olo ? giaOlo : 'Αχνός ο όροφος ακριβώς από πάνω' },
    kato: {
      pressed: k.kateuthynsi === 'kato', disabled: !energo || leitourgia === 'upto',
      title: olo ? giaOlo : leitourgia === 'upto' ? 'Με «Ως εδώ» ο όροφος από κάτω φαίνεται ήδη· διάλεξε «Μόνο»' : 'Αχνός ο όροφος ακριβώς από κάτω',
    },
  };
}

/** Η επόμενη κατάσταση μετά από κλικ στο κουμπί `ti` ('on' | 'panw' | 'kato'). */
export function metaKlik(k, ti) {
  if (ti === 'on') return { ...k, energo: !k.energo };
  if (ti === 'panw' || ti === 'kato') return { ...k, kateuthynsi: ti };
  return k;
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Τα κουμπιά ως HTML (ίδια μορφή με τα υπόλοιπα της γραμμής 3D: button με aria-pressed). */
export function htmlAxnou(k, leitourgia) {
  const kp = koumpiaAxnou(k, leitourgia);
  const b = (ti, keimeno) => `<button type="button" data-ax="${ti}" aria-pressed="${kp[ti].pressed}"${kp[ti].disabled ? ' disabled' : ''} title="${esc(kp[ti].title)}">${keimeno}</button>`;
  return b('on', 'Αχνός όροφος') + b('panw', 'Πάνω') + b('kato', 'Κάτω');
}

/**
 * Συνδέει τα κουμπιά μέσα στο `gonios` (π.χ. <div class="fl pk" id="v3axnos" role="group" aria-label="Αχνός όροφος">) με τον
 * viewer: εφαρμόζει την αποθηκευμένη κατάσταση, ακούει το «orofoi» για τη λειτουργία, γράφει κάθε αλλαγή στο localStorage.
 * Επιστρέφει { katastasi(), katastrofi() }.
 */
export function axnosOrofosUI(gonios, v3, { apothiki = globalThis.localStorage, kleidi = KLEIDI_AXNOU } = {}) {
  let k = diavaseAxno((() => { try { return apothiki?.getItem(kleidi); } catch { return null; } })());
  let leitourgia = v3.leitourgia;
  gonios.innerHTML = htmlAxnou(k, leitourgia);
  gonios.hidden = false;
  const enimerose = () => {
    const kp = koumpiaAxnou(k, leitourgia);
    for (const b of gonios.querySelectorAll('[data-ax]')) {
      const x = kp[b.dataset.ax]; if (!x) continue;
      b.setAttribute('aria-pressed', String(x.pressed)); b.disabled = x.disabled; b.title = x.title;
    }
  };
  const efarmose = () => { v3.fantasmataTropos(troposAxnou(k)); enimerose(); };
  const klik = e => {
    const b = e.target?.closest?.('[data-ax]');
    if (!b || b.disabled) return;
    k = metaKlik(k, b.dataset.ax);
    try { apothiki?.setItem(kleidi, JSON.stringify(k)); } catch { /* χωρίς τοπική αποθήκη: μόνο ως το κλείσιμο */ }
    efarmose();
  };
  gonios.addEventListener('click', klik);
  const xeEgrafi = v3.on('orofoi', e => { if (e?.leitourgia && e.leitourgia !== leitourgia) { leitourgia = e.leitourgia; enimerose(); } });
  efarmose();
  return {
    katastasi: () => ({ ...k, leitourgia, tropos: troposAxnou(k) }),
    katastrofi() { gonios.removeEventListener('click', klik); xeEgrafi?.(); gonios.innerHTML = ''; gonios.hidden = true; },
  };
}
