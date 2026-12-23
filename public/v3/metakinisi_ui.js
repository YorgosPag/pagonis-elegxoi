// ΜΕΤ-ΣΕΛ (pagonis-bim#305, απόφαση 5/5): κουμπί «Μετακίνηση» δίπλα στη «Διαγραφή» (ΔΙΑΓ-02), όπως η Move του Revit.
// Ροή: επιλογή στοιχείου → «Μετακίνηση» → πάνελ με dx / dy / dz (μ., άξονες του IFC) και ένδειξη απόστασης, ενώ στο 3D το
// φάντασμα του στοιχείου πάει στη νέα θέση (metakinisi3d.js: βελάκια X / Y / Z με κούμπωμα· το σύρσιμο γεμίζει τα πεδία και
// το πληκτρολόγιο μετακινεί το φάντασμα). «Αποστολή» → (πάνω από το όριο: επιβεβαίωση, απόφαση 3/5) → grapse(εντολή): η
// σελίδα γράφει θέμα BCF «Μετακίνηση» με themata_bcf.themaEntolis· το αίτημα JSON βγαίνει από το θέμα (entoles.aitimataMetakinisis).
// «Ακύρωση» / Esc / αλλαγή επιλογής = ΚΑΜΙΑ αποστολή. Η σελίδα ΔΕΝ μετακινεί το μοντέλο (Κ-099).
// Ανενεργό χωρίς σύνδεση ή χωρίς ένα στοιχείο: aria-disabled + title με τον λόγο (WCAG 4.1.2), όπως η «Διαγραφή».
// Το module δεν αγγίζει καθολικά της σελίδας: φτιάχνει στοιχεία με doxeio.ownerDocument.
import { mporeiNaZitisei, entoliApoStoixeio, PROEIDOPOIISI_FEROU } from './entoles.js';
import {
  parametroiMetakinisis, diavaseMetra, morfiMetron, egkyriMetatopisi, xreiazetaiEpivevaiosi, keimenoEpivevaiosisOriou, endeixiApostasis,
} from './metakinisi.js';

export const KEIMENA_METAKINISIS = Object.freeze({
  koumpi: 'Μετακίνηση',
  titlos: 'Αίτημα μετακίνησης του στοιχείου (θέμα «Μετακίνηση» για τον μελετητή)',
  odigia: 'Σύρε ένα βελάκι στο 3D ή γράψε dx / dy / dz σε μέτρα (άξονες του IFC, Z πάνω).',
  apostoli: 'Αποστολή',
  akyrosi: 'Ακύρωση',
  lathos: 'Μη έγκυρος αριθμός (π.χ. 0,10).',
  miden: 'Δώσε μετακίνηση σε έναν τουλάχιστον άξονα.',
  egine: 'Γράφτηκε αίτημα μετακίνησης.',
  apetyxe: 'Το αίτημα δεν γράφτηκε.',
  akyrothike: 'Η μετακίνηση ακυρώθηκε· δεν στάλθηκε τίποτα.',
});

const STYL_KOUMPI = 'font:inherit;padding:4px 10px;border-radius:4px;cursor:pointer;color:var(--ink,#1a1a1a);background:var(--paper,#ffffff);border:1px solid var(--line,#5f6368)';
// χωρίς display: το inline display:flex θα νικούσε το [hidden] και το κρυμμένο πάνελ θα έπιανε χώρο (εμφανίσηΠάνελ)
const STYL_PANEL = 'flex-wrap:wrap;gap:6px;align-items:center;padding:6px 8px;margin-top:4px;border:1px solid var(--line,#5f6368);border-radius:4px;background:var(--paper,#ffffff);color:var(--ink,#1a1a1a)';
const STYL_PEDIO = 'font:inherit;width:6em;padding:2px 4px;border:1px solid var(--line,#5f6368);border-radius:3px';
const AXONES_PEDION = Object.freeze([['dx', 'X'], ['dy', 'Y'], ['dz', 'Z']]);

/**
 * Το κουμπί και το πάνελ μέσα στο `doxeio`.
 * @param epilegmena () => features του GLB που είναι επιλεγμένα ([{ gid, ifc, n?, fero?, ly? , bb? }])
 * @param syndedemenos () => boolean
 * @param orofos (feature) => όνομα ορόφου ή null
 * @param grapse async (entoli) => boolean: η σελίδα γράφει το θέμα (themaEntolis + βάση)
 * @param epivevaiosi (κείμενο) => boolean | Promise<boolean>: μόνο πάνω από το όριο (προεπιλογή: confirm του παραθύρου)
 * @param minima (κείμενο) => void: ανακοίνωση (π.χ. aria-live της σελίδας)
 * @param gizmo προαιρετικό (metakinisi3d): { arxi(feature, { parametroi, allagi(m) }), thesi(m), telos() }
 * @param parametroi παράμετροι της metakinisi.js (βήμα, κουμπώματα, όριο, χρώματα)· ό,τι λείπει = προεπιλογή
 * @returns {{ koumpi, panel, ananeosi, anoixe, apostoli, akyrosi, pliktro, metatopisi, anoixto, katastrofi }}
 */
export function metakinisiUI(doxeio, {
  epilegmena, syndedemenos, orofos = () => null, grapse, epivevaiosi, minima = () => {}, gizmo = null, parametroi = {},
}) {
  const P = parametroiMetakinisis(parametroi);
  const doc = doxeio.ownerDocument;
  const win = doc.defaultView;
  const rotise = epivevaiosi ?? (k => (win?.confirm ? win.confirm(k) : false));
  const ftiaxe = (tag, props = {}, styl = '') => {
    const e = doc.createElement(tag);
    Object.assign(e, props);
    if (styl) e.setAttribute('style', styl);
    return e;
  };

  const k = ftiaxe('button', { type: 'button', className: 'v3-metakinisi', textContent: KEIMENA_METAKINISIS.koumpi }, STYL_KOUMPI);
  const panel = ftiaxe('div', { className: 'v3-metakinisi-panel', hidden: true }, STYL_PANEL);
  /** [hidden] + display μαζί: το hidden για την προσβασιμότητα, το display επειδή το inline στυλ νικά το [hidden] του browser. */
  const emfanisiPanel = nai => { panel.hidden = !nai; if (panel.style) panel.style.display = nai ? 'flex' : 'none'; };
  emfanisiPanel(false);
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', KEIMENA_METAKINISIS.koumpi);
  const odigia = ftiaxe('span', { className: 'v3-metakinisi-odigia', textContent: KEIMENA_METAKINISIS.odigia });
  const pedia = {};
  const etiketes = AXONES_PEDION.map(([kl, ax]) => {
    const l = ftiaxe('label', { textContent: `${kl} (${ax}) ` });
    const i = ftiaxe('input', { type: 'text', value: '0', name: `metakinisi-${kl}`, className: `v3-metakinisi-${kl}` }, STYL_PEDIO);
    i.setAttribute('inputmode', 'decimal');
    i.setAttribute('autocomplete', 'off');
    i.setAttribute('aria-label', `${kl} σε μέτρα (άξονας ${ax} του IFC)`);
    l.append(i);
    pedia[kl] = i;
    return l;
  });
  const endeixi = ftiaxe('output', { className: 'v3-metakinisi-endeixi', textContent: endeixiApostasis(null) });
  endeixi.setAttribute('aria-live', 'polite');
  const kApostoli = ftiaxe('button', { type: 'button', className: 'v3-metakinisi-apostoli', textContent: KEIMENA_METAKINISIS.apostoli }, STYL_KOUMPI);
  const kAkyrosi = ftiaxe('button', { type: 'button', className: 'v3-metakinisi-akyrosi', textContent: KEIMENA_METAKINISIS.akyrosi }, STYL_KOUMPI);
  panel.append(odigia, ...etiketes, endeixi, kApostoli, kAkyrosi);
  doxeio.append(k, panel);

  let trexei = false;
  /** Η ανοιχτή μετακίνηση: { f, guid } ή null. */
  let anoixti = null;

  const katastasi = () => {
    const ep = epilegmena() || [];
    const m = mporeiNaZitisei({ syndedemenos: !!syndedemenos(), epilegmena: ep });
    const vasi = m.ok ? entoliApoStoixeio(ep[0], { orofos: orofos(ep[0]) }) : null;
    return { ...m, f: m.ok ? ep[0] : null, vasi };
  };

  /** Οι τιμές των πεδίων: { dx, dy, dz } (κενό = 0) ή null αν κάποιο δεν είναι αριθμός. */
  function metatopisi() {
    const m = {};
    for (const [kl] of AXONES_PEDION) {
      const v = diavaseMetra(pedia[kl].value);
      if (v === null) return null;
      m[kl] = v;
    }
    return m;
  }

  function deixe() {
    const m = metatopisi();
    endeixi.textContent = m ? endeixiApostasis(m) : KEIMENA_METAKINISIS.lathos;
    if (m && xreiazetaiEpivevaiosi(m, P)) endeixi.dataset.panoOriou = '1'; else delete endeixi.dataset.panoOriou;
    return m;
  }

  function ananeosi() {
    const s = katastasi();
    // Άλλαξε η επιλογή ή κόπηκε η σύνδεση ενώ το πάνελ είναι ανοιχτό ⇒ ακύρωση (τίποτα δεν στέλνεται).
    if (anoixti && !trexei && (!s.ok || s.vasi.guid !== anoixti.guid)) kleise(true);
    const energo = s.ok && !trexei;
    k.setAttribute('aria-disabled', energo ? 'false' : 'true');
    k.setAttribute('aria-expanded', anoixti ? 'true' : 'false');
    k.style.opacity = energo ? '' : '0.55';
    k.title = s.ok ? (s.vasi.fero ? `${KEIMENA_METAKINISIS.titlos}\n${PROEIDOPOIISI_FEROU}` : KEIMENA_METAKINISIS.titlos) : s.logos;
    if (s.vasi?.fero) k.dataset.fero = '1'; else delete k.dataset.fero;
    return s;
  }

  /** Από το gizmo (σύρσιμο): γράφει τα πεδία με τη μορφή της σελίδας («0,10»). */
  function apoGizmo(m) {
    if (!anoixti || !m) return;
    for (const [kl] of AXONES_PEDION) pedia[kl].value = morfiMetron(m[kl] ?? 0);
    deixe();
  }

  /** Ανοίγει τη μετακίνηση για το επιλεγμένο στοιχείο. @returns true αν άνοιξε. */
  function anoixe() {
    const s = ananeosi();
    if (!s.ok || trexei) return false;
    if (anoixti) return true;
    anoixti = { f: s.f, guid: s.vasi.guid };
    for (const [kl] of AXONES_PEDION) pedia[kl].value = '0';
    emfanisiPanel(true);
    deixe();
    ananeosi();
    try { gizmo?.arxi(s.f, { parametroi: P, allagi: apoGizmo }); } catch { /* χωρίς 3D: μένουν τα πεδία */ }
    pedia.dx.focus?.();
    return true;
  }

  function kleise(akyrothike) {
    if (!anoixti) return;
    anoixti = null;
    emfanisiPanel(false);
    try { gizmo?.telos(); } catch { /* τίποτα */ }
    if (akyrothike) minima(KEIMENA_METAKINISIS.akyrothike);
  }

  /** «Ακύρωση» / Esc: κλείνει χωρίς να στείλει τίποτα. */
  function akyrosi() {
    if (!anoixti || trexei) return false;
    kleise(true);
    ananeosi();
    return true;
  }

  /**
   * «Αποστολή»: έλεγχος → (πάνω από το όριο: επιβεβαίωση· «Όχι» = τίποτα, το πάνελ μένει) → grapse(εντολή).
   * @returns true μόνο αν γράφτηκε.
   */
  async function apostoli() {
    if (!anoixti || trexei) return false;
    const s = katastasi();
    if (!s.ok || s.vasi.guid !== anoixti.guid) { akyrosi(); return false; }
    const m = deixe();
    if (!m) { minima(KEIMENA_METAKINISIS.lathos); return false; }
    const d = egkyriMetatopisi(m, { anoxi: P.anoxi_thesis_m });
    if (!d) { minima(KEIMENA_METAKINISIS.miden); return false; }
    const panoOriou = xreiazetaiEpivevaiosi(d, P);
    if (panoOriou && !(await rotise(keimenoEpivevaiosisOriou(d, P)))) return false;
    const entoli = entoliApoStoixeio(s.f, { entoli: 'metakinisi', orofos: orofos(s.f), metatopisi: d, epivevaiothike: panoOriou });
    if (!entoli) { minima(KEIMENA_METAKINISIS.apetyxe); return false; }
    trexei = true;
    ananeosi();
    let ok = false;
    try { ok = (await grapse(entoli)) === true; } catch { ok = false; }
    trexei = false;
    if (ok) kleise(false);
    ananeosi();
    minima(ok ? KEIMENA_METAKINISIS.egine : KEIMENA_METAKINISIS.apetyxe);
    return ok;
  }

  /** Για τον χειριστή πλήκτρων της σελίδας: με ανοιχτό πάνελ, Esc = ακύρωση, Enter = αποστολή. @returns true αν ήταν δικό μας. */
  function pliktro(ev) {
    if (!anoixti || !ev || ev.ctrlKey || ev.altKey || ev.metaKey || ev.repeat) return false;
    if (ev.key === 'Escape') { ev.preventDefault?.(); akyrosi(); return true; }
    if (ev.key === 'Enter') { ev.preventDefault?.(); apostoli(); return true; }
    return false;
  }

  const klik = () => { if (anoixti) akyrosi(); else anoixe(); };
  const klikApostoli = () => { apostoli(); };
  const klikAkyrosi = () => { akyrosi(); };
  const allagiPediou = () => { const m = deixe(); if (m && anoixti) { try { gizmo?.thesi(m); } catch { /* τίποτα */ } } };
  const pliktroPediou = ev => { pliktro(ev); };
  k.addEventListener('click', klik);
  kApostoli.addEventListener('click', klikApostoli);
  kAkyrosi.addEventListener('click', klikAkyrosi);
  for (const i of Object.values(pedia)) { i.addEventListener('input', allagiPediou); i.addEventListener('keydown', pliktroPediou); }
  ananeosi();

  return {
    koumpi: k, panel, pedia, endeixi, parametroi: P, ananeosi, anoixe, apostoli, akyrosi, pliktro, metatopisi,
    anoixto: () => !!anoixti,
    katastrofi() {
      kleise(false);
      k.removeEventListener('click', klik);
      kApostoli.removeEventListener('click', klikApostoli);
      kAkyrosi.removeEventListener('click', klikAkyrosi);
      for (const i of Object.values(pedia)) { i.removeEventListener('input', allagiPediou); i.removeEventListener('keydown', pliktroPediou); }
      k.remove(); panel.remove();
    },
  };
}
