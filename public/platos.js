// ΠΛΑΤΟΣ-01 (εισιτήριο 112, φάση 1): δύο κουμπιά στη μπάρα της σελίδας ελέγχων.
//  · «Πάνελ»: κλείνει / ανοίγει το δεξί πάνελ (<aside>)· η επιλογή μένει στο localStorage.
//  · «Πλήρης οθόνη»: η προβολή (κάτοψη / 3D, το .pw) σε πλήρη οθόνη με το Fullscreen API· έξοδος με Esc ή με το κουμπί
//    «Έξοδος» μέσα στην προβολή.
// Κανένα νούμερο ή λογική ελέγχων δεν αλλάζει. Καμία καθολική μεταβλητή: όλα από το έγγραφο που δίνεται.

export const KLEIDI = 'elegxoi.pannel';

/** Αποθήκευση με ασφάλεια: σε ιδιωτική περιήγηση ή με κλειστά cookies το localStorage ρίχνει σφάλμα· τότε απλώς δεν θυμάται. */
function asfalis(storage) {
  return {
    pare: k => { try { return storage?.getItem(k) ?? null; } catch { return null; } },
    vale: (k, v) => { try { storage?.setItem(k, v); } catch { /* δεν θυμάται, η σελίδα δουλεύει */ } },
  };
}

function koumpi(doc, keimeno, titlos) {
  const b = doc.createElement('button');
  b.type = 'button';
  b.textContent = keimeno;
  b.title = titlos;
  return b;
}

/**
 * Βάζει τα κουμπιά στη μπάρα. doc: το έγγραφο της σελίδας.
 * storage: προεπιλογή το localStorage του παραθύρου του εγγράφου (στα τεστ, ό,τι θέλουμε).
 * Επιστρέφει { pannel(anoixto?) → boolean, plirisOthoni() → Promise, riza } ή null αν η σελίδα δεν έχει <main>.
 */
export function platos(doc, { storage, kleidi = KLEIDI } = {}) {
  const main = doc.querySelector('main');
  if (!main) return null;
  const aside = main.querySelector(':scope > aside');
  const provoli = main.querySelector('.pw');
  const bar = doc.querySelector('.bar .in') || main.parentElement;
  const mnimi = asfalis(storage === undefined ? (() => { try { return doc.defaultView?.localStorage; } catch { return null; } })() : storage);

  const riza = doc.createElement('div');
  riza.className = 'fl';
  riza.id = 'platos';
  riza.setAttribute('role', 'group');
  riza.setAttribute('aria-label', 'Διάταξη σελίδας');

  const bPannel = koumpi(doc, 'Πάνελ', 'Δεξί πάνελ (πληροφορίες, πίνακες): άνοιγμα / κλείσιμο');
  const bOthoni = koumpi(doc, 'Πλήρης οθόνη', 'Η προβολή σε όλη την οθόνη· έξοδος με Esc');
  bPannel.dataset.platos = 'pannel'; bOthoni.dataset.platos = 'othoni';   // από εδώ τα βρίσκει το μητρώο εντολών (εικονίδιο, tooltip)
  riza.append(bPannel, bOthoni);
  bar.append(riza);

  // ---- δεξί πάνελ ----
  const pannel = anoixto => {
    const nai = anoixto ?? main.classList.contains('platos-xoris-pannel');
    main.classList.toggle('platos-xoris-pannel', !nai);
    bPannel.setAttribute('aria-pressed', String(nai));
    mnimi.vale(kleidi, nai ? 'anoixto' : 'kleisto');
    // η κάτοψη και το 3D ξαναμετρούν το πλάτος τους (ίδιο συμβάν με το άνοιγμα του παραθύρου)
    doc.defaultView?.dispatchEvent(new doc.defaultView.Event('resize'));
    return nai;
  };
  if (aside) {
    const arxi = mnimi.pare(kleidi) !== 'kleisto';
    main.classList.toggle('platos-xoris-pannel', !arxi);
    bPannel.setAttribute('aria-pressed', String(arxi));
    bPannel.addEventListener('click', () => pannel());
  } else bPannel.hidden = true;

  // ---- πλήρης οθόνη ----
  let exodos = null;
  const mesa = () => !!provoli && doc.fullscreenElement === provoli;
  const enimerose = () => {
    const nai = mesa();
    bOthoni.setAttribute('aria-pressed', String(nai));
    if (nai) exodos?.focus();
    doc.defaultView?.dispatchEvent(new doc.defaultView.Event('resize'));
  };
  const plirisOthoni = async () => {
    if (!provoli || !doc.fullscreenEnabled) return false;
    if (mesa()) await doc.exitFullscreen();
    else await provoli.requestFullscreen();
    return mesa();
  };
  if (provoli && doc.fullscreenEnabled) {
    exodos = koumpi(doc, 'Έξοδος', 'Έξοδος από την πλήρη οθόνη (Esc)');
    exodos.className = 'platos-exodos';
    exodos.addEventListener('click', () => { if (mesa()) doc.exitFullscreen(); });
    provoli.append(exodos);
    bOthoni.setAttribute('aria-pressed', 'false');
    bOthoni.addEventListener('click', () => { plirisOthoni().catch(() => {}); });
    doc.addEventListener('fullscreenchange', enimerose);
  } else bOthoni.hidden = true;

  if (bPannel.hidden && bOthoni.hidden) riza.hidden = true;
  return { pannel, plirisOthoni, riza };
}
