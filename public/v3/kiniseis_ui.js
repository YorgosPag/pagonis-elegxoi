// ΚΙΝ-02: κουμπιά «Ρολά», «Έπιπλα» και «Φύλλα» στις δύο σελίδες (ΕΛΕΓΧΟΙ.html, meleti.html), ένα κοινό module (μία πηγή).
// Κάθε ομάδα: 0 / 50 / 100 %, ολισθητής, και λίστα «Χωρίς πηγή» (μέρη που δεν κινούνται, με λόγο) μέσα σε <details>.
// Ελεγκτές: skiastraOrofon (skiastra_ifc.js), epiplaOrofon (epipla_ifc.js), fyllaOrofonKinisi (fylla_ifc.js)· ενημέρωση στο 'orofoi' του v3.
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
 * Πολλοί ελεγκτές σε μία ομάδα (π.χ. «Έπιπλα»: του IFC και των στρώσεων της μελέτης): η εντολή πηγαίνει σε όλους, η θέση
 * είναι κοινή μόνο όταν συμφωνούν όσοι έχουν στοιχεία (αλλιώς null = μικτή), οι λίστες «Χωρίς πηγή» ενώνονται.
 */
export function mazi(...elegktes) {
  const l = elegktes.filter(Boolean);
  if (l.length < 2) return l[0] ?? null;
  const me = () => { const m = l.filter(c => c.plithos() > 0); return m.length ? m : l.slice(0, 1); };
  return {
    pros(t, o) { l.forEach(c => c.pros(t, o)); },
    stoxos: () => { const s = new Set(me().map(c => c.stoxos())); return s.size === 1 ? [...s][0] : null; },
    evros: () => {
      const e = me().map(c => c.evros?.() ?? (c.stoxos() == null ? null : { min: c.stoxos(), max: c.stoxos(), mesi: c.stoxos() })).filter(Boolean);
      if (!e.length) return null;
      return { min: Math.min(...e.map(x => x.min)), max: Math.max(...e.map(x => x.max)), mesi: e.reduce((s, x) => s + x.mesi, 0) / e.length };
    },
    metaXtisimo() { l.forEach(c => c.metaXtisimo()); },
    choris: () => l.flatMap(c => c.choris()),
    plithos: () => l.reduce((s, c) => s + c.plithos(), 0),
  };
}

/** Οι επιλογές «Ποια» της ομάδας «Φύλλα». Το «Κύριο» φαίνεται μόνο όταν κάποιο κούφωμα το δηλώνει στα δεδομένα. */
export const POIA_FYLLA = Object.freeze([['ola', 'Όλα'], ['epilegmena', 'Επιλεγμένα'], ['kyrio', 'Κύριο']]);
/** Οι λειτουργίες της ομάδας «Φύλλα». Η επιλογή φαίνεται μόνο όταν κάποιο στοιχείο δηλώνει ανάκλιση. */
export const LEITOURGIES_UI = Object.freeze([['ANOIGMA', 'Άνοιγμα'], ['ANAKLISI', 'Ανάκλιση']]);

/**
 * Η ομάδα «Φύλλα»: ό,τι η syndeseKinisi, και δύο λίστες επιλογής (native <select>, πληκτρολόγιο): «Ποια» (όλα / επιλεγμένα / κύριο)
 * και «Λειτουργία» (άνοιγμα / ανάκλιση). Τα κουμπιά και ο ολισθητής κινούν μόνο όσα περνούν το «Ποια»· τα άλλα μένουν όπου είναι.
 * `c` = fyllaOrofonKinisi· `epilegmena()` = [{orofos, id}] της επιλογής του v3· `filtroEpilegmenon` από το fylla_ifc.js.
 */
export function syndeseFylla(el, c, { doc = el?.ownerDocument, epilegmena = () => [], filtroEpilegmenon = null, pigaine = null } = {}) {
  if (!el || !c) return () => {};
  let poia = 'ola';
  const filtro = () => (poia === 'epilegmena' && filtroEpilegmenon ? filtroEpilegmenon(epilegmena() || [])
    : poia === 'kyrio' ? x => x.kyrio === true : null);
  const d = el.querySelector('details');
  const lista = (etiketa, epiloges, allaxe) => {
    const lab = doc.createElement('label'), sel = doc.createElement('select'); sel.className = 'k-pedio';
    lab.textContent = etiketa;
    const opt = epiloges.map(([v, k]) => { const o = doc.createElement('option'); o.value = v; o.textContent = k; return o; });
    sel.replaceChildren(...opt);
    sel.onchange = () => allaxe(sel.value);
    lab.append(sel);
    el.insertBefore(lab, d);
    return { lab, sel, opt };
  };
  const ce = { ...c, pros: (t, o) => c.pros(t, { ...o, filtro: filtro() }) };
  const enimeroseOmada = syndeseKinisi(el, ce, { doc, onomata: ['φύλλο', 'φύλλα'], pigaine });
  const P = lista('Ποια', POIA_FYLLA, v => { poia = v; });
  const L = lista('Λειτουργία', LEITOURGIES_UI, v => { c.allaxeLeitourgia(v); enimerose(); });
  const kyrio = P.opt[POIA_FYLLA.findIndex(([v]) => v === 'kyrio')];
  function enimerose() {
    enimeroseOmada();
    const meKyrio = !!c.exeiKyria?.();
    kyrio.hidden = kyrio.disabled = !meKyrio;
    if (!meKyrio && poia === 'kyrio') { poia = 'ola'; P.sel.value = 'ola'; }
    L.lab.hidden = !c.exeiAnaklisi?.();
    L.sel.value = c.leitourgia?.() ?? 'ANOIGMA';
  }
  return enimerose;
}

/**
 * Φορτώνει τους τρεις ελεγκτές και τους δένει στα #kinRola, #kinEpipla και #kinFylla μέσα στη `riza` (το document της σελίδας ή
 * στοιχείο του): το module δεν αγγίζει καθολικά (ΟΡΟΣ του v3). `raf` / `meiomeni` από το παράθυρο της ρίζας· `moduls` μόνο για τα τεστ.
 * @returns {Promise<{enimerose: () => void, katastrofi: () => void}>} η κοινή ενημέρωση (ήδη δεμένη στο 'orofoi') και
 *   η αποσύνδεση (v3.off του 'orofoi', όπως στα anthropaki_ui.js / epipeda_ui.js)
 */
export function syndeseKiniseis(THREE, v3, riza, {
  raf, meiomeni,
  moduls = Promise.all([import('./skiastra_ifc.js'), import('./epipla_ifc.js'), import('./fylla_ifc.js')]),
  zones = import('./zones_ui.js'),
  epiplaStroseon = null,
} = {}) {
  const egg = riza?.ownerDocument || riza, para = egg?.defaultView;
  raf ||= f => (para?.requestAnimationFrame ? para.requestAnimationFrame(f) : setTimeout(f, 16));
  meiomeni ||= () => !!para?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  // ΖΩΝΕΣ-ΛΕΙΤ-01: η λίστα συγκρούσεων ζωνών μπαίνει δίπλα στα «Έπιπλα»· αν δεν φορτώσει, τα κουμπιά δουλεύουν κανονικά.
  const Z = Promise.resolve(zones).catch(e => { console.warn('[v3] ζώνες λειτουργίας:', e); return null; });
  // το anoigma_fyllon.js μόνο όταν η σελίδα δίνει έπιπλα στρώσεων· αν δεν φορτώσει, μένουν τα έπιπλα του IFC
  const Am = epiplaStroseon?.elegktis ? import('./anoigma_fyllon.js').catch(e => { console.warn('[v3] έπιπλα στρώσεων:', e); return null; }) : null;
  return Promise.all([moduls, Z, Am]).then(([[S, E, F], Zm, A]) => {
    const o = { THREE, v3, raf, meiomeni };
    const pigaine = l => pigaineSe(v3, l, 'kiniseis');
    // ΚΙΝ-02: τα έπιπλα των στρώσεων της μελέτης (ντουλάπια, συρτάρια) στην ίδια ομάδα «Έπιπλα», με τον ελεγκτή ανοίγματος
    // της σελίδας (ένας μηχανισμός, μία κατάσταση): {elegktis, kinita} από τη σελίδα· χωρίς αυτό, μόνο τα έπιπλα του IFC.
    const stroseis = ({ raf: r, meiomeni: m }) => (epiplaStroseon?.elegktis && A?.kinisiStroseon
      ? A.kinisiStroseon({ ...epiplaStroseon, raf: r, meiomeni: m, sxediase: () => v3.sxediase?.() }) : null);
    const ola = [syndeseKinisi(riza?.querySelector('#kinRola'), S.skiastraOrofon(o), { doc: egg, onomata: ['ρολό', 'ρολά'], pigaine }),
                 syndeseKinisi(riza?.querySelector('#kinEpipla'), mazi(E.epiplaOrofon(o), stroseis(o)), { doc: egg, onomata: ['έπιπλο', 'έπιπλα'], pigaine }),
                 // σελίδα χωρίς #kinFylla: τίποτα (ούτε ελεγκτής που θα κινούσε τα ίδια φύλλα με άλλον μηχανισμό)
                 F?.fyllaOrofonKinisi && riza?.querySelector('#kinFylla')
                   ? syndeseFylla(riza.querySelector('#kinFylla'), F.fyllaOrofonKinisi(o), { doc: egg, pigaine,
                     epilegmena: () => v3.epilogi?.epilegmena?.() ?? [], filtroEpilegmenon: F.filtroEpilegmenon })
                   : () => {},
                 Zm?.syndeseZones ? Zm.syndeseZones(THREE, v3, riza) : () => {}];
    const enimerose = () => ola.forEach(f => f());
    v3.on?.('orofoi', enimerose);   // το στέλνει ο pyrinas.js όταν αλλάζουν οι φορτωμένοι όροφοι
    enimerose();
    return { enimerose, katastrofi: () => v3.off?.('orofoi', enimerose) };
  });
}
