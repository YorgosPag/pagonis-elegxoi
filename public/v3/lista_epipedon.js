// ΣΧΕΔ-ΕΝΙΑΙΟ-34 (ADR-0021, σημείο 6): Η ΜΙΑ μορφή του αριστερού μενού «Επίπεδα»: δέντρο με μάτι. Την ίδια γραμμή φτιάχνουν τα
// «Επίπεδα 3D» (epipeda_ui.js), τα επίπεδα της Κάτοψης (σελίδα ελέγχων) και οι στρώσεις της μελέτης.
// Γραμμή = [βέλος ομάδας] [μάτι · χρώμα · εικονίδιο · όνομα · πλήκτρο] [«Μόνο»]. Όλη η γραμμή πατιέται και για τον αναγνώστη
// οθόνης είναι checkbox με aria-checked true / false / mixed. Ντύσιμο: μόνο .k-ep-* του koino.css, κανένα <style> εδώ.
// Το listaEpipedon είναι η λίστα για σελίδες που κρατούν οι ίδιες την ορατότητα (id → ναι / όχι)· δεν έχει δική του κατάσταση.
import { eikonidioEidikotitas, eikonidioKatopsis, eikonidioMatiou, eikonidioStrosis } from './eikonidia_ifc.js';
import { eikonidioSvg } from './grammi_ergaleion.js';
import { diavaseKleistes, grapseKleistes } from './taxinomisi_epipedon.js';

export const KLASI = 'k-ep';
export const TITLOS_KENOU = 'Κενό σε αυτόν τον όροφο';

/** Τα κομμάτια του δέντρου, με το document του δοχείου. */
export function ergaleiaEpipedon(doc) {
  const el = (tag, klasi, keimeno) => { const e = doc.createElement(tag); if (klasi) e.className = klasi; if (keimeno != null) e.textContent = keimeno; return e; };
  const koumpi = (klasi, keimeno, titlos) => { const b = el('button', klasi, keimeno); b.type = 'button'; if (titlos) b.title = titlos; return b; };
  /** Εικονίδιο Tabler (svg .v3-eik)· σε έγγραφο χωρίς SVG (τεστ), κενό span με την ίδια κλάση. data-eik = το όνομα (για έλεγχο). */
  const eik = (onoma, klasi) => {
    const e = typeof doc.createElementNS === 'function' ? eikonidioSvg(doc, onoma) : el('span', 'v3-eik');
    e.setAttribute('data-eik', onoma);
    if (klasi) e.setAttribute('class', `${e.getAttribute('class') || 'v3-eik'} ${klasi}`);
    return e;
  };
  /** Η κατάσταση μιας γραμμής: aria-checked και μάτι (αλλάζει μόνο όταν αλλάξει η κατάσταση). k = 'true' | 'false' | 'mixed'. */
  function katastasi(b, k) {
    b.setAttribute('aria-checked', k);
    const tk = b.querySelector(`.${KLASI}-tk`), onoma = eikonidioMatiou(k);
    if (tk.getAttribute('data-mati') === onoma) return;
    tk.textContent = ''; tk.append(eik(onoma)); tk.setAttribute('data-mati', onoma);
  }
  /** Το κουμπί της γραμμής: μάτι, χρώμα, εικονίδιο, όνομα (τυλίγεται, δεν βγαίνει από το κουμπί), μέτρηση, πλήκτρο. */
  function diakoptis({ onoma, titlos, xroma, eikonidio, pliktro, metrisi, rolos = 'checkbox', klasi = `${KLASI}-k` }) {
    const b = koumpi(klasi, null, titlos), tk = el('span', `${KLASI}-tk`);
    b.setAttribute('role', rolos); tk.setAttribute('aria-hidden', 'true'); b.append(tk);
    if (xroma) { const s = el('span', `${KLASI}-xr`); s.style.background = xroma; b.append(s); }
    if (eikonidio) b.append(eik(eikonidio, `${KLASI}-kl`));
    const on = el('span', `${KLASI}-on`, onoma);
    if (metrisi) on.append(el('span', `${KLASI}-metr`, metrisi));   // δική της σειρά, κάτω από το όνομα
    b.append(on);
    if (pliktro) b.append(el('kbd', null, pliktro));
    katastasi(b, 'true');
    return b;
  }
  const mono = titlos => koumpi(`${KLASI}-mono`, 'Μόνο', titlos);
  const grammi = (b, m) => { const g = el('div', `${KLASI}-gr`); g.append(b); if (m) g.append(m); return g; };
  /** «Όλα» / «Κανένα», πάνω από κάθε λίστα· με titlosPrin και η «Προηγούμενη προβολή», σε δική της σειρά. */
  function olaKanena({ titlosOla = 'Όλα τα επίπεδα ορατά', titlosPrin = null } = {}) {
    const g = el('div', `${KLASI}-ola`), o = koumpi('k-btn k-btn--pykno', 'Όλα', titlosOla), k = koumpi('k-btn k-btn--pykno', 'Κανένα', 'Κανένα επίπεδο ορατό');
    o.dataset.ep = 'ola'; k.dataset.ep = 'kanena'; g.append(o, k);
    if (titlosPrin) { const p = koumpi(`k-btn k-btn--pykno ${KLASI}-prin`, 'Προηγούμενη προβολή', titlosPrin); p.dataset.ep = 'prin'; g.append(p); }
    return g;
  }
  /** Ομάδα: κεφαλίδα (βέλος, κουμπί, «Μόνο») και λίστα παιδιών. lid = το id της λίστας, για το aria-controls του βέλους. */
  function omada({ id, titlos, plithos, eikonidio, xroma, lid }) {
    const om = el('div', `${KLASI}-omada`), kef = el('div', `${KLASI}-kef`), lista = el('div', `${KLASI}-lista`);
    om.dataset.omada = id; om.setAttribute('role', 'group'); om.setAttribute('aria-label', titlos); lista.id = lid;
    const velos = koumpi(`${KLASI}-velos`, null, `Άνοιγμα / κλείσιμο: ${titlos}`), v = el('span', `${KLASI}-v`);
    v.append(eik('chevron-down')); velos.append(v); velos.setAttribute('aria-controls', lid);
    const ck = diakoptis({ onoma: `${titlos} (${plithos})`, titlos: `${titlos}: εμφάνιση / απόκρυψη όλης της ομάδας · Alt + κλικ = μόνο αυτή`, xroma, eikonidio, klasi: `${KLASI}-ck` });
    ck.dataset.omadaCk = id;
    const m = mono(`Μόνο η ομάδα «${titlos}»`); m.dataset.monoOmada = id;
    kef.append(velos, ck, m); om.append(kef, lista);
    return { om, lista, ck, velos, mono: m };
  }
  return { el, koumpi, eik, katastasi, diakoptis, mono, grammi, olaKanena, omada };
}

/** Η κατάσταση ενός γονέα από τα παιδιά του. */
const synolo = l => { const n = l.filter(Boolean).length; return n === 0 ? 'false' : n === l.length ? 'true' : 'mixed'; };

/**
 * Η λίστα της Κάτοψης και της μελέτης. r.omades() → [{ id, titlos, eikonidio, paidia }], όπου παιδί = { id, titlos, xroma, eikonidio,
 * pliktro } ή υποομάδα με δικά της paidia · r.orato(id) → ναι / όχι · r.vale({ id: ναι / όχι, … }) γράφει και ξανασχεδιάζει ·
 * r.titlos = επικεφαλίδα της λίστας (προαιρετική) · r.keno(id) → το επίπεδο δεν έχει τίποτα εδώ (ανενεργό, η ρύθμιση μένει) · r.apothiki, r.kleidi: μνήμη των κλειστών ομάδων.
 * → { xtise(), ananeosi() }: xtise όταν μπορεί να άλλαξε η λίστα, ananeosi όταν άλλαξε μόνο η ορατότητα.
 */
export function listaEpipedon(doxeio, r) {
  const E = ergaleiaEpipedon(doxeio.ownerDocument), kleistes = diavaseKleistes(r.apothiki, r.kleidi);
  const keno = r.keno ?? (() => false);
  let grammes = new Map(), omades = new Map(), ypografi = null;
  const fylla = l => l.flatMap(p => p.paidia ? fylla(p.paidia) : [p.id]);

  function anoigma(id, anoixto) {
    const o = omades.get(id);
    o.velos.setAttribute('aria-expanded', String(anoixto)); o.lista.hidden = !anoixto;
  }
  function vale(goneas, o) {
    const lid = `${doxeio.id || KLASI}-om-${o.id}`;
    const d = E.omada({ ...o, plithos: fylla(o.paidia).length, lid });
    omades.set(o.id, { ...d, ids: fylla(o.paidia) });
    for (const p of o.paidia) {
      if (p.paidia) { vale(d.lista, p); continue; }
      const b = E.diakoptis({ ...p, onoma: p.titlos, titlos: p.titlos }), m = E.mono(`Μόνο «${p.titlos}» · ή Alt + κλικ`);
      b.dataset.epK = p.id; m.dataset.monoK = p.id;
      grammes.set(p.id, { b, m, titlos: p.titlos }); d.lista.append(E.grammi(b, m));
    }
    goneas.append(d.om); anoigma(o.id, !kleistes.has(o.id));
  }
  function xtise() {
    const l = r.omades().filter(o => fylla(o.paidia).length), y = JSON.stringify(l);
    if (y !== ypografi) {
      ypografi = y; grammes = new Map(); omades = new Map();
      doxeio.textContent = ''; doxeio.classList.toggle(KLASI, true); if (r.titlos) doxeio.append(E.el('span', `${KLASI}-titlos`, r.titlos));
      doxeio.append(E.olaKanena());
      for (const o of l) vale(doxeio, o);
    }
    ananeosi();
  }
  function ananeosi() {
    for (const [id, g] of grammes) {
      const k = keno(id);
      E.katastasi(g.b, String(!!r.orato(id))); g.b.disabled = g.m.disabled = k; g.b.title = k ? TITLOS_KENOU : g.titlos;
    }
    for (const o of omades.values()) {
      const me = o.ids.filter(id => !keno(id));
      E.katastasi(o.ck, synolo((me.length ? me : o.ids).map(id => r.orato(id)))); o.ck.disabled = o.mono.disabled = !me.length;
    }
  }
  const ola = orato => Object.fromEntries([...grammes.keys()].map(id => [id, orato]));
  const deixe = (ids, orato) => r.vale(Object.fromEntries(ids.map(id => [id, orato])));
  const mono = ids => r.vale({ ...ola(false), ...Object.fromEntries(ids.map(id => [id, true])) });

  doxeio.addEventListener('click', e => {
    const b = e.target.closest?.('button'); if (!b || b.disabled) return;
    const d = b.dataset, orato = b.getAttribute('aria-checked') !== 'true';
    if (d.ep) r.vale(ola(d.ep === 'ola'));
    else if (d.epK) { if (e.altKey) mono([d.epK]); else deixe([d.epK], orato); }
    else if (d.monoK) mono([d.monoK]);
    else if (d.omadaCk) { const { ids } = omades.get(d.omadaCk); if (e.altKey) mono(ids); else deixe(ids, orato); }
    else if (d.monoOmada) mono(omades.get(d.monoOmada).ids);
    else if (b.getAttribute('aria-controls')) {
      const { omada } = b.closest(`.${KLASI}-omada`).dataset, anoixto = b.getAttribute('aria-expanded') !== 'true';
      if (anoixto) kleistes.delete(omada); else kleistes.add(omada);
      grapseKleistes(r.apothiki, kleistes, r.kleidi); anoigma(omada, anoixto);
      return;
    } else return;
    ananeosi();
  });
  xtise();
  return { xtise, ananeosi };
}

/** Κάτοψη (σελίδα ελέγχων): τα επίπεδα του ελέγχου, και από κάτω τα κοινά όλων των ελέγχων (l.sh). epipeda = allLayers(). */
export const omadesKatopsis = (epipeda, elegxos) => [['elegxos', elegxos, 'square-dashed', l => !l.sh], ['koina', 'Κάτοψη και μοντέλο', 'map', l => l.sh]]
  .map(([id, titlos, eikonidio, f]) => ({ id, titlos, eikonidio, paidia: epipeda.filter(f).map(l => ({ id: l.id, titlos: l.name, xroma: l.sw, eikonidio: eikonidioKatopsis(l), pliktro: (l.key || '').toUpperCase() })) }));

/** Μελέτη: ο πίνακας LAYERS της σελίδας, [τίτλος ειδικότητας, [[id, όνομα, χρώμα] ή ['*', όνομα, χρώμα, [παιδιά]]]]. */
export function omadesStroseon(LAYERS) {
  const strosi = ([id, titlos, xroma]) => ({ id, titlos, xroma, eikonidio: eikonidioStrosis(id) });
  const idOmadas = t => t.match(/^([A-Z]) · /)?.[1] ?? (t.startsWith('Μετρήσεις') ? 'metriseis' : t.startsWith('Συντονισμός') ? 'syntonismos' : t);
  return LAYERS.map(([titlos, l]) => {
    const id = idOmadas(titlos);
    return { id, titlos, eikonidio: eikonidioEidikotitas(id), paidia: l.map(s => s[0] === '*' ? { id: `${id}-${s[3][0][0]}`, titlos: s[1], xroma: s[2], paidia: s[3].map(strosi) } : strosi(s)) };
  });
}
