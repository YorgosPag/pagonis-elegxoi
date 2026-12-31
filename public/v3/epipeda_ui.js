// 3D-ΟΜΑΔΕΣ-01: το μενού «Επίπεδα 3D» σε ομάδες (taxinomisi_epipedon.js), μέσα σε δοχείο που δίνει η σελίδα.
// Κάθε ομάδα: βέλος άνοιγμα / κλείσιμο (θυμάται στην αποθήκη της σελίδας), τετραγωνάκι ναι / όχι / μερικώς, «Μόνο».
// Πάνω: «Όλα» / «Κανένα». Κάθε επίπεδο: το κουμπί του (button[data-l3], aria-pressed, όπως πριν) και «Μόνο»· Alt + κλικ =
// «Μόνο αυτό» (Photoshop / Figma), και ξανά στο ίδιο = «Πίσω». «Προηγούμενη προβολή» = ένα βήμα πίσω (istoriko_oratotitas.js). Κενό επίπεδο στους ορόφους που φαίνονται: γκρίζο, ανενεργό, η ρύθμιση μένει (όπως η λίστα
// της κάτοψης: κλάση keno, «Κενό σε αυτόν τον όροφο»). ΚΑΜΙΑ δική του κατάσταση ορατότητας: γράφει και διαβάζει το
// oratotita.js (v3.epipedo / v3.oratotita.komvos). Ό,τι φτιάχνει, το φτιάχνει με το document του δοχείου.
// ΚΟΥΦ-3D-01: κάτω από «Όλα» / «Κανένα», διακόπτης «Ρολά» (IfcShadingDevice, rola.js) όταν υπάρχουν ρολά στους ορατούς
// ορόφους. Κλειστός ⇒ κανένα ρολό δεν φαίνεται, όποιο κι αν είναι το επίπεδό του (και μετά από «Όλα» ή νέο όροφο)· θυμάται.
// ΕΙΚ-02: κάθε γραμμή έχει μάτι (eye / eye-off / eye-minus = ορατό / κρυφό / μερικώς, όπως Revit / Navisworks / Figma) και
// εικονίδιο της κλάσης IFC / του επιπέδου / της ομάδας (eikonidia_ifc.js)· βέλος = chevron-down. Κανένα σύμβολο Unicode ως εικονίδιο.
import { epipedoStoixeiou } from './logiki.js';
import { keimenoMetriseon } from './prothemata_epipedon.js';
import {
  analysiEpipedou, diavaseKleistes, elegxosTaxinomisis, grapseKleistes, katastasiOmadas, kenaEpipeda, omadaEpipedou, onomaEpipedou, taxinomise, xromaEpipedou,
} from './taxinomisi_epipedon.js';
import {
  katastasiGoneas, metanastefsiKleistes, OMADA_FEROUSA, OMADA_SKALES, paidiaMeStoixeia, SKALES, stoixeiaAnaPaidi,
} from './foreas_organismos.js';
import { diavaseRola, grapseRola, rolaGiaApokrypsi, stoixeiaRolon, TITLOS_ROLON } from './rola.js';
import { eikonidioEpipedou, eikonidioMatiou, eikonidioOmadas, eikonidioPaidiou } from './eikonidia_ifc.js';
import { eikonidioSvg } from './grammi_ergaleion.js';

export const KLASI = 'v3-ep';
const MONO = 'Μόνο', PISO = 'Πίσω', TITLOS_PISO = 'Δείχνει ό,τι φαινόταν πριν από το «Μόνο». Όσα άλλαξες μετά μένουν';
export const TITLOS_KENOU = 'Κενό σε αυτόν τον όροφο';

/** Ύφος: πάνω στα κουμπιά .ly της σελίδας· sel = ο επιλογέας του δοχείου (με id, για να νικά το «#lyp .ly button»). */
export const cssEpipedon = sel => `${sel} .${KLASI}-ola{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 4px}
${sel} .${KLASI}-ola button{flex:1 1 0;justify-content:center}
${sel} .${KLASI}-ola button.${KLASI}-prin{flex-basis:100%;min-height:max(24px,var(--stoxos-afis,0px))}
${sel} .${KLASI}-rola{display:flex;padding:0 0 4px}
${sel} .${KLASI}-rola>button{flex:1 1 auto;min-width:0}
${sel} .${KLASI}-omada{display:flex;flex-direction:column;gap:inherit;flex:1 1 100%;min-width:0}
${sel} .${KLASI}-kef,${sel} .${KLASI}-gr{display:flex;gap:4px;align-items:center;min-width:0}
${sel} .${KLASI}-kef>button.${KLASI}-ck,${sel} .${KLASI}-gr>button[data-l3],${sel} .${KLASI}-gr>button[data-fk]{flex:1 1 auto;min-width:0}
${sel} .${KLASI}-kef>button.${KLASI}-ck{font-weight:600}
${sel} .${KLASI}-kef>button.${KLASI}-velos,${sel} .${KLASI}-kef>button.${KLASI}-mono,${sel} .${KLASI}-gr>button.${KLASI}-mono{flex:none;width:auto;min-width:24px;padding:0 4px;justify-content:center;font-size:var(--fs-xs)}
${sel} .${KLASI}-velos[aria-expanded=false] .${KLASI}-v{transform:rotate(-90deg)}
${sel} .${KLASI}-v{display:inline-block;transition:transform .12s}
${sel} .${KLASI}-lista{display:flex;flex-direction:column;gap:inherit;padding-left:4px}
${sel} .${KLASI}-lista[hidden]{display:none}
${sel} .${KLASI}-tk{display:inline-flex;flex:none;width:16px;justify-content:center}
${sel} .${KLASI}-tk .v3-eik,${sel} .${KLASI}-v .v3-eik,${sel} .${KLASI}-kl{width:16px;height:16px;flex:none}
${sel} [aria-pressed=false]>.${KLASI}-tk,${sel} [aria-checked=false]>.${KLASI}-tk{opacity:.6}
${sel} .${KLASI}-kef>button,${sel} .${KLASI}-gr>button,${sel} .${KLASI}-ola>button,${sel} .${KLASI}-rola>button{min-height:24px;gap:4px;align-items:center}
${sel} .${KLASI}-on{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
${sel} .${KLASI}-kef>button.${KLASI}-ck,${sel} .${KLASI}-gr>button[data-l3],${sel} .${KLASI}-gr>button[data-fk]{padding-inline:5px 2px}
${sel} .${KLASI}-gr>button.${KLASI}-ypo{flex:1 1 auto;min-width:0;font-weight:600}
${sel} .${KLASI}-gr>button.${KLASI}-me-metr{display:grid;grid-template-columns:auto auto auto minmax(0,1fr);justify-content:stretch}
${sel} .${KLASI}-metr{grid-column:4;white-space:normal;font-size:var(--fs-xs);opacity:.75}
${sel} .${KLASI}-pos{flex:none;margin-left:auto;font-size:var(--fs-xs);font-variant-numeric:tabular-nums;color:var(--mute)}
${sel} button.${KLASI}-mono:not(.piso){opacity:0}
${sel} .${KLASI}-kef:hover>button.${KLASI}-mono,${sel} .${KLASI}-gr:hover>button.${KLASI}-mono,${sel} button.${KLASI}-mono:focus-visible,${sel} .${KLASI}-kef:focus-within>button.${KLASI}-mono,${sel} .${KLASI}-gr:focus-within>button.${KLASI}-mono{opacity:1}
@media (hover:none){${sel} button.${KLASI}-mono{opacity:1}}
${sel} button.keno{opacity:.3;cursor:not-allowed;background:transparent;border-style:dotted}`;

/** Τα σημάδια ορατότητας: εικονίδια του sprite (eikonidia_ifc.js), όχι σύμβολα. */
export const MATI = Object.freeze({ true: eikonidioMatiou(true), false: eikonidioMatiou(false), mixed: eikonidioMatiou('mixed') });

/**
 * Φτιάχνει το μενού μέσα στο `doxeio` (σβήνει ό,τι είχε). r.xromata = idx.layers (χρώματα της σελίδας) · r.apothiki =
 * η αποθήκη της σελίδας (null = μόνο για τη συνεδρία) · r.titlos = η επικεφαλίδα («Επίπεδα 3D») · r.log = για τον έλεγχο (console).
 * r.epipeda = ποια επίπεδα (αλλιώς όλα) · r.xroma(ly) = το χρώμα τους (αλλιώς του μοντέλου) · r.omades(επίπεδα) = άλλη ομαδοποίηση, με γραμμές που
 * μαζεύουν πολλά επίπεδα: [{ id, titlos, eikonidio, epipeda, grammes: [{ id, onoma, epipeda }] }] (omades_kataskevis.js). Τότε το data-l3 είναι το id της γραμμής.
 * → { ananeosi(), omades(), mazi(f), katastrofi() }
 */
export function epipedaUI(doxeio, v3, r = {}) {
  const doc = doxeio.ownerDocument;
  const xromata = r.xromata ?? v3.euretirio?.layers ?? {};
  const metriseis = v3.euretirio?.metriseis_epipedon ?? {};   // ΟΜΑΔ-03: επίπεδο → {ogkos_m3, emvadon_m2, vathos_m}, από το IFC
  const apothiki = r.apothiki ?? null;   // ΟΡΟΣ v3: την αποθήκη τη δίνει η σελίδα· χωρίς αυτή, μόνο για τη συνεδρία
  const kleistes = (() => { const m = metanastefsiKleistes(diavaseKleistes(apothiki), apothiki); if (m.allakse) grapseKleistes(apothiki, m.kleistes); return m.kleistes; })();
  const ola = r.epipeda ?? v3.epipedaPouXrisimopoiountai(), xroma = r.xroma ?? (ly => xromaEpipedou(ly, xromata));
  let omades = [], grammes = new Map(), kena = new Set(), ypografi = '', mazika = false;
  let rola = [], rolaOrata = diavaseRola(apothiki);   // ΚΟΥΦ-3D-01: τα ρολά των ορατών ορόφων ([{orofos, id, ly}]) και ο διακόπτης
  let paidia = null, skales = [];   // 3D-ΟΜΑΔΕΣ-02: κατά κλάση IFC (null = δεν υπάρχει πληροφορία κλάσης → παλιό μενού ανά επίπεδο)

  const riza = doc.head || doc.documentElement;
  if (doxeio.id && riza && !riza.querySelector?.(`style#${KLASI}-styl-${doxeio.id}`)) {
    const st = doc.createElement('style'); st.id = `${KLASI}-styl-${doxeio.id}`;
    st.textContent = cssEpipedon(`#${doxeio.id}`); riza.append(st);
  }

  const el = (tag, klasi, keimeno) => { const e = doc.createElement(tag); if (klasi) e.className = klasi; if (keimeno != null) e.textContent = keimeno; return e; };
  const koumpi = (klasi, keimeno, titlos) => { const b = el('button', klasi, keimeno); b.type = 'button'; if (titlos) b.title = titlos; return b; };
  /** Εικονίδιο Tabler (svg .v3-eik)· σε έγγραφο χωρίς SVG (τεστ), κενό span με την ίδια κλάση. data-eik = το όνομα (για έλεγχο). */
  const eik = (onoma, klasi) => {
    const e = typeof doc.createElementNS === 'function' ? eikonidioSvg(doc, onoma) : el('span', 'v3-eik');
    e.setAttribute('data-eik', onoma);
    if (klasi) e.setAttribute('class', `${e.getAttribute('class') || 'v3-eik'} ${klasi}`);
    return e;
  };
  /** Το μάτι μέσα στο span .tk: αλλάζει μόνο όταν αλλάξει η κατάσταση. */
  const mati = (tk, k) => {
    const onoma = MATI[k] ?? MATI.true;
    if (tk.getAttribute('data-mati') === onoma) return;
    tk.textContent = ''; tk.append(eik(onoma)); tk.setAttribute('data-mati', onoma);
  };
  const tkNeo = () => { const t = el('span', `${KLASI}-tk`); t.setAttribute('aria-hidden', 'true'); mati(t, 'true'); return t; };

  /** Το όνομα σε δικό του στοιχείο: τυλίγεται μέσα στο κουμπί και δεν πέφτει πάνω στο «μόνο αυτό» δίπλα (ADR-0021). */
  const onoma = keimeno => el('span', `${KLASI}-on`, keimeno);
  /** Κλάσεις IFC ανά επίπεδο από τους φορτωμένους ορόφους (μόνο για επίπεδα με άγνωστο όνομα, taxinomisi_epipedon.js). */
  function ifcAna() {
    const m = new Map();
    for (const o of v3.oratoiOrofoi()) for (const f of v3.stoixeia(o)) {
      const ly = epipedoStoixeiou(f); if (!f?.ifc) continue;
      if (!m.has(ly)) m.set(ly, new Set()); m.get(ly).add(f.ifc);
    }
    return m;
  }

  const omadopoiise = ifc => (r.omades ? r.omades(ola) : taxinomise(ola, ifc));
  /** 3D-ΟΜΑΔΕΣ-02: παιδιά του φέροντος κατά κλάση IFC + σκάλες, από τα στοιχεία των ορατών ορόφων. */
  function foreas(ifc) {
    if (r.omades) return { paidia: null, skales: [] };
    const ana = stoixeiaAnaPaidi(v3.oratoiOrofoi().map(o => [o, v3.stoixeia(o)]), ly => omadaEpipedou(ly, ifc.get(ly)) === OMADA_FEROUSA);
    return { paidia: ana.exeiIfc ? paidiaMeStoixeia(ana) : null, skales: ana.exeiIfc ? ana.skales : [] };
  }
  /** Τα ρολά των ορατών ορόφων, με το επίπεδο του καθενός (για το άνοιγμα: όχι μέσα σε κρυμμένο επίπεδο). */
  function rolaTora() {
    const oroi = v3.oratoiOrofoi().map(o => [o, v3.stoixeia(o)]), feats = new Map(oroi);
    return stoixeiaRolon(oroi).map(x => ({ ...x, ly: epipedoStoixeiou(feats.get(x.orofos)[x.id]) }));
  }
  const dieftynsi = lis => lis.map(({ orofos, id }) => ({ orofos, id }));
  // Η υπογραφή από τις ΔΙΕΥΘΥΝΣΕΙΣ των στοιχείων (όροφος:θέση), όχι από το πλήθος τους: άλλος όροφος με ίδιο πλήθος
  // = άλλα στοιχεία, άρα νέες λίστες (αλλιώς τα κουμπιά του φέροντος / των σκαλών θα άλλαζαν τα στοιχεία του προηγούμενου ορόφου).
  const kleidia = lis => lis.map(x => `${x.orofos}:${x.id}`).join(',');
  const ypografiTora = (om, f, ro) => JSON.stringify([om.map(o => [o.id, o.epipeda]), f.paidia && f.paidia.map(p => [p.id, kleidia(p.stoixeia)]), kleidia(f.skales), kleidia(ro)]);

  function xtise() {
    const ifc = ifcAna();
    omades = omadopoiise(ifc); grammes = new Map(omades.flatMap(o => (o.grammes ?? []).map(g => [g.id, g.epipeda])));
    const fo = foreas(ifc); paidia = fo.paidia; skales = fo.skales;
    rola = rolaTora();
    ypografi = ypografiTora(omades, fo, rola);
    doxeio.textContent = '';
    if (r.titlos !== null) doxeio.append(el('span', null, r.titlos ?? 'Επίπεδα 3D'));
    const pano = el('div', `${KLASI}-ola`);
    pano.append(koumpi(null, 'Όλα', 'Το τελειωμένο κτίριο με τα ρολά. Όσα ξεκινούν κλειστά (εκσκαφές, καλούπια, φυσικό έδαφος, δίκτυα) ανοίγουν από τη γραμμή τους'), koumpi(null, 'Κανένα', 'Κανένα επίπεδο ορατό'));
    pano.children[0].dataset.ep = 'ola'; pano.children[1].dataset.ep = 'kanena';
    if (v3.oratotita.proigoumeni) {
      const p = koumpi(`${KLASI}-prin`, 'Προηγούμενη προβολή', 'Ένα βήμα πίσω: ό,τι φαινόταν πριν από την τελευταία αλλαγή'); p.dataset.ep = 'prin';
      pano.append(p);
    }
    doxeio.append(pano);
    if (rola.length) {
      const gr = el('div', `${KLASI}-rola`);
      const b = koumpi(null, null, `${TITLOS_ROLON} (IfcShadingDevice): εμφάνιση / απόκρυψη σε όλους τους ορόφους`);
      b.dataset.rola = '1'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(rolaOrata));
      b.append(tkNeo(), eik('align-justified', `${KLASI}-kl`), onoma(`${TITLOS_ROLON} (${rola.length})`));
      gr.append(b); doxeio.append(gr);
    }
    const lista_omadon = [];
    for (const o of omades) {
      if (paidia && o.id === OMADA_FEROUSA) {   // ένας γονέας «Φέρων οργανισμός» με παιδιά κατά κλάση IFC
        if (paidia.length) lista_omadon.push({ id: o.id, titlos: o.titlos, epipeda: [], paidia: paidia.map(p => ({ id: p.id, titlos: p.titlos })) });
        if (skales.length) lista_omadon.push({ id: OMADA_SKALES, titlos: SKALES.titlos, epipeda: [], paidia: [{ id: SKALES.id, titlos: SKALES.titlos }] });
      } else lista_omadon.push(o);
    }
    for (const o of lista_omadon) {
      const om = el('div', `${KLASI}-omada`); om.dataset.omada = o.id; om.setAttribute('role', 'group');
      const kef = el('div', `${KLASI}-kef`), lid = `${doxeio.id || KLASI}-om-${o.id}`;
      const velos = koumpi(`${KLASI}-velos`, null, `Άνοιγμα / κλείσιμο: ${o.titlos}`);
      const v = el('span', `${KLASI}-v`); v.append(eik('chevron-down')); velos.append(v); velos.setAttribute('aria-controls', lid);
      const ck = koumpi(`${KLASI}-ck`, null, `${o.titlos}: εμφάνιση / απόκρυψη όλης της ομάδας · Alt + κλικ = μόνο αυτή`);
      ck.setAttribute('role', 'checkbox'); ck.dataset.omadaCk = o.id;
      ck.append(tkNeo(), eik(o.eikonidio ?? eikonidioOmadas(o.id), `${KLASI}-kl`), onoma(`${o.titlos} (${(o.paidia ?? o.grammes ?? o.epipeda).length})`));
      om.setAttribute('aria-label', o.titlos);
      const mono = koumpi(`${KLASI}-mono`, MONO, `Μόνο η ομάδα «${o.titlos}»`); mono.dataset.monoOmada = o.id;
      kef.append(velos, ck, mono);
      const lista = el('div', `${KLASI}-lista`); lista.id = lid;
      for (const p of o.paidia || []) {
        const gr = el('div', `${KLASI}-gr`);
        const b = koumpi(null, null, p.titlos); b.dataset.fk = p.id; b.setAttribute('aria-pressed', 'true');
        b.append(tkNeo(), eik(eikonidioPaidiou(p.id), `${KLASI}-kl`), onoma(p.titlos));
        const m = koumpi(`${KLASI}-mono`, MONO, `Μόνο «${p.titlos}»`); m.dataset.monoFk = p.id;
        gr.append(b, m); lista.append(gr);
      }
      let ypo = null;
      for (const g of o.grammes ?? o.epipeda.map(id => ({ id, epipeda: [id] }))) {
        const [ly] = g.epipeda, an = g.onoma ? null : analysiEpipedou(ly), titlos = g.onoma ?? onomaEpipedou(ly);
        if ((an?.ypo ?? null) !== ypo) {   // ΟΜΑΔ-03: υποομάδα (κτίριο, ειδικότητα…) με δικό της τετραγωνάκι
          ypo = an?.ypo ?? null;
          if (ypo) {
            const gy = el('div', `${KLASI}-gr`), by = koumpi(`${KLASI}-ypo`, null, `${ypo}: εμφάνιση / απόκρυψη · Alt + κλικ = μόνο αυτή`);
            by.setAttribute('role', 'checkbox'); by.dataset.ypo = ypo; by.dataset.ypoOmada = o.id;
            by.append(tkNeo(), onoma(ypo)); gy.append(by); lista.append(gy);
          }
        }
        const gr = el('div', `${KLASI}-gr`);
        const metr = g.onoma ? '' : keimenoMetriseon(metriseis[ly]);   // ΕΠΙΠ-ΚΙΝ-01: κάτω από το όνομα, ώστε το όνομα να παίρνει όλο το πλάτος
        const b = koumpi(metr ? `${KLASI}-me-metr` : null, null, ly); b.dataset.l3 = g.id; b.setAttribute('aria-pressed', 'true');
        const sw = el('span', 'sw'); sw.style.background = xroma(ly);
        b.append(tkNeo(), sw, eik(eikonidioEpipedou(ly, ifc.get(ly)), `${KLASI}-kl`), onoma(ypo ? an.eidos : titlos));
        if (metr) b.append(el('span', `${KLASI}-metr`, metr));
        if (g.onoma) { const p = el('span', `${KLASI}-pos`); p.dataset.posotita = g.id; b.append(p); }   // η ποσότητα του είδους, από τις προμετρήσεις· άδεια δεν πιάνει χώρο
        const m = koumpi(`${KLASI}-mono`, MONO, `Μόνο το επίπεδο «${titlos}» · ή Alt + κλικ`); m.dataset.monoL3 = g.id;
        gr.append(b, m); lista.append(gr);
      }
      om.append(kef, lista); doxeio.append(om);
      anoigma(o.id, !kleistes.has(o.id), false);
    }
    if (!r.omades) elegxosTaxinomisis(ola, ifc, r.log);
  }

  function anoigma(id, anoixto, grapse = true) {
    const om = doxeio.querySelector(`.${KLASI}-omada[data-omada="${id}"]`); if (!om) return;
    om.querySelector(`.${KLASI}-velos`).setAttribute('aria-expanded', String(anoixto));
    om.querySelector(`.${KLASI}-lista`).hidden = !anoixto;
    if (anoixto) kleistes.delete(id); else kleistes.add(id);
    if (grapse) grapseKleistes(apothiki, kleistes);
  }

  /** Οι καταστάσεις έρχονται από το oratotita.js· κενά από τους ορατούς ορόφους. */
  function ananeosi() {
    if (mazika) return;
    const oratoi = v3.oratoiOrofoi();
    if (ola.length && oratoi.length) {
      const ifc = ifcAna();
      const ro = rolaTora();   // πάντα τα τρέχοντα (άλλος όροφος με ίδιο πλήθος ρολών = άλλα στοιχεία)
      if (ypografiTora(omadopoiise(ifc), foreas(ifc), ro) !== ypografi) xtise(); else rola = ro;
    }
    epivoliRolon();
    const { vimata = 0, mono: energo = null } = v3.oratotita.istoriko?.() ?? {};
    const prin = doxeio.querySelector('button[data-ep="prin"]');
    if (prin) { prin.setAttribute('aria-disabled', String(!vimata)); prin.classList.toggle('keno', !vimata); }   // όχι disabled: θα έχανε την εστίαση του πληκτρολογίου
    kena = kenaEpipeda(ola, oratoi.map(o => v3.stoixeia(o)), epipedoStoixeiou);
    for (const ly of ola) if (v3.xoroi?.einai?.(ly) || v3.seAnamoni?.(ly)) kena.delete(ly);   // 3D-ΜΕΣΑ-01: οι χώροι ζουν στο δικό τους GLB (lazy)
    // Ρολά κλειστά ⇒ ορατό = επίπεδο ορατό ΚΑΙ ρολά ανοιχτά· το κουμπί του επιπέδου δείχνει το επίπεδο, όχι τα ρολά
    // (αλλιώς τα «Κουφώματα» θα ήταν πάντα «μερικώς» και το κλικ θα τα έδειχνε αντί να τα κρύψει). Επίπεδο μόνο με ρολά = κενό.
    const xr = rolaOrata ? new Map() : xorisRola();
    for (const [ly, lis] of xr) if (!lis.length) kena.add(ly);
    const ana = new Map();
    for (const b of doxeio.querySelectorAll('button[data-l3]')) {
      const lis = epipedaGrammis(b.dataset.l3), keno = lis.every(ly => kena.has(ly));
      for (const ly of lis) ana.set(ly, v3.xoroi?.einai?.(ly) ? String(v3.xoroi.orato(ly)) : (xorisRolaKatastasi(ly, xr) ?? v3.oratotita.komvos({ ly }) ?? 'true'));
      const k = lis.length === 1 ? ana.get(lis[0]) : katastasiOmadas(lis.map(ly => [ly, ana.get(ly)]), kena) ?? 'true';
      b.setAttribute('aria-pressed', k); mati(b.querySelector(`.${KLASI}-tk`), k);
      b.classList.toggle('keno', keno); b.disabled = keno; b.title = keno ? TITLOS_KENOU : grammes.has(b.dataset.l3) ? b.querySelector(`.${KLASI}-on`).textContent : b.dataset.l3;
      const m = b.parentNode.querySelector(`.${KLASI}-mono`); if (m) m.disabled = keno;
    }
    for (const b of doxeio.querySelectorAll('button[data-ypo]')) {
      const lis = epipedaYpo(b), k = katastasiOmadas(lis.map(ly => [ly, ana.get(ly)]), kena) ?? 'true', keno = lis.every(ly => kena.has(ly));
      b.setAttribute('aria-checked', k); mati(b.querySelector(`.${KLASI}-tk`), k);
      b.classList.toggle('keno', keno); b.disabled = keno;
    }
    const kp = new Map();
    for (const b of doxeio.querySelectorAll('button[data-fk]')) {
      const lis = listaPaidiou(b.dataset.fk), k = v3.oratotita.komvos(lis) ?? 'true';
      kp.set(b.dataset.fk, k); b.setAttribute('aria-pressed', k); mati(b.querySelector(`.${KLASI}-tk`), k);
    }
    const br = doxeio.querySelector('button[data-rola]');
    if (br) { br.setAttribute('aria-checked', String(rolaOrata)); mati(br.querySelector(`.${KLASI}-tk`), String(rolaOrata)); }
    for (const id of [OMADA_FEROUSA, OMADA_SKALES]) {
      const ck = doxeio.querySelector(`[data-omada-ck="${id}"]`); if (!ck || !paidia) continue;
      const k = katastasiGoneas(id === OMADA_SKALES ? [kp.get(SKALES.id)] : paidia.map(p => kp.get(p.id))) ?? 'true';
      ck.setAttribute('aria-checked', k); mati(ck.querySelector(`.${KLASI}-tk`), k);
    }
    for (const o of omades) {
      const ck = doxeio.querySelector(`[data-omada-ck="${o.id}"]`); if (!ck || (paidia && o.id === OMADA_FEROUSA)) continue;
      const k = katastasiOmadas(o.epipeda.map(ly => [ly, ana.get(ly)]), kena) ?? 'true';
      const olaKena = o.epipeda.every(ly => kena.has(ly));
      ck.setAttribute('aria-checked', k); mati(ck.querySelector(`.${KLASI}-tk`), k);
      ck.classList.toggle('keno', olaKena); ck.disabled = olaKena;
      ck.parentNode.querySelector(`.${KLASI}-mono`).disabled = olaKena;
    }
    for (const b of doxeio.querySelectorAll(`.${KLASI}-mono`)) {
      const nai = kleidiKoumpiou(b) === energo;
      b.classList.toggle('piso', nai);   // η ετικέτα λέει την κατάσταση: όχι και aria-pressed
      if (nai) b.disabled = false;   // το «Πίσω» δουλεύει και σε όροφο όπου το επίπεδο είναι κενό
      if ((b.textContent === PISO) === nai) continue;
      b.dataset.titlos ??= b.title;
      b.textContent = nai ? PISO : MONO; b.title = nai ? TITLOS_PISO : b.dataset.titlos;
    }
  }

  /**
   * Τα στοιχεία των επιπέδων που έχουν ρολά, ΧΩΡΙΣ τα ρολά ([{orofos, id}] ανά επίπεδο, από τους ορατούς ορόφους). Με αυτά
   * κρίνεται το επίπεδο όταν ο διακόπτης είναι κλειστός: τα ρολά τα κρύβει ο διακόπτης, όχι το επίπεδο.
   */
  function xorisRola() {
    const m = new Map(), rolaId = new Set(rola.map(x => `${x.orofos}|${x.id}`));
    for (const x of rola) m.set(x.ly, []);
    if (!m.size) return m;
    for (const o of v3.oratoiOrofoi()) v3.stoixeia(o).forEach((f, id) => {
      const lis = m.get(epipedoStoixeiou(f)); if (lis && !rolaId.has(`${o}|${id}`)) lis.push({ orofos: o, id });
    });
    return m;
  }
  /** Η κατάσταση του επιπέδου χωρίς τα ρολά του· null = το επίπεδο έχει μόνο ρολά (τίποτα άλλο να δείξει / κρύψει). */
  const xorisRolaKatastasi = (ly, xr) => { const lis = xr.get(ly); return !lis ? undefined : lis.length ? v3.oratotita.komvos(lis) : null; };

  /** Διακόπτης κλειστός ⇒ κρύβει όσα ρολά φαίνονται ακόμη (μετά από «Όλα», επίπεδο, νέο όροφο). Χωρίς δεύτερη ανανέωση. */
  function epivoliRolon() {
    if (rolaOrata || !rola.length || v3.oratotita.komvos(dieftynsi(rola)) === 'false') return;
    const krypse = rolaGiaApokrypsi(dieftynsi(rola), false, k => v3.oratotita.komvos(k));
    if (!krypse.length) return;
    mazika = true;
    const kane = () => v3.oratotita.vale(krypse, false);
    try { if (v3.oratotita.siopila) v3.oratotita.siopila(kane); else kane(); } finally { mazika = false; }
  }
  /** Άνοιγμα / κλείσιμο του διακόπτη. Άνοιγμα: ξαναφαίνονται τα ρολά, εκτός από όσα είναι σε επίπεδο κρυμμένο ολόκληρο. */
  const rolaDiakoptis = orato => mazi(() => { valeRola(orato); efarmoseRola(); });
  function efarmoseRola() {
    const xr = xorisRola();   // επίπεδο κρυμμένο = κρυμμένα όλα τα ΑΛΛΑ στοιχεία του (τα ρολά τα έκρυβε ο διακόπτης)
    const lis = rolaOrata ? rola.filter(x => xorisRolaKatastasi(x.ly, xr) !== 'false') : rola;
    if (lis.length) v3.oratotita.vale(dieftynsi(lis), rolaOrata);
  }

  function valeRola(orato) { rolaOrata = orato; grapseRola(apothiki, orato); }
  const xorisRolaDiakopti = v3.oratotita.synodeyei?.('rola', { pare: () => rolaOrata, vale: x => { if (x !== rolaOrata) valeRola(x); }, efarmose: efarmoseRola });

  /** Πολλές αλλαγές μαζί: μία ανανέωση στο τέλος, και ένα βήμα της «Προηγούμενης προβολής». */
  function mazi(f) {
    mazika = true;
    try { if (v3.oratotita.vima) v3.oratotita.vima(f); else f(); } finally { mazika = false; ananeosi(); }
  }
  const deixe = (lista, orato) => mazi(() => lista.forEach(ly => v3.epipedo(ly, orato)));
  /**
   * «Όλα» = το τελειωμένο κτίριο: ό,τι φαίνεται από προεπιλογή, μαζί με τα ρολά. Επίπεδο που ξεκινά κλειστό ανοίγει μόνο από τη
   * γραμμή του, και αν το άνοιξε ο χρήστης μένει ανοιχτό (ADR-0027). Λίστα που όρισε η σελίδα (r.epipeda) ανοίγει ολόκληρη.
   */
  function deixeOla() {
    mazi(() => {
      valeRola(true);
      if (r.epipeda || !v3.epipedaArxika) ola.forEach(ly => v3.epipedo(ly, true)); else v3.epipedaArxika();
    });
  }
  /** «Μόνο»: το δεύτερο πάτημα στο ίδιο κουμπί είναι το «Πίσω» του. */
  function mono(kleidi, f) {
    const o = v3.oratotita;
    mazi(o.apomonose ? () => { if (o.istoriko().mono === kleidi) o.piso(); else o.apomonose(kleidi, f); } : f);
  }
  const monoAuta = (kleidi, lista) => { const s = new Set(lista); mono(kleidi, () => ola.forEach(ly => v3.epipedo(ly, s.has(ly)))); };
  const kleidiKoumpiou = b => (b.dataset.monoOmada ? `omada:${b.dataset.monoOmada}` : b.dataset.monoFk ? `fk:${b.dataset.monoFk}` : `l3:${b.dataset.monoL3}`);
  const epipedaYpo = b => (omades.find(o => o.id === b.dataset.ypoOmada)?.epipeda || []).filter(ly => analysiEpipedou(ly)?.ypo === b.dataset.ypo);
  const epipedaGrammis = id => grammes.get(id) ?? [id];
  const omadaMe = id => omades.find(o => o.id === id);
  /** Τα στοιχεία ενός παιδιού / ομάδας του φέροντος ([{orofos, id}]) από τα τρέχοντα δεδομένα. */
  const listaPaidiou = id => id === SKALES.id ? skales : (paidia?.find(p => p.id === id)?.stoixeia || []);
  const listaOmadasF = id => id === OMADA_SKALES ? skales : (paidia || []).flatMap(p => p.stoixeia);
  const deixeStoixeia = (lis, orato) => { v3.oratotita.vale(lis, orato); ananeosi(); };
  const monoStoixeia = (kleidi, lis) => mono(kleidi, () => v3.oratotita.monoAuto(lis, kleidi));

  const onClick = e => {
    const b = e.target.closest?.('button'); if (!b || b.disabled || !doxeio.contains(b)) return;
    if (b.dataset.ep === 'ola') return deixeOla();
    if (b.dataset.ep === 'kanena') return deixe(ola, false);
    if (b.dataset.ep === 'prin') { v3.oratotita.proigoumeni(); return ananeosi(); }
    if (b.dataset.rola) return rolaDiakoptis(!rolaOrata);
    if (b.classList.contains(`${KLASI}-velos`)) return anoigma(b.closest(`.${KLASI}-omada`).dataset.omada, b.getAttribute('aria-expanded') !== 'true');
    if (b.dataset.monoFk) return monoStoixeia(kleidiKoumpiou(b), listaPaidiou(b.dataset.monoFk));
    if (b.dataset.fk) return e.altKey ? monoStoixeia(`fk:${b.dataset.fk}`, listaPaidiou(b.dataset.fk)) : deixeStoixeia(listaPaidiou(b.dataset.fk), b.getAttribute('aria-pressed') !== 'true');
    if (b.dataset.monoOmada && paidia && (b.dataset.monoOmada === OMADA_FEROUSA || b.dataset.monoOmada === OMADA_SKALES)) return monoStoixeia(kleidiKoumpiou(b), listaOmadasF(b.dataset.monoOmada));
    if (b.dataset.omadaCk && paidia && (b.dataset.omadaCk === OMADA_FEROUSA || b.dataset.omadaCk === OMADA_SKALES)) {
      const lis = listaOmadasF(b.dataset.omadaCk);
      return e.altKey ? monoStoixeia(`omada:${b.dataset.omadaCk}`, lis) : deixeStoixeia(lis, b.getAttribute('aria-checked') !== 'true');
    }
    if (b.dataset.monoOmada) return monoAuta(kleidiKoumpiou(b), omadaMe(b.dataset.monoOmada)?.epipeda || []);
    if (b.dataset.monoL3) return monoAuta(kleidiKoumpiou(b), epipedaGrammis(b.dataset.monoL3));
    if (b.dataset.ypo) { const lis = epipedaYpo(b); return e.altKey ? monoAuta(`ypo:${b.dataset.ypoOmada}:${b.dataset.ypo}`, lis) : deixe(lis, b.getAttribute('aria-checked') !== 'true'); }
    if (b.dataset.omadaCk) {
      const o = omadaMe(b.dataset.omadaCk); if (!o) return;
      if (e.altKey) return monoAuta(`omada:${o.id}`, o.epipeda);
      return deixe(o.epipeda, b.getAttribute('aria-checked') !== 'true');
    }
    if (b.dataset.l3) {
      const lis = epipedaGrammis(b.dataset.l3), orato = b.getAttribute('aria-pressed') !== 'true';
      if (e.altKey) return monoAuta(`l3:${b.dataset.l3}`, lis);
      if (lis.length === 1) v3.epipedo(lis[0], orato); else deixe(lis, orato);
    }
  };
  doxeio.addEventListener('click', onClick);
  v3.on('oratotita', ananeosi); v3.on('orofoi', ananeosi);
  xtise(); ananeosi();

  return {
    ananeosi,
    omades: () => omades.map(o => ({ ...o, epipeda: [...o.epipeda] })),
    kena: () => new Set(kena),
    mazi,
    rola: () => ({ orata: rolaOrata, plithos: rola.length }),
    anoigma: (id, anoixto) => anoigma(id, anoixto),
    katastrofi() {
      xorisRolaDiakopti?.();
      doxeio.removeEventListener('click', onClick);
      v3.off?.('oratotita', ananeosi); v3.off?.('orofoi', ananeosi);
    },
  };
}
