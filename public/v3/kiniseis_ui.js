// ΚΙΝ-02: κουμπιά «Ρολά» και «Έπιπλα» στις δύο σελίδες (ΕΛΕΓΧΟΙ.html, meleti.html), ένα κοινό module (μία πηγή).
// Κάθε ομάδα: 0 / 50 / 100 %, ολισθητής, και λίστα «Χωρίς πηγή» (μέρη που δεν κινούνται, με λόγο) μέσα σε <details>.
// Ελεγκτές: skiastraOrofon (skiastra_ifc.js) και epiplaOrofon (epipla_ifc.js)· ενημέρωση στο γεγονός 'orofoi' του v3.
// Πρότυπο: WAI-ARIA toggle buttons (aria-pressed), native <input type=range> και <details> (πληκτρολόγιο, WCAG 2.1.1).

/** Ποσοστό 0–1 → ακέραιο 0–100 για τον ολισθητή. */
export const posostoApoT = t => Math.round(Math.min(1, Math.max(0, Number(t) || 0)) * 100);

/** Μία γραμμή της λίστας «Χωρίς πηγή» (κείμενο, ποτέ HTML)· ένα ρολό / έπιπλο με πολλά μέρη γράφει πόσα (ΚΙΝ-04). */
export const grammiChoris = x => `${x.orofos} · ${x.onoma || x.gid}${x.plithos > 1 ? ` (${x.plithos} μέρη)` : ''}: ${x.logos}`;

/** ΚΙΝ-04 (εισιτήριο 711): οι ίδιες γραμμές μία φορά, με «× N» όταν επαναλαμβάνονται. Σειρά: η πρώτη εμφάνιση. */
export function grammesChoris(l) {
  const m = new Map();
  for (const x of l) { const g = grammiChoris(x); m.set(g, (m.get(g) || 0) + 1); }
  return [...m].map(([g, n]) => (n > 1 ? `${g} × ${n}` : g));
}

/**
 * ΚΙΝ-04 (εισιτήριο 711): η σύνοψη πάνω από τη λίστα μετρά ρολά / έπιπλα (μία εγγραφή = ένα), όχι διακριτές γραμμές: 7 ίδια ρολά = 7.
 * `onomata` = [ενικός, πληθυντικός]. Π.χ. «Χωρίς πηγή (7): 7 ρολά χωρίς άρθρωση».
 * Όσα κινούνται με τη γεωμετρία του μοντέλου (`kineitai`) μετρούν χωριστά: έχουν λόγο στη λίστα, αλλά δεν είναι «χωρίς πηγή».
 * Το ίδιο όσα σχεδιάζονται από τις παραμέτρους του τύπου μόνο με τυπικά φυλλαράκια (`stoiva`).
 */
export function synopsiChoris(l, [ena, polla] = ['στοιχείο', 'στοιχεία']) {
  const m = l.filter(x => x.kineitai).length, t = l.filter(x => x.stoiva && !x.kineitai).length, xoris = l.length - m - t;
  const k = l.filter(x => x.xorisArthrosi && !x.kineitai).length;
  const meMontelo = m ? `${m} ${m === 1 ? `${ena} κινείται` : `${polla} κινούνται`} με τα φυλλαράκια του μοντέλου` : '';
  const monoTypika = t ? `${t} ${t === 1 ? ena : polla} μόνο με τυπικά φυλλαράκια` : '';
  const xorisPigi = xoris || !(m || t) ? `Χωρίς πηγή (${xoris})${k ? `: ${k} ${k === 1 ? ena : polla} χωρίς άρθρωση` : ''}` : '';
  return [xorisPigi, meMontelo, monoTypika].filter(Boolean).join(' · ');
}

/**
 * Συνδέει μία ομάδα κουμπιών (`el`) με έναν ελεγκτή κίνησης `c` ({pros, stoxos, metaXtisimo, choris, plithos}).
 * Επιστρέφει την ενημέρωση, που καλείται όταν φορτώνει όροφος (κρύβει την ομάδα αν δεν υπάρχει τίποτα να δείξει).
 */
export function syndeseKinisi(el, c, { doc = el?.ownerDocument, onomata = ['στοιχείο', 'στοιχεία'] } = {}) {
  if (!el || !c) return () => {};
  const r = el.querySelector('input'), d = el.querySelector('details');
  const koumpia = [...el.querySelectorAll('button')];
  const deixe = () => {
    const t = c.stoxos();
    if (r) r.value = String(posostoApoT(t));
    koumpia.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.t) === t)));
  };
  koumpia.forEach(b => { b.onclick = () => { c.pros(Number(b.dataset.t)); deixe(); }; });
  if (r) r.oninput = () => { c.pros(Number(r.value) / 100); deixe(); };
  return () => {
    c.metaXtisimo();
    const l = c.choris(), n = c.plithos();
    el.hidden = !n && !l.length;
    [r, ...koumpia].forEach(x => { if (x) x.disabled = !n; });
    if (d) {
      d.hidden = !l.length;
      const grammes = grammesChoris(l);
      d.querySelector('summary').textContent = synopsiChoris(l, onomata);
      d.querySelector('ul').replaceChildren(...grammes.map(g => {
        const li = doc.createElement('li');
        li.textContent = g;
        return li;
      }));
    }
    deixe();
  };
}

/**
 * Φορτώνει τους δύο ελεγκτές και τους δένει στα #kinRola και #kinEpipla μέσα στη `riza` (το document της σελίδας ή
 * στοιχείο του): το module δεν αγγίζει καθολικά (ΟΡΟΣ του v3). `raf` / `meiomeni` από το παράθυρο της ρίζας· `moduls` μόνο για τα τεστ.
 * @returns {Promise<{enimerose: () => void, katastrofi: () => void}>} η κοινή ενημέρωση (ήδη δεμένη στο 'orofoi') και
 *   η αποσύνδεση (v3.off του 'orofoi', όπως στα anthropaki_ui.js / epipeda_ui.js)
 */
export function syndeseKiniseis(THREE, v3, riza, {
  raf, meiomeni,
  moduls = Promise.all([import('./skiastra_ifc.js'), import('./epipla_ifc.js')]),
  zones = import('./zones_ui.js'),
} = {}) {
  const egg = riza?.ownerDocument || riza, para = egg?.defaultView;
  raf ||= f => (para?.requestAnimationFrame ? para.requestAnimationFrame(f) : setTimeout(f, 16));
  meiomeni ||= () => !!para?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  // ΖΩΝΕΣ-ΛΕΙΤ-01: η λίστα συγκρούσεων ζωνών μπαίνει δίπλα στα «Έπιπλα»· αν δεν φορτώσει, τα κουμπιά δουλεύουν κανονικά.
  const Z = Promise.resolve(zones).catch(e => { console.warn('[v3] ζώνες λειτουργίας:', e); return null; });
  return Promise.all([moduls, Z]).then(([[S, E], Zm]) => {
    const o = { THREE, v3, raf, meiomeni };
    const ola = [syndeseKinisi(riza?.querySelector('#kinRola'), S.skiastraOrofon(o), { doc: egg, onomata: ['ρολό', 'ρολά'] }),
                 syndeseKinisi(riza?.querySelector('#kinEpipla'), E.epiplaOrofon(o), { doc: egg, onomata: ['έπιπλο', 'έπιπλα'] }),
                 Zm?.syndeseZones ? Zm.syndeseZones(THREE, v3, riza) : () => {}];
    const enimerose = () => ola.forEach(f => f());
    v3.on?.('orofoi', enimerose);   // το στέλνει ο pyrinas.js όταν αλλάζουν οι φορτωμένοι όροφοι
    enimerose();
    return { enimerose, katastrofi: () => v3.off?.('orofoi', enimerose) };
  });
}
