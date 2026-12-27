// ΗΛΙΟΣ-3D: «Ήλιος» και «Νύχτα» στο μεγάλο 3D (πρότυπα: Revit Sun Settings / Sun Path, ArchiCAD Sun).
// Η θέση του ήλιου έρχεται ΜΟΝΟ από το ilios.js· θέση έργου από το IfcSite των δεδομένων 3D (γεγονός «dedomena3d»,
// από το v3.kanavos.vale), βορράς από το kyvos.vorras() (γεγονός «vorras»). Χωρίς θέση έργου ο Ήλιος δεν ανοίγει και το λέει στην ένδειξη (ΗΛΙΟΣ-ΜΕΛ-01).
//   Ήλιος: ρεαλιστική προβολή (realistiki.js) με την κατεύθυνση του ήλιου· κάτω από τον ορίζοντα καμία σκιά.
//          Ημερομηνία, ώρα, έτοιμες επιλογές (ηλιοστάσια, ισημερίες), «Μελέτη ημέρας» ανατολή → δύση με play / pause.
//   Νύχτα: σκοτεινό φόντο, χαμηλό φως περιβάλλοντος, ένα φως ανά φωτιστικό του IFC (IfcLightFixture / IfcLamp).
// Ήλιος και Νύχτα αποκλείονται· η κατάσταση μένει στο URL (?ilios=2026-06-21T14:00 · ?nyxta=1).
import * as THREE from 'three';
import {
  PROEPILOGES, ETOIMES, thesiIliou, apoTopiki, seTopiki, kateythynsiSkinis, geoApoIndex, anatoliDysi,
  fotismosApoUrl, urlMeFotismo, epomenosTropos, entasiIliou, endeixiIliou,
} from './ilios.js';
import { eikonidioSvg } from './grammi_ergaleion.js';
import { valeStiGonia } from './gonia_elegxon.js';

// ΕΙΚ-02: εικονίδιο Tabler (sprite) αντί για σύμβολο Unicode (☀ ☾ ▶ ❚❚)· το κείμενο μένει (mono: γίνεται aria-label)
function eik(b, onoma, keimeno, mono = false) {
  b.textContent = mono ? '' : keimeno;
  if (mono && !b.getAttribute?.('aria-label')) b.setAttribute('aria-label', keimeno);
  const doc = b.ownerDocument;
  if (typeof doc?.createElementNS === 'function') { const s = eikonidioSvg(doc, onoma); if (b.firstChild) b.insertBefore(s, b.firstChild); else b.append(s); }
  return b;
}

export const KEIMENA = Object.freeze({
  ilios: 'Ήλιος', iliosT: 'Ήλιος: σκιές για ημερομηνία και ώρα (θέση και βορράς του έργου)',
  xorisGeo: 'Ο Ήλιος χρειάζεται τη θέση του έργου (IfcSite: γεωγραφικό πλάτος / μήκος) στα δεδομένα 3D',
  // ΗΛΙΟΣ-ΜΕΛ-01: όταν ζητηθεί Ήλιος χωρίς θέση έργου, ΠΟΤΕ σιωπηλή αποτυχία· φαίνεται αυτό στην ένδειξη
  xorisGeoMinima: 'Ο Ήλιος δεν ανοίγει: λείπει η θέση του έργου (IfcSite: γεωγραφικό πλάτος / μήκος) από τα δεδομένα 3D του IFC.',
  nyxta: 'Νύχτα', nyxtaT: 'Νύχτα: σκοτάδι με τα φωτιστικά του μοντέλου (IfcLightFixture)',
  meleti: 'Μελέτη ημέρας', paixe: 'Αναπαραγωγή', pafsi: 'Παύση', taxytita: 'Ταχύτητα', etoimes: 'Έτοιμες…',
  fota: n => (n ? `Νύχτα · ${n} φωτιστικά του μοντέλου` : 'Νύχτα · κανένα φωτιστικό (IfcLightFixture) στους ορόφους που φαίνονται'),
});

/** Βασική κλάση IFC ενός στοιχείου του GLB (f.ifc: 'IfcLightFixture' · 'IfcLightFixture.POINTSOURCE' · [..]). */
export function einaiFotistiko(f, klaseis = PROEPILOGES.klaseisFotistikon) {
  const k = Array.isArray(f?.ifc) ? f.ifc : [f?.ifc ?? f?.klasi];
  return k.some(x => typeof x === 'string' && klaseis.includes(x.split('.')[0]));
}

/** Τα σημεία των φωτιστικών (κέντρο, λίγο κάτω από το πάνω μέρος) στους ορόφους, με σειρά ορόφων, ως το όριο. */
export function simeiaFotistikon(orofoi, { megista = PROEPILOGES.nyxta.megistaFota, klaseis } = {}) {
  const ap = [];
  for (const [orofos, feats] of orofoi) for (const f of feats ?? []) {
    if (ap.length >= megista) return ap;
    if (!einaiFotistiko(f, klaseis) || !Array.isArray(f.bb) || f.bb.length < 6) continue;
    const [x0, y0, z0, x1, y1, z1] = f.bb;
    ap.push({ orofos, thesi: [(x0 + x1) / 2, Math.max(y0, y1 - 0.05), (z0 + z1) / 2] });
  }
  return ap;
}

/** Συγχώνευση ρυθμίσεων με τις προεπιλογές (ένα επίπεδο βάθος). */
function rythmiseis(r = {}) {
  const p = {};
  for (const [k, v] of Object.entries(PROEPILOGES)) p[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...v, ...(r[k] || {}) } : (r[k] ?? v);
  return p;
}

export function iliosUI(ctx) {
  const { canvas, ev, signal, renderer } = ctx, goneas = canvas?.parentElement, egg = canvas?.ownerDocument, para = egg?.defaultView;
  const P = rythmiseis(ctx.r?.ilios);
  let tropos = 'kanoniko', stigmi = null, geo = null, proigoumeniEmfanisi = null, allazo = false, minima = '';
  let timer = null, taxytita = P.meleti.taxytites[0], thesi = null;
  const fotaNyxtas = [];
  let nyxtaPalia = null;

  const vorras = () => Number(ctx.kyvos?.api?.vorras?.() ?? ctx.r?.vorras_deg) || 0;
  const emf = t => ctx.emfanisi?.api?.(t, { fotismos: true });
  const proepilogiStigmis = () => `${seTopiki(Date.now()).slice(0, 10)}T${P.ora}`;

  // --- διεπαφή (μόνο σε σελίδα)
  const ui = goneas && egg ? ftiaxeUI() : null;

  function ftiaxeUI() {
    const el = (tag, cls, txt) => { const e = egg.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const epilogi = (txt, v) => { const o = el('option', null, txt); o.value = v; return o; };
    // ADR-0017: κουμπιά = .k-btn .k-btn--pykno, πεδία = .k-pedio του koino.css (32 px, 44 px = --touch με pointer:coarse,
    // WCAG 2.5.8)· το ενεργό «Ήλιος / Νύχτα» = aria-pressed (σήμανση του .k-btn[aria-pressed="true"], WAI-ARIA APG Button),
    // όχι χρώμα από JS. Πάνω στο 3D μένει μόνο η σκιά.
    const KL_KOUMPI = 'k-btn k-btn--pykno';
    const styl = { boxShadow: 'var(--sk-2)' };
    const riza = el('div', 'v3-ilios');
    // ΕΠΙΚ-3D-01: στη ροή του κοινού κοντέινερ κάτω αριστερά (gonia_elegxon.js), όχι σε σταθερή θέση· το ανθρωπάκι δεξιά (anthropaki_ui.js)
    Object.assign(riza.style, { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-2)' });
    const pinakas = el('div', 'v3-ilios-pinakas'); pinakas.hidden = true;
    pinakas.setAttribute('role', 'group'); pinakas.setAttribute('aria-label', KEIMENA.ilios);
    Object.assign(pinakas.style, { display: 'none', flexWrap: 'wrap', gap: 'var(--sp-1)', alignItems: 'center', padding: 'var(--sp-2)', borderRadius: 'var(--r-md)',
      background: 'var(--card)', border: '1px solid var(--line)', boxShadow: 'var(--sk-2)', font: 'var(--fw-regular) var(--fs-sm)/1.2 var(--font)', color: 'var(--ink)', maxWidth: 'calc(100vw - 40px)' });
    const imera = el('input', 'v3-ilios-imera k-pedio'); imera.type = 'date'; imera.setAttribute('aria-label', 'Ημερομηνία');
    const ora = el('input', 'v3-ilios-ora k-pedio'); ora.type = 'time'; ora.step = '60'; ora.setAttribute('aria-label', 'Ώρα (Ελλάδας)');
    const etoimes = el('select', 'v3-ilios-etoimes k-pedio'); etoimes.setAttribute('aria-label', KEIMENA.etoimes);
    etoimes.append(epilogi(KEIMENA.etoimes, ''), ...ETOIMES.map(e => epilogi(e.etiketa, e.md)));
    const paixe = el('button', `v3-ilios-paixe ${KL_KOUMPI}`, KEIMENA.paixe); paixe.type = 'button';
    paixe.title = `${KEIMENA.meleti}: ανατολή → δύση`; paixe.setAttribute('aria-label', KEIMENA.meleti); paixe.setAttribute('aria-pressed', 'false');
    const taxy = el('select', 'v3-ilios-taxytita k-pedio'); taxy.setAttribute('aria-label', KEIMENA.taxytita);
    taxy.append(...P.meleti.taxytites.map(t => epilogi(`${t}×`, String(t))));
    Object.assign(paixe.style, styl); eik(paixe, 'player-play', KEIMENA.paixe, true);
    pinakas.append(imera, ora, etoimes, paixe, taxy);
    const endeixi = el('div', 'v3-ilios-endeixi'); endeixi.setAttribute('role', 'status'); endeixi.setAttribute('aria-live', 'polite');
    Object.assign(endeixi.style, { font: 'var(--fw-semibold) var(--fs-xs)/1.4 var(--font)', color: 'var(--ink)', background: 'var(--card)', border: '1px solid var(--line)',
      padding: '2px var(--sp-2)', borderRadius: 'var(--r-sm)', boxShadow: 'var(--sk-1)' });
    endeixi.hidden = true;
    const grammi = el('div', 'v3-ilios-koumpia'); Object.assign(grammi.style, { display: 'flex', gap: 'var(--sp-2)' });
    const bIlios = el('button', `v3-ilios-koumpi ${KL_KOUMPI}`, KEIMENA.ilios), bNyxta = el('button', `v3-nyxta-koumpi ${KL_KOUMPI}`, KEIMENA.nyxta);
    eik(bIlios, 'sun', KEIMENA.ilios); eik(bNyxta, 'moon', KEIMENA.nyxta);
    for (const b of [bIlios, bNyxta]) { b.type = 'button'; b.setAttribute('aria-pressed', 'false'); Object.assign(b.style, styl); }
    bNyxta.title = KEIMENA.nyxtaT;
    grammi.append(bIlios, bNyxta);
    riza.append(grammi, pinakas, endeixi);
    for (const t of ['pointerdown', 'wheel', 'keydown']) riza.addEventListener(t, e => e.stopPropagation(), { signal });   // όχι στην πλοήγηση / στα πλήκτρα του 3D
    valeStiGonia(goneas, riza, 'ilios');

    bIlios.addEventListener('click', e => { e.stopPropagation(); orise(epomenosTropos(tropos, 'ilios')); }, { signal });   // χωρίς θέση: μήνυμα (orise)
    bNyxta.addEventListener('click', e => { e.stopPropagation(); orise(epomenosTropos(tropos, 'nyxta')); }, { signal });
    const apoPedia = () => { if (imera.value && ora.value) valeStigmi(`${imera.value}T${ora.value}`); };
    imera.addEventListener('change', apoPedia, { signal });
    ora.addEventListener('change', apoPedia, { signal });
    etoimes.addEventListener('change', () => {
      if (!etoimes.value) return;
      const etos = (stigmi ?? proepilogiStigmis()).slice(0, 4);
      valeStigmi(`${etos}-${etoimes.value}T${(stigmi ?? '').slice(11) || P.ora}`);
      etoimes.value = '';
    }, { signal });
    paixe.addEventListener('click', e => { e.stopPropagation(); paixeMeleti(!timer); }, { signal });
    taxy.addEventListener('change', () => { taxytita = Number(taxy.value) || P.meleti.taxytites[0]; }, { signal });
    return { riza, pinakas, imera, ora, paixe, endeixi, bIlios, bNyxta };
  }

  function deixe() {
    if (!ui) return;
    ui.bIlios.setAttribute('aria-pressed', String(tropos === 'ilios'));
    ui.bNyxta.setAttribute('aria-pressed', String(tropos === 'nyxta'));
    ui.bIlios.setAttribute('aria-disabled', String(!geo && tropos !== 'ilios'));   // όχι disabled: το tooltip να φαίνεται
    ui.bIlios.title = geo ? KEIMENA.iliosT : KEIMENA.xorisGeo;
    ui.pinakas.hidden = tropos !== 'ilios'; ui.pinakas.style.display = tropos === 'ilios' ? 'flex' : 'none';
    if (stigmi) { ui.imera.value = stigmi.slice(0, 10); ui.ora.value = stigmi.slice(11); }
    eik(ui.paixe, timer ? 'player-pause' : 'player-play', timer ? KEIMENA.pafsi : KEIMENA.paixe, true); ui.paixe.setAttribute('aria-pressed', String(!!timer));
    let k = '';
    if (tropos === 'ilios') k = !geo ? KEIMENA.xorisGeo : thesi ? endeixiIliou(thesi) : '';
    else if (tropos === 'nyxta') k = KEIMENA.fota(fotaNyxtas.length);
    else if (minima) k = minima;
    ui.endeixi.textContent = k; ui.endeixi.hidden = !k;
  }

  function grapseUrl() {
    if (ctx.r?.urlFotismou === false || !para?.history?.replaceState || !para.location?.href) return;
    try { para.history.replaceState(para.history.state, '', urlMeFotismo(para.location.href, { tropos, stigmi: tropos === 'ilios' ? stigmi : null })); } catch { /* sandbox */ }
  }

  // --- Ήλιος
  function efarmoseIlio() {
    if (tropos !== 'ilios' || !geo) { thesi = null; deixe(); return; }
    const ms = apoTopiki(stigmi);
    thesi = thesiIliou(ms, geo);
    if (emf() !== 'realistiki') { allazo = true; try { emf('realistiki'); } finally { allazo = false; } }
    const d = kateythynsiSkinis(thesi, vorras());
    ctx.realistiki?.oriseIlio({ ...d, entasi: entasiIliou(thesi.el, P.ilios), periballon: thesi.el > 0 ? P.ilios.periballon : P.ilios.periballonNyxta });
    ev.emit('ilios', { stigmi, az: thesi.az, el: thesi.el });
    deixe();
  }
  function valeStigmi(s) {
    if (apoTopiki(s) == null) return false;
    stigmi = s; efarmoseIlio(); if (!timer) grapseUrl();
    return true;
  }
  function paixeMeleti(on) {
    if (timer) { para.clearInterval(timer); timer = null; }
    if (on && tropos === 'ilios' && geo && para?.setInterval) {
      const ad = anatoliDysi(stigmi.slice(0, 10), geo);
      if (!ad) { deixe(); return false; }
      let t = apoTopiki(stigmi);
      if (t < ad.anatoli || t >= ad.dysi) t = ad.anatoli;
      stigmi = seTopiki(t); efarmoseIlio();
      timer = para.setInterval(() => {
        t += P.meleti.vimaLepta * taxytita * 60e3;
        if (t >= ad.dysi) { t = ad.dysi; stigmi = seTopiki(t); paixeMeleti(false); efarmoseIlio(); return; }
        stigmi = seTopiki(t); efarmoseIlio();
      }, P.meleti.diastimaMs);
    } else grapseUrl();
    deixe();
    return !!timer;
  }

  // --- Νύχτα
  function anapseNyxta() {
    if (!nyxtaPalia) {
      nyxtaPalia = { fota: (ctx.fota || []).map(f => f.intensity), fonto: renderer?.getClearColor?.(new THREE.Color()), alpha: renderer?.getClearAlpha?.() ?? 1 };
      const [hemi, ...alla] = ctx.fota || [];
      if (hemi) hemi.intensity = nyxtaPalia.fota[0] * P.nyxta.periballon;
      for (const f of alla) f.intensity = 0;
    }
    renderer?.setClearColor?.(new THREE.Color(P.nyxta.fonto), 1);
    xanaFotistika();
  }
  function xanaFotistika() {
    for (const l of fotaNyxtas.splice(0)) { l.parent?.remove(l); l.dispose?.(); }
    if (tropos !== 'nyxta') return;
    const oratoi = typeof ctx.oratoi === 'function' ? ctx.oratoi() : [...ctx.FL.keys()];
    const seira = [...new Set([...oratoi, ...ctx.FL.keys()])].map(id => [id, ctx.FL.get(id)?.feats]).filter(([, f]) => f);
    for (const s of simeiaFotistikon(seira, { megista: P.nyxta.megistaFota, klaseis: P.klaseisFotistikon })) {
      const rec = ctx.FL.get(s.orofos);
      const l = new THREE.PointLight(new THREE.Color(P.nyxta.fos), P.nyxta.entasi, P.nyxta.apostasi, P.nyxta.ptosi);
      l.name = 'nyxta-fotistiko'; l.position.set(...s.thesi);
      rec.group.add(l); fotaNyxtas.push(l);
    }
    deixe(); ctx.zitaSxediasi?.();
  }
  function svisNyxta() {
    for (const l of fotaNyxtas.splice(0)) { l.parent?.remove(l); l.dispose?.(); }
    if (nyxtaPalia) {
      (ctx.fota || []).forEach((f, i) => { f.intensity = nyxtaPalia.fota[i]; });
      if (nyxtaPalia.fonto) renderer?.setClearColor?.(nyxtaPalia.fonto, nyxtaPalia.alpha);
      nyxtaPalia = null;
    }
  }

  // --- αλλαγή τρόπου (ένα σημείο: κουμπιά, URL, api)
  function orise(neos) {
    if (!['kanoniko', 'ilios', 'nyxta'].includes(neos) || neos === tropos) { deixe(); return tropos; }
    if (neos === 'ilios' && !geo) {
      minima = KEIMENA.xorisGeoMinima;
      ev.emit('ilios-xoris-geo', { minima });
      deixe(); return tropos;
    }
    minima = '';
    const proin = tropos;
    allazo = true;
    try {
      if (proin === 'ilios') {
        paixeMeleti(false); thesi = null;
        ctx.realistiki?.oriseIlio(null);
        if (neos !== 'nyxta' && emf() === 'realistiki' && proigoumeniEmfanisi && proigoumeniEmfanisi !== 'realistiki') emf(proigoumeniEmfanisi);
      }
      if (proin === 'nyxta') {
        svisNyxta();
        if (neos !== 'ilios' && proigoumeniEmfanisi === 'realistiki') emf('realistiki');
      }
      if (proin === 'kanoniko') proigoumeniEmfanisi = ctx.emfanisi?.tisXristi ?? emf() ?? null;   // όχι η προσωρινή ενός εργαλείου (emfanisi.js)
      tropos = neos;
      if (neos === 'ilios') { stigmi ??= proepilogiStigmis(); efarmoseIlio(); }
      if (neos === 'nyxta') { if (emf() === 'realistiki') emf('skiasi'); anapseNyxta(); }
      if (neos === 'kanoniko') proigoumeniEmfanisi = null;
    } finally { allazo = false; }
    grapseUrl();
    ev.emit('fotismos', { tropos, stigmi: tropos === 'ilios' ? stigmi : null });
    deixe(); ctx.zitaSxediasi?.();
    return tropos;
  }

  function valeGeo(g) {
    geo = g && Number.isFinite(g.lat) && Number.isFinite(g.lon) ? { lat: g.lat, lon: g.lon } : null;
    if (geo) minima = '';
    if (anamoni === 'ilios' && geo) { anamoni = null; orise('ilios'); }
    else if (tropos === 'ilios' && !geo) orise('kanoniko');
    else efarmoseIlio();
    deixe();
  }

  // --- κατάσταση από το URL: ο Ήλιος περιμένει τη θέση του έργου
  let anamoni = null;
  const apoUrl = ctx.r?.urlFotismou === false ? { tropos: 'kanoniko' } : fotismosApoUrl(para?.location?.search);
  if (apoUrl.tropos === 'ilios') { stigmi = apoUrl.stigmi; anamoni = 'ilios'; }
  if (apoUrl.tropos === 'nyxta') orise('nyxta');

  const xoris = [
    ev.on('dedomena3d', ix => valeGeo(geoApoIndex(ix))),
    ev.on('vorras', () => efarmoseIlio()),
    ev.on('orofoi', () => { if (tropos === 'nyxta') xanaFotistika(); }),
    // αλλαγή στυλ προβολής (pyrinas.styl) με Ήλιο / Νύχτα ενεργά: η Νύχτα μένει, και όταν σβήσει γυρίζει στα φώτα και
    // στην προβολή του ΝΕΟΥ στυλ (όχι του στυλ που ίσχυε όταν άναψε)
    ev.on('styl', s => {
      if (nyxtaPalia && Array.isArray(s?.logoi)) nyxtaPalia.fota = nyxtaPalia.fota.map((x, i) => x * (s.logoi[i] ?? 1));
      if (tropos !== 'kanoniko' && s?.emfanisi) proigoumeniEmfanisi = s.emfanisi;
    }),
    // άλλη προβολή από τον χρήστη: ο Ήλιος θέλει τη ρεαλιστική, η Νύχτα όχι
    ev.on('emfanisi', t => {
      if (allazo) return;
      if (tropos === 'ilios' && t !== 'realistiki') { proigoumeniEmfanisi = null; orise('kanoniko'); }
      else if (tropos === 'nyxta' && t === 'realistiki') { proigoumeniEmfanisi = null; orise('kanoniko'); }
    }),
  ];
  if (ctx.r?.geo) valeGeo(ctx.r.geo);
  deixe();

  function katastrofi() {
    xoris.forEach(f => f?.());
    if (timer) { para.clearInterval(timer); timer = null; }
    svisNyxta();
    ui?.riza.remove();
  }
  signal?.addEventListener('abort', katastrofi, { once: true });

  return {
    katastrofi,
    /** Μετά από αλλαγή θέματος (το φόντο της Νύχτας μένει). */
    thema() {
      if (tropos !== 'nyxta') return;
      if (nyxtaPalia) nyxtaPalia.fonto = renderer?.getClearColor?.(new THREE.Color());   // το νέο θέμα επιστρέφει όταν σβήσει η Νύχτα
      renderer?.setClearColor?.(new THREE.Color(P.nyxta.fonto), 1);
    },
    api: {
      /** 'kanoniko' | 'ilios' | 'nyxta'· χωρίς όρισμα ο τωρινός. Ήλιος και Νύχτα αποκλείονται. */
      tropos: t => (t === undefined ? tropos : orise(t)),
      /** 'YYYY-MM-DDTHH:MM' (ώρα Ελλάδας)· χωρίς όρισμα η τωρινή. */
      stigmi: s => (s === undefined ? stigmi : valeStigmi(s)),
      /** Θέση έργου {lat, lon} (π.χ. από άλλη πηγή του IFC)· null = καμία. Συνήθως έρχεται μόνη από το v3.kanavos.vale(index). */
      geo: g => { if (g !== undefined) valeGeo(g); return geo ? { ...geo } : null; },
      /** Μελέτη ημέρας: true = play, false = pause· → αν παίζει. */
      meleti: on => (on === undefined ? !!timer : paixeMeleti(!!on)),
      taxytita: x => { if (P.meleti.taxytites.includes(x)) taxytita = x; return taxytita; },
      katastasi: () => ({ tropos, stigmi, geo: !!geo, az: thesi?.az ?? null, el: thesi?.el ?? null, skies: !!(tropos === 'ilios' && thesi?.el > 0), fota: fotaNyxtas.length, meleti: !!timer, minima }),
    },
  };
}
