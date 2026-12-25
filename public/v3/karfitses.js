// ΘΕΜ-01, βήμα 3: ΚΑΡΦΙΤΣΕΣ των θεμάτων πάνω στο 3D, με χρώμα κατάστασης, όπως BIMcollab / ACC Issues / Revizto:
// κόκκινη «Ανοιχτό» · πορτοκαλί «Σε εξέλιξη» · κίτρινη «Προς έλεγχο» (ΔΟΚΙΜΗ) · πράσινη «Κλειστό» (εγκρίθηκε / εφαρμόστηκε).
// Η θέση βγαίνει ΜΟΝΟ από τα στοιχεία του θέματος (BCF Components = IfcGuid → epilogi.vres → κουτί του στοιχείου, Κ-099):
// πάνω από το κέντρο του κουτιού τους. Θέμα χωρίς στοιχείο στους φορτωμένους ορόφους = καμία καρφίτσα (ποτέ μαντεψιά).
// ΘΕΜ-ΠΙΝΕΖΑ: θέμα καρφωμένο σε σημείο της κάτοψης (katopsi = {x, y, orofos}) χωρίς στοιχείο που βρίσκεται = καρφίτσα
// στο ΙΔΙΟ σημείο: (x, ύψος του ορόφου, −y) (σύμβαση logiki.tridiastatoSeKatopsi). Δεν είναι μαντεψιά: το σημείο το έδωσε ο χρήστης.
// Φίλτρο: όροφοι που φαίνονται (ό,τι κρύβει ο όροφος, το κρύβει και η καρφίτσα), ακίνητο, κατάσταση. Ό,τι κόβει η τομή, κρύβεται.
// ΘΕΜ-BCF: χωρίς ρητό φίλτρο κατάστασης ισχύει το ΚΟΙΝΟ φίλτρο της σελίδας (filtro_thematon.js: τα «Κλειστό» κρυφά από
// προεπιλογή)· στην αλλαγή του φίλτρου οι καρφίτσες ξαναϋπολογίζονται. Η «Προς έλεγχο» έχει διπλό σκούρο δαχτυλίδι (περιμένει
// επαλήθευση: ξεχωρίζει και χωρίς χρώμα).
// Κλικ → anoixe(θέμα) της σελίδας (π.χ. lista_thematon.anoixeThema). Τα θέματα ΔΕΝ αποθηκεύονται εδώ. Το χρώμα δεν είναι η
// μόνη ένδειξη (WCAG 1.4.1): κάθε καρφίτσα έχει γράμμα κατάστασης και aria-label «Θέμα: τίτλος · κατάσταση».
import { gidLista } from './logiki.js';
import { koutiModelou } from './koutia_modelou.js';
import { egkyroSimeioKatopsis } from './themata_bcf.js';
import { filtroThematon, KLEISTO, PROS_ELEGXO } from './filtro_thematon.js';
import { etiketaArithmou } from './arithmoi_thematon.js';
import { omadopoiisi, epeigousaKatastasi, etiketaOmadas, AKTINA_OMADAS, DIASTIMA_OMADON } from './omades_karfitson.js';
import { oratesKarfitses } from './oratotita_karfitson.js';

export const XROMATA_KATASTASIS = Object.freeze({ 'Ανοιχτό': '#d62d20', 'Σε εξέλιξη': '#e8731a', 'Προς έλεγχο': '#d4a106', 'Κλειστό': '#2e9d4f' });
export const GRAMMA_KATASTASIS = Object.freeze({ 'Ανοιχτό': 'Α', 'Σε εξέλιξη': 'Ε', 'Προς έλεγχο': 'Δ', 'Κλειστό': '✓' });
/** Χρώμα του γράμματος ανά κατάσταση: αντίθεση ≥ 4,5:1 με το φόντο της καρφίτσας (WCAG 1.4.3· το ελέγχει τεστ). */
export const KEIMENO_KATASTASIS = Object.freeze({ 'Ανοιχτό': '#ffffff', 'Σε εξέλιξη': '#1a1a1a', 'Προς έλεγχο': '#1a1a1a', 'Κλειστό': '#1a1a1a' });

// ΘΕΜ-ΚΛΕΙΣΤΑ-01: τα «Κλειστό» φαίνονται μόνο με «Εμφάνιση κλειστών» (κοινό φίλτρο, μνήμη στον browser) και τότε
// ως ΑΧΝΕΣ πράσινες, ΜΙΚΡΟΤΕΡΕΣ καρφίτσες (όπως τα resolved του BIMcollab): δεν ανταγωνίζονται τα ανοιχτά. Ίδιες τιμές 2D / 3D.
/**
 * Σχεδιαστικές τιμές των καρφιτσών (ΠΑΡ-01): παράμετροι με προεπιλογή. Το karfitses τις δέχεται ως `ctx.parametroi`, το
 * karfitsesApoThemata το ύψος ως επιλογή· οι παλιές σταθερές (KLIMAKA_KLEISTOU …) μένουν ως οι προεπιλογές τους.
 */
export const PROEPILOGES_KARFITSON = Object.freeze({
  klimakaKleistou: 0.7,         // μέγεθος του «Κλειστό» ως μέρος του κανονικού
  adiafaneiaKleistou: 0.55,
  ypsosPanoApoStoixeia: 0.3,    // μ. πάνω από την κορυφή των στοιχείων
  megethos: 22,                 // px (CSS)
  megethosOmadas: 28,           // px: ο κύκλος της ομάδας
  megethosAfis: 44,             // px, καρφίτσα και ομάδα στην αφή (WCAG 2.5.5)
  elaxistiEktasiOmadas: 0.3,    // μ.: ομάδα με μικρότερη έκταση στο 3D δεν «ανοίγει» με ζουμ (ίδιο σημείο) → ανοίγει το πρώτο θέμα της
  perithorioEstiasis: 1,        // μ. γύρω από τα στοιχεία της ομάδας στην εστίαση
});
export const KLIMAKA_KLEISTOU = PROEPILOGES_KARFITSON.klimakaKleistou;
export const ADIAFANEIA_KLEISTOU = PROEPILOGES_KARFITSON.adiafaneiaKleistou;

/** Μέγεθος (px) και αδιαφάνεια της καρφίτσας ανά κατάσταση: τα «Κλειστό» μικρότερα και αχνά, τα άλλα ως έχουν. */
export function opsiKarfitsas(katastasi, megethos, { klimakaKleistou = KLIMAKA_KLEISTOU, adiafaneiaKleistou = ADIAFANEIA_KLEISTOU } = {}) {
  return katastasi === KLEISTO ? { m: Math.round(megethos * klimakaKleistou), adiafaneia: adiafaneiaKleistou } : { m: megethos, adiafaneia: 1 };
}

/** Λόγος αντίθεσης δύο χρωμάτων #rrggbb (WCAG 2.x: σχετική φωτεινότητα sRGB). */
export function antithesi(a, b) {
  const L = h => {
    const [r, g, bl] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const x = L(a), y = L(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// εστίαση από το πληκτρολόγιο: ορατό περίγραμμα (WCAG 2.4.7), που δεν γίνεται με inline στυλ.
// ADR-0017 (εισιτήριο 659): ο λευκός δακτύλιος (--white) και ο σκούρος (--plan-ink) μένουν σταθεροί και στα δύο θέματα,
// γιατί ξεχωρίζουν την καρφίτσα από το μοντέλο· τα χρώματα σοβαρότητας / δεδομένων δεν αλλάζουν.
const STYL = `.v3-karfitsa:focus-visible{outline:3px solid var(--focus);outline-offset:3px;box-shadow:0 0 0 2px var(--white)}`
  + `.v3-karfitsa.v3-karfitsa-elegxos{box-shadow:0 0 0 2px var(--plan-ink),0 0 0 4px var(--white),0 1px 6px rgba(0,0,0,.5)!important}`
  + `.v3-karfitsa-omada:focus-visible{outline:3px solid var(--focus);outline-offset:3px;box-shadow:0 0 0 2px var(--white)}`;

/** Το θέμα (ΣΥΝ-01) μέσα σε θέμα 3D (ΘΕΜ-01) ή το ίδιο. */
const themaTou = x => (x?.thema && typeof x.thema === 'object' ? x.thema : x);

/**
 * Θέση καρφίτσας από τα κουτιά bb = [minx, miny, minz, maxx, maxy, maxz] των στοιχείων: κέντρο στο οριζόντιο επίπεδο,
 * λίγο πάνω από την κορυφή (ypsos μ.). null χωρίς κανένα έγκυρο κουτί. Καθαρή λογική.
 */
export function thesiKarfitsas(bbs, ypsos = PROEPILOGES_KARFITSON.ypsosPanoApoStoixeia) {
  const k = (bbs || []).filter(b => Array.isArray(b) && b.length === 6 && b.every(Number.isFinite));
  if (!k.length) return null;
  const min = i => Math.min(...k.map(b => b[i])), max = i => Math.max(...k.map(b => b[i]));
  return [(min(0) + max(3)) / 2, max(4) + ypsos, (min(2) + max(5)) / 2];
}

/**
 * Ύψος (y του 3D, μ.) για καρφίτσα σημείου κάτοψης, από τον δείκτη του ορόφου (ctx.flo): η στάθμη τομής της κάτοψης
 * (stathmes.tomi, +1,00 από το δάπεδο) ή, χωρίς αυτήν, κάτω άκρο του ορόφου + 1 μ. null όταν δεν ξέρουμε (καμία καρφίτσα).
 */
export function ypsosOrofouApoFlo(fo) {
  const t = fo?.stathmes?.tomi;
  if (typeof t === 'number' && Number.isFinite(t)) return t;
  const z = Array.isArray(fo?.bbox) ? fo.bbox[1] : NaN;
  return typeof z === 'number' && Number.isFinite(z) ? z + 1 : null;
}

/** Θέση καρφίτσας ενός σημείου κάτοψης στο 3D: [x, ύψος, −y] ή null (άκυρο σημείο / άγνωστο ύψος). */
export function thesiApoKatopsi(katopsi, ypsosOrofou) {
  const k = egkyroSimeioKatopsis(katopsi);
  const h = k && typeof ypsosOrofou === 'function' ? ypsosOrofou(k.orofos) : null;
  return typeof h === 'number' && Number.isFinite(h) ? [k.x, h, k.y === 0 ? 0 : -k.y] : null;
}

/**
 * Καρφίτσες από θέματα: [{guid, titlos, katastasi, xroma, gramma, thesi, orofoi, thema}] μόνο για όσα έχουν θέση.
 * vres(IfcGuid) → [{orofos, id}] (epilogi.vres) · bbGia({orofos, id}) → bb ή null.
 * filtro: {orofoi?: [id] (ορατοί όροφοι), akinito?: κωδικός, katastaseis?: [κατάσταση]}.
 * ypsosOrofou(orofos) → μ. (προαιρετικό): για τα θέματα σημείου κάτοψης· τα στοιχεία, όταν βρίσκονται, έχουν προτεραιότητα.
 */
export function karfitsesApoThemata(themata, vres, bbGia, { orofoi = null, akinito = null, katastaseis = null, ypsosOrofou = null,
  ypsosPanoApoStoixeia = PROEPILOGES_KARFITSON.ypsosPanoApoStoixeia } = {}) {
  const ap = [];
  for (const x of themata || []) {
    const t = themaTou(x);
    if (!t || typeof t.guid !== 'string' || !Array.isArray(t.stoixeia) || !(t.katastasi in XROMATA_KATASTASIS)) continue;
    if (akinito != null && x.akinito != null && x.akinito !== akinito) continue;
    if (katastaseis && !katastaseis.includes(t.katastasi)) continue;
    const stoixeia = t.stoixeia.flatMap(g => gidLista(g)).flatMap(g => vres(g) || [])
      .filter(s => !orofoi || orofoi.includes(String(s.orofos)));
    let thesi = thesiKarfitsas(stoixeia.map(bbGia), ypsosPanoApoStoixeia), oroi = [...new Set(stoixeia.map(s => String(s.orofos)))];
    if (!thesi && x?.katopsi) {
      const k = egkyroSimeioKatopsis(x.katopsi);
      if (k && (!orofoi || orofoi.map(String).includes(k.orofos))) { thesi = thesiApoKatopsi(k, ypsosOrofou); oroi = [k.orofos]; }
    }
    if (!thesi) continue;
    ap.push({ guid: t.guid, titlos: t.titlos || '', katastasi: t.katastasi, xroma: XROMATA_KATASTASIS[t.katastasi], keimeno: KEIMENO_KATASTASIS[t.katastasi],
      gramma: GRAMMA_KATASTASIS[t.katastasi], thesi, orofoi: oroi, thema: x });
  }
  return ap;
}

export const ELAXISTI_EKTASI_OMADAS = PROEPILOGES_KARFITSON.elaxistiEktasiOmadas;

/**
 * Καρφίτσες πάνω στον viewer (ctx του πυρήνα). vale(themata, {anoixe, akinito, katastaseis, arithmos: guid → n}) τις ορίζει· ξαναϋπολογίζονται
 * όταν αλλάζουν οι όροφοι που φαίνονται ή φορτώνεται όροφος. Κουμπιά HTML πάνω από τον καμβά, προβολή σε κάθε καρέ.
 * ΘΕΜ-ΚΑΡΦ-ΟΜΑΔΕΣ (προαιρετικά, μόνο όταν τα δώσει η σελίδα):
 *   · oratotita: η κοινή ορατότητα (oratotita_karfitson.js: «Όλα» / «Μόνο επιλεγμένο» / «Κανένα»)· στην αλλαγή της ξαναϋπολογίζονται·
 *   · omades: true (ή ακτίνα σε px): καρφίτσες < 28 px μεταξύ τους στην οθόνη = ένας κύκλος με τον αριθμό τους, στο χρώμα της
 *     πιο επείγουσας κατάστασης· κλικ = εστίαση της κάμερας στα στοιχεία της ομάδας (ctx.ploigisi.estiasi). Ομάδα στο ίδιο σημείο
 *     (ζουμ δεν τη χωρίζει) = anoixeOmada(θέματα) ή, χωρίς αυτό, anoixe(πρώτο θέμα). Ξαναϋπολογίζονται με throttle στην κίνηση.
 */
export function karfitses(ctx) {
  const P = { ...PROEPILOGES_KARFITSON, ...ctx.parametroi };
  const { canvas, ev } = ctx, goneas = canvas.parentElement, egg = canvas.ownerDocument;
  const THREE = ctx.THREE;
  const strosi = egg && goneas ? egg.createElement('div') : null;
  if (strosi) {
    strosi.className = 'v3-karfitses';
    strosi.setAttribute('role', 'group');
    strosi.setAttribute('aria-label', 'Θέματα στο 3D');
    Object.assign(strosi.style, { position: 'absolute', left: '0', top: '0', width: '0', height: '0', zIndex: '2' });
    const styl = egg.createElement('style'); styl.textContent = STYL;
    strosi.append(styl);
    goneas.append(strosi);
  }
  let themata = [], epiloges = {}, lista = [], koumpia = new Map();
  let offOratotitas = null, oratotitaTora = null;
  let omades = [], koumpiaOmadon = new Map(), teleytaioOmadon = -Infinity, anamoniOmadon = null, neaLista = true;
  const xronos = () => (typeof ctx.xronos === 'function' ? ctx.xronos() : Date.now());
  const xondro = !!egg?.defaultView?.matchMedia?.('(pointer: coarse)')?.matches, m = xondro ? P.megethosAfis : P.megethos;
  const rec = id => ctx.FL.get(String(id));
  const bbGia = ({ orofos, id }) => koutiModelou(rec(orofos), id);   // σταθερή θέση: η πινέζα δεν ακολουθεί την κίνηση

  function ypologise() {
    const vres = g => ctx.epilogi?.api?.vres?.(g) ?? [];
    const ypsosOrofou = id => ypsosOrofouApoFlo(ctx.flo?.(String(id)));
    lista = karfitsesApoThemata(themata, vres, bbGia, { orofoi: ctx.oratoi(), akinito: epiloges.akinito ?? null, katastaseis: epiloges.katastaseis ?? filtroThematon.orates(), ypsosOrofou,
      ypsosPanoApoStoixeia: P.ypsosPanoApoStoixeia });
    if (epiloges.oratotita?.pare) lista = oratesKarfitses(lista, epiloges.oratotita.pare());   // ΘΕΜ-ΚΑΡΦ-ΟΜΑΔΕΣ
    neaLista = true;
    if (strosi) {
      const nea = new Map();
      for (const k of lista) {
        let b = koumpia.get(k.guid);
        if (!b) {
          b = egg.createElement('button');
          b.type = 'button'; b.className = 'v3-karfitsa';
          Object.assign(b.style, { position: 'absolute',
            borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)', border: '2px solid var(--white)', boxShadow: '0 1px 3px rgba(0,0,0,.45)',
            font: 'var(--fw-semibold) var(--fs-xs)/1 var(--font)', padding: '0', cursor: 'pointer' });
          b.append(egg.createElement('span'));
          b.firstChild.style.display = 'inline-block'; b.firstChild.style.transform = 'rotate(45deg)';
          b.addEventListener('click', e => { e.stopPropagation(); const x = lista.find(l => l.guid === b.dataset.guid); if (x) { ev.emit('karfitsa', x.thema); epiloges.anoixe?.(x.thema); } });
          b.addEventListener('pointerdown', e => e.stopPropagation());   // όχι περιστροφή / επιλογή από κάτω
        }
        b.dataset.guid = k.guid; b.dataset.katastasi = k.katastasi;
        b.className = k.katastasi === PROS_ELEGXO ? 'v3-karfitsa v3-karfitsa-elegxos' : k.katastasi === KLEISTO ? 'v3-karfitsa v3-karfitsa-kleisto' : 'v3-karfitsa';
        const o = opsiKarfitsas(k.katastasi, m, P);   // η κατάσταση αλλάζει στο ίδιο κουμπί: μέγεθος / αδιαφάνεια κάθε φορά
        Object.assign(b.style, { width: `${o.m}px`, height: `${o.m}px`, marginLeft: `${-o.m / 2}px`, marginTop: `${-o.m}px`, opacity: String(o.adiafaneia) });
        b.style.background = k.xroma; b.style.color = k.keimeno; b.firstChild.textContent = k.gramma;
        const ar = etiketaArithmou(epiloges.arithmos?.(k.guid)), pro = ar ? `${ar} · ` : '';   // ΘΕΜ-ΑΡ
        b.title = `${pro}${k.titlos} · ${k.katastasi}`; b.setAttribute('aria-label', `Θέμα${ar ? ` ${ar}` : ''}: ${k.titlos} · ${k.katastasi}`);
        nea.set(k.guid, b);
        strosi.append(b);
      }
      for (const [g, b] of koumpia) if (!nea.has(g)) b.remove();
      koumpia = nea;
    }
    ctx.zitaSxediasi();
    return lista.length;
  }

  // κάθε καρέ: προβολή στην οθόνη· πίσω από την κάμερα, έξω από τον καμβά ή κομμένο από τομή = κρυφό
  const v = THREE ? new THREE.Vector3() : null;
  const provoli = () => {
    if (!strosi) return;
    if (!lista.length) { if (koumpiaOmadon.size) zografiseOmades([], new Map()); return; }
    const w = canvas.clientWidth, h = canvas.clientHeight, cam = ctx.camera, plana = ctx.renderer?.clippingPlanes || [];
    cam.updateMatrixWorld();
    const thesis = new Map();   // guid → {x, y} οθόνης των ορατών
    for (const k of lista) {
      const b = koumpia.get(k.guid);
      if (!b) continue;
      v.set(...k.thesi);
      const kommeno = plana.some(p => p.distanceToPoint(v) < -1e-4);
      const mprosta = v.clone().applyMatrix4(cam.matrixWorldInverse).z < 0;
      v.project(cam);
      const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
      b.hidden = kommeno || !mprosta || x < 0 || x > w || y < 0 || y > h;
      b.style.left = `${canvas.offsetLeft + x}px`; b.style.top = `${canvas.offsetTop + y}px`;
      if (!b.hidden) thesis.set(k.guid, { x, y });
    }
    if (epiloges.omades) omadopoiise(thesis);
    else if (koumpiaOmadon.size) zografiseOmades([], thesis);
  };

  // ΘΕΜ-ΚΑΡΦ-ΟΜΑΔΕΣ: η ΣΥΝΘΕΣΗ των ομάδων ξαναϋπολογίζεται το πολύ ανά DIASTIMA_OMADON ms (throttle)· η ΘΕΣΗ τους ακολουθεί κάθε
  // καρέ (μέσος όρος των μελών). Η τελευταία κίνηση δεν χάνεται: χρονόμετρο ζητά ένα ακόμη καρέ στο τέλος του διαστήματος.
  function omadopoiise(thesis) {
    const tora = xronos(), meine = teleytaioOmadon + DIASTIMA_OMADON - tora;
    if (neaLista || meine <= 0) {
      const aktina = typeof epiloges.omades === 'number' && epiloges.omades > 0 ? epiloges.omades : AKTINA_OMADAS;
      omades = omadopoiisi(lista.filter(k => thesis.has(k.guid)).map(k => ({ guid: k.guid, ...thesis.get(k.guid) })), { aktina })
        .filter(o => o.n > 1).map(o => o.meli.map(m => m.guid));
      teleytaioOmadon = tora; neaLista = false;
      if (anamoniOmadon) { clearTimeout(anamoniOmadon); anamoniOmadon = null; }
    } else if (!anamoniOmadon) {
      anamoniOmadon = setTimeout(() => { anamoniOmadon = null; ctx.zitaSxediasi(); }, meine);
    }
    zografiseOmades(omades, thesis);
  }

  function zografiseOmades(lista_, thesis) {
    const nea = new Map(), mo = xondro ? P.megethosAfis : P.megethosOmadas;
    for (const guids of lista_) {
      const orata = guids.filter(g => thesis.has(g));
      for (const g of guids) { const b = koumpia.get(g); if (b && thesis.has(g)) b.hidden = true; }   // τα μέλη κρύβονται
      if (orata.length < 2) { for (const g of orata) { const b = koumpia.get(g); if (b) b.hidden = false; } continue; }
      const kl = guids.join('|');
      let b = koumpiaOmadon.get(kl);
      if (!b) {
        b = egg.createElement('button');
        b.type = 'button'; b.className = 'v3-karfitsa-omada';
        Object.assign(b.style, { position: 'absolute', borderRadius: '50%', border: '2px solid var(--white)', boxShadow: '0 1px 4px rgba(0,0,0,.5)',
          font: 'var(--fw-semibold) var(--fs-xs)/1 var(--font)', padding: '0', cursor: 'pointer' });
        b.addEventListener('click', e => { e.stopPropagation(); patithikeOmada(b.dataset.guids.split('|')); });
        b.addEventListener('pointerdown', e => e.stopPropagation());
      }
      const meli = guids.map(g => lista.find(k => k.guid === g)).filter(Boolean);
      const kat = epeigousaKatastasi(meli.map(k => k.katastasi)) || 'Ανοιχτό';
      b.dataset.guids = kl; b.dataset.katastasi = kat;
      b.textContent = String(guids.length);
      b.style.background = XROMATA_KATASTASIS[kat]; b.style.color = KEIMENO_KATASTASIS[kat];
      Object.assign(b.style, { width: `${mo}px`, height: `${mo}px`, marginLeft: `${-mo / 2}px`, marginTop: `${-mo / 2}px` });
      const et = etiketaOmadas(guids.length);
      b.setAttribute('aria-label', et); b.title = `${et} · εστίαση`;
      const x = orata.reduce((a, g) => a + thesis.get(g).x, 0) / orata.length, y = orata.reduce((a, g) => a + thesis.get(g).y, 0) / orata.length;
      b.style.left = `${canvas.offsetLeft + x}px`; b.style.top = `${canvas.offsetTop + y}px`; b.hidden = false;
      nea.set(kl, b);
      strosi.append(b);
    }
    for (const [kl, b] of koumpiaOmadon) if (!nea.has(kl)) b.remove();
    koumpiaOmadon = nea;
  }

  function patithikeOmada(guids) {
    const meli = guids.map(g => lista.find(k => k.guid === g)).filter(Boolean);
    if (!meli.length) return;
    ev.emit('omada-karfitson', meli.map(k => k.thema));
    const box = THREE ? new THREE.Box3() : null;
    if (box) for (const k of meli) box.expandByPoint(new THREE.Vector3(...k.thesi));
    const ektasi = box ? box.getSize(new THREE.Vector3()).length() : 0;
    if (box && ektasi >= P.elaxistiEktasiOmadas && ctx.ploigisi?.estiasi) { ctx.ploigisi.estiasi('tora', true, box.expandByScalar(P.perithorioEstiasis)); return; }
    if (epiloges.anoixeOmada) epiloges.anoixeOmada(meli.map(k => k.thema)); else epiloges.anoixe?.(meli[0].thema);
  }
  ctx.metaSxediasi.push(provoli);
  const off = [ev.on('orofoi', () => { if (themata.length) ypologise(); }), filtroThematon.on(() => { if (themata.length) ypologise(); })];
  const fortosi = () => { if (themata.length) ypologise(); };
  ctx.anaFortosi.push(fortosi);

  return {
    /** Ορίζει τα θέματα (θέματα 3D ή θέματα ΣΥΝ-01) και τις επιλογές· επιστρέφει πόσες καρφίτσες φαίνονται. */
    vale(nea = [], ep = {}) {
      themata = Array.isArray(nea) ? nea : []; epiloges = ep || {};
      if (epiloges.oratotita !== oratotitaTora) {   // ΘΕΜ-ΚΑΡΦ-ΟΜΑΔΕΣ: ακρόαση της κοινής ορατότητας
        offOratotitas?.(); offOratotitas = null; oratotitaTora = epiloges.oratotita ?? null;
        if (oratotitaTora?.on) offOratotitas = oratotitaTora.on(() => { if (themata.length) ypologise(); });
      }
      return ypologise();
    },
    /** Οι ομάδες τώρα: [[guid, …]] (μόνο με ≥ 2 μέλη· για τεστ). */
    omades: () => omades.map(o => [...o]),
    /** Οι καρφίτσες τώρα: [{guid, titlos, katastasi, xroma, thesi, orofoi}] (για τεστ / λίστα). */
    lista: () => lista.map(({ thema, ...k }) => ({ ...k })),
    provoli,
    katastrofi() {
      off.forEach(f => f()); offOratotitas?.(); offOratotitas = null;
      if (anamoniOmadon) clearTimeout(anamoniOmadon);
      koumpiaOmadon.forEach(b => b.remove()); koumpiaOmadon.clear(); omades = [];
      const i = ctx.metaSxediasi.indexOf(provoli); if (i >= 0) ctx.metaSxediasi.splice(i, 1);
      const j = ctx.anaFortosi.indexOf(fortosi); if (j >= 0) ctx.anaFortosi.splice(j, 1);
      strosi?.remove(); koumpia.clear(); lista = []; themata = [];
    },
  };
}
