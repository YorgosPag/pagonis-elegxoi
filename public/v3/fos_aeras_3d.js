// ΦΩΣ-ΑΕΡΑΣ-01 (ADR-0030): οι χώροι όλου του έργου στο 3D, χρωματισμένοι κατά την κατάσταση φωτισμού και αερισμού. Πρότυπα:
// «color schemes» των δωματίων στο Revit (ένα σχήμα τη φορά, υπόμνημα πάνω στην όψη), Solibri (αποτελέσματα κανόνα ανά
// χώρο: κατάσταση → λίστα → εστίαση στο στοιχείο με τιμή και απαίτηση).
// Πηγές: τα ΙΔΙΑ δύο GLB χώρων του μοντέλου (index.xoroi, index.domatia) και τα δεδομένα /montela/<έργο>/fos_aeras. Όλα
// lazy, στην πρώτη επιλογή χρωματισμού, με sha256 απέναντι στο ευρετήριο. Χρώμα ανά χώρο με vertex colors (ένα primitive
// ανά όροφο στο GLB, άρα μία κλήση σχεδίασης ανά όροφο). Όσο ισχύει ο χρωματισμός το μοντέλο γίνεται ημιδιάφανο (X-ray),
// αλλιώς οι τοίχοι κρύβουν τους χώρους· στο κλείσιμο γυρίζει η προβολή που ήταν, αν δεν την άλλαξε ο χρήστης.
import {
  EIDI_ELEGXOU, KATASTASEIS, KLEIDI_FOS_AERA, MELETES, elegxosEkdosisFosAera, fortoseFosAera, katastasiXorou, keimenoTimis, plithiKatastaseon, sximataMeDedomena,
} from './fos_aeras.js';
import { KEIMENA as KEIMENA_UI, kartaXorou, proeidopoiisi, simaKatastasis, stylFosAera } from './fos_aeras_ui.js';
import { sha256hex } from './bytes_glb.js';
import { valeStiGonia } from './gonia_elegxon.js';
import { kyklosEpilogis } from './logiki.js';
import { metaferePlegma } from './metafora_plegmatos.js';

export const KEIMENA = Object.freeze({
  pinakas: 'Φωτισμός και αερισμός χώρων',
  sxima: 'Χρωματισμός χώρων',
  kleise: 'Κλείσιμο χρωματισμού',
  fortosi: 'Φόρτωση χώρων…',
  sfalma: m => `Οι χώροι δεν φορτώθηκαν: ${m}`,
  filtro: (l, n) => `${l}: ${n}. Δείξε μόνο αυτούς και τη λίστα τους`,
  piso: 'Πίσω στη λίστα',
  xoris3d: n => `${n} ${n === 1 ? 'χώρος της μελέτης δεν έχει' : 'χώροι της μελέτης δεν έχουν'} γεωμετρία στο 3D.`,
  leipeiGlb: (k, m) => `Χωρίς γεωμετρία ${k === 'domatia' ? 'δωματίων' : 'ακινήτων και αποθηκών'}: ${m}. Οι χώροι φαίνονται μόνο στη λίστα.`,
  koinoxristo: 'κοινόχρηστο',
  odigia: 'Πάτησε μια κατάσταση για λίστα, ή έναν χώρο στο 3D για τιμή, όριο και άρθρο.',
});

/** Σχεδιαστικές τιμές (παράμετροι με προεπιλογή, r.fosAeras): πόσο σβήνουν οι χώροι εκτός φίλτρου, περιθώριο εστίασης (μ.). */
export const PROEPILOGES = Object.freeze({ ektosFiltrou: 0.12, epilegmenos: 0.9, perithorioEstiasis: 2 });

const STYL = `.fa-3d{width:min(320px,calc(100vw - 76px));max-height:min(46vh,380px);overflow:auto;box-sizing:border-box;padding:var(--sp-2);
background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:var(--r-lg);box-shadow:var(--sk-2);font-size:var(--fs-sm)}
.fa-3d-kef{display:flex;gap:var(--sp-2);align-items:center;position:sticky;top:calc(-1 * var(--sp-2));background:var(--card);padding-block:var(--sp-1);z-index:1}
.fa-3d-kef select{flex:1;min-width:0}
.fa-3d ul{list-style:none;margin:var(--sp-1) 0 0;padding:0;display:flex;flex-direction:column;gap:2px}
.fa-3d button.fa-g{font:inherit;display:flex;align-items:center;gap:var(--sp-2);width:100%;min-height:32px;padding:var(--sp-1) var(--sp-2);text-align:start;color:var(--ink);background:none;border:1px solid transparent;border-radius:var(--r-sm);cursor:pointer}
.fa-3d button.fa-g:hover{background:var(--hover)}.fa-3d button.fa-g:focus-visible{outline:3px solid var(--focus);outline-offset:-2px}
.fa-3d button.fa-g[aria-pressed="true"]{border-color:var(--ink);background:var(--hover)}
.fa-3d .fa-deigma{flex:none;width:14px;height:14px;border:1px solid var(--ink);border-radius:calc(var(--r-sm) / 2)}
.fa-3d .fa-n{margin-inline-start:auto;font-variant-numeric:tabular-nums}
.fa-3d .fa-mute{color:var(--mute);font-size:var(--fs-xs)}.fa-3d p{margin:var(--sp-1) 0 0}
@media (pointer:coarse){.fa-3d button.fa-g{min-height:var(--touch)}}`;

const FYSIKI = new Intl.Collator('el', { numeric: true, sensitivity: 'base' });

/** Οι χώροι ενός GLB για χρωματισμό: feature id → GlobalId, και αν ένας χώρος χωρίς εγγραφή φαίνεται (δωμάτιο: ναι, γκρίζο). */
export function xoroiGlb(feats, d, { meXorisStoixeia = false } = {}) {
  const ap = new Map();
  (feats ?? []).forEach((f, i) => { if (f?.gid && (d.xoroi[f.gid] || meXorisStoixeia)) ap.set(i, { gid: f.gid, f: String(f.f), n: f.n ?? '', bb: f.bb ?? null }); });
  return ap;
}

export function fosAeras3d(ctx) {
  const dilosi = ctx.idx?.[KLEIDI_FOS_AERA], P = { ...PROEPILOGES, ...ctx.r?.fosAeras };
  const energo = !!dilosi?.sha256 && typeof ctx.r?.fortosi === 'function' && typeof ctx.fortoseXorous === 'function';
  const sximata = energo ? sximataMeDedomena(dilosi) : [];
  let d = null, sxima = null, filtro = null, epilegmenos = null, yposxesi = null, sfalma = null, ekdosi = null, iliosPrin = false, perigramma = null, kyklos = null;
  const glb = new Map();        // κλειδί GLB ('xoroi', 'domatia') → '' όταν στήθηκε, αλλιώς το σφάλμα του
  const meshes = [];            // { m, f, fid: Int32Array (feature ανά κορυφή) , xoroi: Map(fid → {gid, …}) }
  const omades = new Map();     // όροφος → group
  const pou = new Map();        // GlobalId → { f, n, bb }
  const adiafaneia = new Map(); // GlobalId → η τωρινή αδιαφάνεια (0 = δεν φαίνεται, δεν πατιέται)

  function stisimo(gltf, meXorisStoixeia) {
    const { THREE } = ctx, feats = gltf.parser?.json?.meshes?.[0]?.extras?.features ?? [], xoroi = xoroiGlb(feats, d, { meXorisStoixeia });
    for (const [i, x] of xoroi) if (pou.has(x.gid)) xoroi.delete(i); else pou.set(x.gid, x);
    const L = [];
    gltf.scene.traverse(o => { if (o.isMesh) L.push(o); });
    for (const m of L) {
      const fa = m.geometry.getAttribute('_feature_id_0') || m.geometry.getAttribute('fid');
      if (!fa?.count) continue;
      const fid = Int32Array.from({ length: fa.count }, (_, i) => Math.round(fa.getX(i))), f = feats[fid[0]]?.f == null ? null : String(feats[fid[0]].f);
      if (f == null || !fid.some(i => xoroi.has(i))) continue;
      m.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(fa.count * 4), 4));
      m.material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      m.raycast = () => {};   // όχι στην επιλογή στοιχείων και στις μετρήσεις· το κλικ των χώρων είναι το klik() πιο κάτω
      m.renderOrder = 2;
      if (!omades.has(f)) { const g = new THREE.Group(); g.name = `fos_aeras_${f}`; g.visible = false; omades.set(f, g); }
      metaferePlegma(THREE, m, omades.get(f));
      meshes.push({ m, f, fid, xoroi });
    }
  }

  const kat = gid => katastasiXorou(d.xoroi[gid], sxima.kodikoi);
  function vapse() {
    if (!sxima || !d) return;
    adiafaneia.clear();
    const xr = new Map(), c = new ctx.THREE.Color();
    for (const gid of pou.keys()) {
      const k = kat(gid), K = KATASTASEIS[k];
      const a = gid === epilegmenos ? P.epilegmenos : filtro && k !== filtro ? P.ektosFiltrou : K.adiafaneia;
      c.set(K.xroma); xr.set(gid, [c.r, c.g, c.b, a]); adiafaneia.set(gid, a);
    }
    for (const { m, fid, xoroi } of meshes) {
      const t = m.geometry.getAttribute('color');
      for (let i = 0; i < fid.length; i++) { const x = xr.get(xoroi.get(fid[i])?.gid); t.setXYZW(i, ...(x ?? [0, 0, 0, 0])); }
      t.needsUpdate = true;
    }
    vapsePerigramma();
    ctx.zitaSxediasi?.();
  }

  /** Περίγραμμα του επιλεγμένου χώρου, ορατό και πίσω από τοίχους: η επιλογή δεν δηλώνεται μόνο με χρώμα. */
  function vapsePerigramma() {
    if (perigramma) { perigramma.removeFromParent(); perigramma.geometry.dispose(); perigramma.material.dispose(); perigramma = null; }
    const { THREE } = ctx, x = epilegmenos && pou.get(epilegmenos);
    const e = x && meshes.find(o => o.f === x.f && o.fid.some(i => o.xoroi.get(i)?.gid === epilegmenos));
    if (!e) return;
    const th = e.m.geometry.getAttribute('position'), ix = e.m.geometry.index, s = [];
    for (let i = 0; i < (ix?.count ?? th.count); i++) { const v = ix ? ix.getX(i) : i; if (e.xoroi.get(e.fid[v])?.gid === epilegmenos) s.push(th.getX(v), th.getY(v), th.getZ(v)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s, 3));
    perigramma = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: ctx.xromaEpilogis?.value ?? new THREE.Color(), depthTest: false, transparent: true }));
    perigramma.renderOrder = 3; perigramma.raycast = () => {}; g.dispose();
    e.m.updateMatrix(); perigramma.applyMatrix4(e.m.matrix);
    omades.get(e.f).add(perigramma);
  }

  /** Κάθε όροφος χώρων στο group του ίδιου ορόφου του μοντέλου, ορατός όσο φαίνεται ο όροφος. */
  function enimerose() {
    const oratoi = new Set((ctx.oratoi?.() ?? []).map(String));
    for (const [f, g] of omades) {
      const rec = ctx.FL?.get(f) ?? ctx.FL?.get(Number(f));
      if (rec?.group && g.parent !== rec.group) rec.group.add(g);
      g.visible = !!sxima && oratoi.has(f);
    }
    ctx.zitaSxediasi?.();
  }

  function fortose() {
    if (yposxesi) return yposxesi;
    sfalma = null;
    yposxesi = (async () => {
      // Τα δεδομένα είναι υποχρεωτικά· GLB που λείπει αφήνει τους χώρους του μόνο στη λίστα, με σημείωση
      const leipoun = ['xoroi', 'domatia'].filter(k => ctx.idx[k]?.sha256 && glb.get(k) !== '');
      const G = Promise.allSettled(leipoun.map(k => ctx.fortoseXorous(ctx.idx[k].sha256, k)));
      const dd = d ?? await fortoseFosAera(ctx.r.fortosi, { sha256: sha256hex, shaEuretiriou: dilosi.sha256 });
      const apotelesmata = await G;
      if (ctx.katastrafike?.()) return false;
      if (!dd) throw new Error('λείπουν από τη βάση');
      d = dd; ekdosi = elegxosEkdosisFosAera(d, ctx.idx);
      apotelesmata.forEach((a, i) => {
        if (a.status === 'fulfilled') stisimo(a.value, leipoun[i] === 'domatia');
        glb.set(leipoun[i], a.status === 'fulfilled' ? '' : String(a.reason?.message ?? a.reason));
      });
      if ([...glb.values()].some(Boolean)) yposxesi = null;   // νέα δοκιμή στην επόμενη επιλογή
      return true;
    })().catch(e => { yposxesi = null; sfalma = String(e?.message ?? e); return false; });
    return yposxesi;
  }

  /** Οι γραμμές του υπομνήματος, ίδια μορφή με του kanones_xromatos.js: όλοι οι χώροι της μελέτης, σε όλο το έργο. */
  const ypomnima = () => (!sxima || !d ? [] : plithiKatastaseon([...new Set([...Object.keys(d.xoroi), ...pou.keys()])].map(kat))
    .map(({ katastasi, plithos }) => ({ thesi: katastasi, etiketa: KATASTASEIS[katastasi].onoma, xroma: KATASTASEIS[katastasi].xroma, plithos, krypse: false })));
  const eidopoiise = () => { zografise(); ctx.ev?.emit('fos_aeras', { sxima: sxima?.id ?? null, ypomnima: ypomnima(), sfalma }); };

  /** Χρωματισμός κατά ένα σχήμα (id του SXIMATA). → Promise<true> όταν βάφτηκε. */
  async function vale(id) {
    const s = sximata.find(x => x.id === id);
    if (!s) { katharise(); return false; }
    ctx.kanones?.api?.katharise?.();   // ένας χρωματισμός τη φορά
    if (!sxima) {
      // Ο Ήλιος σβήνει με άλλη προβολή: κλείνει πρώτα κανονικά, ώστε να γυρίσει η προβολή του χρήστη, και ανάβει ξανά στο κλείσιμο
      iliosPrin = ctx.ilios?.api?.tropos?.() === 'ilios';
      if (iliosPrin) ctx.ilios.api.tropos('kanoniko');
      ctx.emfanisi?.prosorini?.('xray');   // δεν γράφεται στον σύνδεσμο: μετά από ανανέωση το 3D δεν μένει ημιδιάφανο
    }
    sxima = s; filtro = null; ctx.xoroi?.anastoli?.(true);
    if (!d) eidopoiise();
    const ok = await fortose();
    if (sxima !== s) return false;   // άλλαξε ή έκλεισε όσο φόρτωνε
    if (!ok) { const m = sfalma; katharise({ kratiseMinima: true }); sfalma = m; eidopoiise(); return false; }
    vapse(); enimerose(); eidopoiise();
    return true;
  }

  function katharise({ kratiseMinima = false } = {}) {
    if (!sxima) { if (sfalma && !kratiseMinima) { sfalma = null; eidopoiise(); } return; }
    sxima = null; filtro = null; epilegmenos = null; sfalma = null; kyklos = null; vapsePerigramma();
    if (ctx.emfanisi?.prosorini?.(null)) {   // false: την άλλαξε ο χρήστης στο μεταξύ
      const fotismos = ctx.ilios?.api?.tropos?.();
      if (iliosPrin && fotismos === 'kanoniko') ctx.ilios.api.tropos('ilios');   // Νύχτα που άναψε ο χρήστης στο μεταξύ μένει
      if (fotismos === 'nyxta' && ctx.emfanisi.api() === 'realistiki') ctx.emfanisi.api('skiasi');   // η Νύχτα δεν στέκει με τη ρεαλιστική
    }
    iliosPrin = false; ctx.xoroi?.anastoli?.(false);
    enimerose(); eidopoiise();
  }

  const valeFiltro = k => { filtro = filtro === k ? null : k; epilegmenos = null; vapse(); eidopoiise(); };

  /** Επιλογή χώρου: περίγραμμα, καρτέλα και, με `estiase`, ο όροφός του και η κάμερα πάνω του. */
  async function epilexe(gid, { estiase = false } = {}) {
    if (!sxima || (gid != null && !d?.xoroi[gid] && !pou.has(gid))) return false;
    epilegmenos = gid ?? null; vapse(); zografise();
    const x = gid && pou.get(gid);
    if (!estiase || !x) return true;
    // Ίδιος δρόμος με το κλικ σε όροφο-φάντασμα (fantasmata.js): η σελίδα μαθαίνει τον όροφο, η λειτουργία («Μόνο», «Ως εδώ») μένει
    if (!(ctx.oratoi?.() ?? []).map(String).includes(x.f)) { ctx.ev?.emit('fantasma', { orofos: x.f }); await ctx.valeOrofo?.(x.f, ctx.leitourgia); }
    if (Array.isArray(x.bb) && x.bb.length === 6) {
      const { THREE } = ctx, b = new THREE.Box3(new THREE.Vector3(...x.bb.slice(0, 3)), new THREE.Vector3(...x.bb.slice(3))).expandByScalar(P.perithorioEstiasis);
      ctx.ploigisi?.estiasi?.('tora', true, b);
    }
    return true;
  }

  /** Οι χώροι κάτω από ένα σημείο της οθόνης, από τον κοντινότερο: [{gid, apostasi}], χωρίς όσους έκοψε η τομή. */
  function xoroiSto(clientX, clientY) {
    const { THREE } = ctx, rc = new THREE.Raycaster(), ap = [];
    rc.setFromCamera(ctx.ndc(clientX, clientY), ctx.camera);
    for (const { m, f, fid, xoroi } of meshes) {
      if (!omades.get(f)?.visible || !m.parent?.parent) continue;
      const h = []; THREE.Mesh.prototype.raycast.call(m, rc, h);
      for (const t of h) {
        const gid = xoroi.get(fid[t.face.a])?.gid, a = adiafaneia.get(gid) ?? 0;
        if (a <= P.ektosFiltrou || (ctx.renderer?.clippingPlanes ?? []).some(p => p.distanceToPoint(t.point) < -1e-4)) continue;
        ap.push({ gid, apostasi: t.distance });
      }
    }
    ap.sort((a, b) => a.apostasi - b.apostasi);
    return ap.filter((x, i) => ap.findIndex(y => y.gid === x.gid) === i);
  }

  /** Κλικ στον καμβά: true όταν το πήρε ένας χώρος. Σε X-ray ο χώρος προηγείται· αλλιώς μόνο αν δεν τον κρύβει στοιχείο. */
  function klik(clientX, clientY, mod = {}) {
    if (!sxima || !d || mod.ctrlKey || mod.metaKey || mod.shiftKey) return false;
    const L = xoroiSto(clientX, clientY);
    if (!L.length) { if (epilegmenos) epilexe(null); return false; }
    if (!ctx.emfanisi?.diafanes) { const h = ctx.aktina?.(ctx.ndc(clientX, clientY))?.[0]; if (h && h.apostasi < L[0].apostasi - 1e-3) return false; }
    // Ξανά κλικ στο ίδιο σημείο: ο επόμενος χώρος από πίσω, με τον ίδιο κανόνα της επιλογής στοιχείων. Αλλού: ο κοντινότερος
    kyklos = kyklosEpilogis(kyklos, { x: clientX, y: clientY, t: performance.now() }, L.map(x => x.gid));
    epilexe(L[kyklos.i].gid);
    return true;
  }

  // --- υπόμνημα πάνω στο 3D: σχήμα, καταστάσεις με πλήθος, λίστα, καρτέλα χώρου
  const doc = ctx.canvas?.ownerDocument;
  let kouti = null, xorisGonia = null, proigoumenos = null;
  const st = (tag, klasi = '', keimeno = null) => { const e = doc.createElement(tag); if (klasi) e.className = klasi; if (keimeno != null) e.textContent = keimeno; return e; };
  const orofosOnoma = f => ctx.idx.orofoi?.find(o => String(o.id) === String(f))?.onoma || `Όροφος ${f}`;
  const perigrafi = x => [x.ktirio, orofosOnoma(x.orofos), x.koinoxristo ? KEIMENA.koinoxristo : x.akinito].filter(Boolean).join(' · ');

  function zografise() {
    if (typeof doc?.createElement !== 'function' || !ctx.canvas.parentElement) return;
    const mesa = !!kouti?.contains?.(doc.activeElement);
    if (!sxima && !sfalma) { xorisGonia?.(); xorisGonia = null; kouti = null; if (mesa) ctx.canvas.focus?.({ preventScroll: true }); return; }
    if (!kouti) {
      stylFosAera(doc);
      if (!doc.head.querySelector('#fa-3d-styl')) { const s = st('style'); s.id = 'fa-3d-styl'; s.textContent = STYL; doc.head.append(s); }
      kouti = st('section', 'fa-3d'); kouti.setAttribute('aria-label', KEIMENA.pinakas);
      const piso = valeStiGonia(ctx.canvas.parentElement, kouti, 15), k = kouti;
      xorisGonia = () => { piso(); k.remove(); };
    }
    // Η εστίαση του πληκτρολογίου μένει στο ίδιο στοιχείο μετά το ξαναζωγράφισμα· από τη λίστα πάει στο «Πίσω» της καρτέλας, και
    // από εκεί πίσω στον χώρο που ήταν ανοιχτός (WCAG 2.4.3)
    const stoxoi = mesa ? [doc.activeElement?.dataset?.fa, ...(epilegmenos ? ['piso'] : [`x:${proigoumenos}`, `k:${filtro}`]), 'sxima'] : [];
    proigoumenos = epilegmenos;
    const kef = st('div', 'fa-3d-kef'), sel = st('select', 'k-pedio'), x = st('button', 'k-btn k-btn--pykno', 'Κλείσιμο');
    sel.setAttribute('aria-label', KEIMENA.sxima); sel.dataset.fa = 'sxima';
    for (const s of sximata) { const o = st('option', '', s.onoma); o.value = s.id; sel.append(o); }
    if (sxima) sel.value = sxima.id;
    sel.addEventListener('change', () => vale(sel.value));
    x.type = 'button'; x.dataset.fa = 'kleise'; x.setAttribute('aria-label', KEIMENA.kleise);
    x.addEventListener('click', () => katharise());
    kef.append(sel, x);
    const soma = [kef];
    if (sfalma) { const p = proeidopoiisi(doc, KEIMENA.sfalma(sfalma)); p.setAttribute('role', 'alert'); soma.push(p); }
    else if (!d) { const p = st('p', 'fa-mute', KEIMENA.fortosi); p.setAttribute('role', 'status'); soma.push(p); }
    else if (epilegmenos) soma.push(...kartela());
    else soma.push(...lista());
    kouti.replaceChildren(...soma);
    const simeia = stoxoi.length ? [...kouti.querySelectorAll('[data-fa]')] : [];
    for (const s of stoxoi) { const e = simeia.find(y => y.dataset.fa === s); if (e) { e.focus?.({ preventScroll: true }); break; } }
  }

  function kartela() {
    const x = d.xoroi[epilegmenos], p = st('button', 'fa-g', KEIMENA.piso);
    p.type = 'button'; p.dataset.fa = 'piso'; p.addEventListener('click', () => epilexe(null));
    if (!x) return [p, st('strong', '', pou.get(epilegmenos)?.n || epilegmenos), simaKatastasis(doc, 'xoris_stoixeia')];
    const t = st('p'); t.append(st('strong', '', x.onoma), st('span', 'fa-mute', ` ${keimenoTimis(x.emvado_m2, 'm²')} · ${perigrafi(x)}`));
    return [p, t, kartaXorou(doc, x, d, { kodikoi: sxima.kodikoi })];
  }

  function lista() {
    const ap = [], ul = st('ul');
    if (ekdosi?.minima) ap.push(proeidopoiisi(doc, ekdosi.minima));
    for (const m of MELETES) if (!d.meletes?.[m] && sxima.kodikoi.some(k => EIDI_ELEGXOU[k].meleti === m)) ap.push(proeidopoiisi(doc, KEIMENA_UI.leipei(m)));
    for (const [k, m] of glb) if (m) ap.push(proeidopoiisi(doc, KEIMENA.leipeiGlb(k, m)));
    for (const g of ypomnima()) {
      const li = st('li'), b = st('button', 'fa-g'), de = st('span', 'fa-deigma');
      b.type = 'button'; b.dataset.fa = `k:${g.thesi}`; b.setAttribute('aria-pressed', String(filtro === g.thesi)); b.title = KEIMENA.filtro(g.etiketa, g.plithos);
      de.style.background = g.xroma; de.setAttribute('aria-hidden', 'true');
      b.append(de, simaKatastasis(doc, g.thesi), st('span', 'fa-n', String(g.plithos)));
      b.addEventListener('click', () => valeFiltro(g.thesi));
      li.append(b); ul.append(li);
      if (filtro === g.thesi) li.append(xoroiFiltrou());
    }
    ap.push(ul);
    if (!filtro) ap.push(st('p', 'fa-mute', KEIMENA.odigia));
    const n = Object.keys(d.xoroi).filter(gid => !pou.has(gid)).length;
    if (n) ap.push(st('p', 'fa-mute', KEIMENA.xoris3d(n)));
    return ap;
  }

  function xoroiFiltrou() {
    const ul = st('ul'), L = [...new Set([...Object.keys(d.xoroi), ...pou.keys()])].filter(gid => kat(gid) === filtro)
      .map(gid => ({ gid, x: d.xoroi[gid] ?? { onoma: pou.get(gid).n, orofos: pou.get(gid).f } }));
    L.sort((a, b) => FYSIKI.compare(a.x.ktirio ?? '', b.x.ktirio ?? '') || FYSIKI.compare(a.x.orofos, b.x.orofos) || FYSIKI.compare(a.x.akinito ?? '', b.x.akinito ?? '') || FYSIKI.compare(a.x.onoma, b.x.onoma));
    for (const { gid, x } of L) {
      const li = st('li'), b = st('button', 'fa-g'), t = st('span');
      b.type = 'button'; b.dataset.fa = `x:${gid}`; t.append(st('span', '', x.onoma), st('span', 'fa-mute', ` ${perigrafi(x)}`)); b.append(t);
      b.addEventListener('click', () => epilexe(gid, { estiase: true }));
      li.append(b); ul.append(li);
    }
    return ul;
  }

  if (energo) {
    ctx.ev?.on?.('orofoi', enimerose);
    // Ο χρήστης άναψε ή έσβησε Ήλιο / Νύχτα με ανοιχτό χρωματισμό: ο Ήλιος που ίσχυε πριν δεν ξανανάβει στο κλείσιμο, και χωρίς
    // Ήλιο το μοντέλο ξαναγίνεται ημιδιάφανο, αλλιώς κρύβει τους χώρους
    ctx.ev?.on?.('fotismos', e => { if (!sxima) return; iliosPrin = false; if (e?.tropos !== 'ilios') ctx.emfanisi?.xanaProsorini?.(); });
    ctx.ev?.on?.('kanones', e => { if (e?.ypomnima?.length) katharise(); });   // άλλος χρωματισμός πήρε τη θέση
  }

  return {
    energo,
    /** Τα διαθέσιμα σχήματα [{id, onoma}]· [] όταν το έργο δεν έχει μελέτη. */
    sximata: () => sximata.map(({ id, onoma }) => ({ id, onoma })),
    sxima: () => sxima?.id ?? null,
    vale, katharise: () => katharise(), ypomnima, klik, epilexe,
    filtro: k => { if (sxima && d) valeFiltro(k); },
    epilegmenos: () => epilegmenos,
    sfalma: () => sfalma,
    /** Για τεστ: GlobalId → αδιαφάνεια των χώρων που ζωγραφίζονται τώρα. */
    adiafaneies: () => new Map(sxima && d ? adiafaneia : []),
  };
}
