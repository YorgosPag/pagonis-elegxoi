// ΘΕΜ-01 (#61), βήμα 3: ΚΑΡΦΙΤΣΕΣ των θεμάτων πάνω στο 3D, με χρώμα κατάστασης, όπως BIMcollab / ACC Issues / Revizto:
// κόκκινη «Ανοιχτό» · πορτοκαλί «Σε εξέλιξη» · κίτρινη «Προς έλεγχο» (ΔΟΚΙΜΗ) · πράσινη «Κλειστό» (εγκρίθηκε / εφαρμόστηκε).
// Η θέση βγαίνει ΜΟΝΟ από τα στοιχεία του θέματος (BCF Components = IfcGuid → epilogi.vres → κουτί του στοιχείου, Κ-099):
// πάνω από το κέντρο του κουτιού τους. Θέμα χωρίς στοιχείο στους φορτωμένους ορόφους = καμία καρφίτσα (ποτέ μαντεψιά).
// ΘΕΜ-ΠΙΝΕΖΑ (#231): θέμα καρφωμένο σε σημείο της κάτοψης (katopsi = {x, y, orofos}) χωρίς στοιχείο που βρίσκεται = καρφίτσα
// στο ΙΔΙΟ σημείο: (x, ύψος του ορόφου, −y) (σύμβαση logiki.tridiastatoSeKatopsi). Δεν είναι μαντεψιά: το σημείο το έδωσε ο χρήστης.
// Φίλτρο: όροφοι που φαίνονται (ό,τι κρύβει ο όροφος, το κρύβει και η καρφίτσα), ακίνητο, κατάσταση. Ό,τι κόβει η τομή, κρύβεται.
// ΘΕΜ-BCF: χωρίς ρητό φίλτρο κατάστασης ισχύει το ΚΟΙΝΟ φίλτρο της σελίδας (filtro_thematon.js: τα «Κλειστό» κρυφά από
// προεπιλογή)· στην αλλαγή του φίλτρου οι καρφίτσες ξαναϋπολογίζονται. Η «Προς έλεγχο» έχει διπλό σκούρο δαχτυλίδι (περιμένει
// επαλήθευση: ξεχωρίζει και χωρίς χρώμα).
// Κλικ → anoixe(θέμα) της σελίδας (π.χ. lista_thematon.anoixeThema). Τα θέματα ΔΕΝ αποθηκεύονται εδώ. Το χρώμα δεν είναι η
// μόνη ένδειξη (WCAG 1.4.1): κάθε καρφίτσα έχει γράμμα κατάστασης και aria-label «Θέμα: τίτλος · κατάσταση».
import { gidLista } from './logiki.js';
import { egkyroSimeioKatopsis } from './themata_bcf.js';
import { filtroThematon, KLEISTO, PROS_ELEGXO } from './filtro_thematon.js';
import { etiketaArithmou } from './arithmoi_thematon.js';

export const XROMATA_KATASTASIS = Object.freeze({ 'Ανοιχτό': '#d62d20', 'Σε εξέλιξη': '#e8731a', 'Προς έλεγχο': '#d4a106', 'Κλειστό': '#2e9d4f' });
export const GRAMMA_KATASTASIS = Object.freeze({ 'Ανοιχτό': 'Α', 'Σε εξέλιξη': 'Ε', 'Προς έλεγχο': 'Δ', 'Κλειστό': '✓' });
/** Χρώμα του γράμματος ανά κατάσταση: αντίθεση ≥ 4,5:1 με το φόντο της καρφίτσας (WCAG 1.4.3· το ελέγχει τεστ). */
export const KEIMENO_KATASTASIS = Object.freeze({ 'Ανοιχτό': '#ffffff', 'Σε εξέλιξη': '#1a1a1a', 'Προς έλεγχο': '#1a1a1a', 'Κλειστό': '#1a1a1a' });

// ΘΕΜ-ΚΛΕΙΣΤΑ-01 (#333): τα «Κλειστό» φαίνονται μόνο με «Εμφάνιση κλειστών» (κοινό φίλτρο, μνήμη στον browser) και τότε
// ως ΑΧΝΕΣ πράσινες, ΜΙΚΡΟΤΕΡΕΣ καρφίτσες (όπως τα resolved του BIMcollab): δεν ανταγωνίζονται τα ανοιχτά. Ίδιες τιμές 2D / 3D.
export const KLIMAKA_KLEISTOU = 0.7;
export const ADIAFANEIA_KLEISTOU = 0.55;

/** Μέγεθος (px) και αδιαφάνεια της καρφίτσας ανά κατάσταση: τα «Κλειστό» μικρότερα και αχνά, τα άλλα ως έχουν. */
export function opsiKarfitsas(katastasi, megethos) {
  return katastasi === KLEISTO ? { m: Math.round(megethos * KLIMAKA_KLEISTOU), adiafaneia: ADIAFANEIA_KLEISTOU } : { m: megethos, adiafaneia: 1 };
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

// εστίαση από το πληκτρολόγιο: ορατό περίγραμμα (WCAG 2.4.7), που δεν γίνεται με inline στυλ
const STYL = `.v3-karfitsa:focus-visible{outline:3px solid #0b57d0;outline-offset:3px;box-shadow:0 0 0 2px #fff}`
  + `.v3-karfitsa.v3-karfitsa-elegxos{box-shadow:0 0 0 2px #1a1a1a,0 0 0 4px #fff,0 1px 6px rgba(0,0,0,.5)!important}`;

/** Το θέμα (ΣΥΝ-01) μέσα σε θέμα 3D (ΘΕΜ-01) ή το ίδιο. */
const themaTou = x => (x?.thema && typeof x.thema === 'object' ? x.thema : x);

/**
 * Θέση καρφίτσας από τα κουτιά bb = [minx, miny, minz, maxx, maxy, maxz] των στοιχείων: κέντρο στο οριζόντιο επίπεδο,
 * λίγο πάνω από την κορυφή (ypsos μ.). null χωρίς κανένα έγκυρο κουτί. Καθαρή λογική.
 */
export function thesiKarfitsas(bbs, ypsos = 0.3) {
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
export function karfitsesApoThemata(themata, vres, bbGia, { orofoi = null, akinito = null, katastaseis = null, ypsosOrofou = null } = {}) {
  const ap = [];
  for (const x of themata || []) {
    const t = themaTou(x);
    if (!t || typeof t.guid !== 'string' || !Array.isArray(t.stoixeia) || !(t.katastasi in XROMATA_KATASTASIS)) continue;
    if (akinito != null && x.akinito != null && x.akinito !== akinito) continue;
    if (katastaseis && !katastaseis.includes(t.katastasi)) continue;
    const stoixeia = t.stoixeia.flatMap(g => gidLista(g)).flatMap(g => vres(g) || [])
      .filter(s => !orofoi || orofoi.includes(String(s.orofos)));
    let thesi = thesiKarfitsas(stoixeia.map(bbGia)), oroi = [...new Set(stoixeia.map(s => String(s.orofos)))];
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

const MEGETHOS = 22;   // px (CSS)· στην αφή 44 (WCAG 2.5.5)

/**
 * Καρφίτσες πάνω στον viewer (ctx του πυρήνα). vale(themata, {anoixe, akinito, katastaseis, arithmos: guid → n}) τις ορίζει· ξαναϋπολογίζονται
 * όταν αλλάζουν οι όροφοι που φαίνονται ή φορτώνεται όροφος. Κουμπιά HTML πάνω από τον καμβά, προβολή σε κάθε καρέ.
 */
export function karfitses(ctx) {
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
  const xondro = !!egg?.defaultView?.matchMedia?.('(pointer: coarse)')?.matches, m = xondro ? 44 : MEGETHOS;
  const rec = id => ctx.FL.get(String(id));
  const bbGia = ({ orofos, id }) => rec(orofos)?.feats[id]?.bb ?? null;

  function ypologise() {
    const vres = g => ctx.epilogi?.api?.vres?.(g) ?? [];
    const ypsosOrofou = id => ypsosOrofouApoFlo(ctx.flo?.(String(id)));
    lista = karfitsesApoThemata(themata, vres, bbGia, { orofoi: ctx.oratoi(), akinito: epiloges.akinito ?? null, katastaseis: epiloges.katastaseis ?? filtroThematon.orates(), ypsosOrofou });
    if (strosi) {
      const nea = new Map();
      for (const k of lista) {
        let b = koumpia.get(k.guid);
        if (!b) {
          b = egg.createElement('button');
          b.type = 'button'; b.className = 'v3-karfitsa';
          Object.assign(b.style, { position: 'absolute',
            borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)', border: '2px solid #fff', boxShadow: '0 1px 3px rgba(0,0,0,.45)',
            font: '700 11px/1 system-ui, sans-serif', padding: '0', cursor: 'pointer' });
          b.append(egg.createElement('span'));
          b.firstChild.style.display = 'inline-block'; b.firstChild.style.transform = 'rotate(45deg)';
          b.addEventListener('click', e => { e.stopPropagation(); const x = lista.find(l => l.guid === b.dataset.guid); if (x) { ev.emit('karfitsa', x.thema); epiloges.anoixe?.(x.thema); } });
          b.addEventListener('pointerdown', e => e.stopPropagation());   // όχι περιστροφή / επιλογή από κάτω
        }
        b.dataset.guid = k.guid; b.dataset.katastasi = k.katastasi;
        b.className = k.katastasi === PROS_ELEGXO ? 'v3-karfitsa v3-karfitsa-elegxos' : k.katastasi === KLEISTO ? 'v3-karfitsa v3-karfitsa-kleisto' : 'v3-karfitsa';
        const o = opsiKarfitsas(k.katastasi, m);   // η κατάσταση αλλάζει στο ίδιο κουμπί: μέγεθος / αδιαφάνεια κάθε φορά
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
    if (!strosi || !lista.length) return;
    const w = canvas.clientWidth, h = canvas.clientHeight, cam = ctx.camera, plana = ctx.renderer?.clippingPlanes || [];
    cam.updateMatrixWorld();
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
    }
  };
  ctx.metaSxediasi.push(provoli);
  const off = [ev.on('orofoi', () => { if (themata.length) ypologise(); }), filtroThematon.on(() => { if (themata.length) ypologise(); })];
  const fortosi = () => { if (themata.length) ypologise(); };
  ctx.anaFortosi.push(fortosi);

  return {
    /** Ορίζει τα θέματα (θέματα 3D ή θέματα ΣΥΝ-01) και τις επιλογές· επιστρέφει πόσες καρφίτσες φαίνονται. */
    vale(nea = [], ep = {}) { themata = Array.isArray(nea) ? nea : []; epiloges = ep || {}; return ypologise(); },
    /** Οι καρφίτσες τώρα: [{guid, titlos, katastasi, xroma, thesi, orofoi}] (για τεστ / λίστα). */
    lista: () => lista.map(({ thema, ...k }) => ({ ...k })),
    provoli,
    katastrofi() {
      off.forEach(f => f());
      const i = ctx.metaSxediasi.indexOf(provoli); if (i >= 0) ctx.metaSxediasi.splice(i, 1);
      const j = ctx.anaFortosi.indexOf(fortosi); if (j >= 0) ctx.anaFortosi.splice(j, 1);
      strosi?.remove(); koumpia.clear(); lista = []; themata = [];
    },
  };
}
