// ΚΙΝ-02: κουμπιά «Ρολά» και «Έπιπλα» στις δύο σελίδες (ΕΛΕΓΧΟΙ.html, meleti.html), ένα κοινό module (μία πηγή).
// Κάθε ομάδα: 0 / 50 / 100 %, ολισθητής, και λίστα «Χωρίς πηγή» (μέρη που δεν κινούνται, με λόγο) μέσα σε <details>.
// Ελεγκτές: skiastraOrofon (skiastra_ifc.js) και epiplaOrofon (epipla_ifc.js)· ενημέρωση στο γεγονός 'orofoi' του v3.
// Πρότυπο: WAI-ARIA toggle buttons (aria-pressed), native <input type=range> και <details> (πληκτρολόγιο, WCAG 2.1.1).
import { pigaineSe } from './pigaine_se.js';

/** Ποσοστό 0–1 → ακέραιο 0–100 για τον ολισθητή. */
export const posostoApoT = t => Math.round(Math.min(1, Math.max(0, Number(t) || 0)) * 100);

/** Μία γραμμή της λίστας «Χωρίς πηγή» (κείμενο, ποτέ HTML)· ένα ρολό / έπιπλο με πολλά μέρη γράφει πόσα (ΚΙΝ-04). */
export const grammiChoris = x => `${x.orofos} · ${x.onoma || x.gid}${x.plithos > 1 ? ` (${x.plithos} μέρη)` : ''}: ${x.logos}`;

/** ΚΙΝ-04 (εισιτήριο 711): οι ίδιες γραμμές μία φορά, με «× N» όταν επαναλαμβάνονται. Σειρά: η πρώτη εμφάνιση. */
function omadesChoris(l) {
  const m = new Map();
  for (const x of l) { const g = grammiChoris(x); m.set(g, (m.get(g) || 0) + 1); }
  return [...m].map(([keimeno, n]) => ({ keimeno, grammi: n > 1 ? `${keimeno} × ${n}` : keimeno }));
}
export const grammesChoris = l => omadesChoris(l).map(g => g.grammi);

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

/** Το εύρος μιας μικτής κατάστασης σε κείμενο, π.χ. «διάφορες θέσεις (20–100 %)». */
export const keimenoMiktis = e => (e ? `διάφορες θέσεις (${posostoApoT(e.min)}–${posostoApoT(e.max)} %)` : 'διάφορες θέσεις');

/**
 * Συνδέει μία ομάδα κουμπιών (`el`) με έναν ελεγκτή κίνησης `c` ({pros, stoxos, metaXtisimo, choris, plithos}).
 * Όταν τα στοιχεία είναι σε διαφορετικές θέσεις (stoxos() = null) κανένα κουμπί δεν είναι πατημένο, ο ολισθητής δείχνει τον μέσο όρο και
 * δίπλα του γράφεται το εύρος. `pigaine(στοιχεία)`: η γραμμή της λίστας γίνεται κουμπί που δείχνει τα στοιχεία της στο 3D. Ελεγκτής με arxiki(): και κουμπί «Αρχική θέση», όσο αυτή δεν είναι απλώς το 0 %.
 * Επιστρέφει την ενημέρωση, που καλείται όταν φορτώνει όροφος (κρύβει την ομάδα αν δεν υπάρχει τίποτα να δείξει).
 */
export function syndeseKinisi(el, c, { doc = el?.ownerDocument, onomata = ['στοιχείο', 'στοιχεία'], pigaine = null } = {}) {
  if (!el || !c) return () => {};
  const r = el.querySelector('input'), d = el.querySelector('details');
  const koumpia = [...el.querySelectorAll('button')];
  let arxiki = null, endeixi = null;   // φτιάχνονται μόνο όταν χρειαστούν· αλλού η ομάδα μένει όπως είναι στη σελίδα
  /** Το στοιχείο μέσα στην ομάδα, πριν από τη λίστα, ή έξω από αυτήν. */
  const vale = (x, nai) => { if (nai) { if (!x.parentNode) el.insertBefore(x, d); } else x?.remove(); };
  const deixe = () => {
    const t = c.stoxos(), mikti = t == null;
    if (r) {
      const e = mikti ? c.evros?.() : null;
      r.value = String(posostoApoT(mikti ? e?.mesi : t));
      if (mikti) {
        endeixi ||= doc.createElement('span');
        endeixi.textContent = keimenoMiktis(e);
        r.setAttribute('aria-valuetext', endeixi.textContent);
      } else if (endeixi) r.removeAttribute('aria-valuetext');
      vale(endeixi, mikti);
    }
    koumpia.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.t) === t)));
    const meArxiki = !!c.exeiArxiki?.();
    if (meArxiki && !arxiki) {
      arxiki = doc.createElement('button');
      arxiki.type = 'button'; arxiki.textContent = 'Αρχική θέση';
      arxiki.onclick = () => { c.arxiki(); deixe(); };
    }
    if (meArxiki) arxiki.setAttribute('aria-pressed', String(c.stinArxiki()));
    vale(arxiki, meArxiki);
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
      const grammes = omadesChoris(l);
      d.querySelector('summary').textContent = synopsiChoris(l, onomata);
      d.querySelector('ul').replaceChildren(...grammes.map(g => {
        const li = doc.createElement('li');
        const l3d = pigaine ? l.filter(x => grammiChoris(x) === g.keimeno && x.orofos != null && Number.isInteger(x.index)) : [];
        if (!l3d.length) { li.textContent = g.grammi; return li; }
        const b = doc.createElement('button');
        b.type = 'button'; b.textContent = g.grammi;
        b.onclick = () => pigaine(l3d.map(x => ({ orofos: x.orofos, id: x.index })));
        li.append(b);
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
    const pigaine = l => pigaineSe(v3, l, 'kiniseis');
    const ola = [syndeseKinisi(riza?.querySelector('#kinRola'), S.skiastraOrofon(o), { doc: egg, onomata: ['ρολό', 'ρολά'], pigaine }),
                 syndeseKinisi(riza?.querySelector('#kinEpipla'), E.epiplaOrofon(o), { doc: egg, onomata: ['έπιπλο', 'έπιπλα'], pigaine }),
                 Zm?.syndeseZones ? Zm.syndeseZones(THREE, v3, riza) : () => {}];
    const enimerose = () => ola.forEach(f => f());
    v3.on?.('orofoi', enimerose);   // το στέλνει ο pyrinas.js όταν αλλάζουν οι φορτωμένοι όροφοι
    enimerose();
    return { enimerose, katastrofi: () => v3.off?.('orofoi', enimerose) };
  });
}
