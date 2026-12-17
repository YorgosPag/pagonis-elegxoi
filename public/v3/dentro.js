// Δέντρο όροφος → επίπεδο → στοιχείο (σημ. 15), από τα features του GLB (αργότερα από το IFC: IfcRelAggregates /
// IfcRelContainedInSpatialStructure). Αμφίδρομη επιλογή με το 3D και αναζήτηση.
// Δύο μέρη: dentroDedomena (καθαρά δεδομένα) και dentroUI (εμφάνιση ΜΕΣΑ σε δοχείο που δίνει η σελίδα· ό,τι φτιάχνει,
// το φτιάχνει με το document ΤΟΥ δοχείου, χωρίς να ψάχνει τίποτα άλλο στη σελίδα). Ύφος: κλάσεις v3-dentro-*.
import { etiketa, tairiazei } from './logiki.js';

/** [{orofos, onoma, epipeda: [{ly, xroma, stoixeia: [{id, etiketa, onoma, kod, pgh}]}]}] των ορατών, φορτωμένων ορόφων. */
export function dentroDedomena(v3) {
  const idx = v3.euretirio, layers = idx.layers || {};
  return v3.oratoiOrofoi().map(orofos => {
    const fo = idx.orofoi.find(o => String(o.id) === orofos), ana = new Map();
    v3.stoixeia(orofos).forEach((f, id) => {
      const ly = f.ly || '—';
      if (!ana.has(ly)) ana.set(ly, []);
      ana.get(ly).push({ id, etiketa: etiketa(f), onoma: f.n || '', kod: f.kod || '', pgh: f.ud?.PGH_ID || '' });
    });
    const epipeda = [...ana.entries()].sort((a, b) => a[0].localeCompare(b[0], 'el')).map(([ly, stoixeia]) => ({
      ly, xroma: layers[ly] || '#999999',
      stoixeia: stoixeia.sort((a, b) => a.etiketa.localeCompare(b.etiketa, 'el', { numeric: true })),
    }));
    return { orofos, onoma: fo?.onoma || orofos, epipeda };
  });
}

const MAX_APOTELESMATA = 300;

/**
 * Εμφάνιση του δέντρου μέσα στο `doxeio`. keimena: προαιρετικά ελληνικά κείμενα (αναζήτηση, κανένα αποτέλεσμα).
 * @returns {{ananeosi(): void, katastrofi(): void}}
 */
export function dentroUI(doxeio, v3, keimena = {}) {
  const K = { anazitisi: 'Αναζήτηση στοιχείου', kanena: 'Κανένα στοιχείο.', perissotera: n => `…και ${n} ακόμη· γράψε κάτι πιο συγκεκριμένο.`, ...keimena };
  const egg = doxeio.ownerDocument;
  const el = (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  const riza = el('section', 'v3-dentro');
  riza.setAttribute('aria-label', 'Δέντρο μοντέλου');
  const forma = el('form', 'v3-dentro-anaz'); forma.setAttribute('role', 'search');
  const pedio = el('input'); pedio.type = 'search'; pedio.placeholder = K.anazitisi; pedio.setAttribute('aria-label', K.anazitisi);
  forma.append(pedio); forma.addEventListener('submit', e => e.preventDefault());
  const lista = el('div', 'v3-dentro-lista');
  riza.append(forma, lista);
  doxeio.append(riza);

  let dedomena = [], epilegmeno = null;

  function koumpi(orofos, s) {
    const b = el('button', 'v3-dentro-st', s.etiketa);
    b.type = 'button'; b.dataset.k = `${orofos}#${s.id}`;
    if (s.kod && s.onoma) b.title = s.onoma;
    if (epilegmeno === b.dataset.k) b.setAttribute('aria-current', 'true');
    return b;
  }

  function dentro() {
    lista.replaceChildren();
    for (const o of dedomena) {
      const d = el('details', 'v3-dentro-orofos'); d.dataset.orofos = o.orofos;
      d.append(el('summary', null, `${o.onoma} (${o.epipeda.reduce((s, e) => s + e.stoixeia.length, 0)})`));
      for (const e of o.epipeda) {
        const de = el('details', 'v3-dentro-epipedo'); de.dataset.ly = e.ly;
        const su = el('summary'); const sw = el('span', 'v3-dentro-xr'); sw.dataset.xroma = e.xroma;
        sw.style.background = e.xroma;
        su.append(sw, egg.createTextNode(`${e.ly} (${e.stoixeia.length})`));
        de.append(su);
        // τα στοιχεία φτιάχνονται μόνο όταν ανοίξει το επίπεδο (εκατοντάδες ανά όροφο)
        de.addEventListener('toggle', () => { if (de.open && de.children.length === 1) de.append(...e.stoixeia.map(s => koumpi(o.orofos, s))); });
        d.append(de);
      }
      lista.append(d);
    }
  }

  function apotelesmata(q) {
    lista.replaceChildren();
    const ap = [];
    for (const o of dedomena) for (const e of o.epipeda) for (const s of e.stoixeia) {
      if (tairiazei(`${s.etiketa} ${s.onoma} ${s.kod} ${s.pgh} ${e.ly} ${o.onoma}`, q)) ap.push({ o, e, s });
    }
    if (!ap.length) { lista.append(el('p', 'v3-dentro-keno', K.kanena)); return; }
    for (const { o, e, s } of ap.slice(0, MAX_APOTELESMATA)) {
      const b = koumpi(o.orofos, s);
      b.append(el('small', null, ` ${o.onoma} · ${e.ly}`));
      lista.append(b);
    }
    if (ap.length > MAX_APOTELESMATA) lista.append(el('p', 'v3-dentro-keno', K.perissotera(ap.length - MAX_APOTELESMATA)));
  }

  function ananeosi() {
    dedomena = dentroDedomena(v3);
    if (pedio.value.trim()) apotelesmata(pedio.value); else dentro();
    if (epilegmeno) simadepse(epilegmeno, false);
  }

  /** Φέρνει το στοιχείο μέσα στο πλαίσιο του δέντρου. ΟΧΙ scrollIntoView: θα κυλούσε και τη σελίδα, μακριά από το 3D. */
  function kylise(b) {
    let p = b.parentElement;
    while (p && !/auto|scroll/.test(egg.defaultView.getComputedStyle(p).overflowY)) p = p === doxeio ? null : p.parentElement;
    if (!p) return;
    const rb = b.getBoundingClientRect(), rp = p.getBoundingClientRect();
    if (rb.top < rp.top) p.scrollTop -= rp.top - rb.top;
    else if (rb.bottom > rp.bottom) p.scrollTop += rb.bottom - rp.bottom;
  }

  /** Από το 3D προς το δέντρο: άνοιγμα γονέων, σήμανση, κύλιση. */
  function simadepse(k, kylisi = true) {
    for (const b of lista.querySelectorAll('[aria-current="true"]')) b.removeAttribute('aria-current');
    epilegmeno = k;
    if (!k) return;
    let b = lista.querySelector(`button[data-k="${CSS.escape(k)}"]`);
    if (!b && !pedio.value.trim()) {
      const [orofos, id] = [k.slice(0, k.lastIndexOf('#')), Number(k.slice(k.lastIndexOf('#') + 1))];
      const f = v3.stoixeia(orofos)[id], d = lista.querySelector(`details[data-orofos="${CSS.escape(orofos)}"]`);
      const de = d && f && d.querySelector(`details[data-ly="${CSS.escape(f.ly || '—')}"]`);
      if (de) { d.open = true; de.open = true; if (de.children.length === 1) de.dispatchEvent(new egg.defaultView.Event('toggle')); b = lista.querySelector(`button[data-k="${CSS.escape(k)}"]`); }
    }
    if (b) { b.setAttribute('aria-current', 'true'); if (kylisi) kylise(b); }
  }

  lista.addEventListener('click', e => {
    const b = e.target.closest('button[data-k]');
    if (!b) return;
    const k = b.dataset.k, i = k.lastIndexOf('#');
    v3.epilogi.stoixeio(k.slice(0, i), Number(k.slice(i + 1)), 'dentro');
  });
  lista.addEventListener('dblclick', e => { if (e.target.closest('button[data-k]')) v3.epilogi.estiasi(); });
  let anamoni = null;
  pedio.addEventListener('input', () => { clearTimeout(anamoni); anamoni = setTimeout(ananeosi, 150); });

  const xoris = [
    v3.on('orofoi', ananeosi),
    v3.on('epilogi', p => simadepse(p ? `${p.orofos}#${p.id}` : null, p?.apo !== 'dentro')),
  ];
  ananeosi();
  return { ananeosi, katastrofi() { clearTimeout(anamoni); xoris.forEach(f => f()); riza.remove(); } };
}
