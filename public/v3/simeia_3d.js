// ΣΗΜΕΙΑ-HOVER-01: τα σημάδια του 3D της μελέτης λένε τι είναι, στο πέρασμα του ποντικιού.
// Δύο είδη σημαδιών υπάρχουν πάνω στον viewer v3 της μελέτης διαμερίσματος:
//   1. οι ΛΑΒΕΣ του κουτιού τομής (tomes.js): 6 μεγάλες σφαίρες, μία στο κέντρο κάθε όψης του ροζ κουτιού που απομονώνει
//      το ακίνητο (akinito.js). Χρώμα = ο άξονας του IFC που κινούν, όπως το σύμβολο αξόνων: X κόκκινο, Y πράσινο, Z μπλε.
//   2. τα ΣΗΜΕΙΑ Η/Μ της μελέτης (στρώσεις της σελίδας, stroseis_meletis.js): μικρές σφαίρες (φωτιστικά, διακόπτες, πρίζες,
//      νερά) με userData.i = η πληροφορία τους στη στήλη της σελίδας, και από πάνω τους λευκή ετικέτα με το ύψος σε μ.
//      (sprite, στρώση «ypsi3d»).
// Όπως Revit / Solibri / BIMcollab: στο πέρασμα το σημάδι φωτίζεται και δείχνει υπόδειξη (τι είναι, κωδικός, ύψος, πηγή)·
// το κλικ το επιλέγει (eggrafi_stroseon.js: σημείο ή ετικέτα του → οι ιδιότητές του στη στήλη). Υπόμνημα χρωμάτων στη γωνία.
// Ο κανόνας CSS της υπόδειξης είναι ο κοινός (ypodeixi.js). Το THREE εγχέεται (ένα three ανά σκηνή).
import { einaiOrato, krymmeniEtiketa, simeioEtiketas, STROSI_YPSON, ETIKETA_PANO_EK } from './epilogi_stroseon.js';
import { ypodeixi } from './ypodeixi.js';

/** Αναμονή ανάμεσα σε δύο ακτίνες του περάσματος (ms): η κίνηση του ποντικιού δεν ρίχνει ακτίνα σε κάθε pixel. */
export const SIMEIA_MS = 40;
/** Χρόνοι του περάσματος πάνω στα σημάδια (ADR-01 σημ. 5): επιλογή simeiaMs· η σταθερά πάνω = ψευδώνυμο. */
export const PROEPILOGES_SIMEION_3D = Object.freeze({ simeiaMs: SIMEIA_MS });
/** Πόσο μεγαλώνει το σημείο κάτω από τον δείκτη (οι λαβές αλλάζουν χρώμα: το μέγεθός τους το ορίζει το tomes.js). */
export const MEGEFINSI = 1.5;

/** Χρώμα λαβής του κουτιού τομής ανά άξονα του IFC, ίδιο με το σύμβολο αξόνων (axones.js). Το χρησιμοποιεί το tomes.js. */
export const XROMATA_LAVIDON = { X: 0xd84a4a, Y: 0x3fa34d, Z: 0x3d7bd9 };

/** Τα σημεία Η/Μ της σελίδας ανά χρώμα (stroseisMeletis του meleti.html): ό,τι λέει η υπόδειξη όταν η σελίδα δεν δίνει περιγραφή. */
export const EIDI_SIMEION = [
  { xroma: '#8e24aa', titlos: 'Φωτιστικό σημείο', syntomo: 'Φωτιστικό' },
  { xroma: '#6a1b9a', titlos: 'Διακόπτης / εξαεριστήρας' },
  { xroma: '#c62828', titlos: 'Πρίζα ισχυρών', syntomo: 'Πρίζα' },
  { xroma: '#00838f', titlos: 'Πρίζα δικτύου (data)', syntomo: 'Πρίζα data' },
  { xroma: '#1565c0', titlos: 'Σημείο νερού — κρύο', syntomo: 'Νερό κρύο' },
  { xroma: '#e53935', titlos: 'Σημείο νερού — ζεστό', syntomo: 'Νερό ζεστό' },
  { xroma: '#333333', titlos: 'Αποχέτευση', syntomo: 'Αποχέτευση' },
];
const AXONES_KEIMENO = { X: 'άξονας X', Y: 'άξονας Y', Z: 'ύψος (άξονας Z)' };
export const PIGI_LAVIDAS = 'κουτί τομής γύρω από τον χώρο του ακινήτου στο IFC (σύρετε τη λαβή για να το αλλάξετε)';
export const PIGI_SIMEIOU = 'μελέτη διαμερίσματος (σημείο Η/Μ)· δεν είναι ακόμη στο IFC (Κ-099, ΜΕΛ-IFC)';

const hex = c => (c == null ? null : `#${(typeof c === 'number' ? c : c.getHex?.() ?? 0).toString(16).padStart(6, '0')}`);
const xromaMesh = o => hex(o?.material?.color?.getHex?.());
export const metra = v => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2).replace('.', ',')}`;

/** Σημείο Η/Μ της μελέτης: σφαίρα με δείκτη πληροφορίας. */
export const einaiSimeio = o => !!o?.isMesh && o.userData?.i != null && o.geometry?.type === 'SphereGeometry';
/** Ετικέτα ύψους της μελέτης (sprite της στρώσης ypsi3d). */
export const einaiEtiketaYpsous = o => !!o?.isSprite && o.userData?.l === STROSI_YPSON;
/** Λαβή του κουτιού τομής (tomes.js). */
export const einaiLavida = o => !!o?.isMesh && !!o.userData?.lavida;

/**
 * Περιγραφή ενός σημαδιού για την υπόδειξη: {eidos: 'lavida' | 'simeio' | 'etiketa', titlos, kodikos, ypsos (μ. | null),
 * thesi (κείμενο | null), pigi, xroma}. perigrafi(i) → [τίτλος, [[κλειδί, τιμή], …]] = η πληροφορία της σελίδας (INFO[i]),
 * προαιρετική: χωρίς αυτήν ο τίτλος βγαίνει από το χρώμα. null για ό,τι δεν είναι σημάδι.
 */
export function perigrafiSimeiou(o, { perigrafi = null } = {}) {
  if (einaiLavida(o)) {
    const l = o.userData.lavida, p = o.position;
    const timi = l.axonas === 'X' ? p.x : l.axonas === 'Z' ? p.y : -p.z;   // y του IFC = −z του 3D
    return {
      eidos: 'lavida', titlos: `Λαβή κουτιού τομής — ${l.onoma} όψη`, kodikos: `${l.axonas} ${l.akro}`,
      ypsos: l.axonas === 'Z' ? timi : null, thesi: `${AXONES_KEIMENO[l.axonas]} = ${metra(timi)} μ.`, pigi: PIGI_LAVIDAS, xroma: hex(XROMATA_LAVIDON[l.axonas]),
    };
  }
  let s = o, eidos = 'simeio';
  if (einaiEtiketaYpsous(o)) { s = simeioEtiketas(o); eidos = 'etiketa'; }
  if (eidos === 'simeio' && !einaiSimeio(o)) return null;
  // ύψος από το δάπεδο (εκ. → μ.): της σφαίρας, ή της ετικέτας μείον όσο ζωγραφίζεται πάνω από το σημείο της
  const ypsos = (s ? s.position.y : o.position.y - ETIKETA_PANO_EK) / 100;
  const xroma = s ? xromaMesh(s) : null;
  const info = s && typeof perigrafi === 'function' ? perigrafi(s.userData.i) : null;
  const apoXroma = EIDI_SIMEION.find(e => e.xroma === xroma)?.titlos;
  const kodikosInfo = info?.[1]?.find?.(([k]) => /κωδικ/i.test(String(k)))?.[1];
  return {
    eidos,
    titlos: (eidos === 'etiketa' ? 'Ύψος σημείου · ' : '') + (info?.[0] || apoXroma || 'Σημείο Η/Μ της μελέτης'),
    kodikos: kodikosInfo || s?.userData?.l || o.userData?.req || null,
    ypsos, thesi: null, pigi: PIGI_SIMEIOU, xroma,
  };
}

/** Το κείμενο της υπόδειξης, μία πληροφορία ανά γραμμή. */
export function keimenoSimeiou(p) {
  if (!p) return '';
  return [p.titlos,
    p.kodikos ? `Κωδικός: ${p.kodikos}` : null,
    p.ypsos != null ? `Ύψος: ${metra(p.ypsos)} μ.${p.eidos === 'lavida' ? '' : ' από το δάπεδο'}` : null,
    p.eidos === 'lavida' && p.ypsos == null ? `Θέση: ${p.thesi}` : null,
    `Πηγή: ${p.pigi}`,
    p.eidos === 'lavida' ? null : 'Κλικ: ιδιότητες',
  ].filter(Boolean).join('\n');
}

/**
 * Το σημάδι κάτω από ένα σημείο του καμβά. Οι λαβές ζωγραφίζονται πάνω από όλα (χωρίς έλεγχο βάθους) ⇒ προηγούνται·
 * μετά οι ετικέτες ύψους (κι αυτές πάντα μπροστά), μετά το κοντινότερο σημείο.
 * @param {{THREE, camera, riza?: object, lavides?: object[], clientX, clientY, rect}} r
 * @returns {object | null} το three αντικείμενο
 */
export function vresSimeio({ THREE, camera, riza = null, lavides = [], clientX, clientY, rect } = {}) {
  if (!THREE || !camera || !rect?.width || !rect?.height) return null;
  const rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2((clientX - rect.left) / rect.width * 2 - 1, -(clientY - rect.top) / rect.height * 2 + 1), camera);
  const lav = (lavides || []).filter(einaiOrato);
  if (lav.length) {
    const h = rc.intersectObjects(lav, false)[0];
    if (h) return h.object;
  }
  if (!riza) return null;
  riza.updateMatrixWorld?.(true);
  const hits = rc.intersectObject(riza, true).filter(q => einaiOrato(q.object) && !krymmeniEtiketa(q.object) && (einaiEtiketaYpsous(q.object) || einaiSimeio(q.object)));
  return (hits.find(q => q.object.isSprite) || hits[0])?.object || null;
}

/** Τα χρώματα του υπομνήματος: οι λαβές (πάντα) + τα είδη σημείων που υπάρχουν πραγματικά μέσα στη ρίζα. */
export function grammesYpomnimatos(riza) {
  const lavides = [['X', 'Λαβή κουτιού τομής — άξονας X'], ['Y', 'Λαβή κουτιού τομής — άξονας Y'], ['Z', 'Λαβή κουτιού τομής — ύψος (Z)']]
    .map(([a, t]) => ({ xroma: hex(XROMATA_LAVIDON[a]), titlos: t, megali: true }));
  const yparxoun = new Set();
  riza?.traverse?.(o => { if (einaiSimeio(o)) yparxoun.add(xromaMesh(o)); });
  const simeia = EIDI_SIMEION.filter(e => yparxoun.has(e.xroma)).map(e => ({ ...e, megali: false }));
  const alla = [...yparxoun].some(x => !EIDI_SIMEION.some(e => e.xroma === x));
  if (alla) simeia.push({ xroma: null, titlos: 'Άλλα σημεία Η/Μ (θερμοστάτης, ανιχνευτής κ.λπ.)', megali: false });
  let etiketes = false;
  riza?.traverse?.(o => { if (einaiEtiketaYpsous(o)) etiketes = true; });
  if (etiketes) simeia.push({ xroma: '#ffffff', titlos: 'Λευκή ετικέτα: ύψος του σημείου από το δάπεδο (μ.)', megali: false, etiketa: true });
  return [...lavides, ...simeia];
}

/**
 * Δείγμα «πολλές κατηγορίες» του υπομνήματος: τα χρώματα των κατηγοριών σημείων είναι ΔΕΔΟΜΕΝΑ (όχι ντύσιμο διεπαφής,
 * ADR-0017 σημείο 1) και μένουν ίδια σε ανοιχτό και σκούρο θέμα.
 */
export const DEIGMA_POLLON_KATIGORION = 'conic-gradient(#8e24aa,#00838f,#c62828,#8e24aa)';

/** Υπόμνημα (κλειστό στην αρχή, <details>) μέσα στον goneas, κάτω δεξιά. → {stoixeio, ananeose(riza), katastrofi()} */
export function ypomnimaSimeion(doc, goneas, riza = null) {
  if (!doc?.createElement || !goneas) return null;
  const d = doc.createElement('details');
  d.className = 'v3-simeia-ypomnima';
  d.style.cssText = 'position:absolute;right:12px;bottom:52px;z-index:3;max-width:300px;padding:4px 8px;border-radius:var(--r-sm);'
    + 'background:var(--paper);color:var(--ink);border:1px solid var(--line);font:var(--fw-regular) var(--fs-xs)/1.4 var(--font);box-shadow:0 1px 3px rgba(0,0,0,.25)';   // ADR-0017 (εισιτήριο 659)
  const s = doc.createElement('summary'); s.className = 'k-synopsi';
  s.textContent = 'Υπόμνημα σημείων 3D'; s.style.cursor = 'pointer';
  const ul = doc.createElement('ul');
  ul.style.cssText = 'list-style:none;margin:4px 0 0;padding:0';
  d.append(s, ul);
  goneas.append(d);
  function ananeose(r) {
    ul.textContent = '';
    for (const g of grammesYpomnimatos(r)) {
      const li = doc.createElement('li'), k = doc.createElement('span');
      li.style.cssText = 'display:flex;align-items:center;gap:6px;margin:2px 0';
      const m = g.megali ? 12 : 8;
      k.setAttribute('aria-hidden', 'true');
      k.style.cssText = `flex:none;width:${g.etiketa ? 16 : m}px;height:${g.etiketa ? 9 : m}px;border-radius:${g.etiketa ? '1px' : '50%'};`
        + `background:${g.xroma || DEIGMA_POLLON_KATIGORION};border:1px solid var(--mute)`;
      li.append(k, doc.createTextNode(g.titlos));
      ul.append(li);
    }
  }
  ananeose(riza);
  return { stoixeio: d, ananeose, katastrofi: () => d.remove() };
}

/**
 * Δένει πέρασμα και υπόδειξη πάνω στον καμβά του v3 της μελέτης.
 * pare() → {THREE, camera, riza, lavides} κάθε φορά (η κάμερα αλλάζει προοπτική / ορθογραφική)· perigrafi(i) όπως στο
 * perigrafiSimeiou· sxediase() = νέα σχεδίαση μετά από τονισμό. Μόνο ποντίκι, μόνο χωρίς πατημένο κουμπί (όχι περιστροφή).
 * Όσο ο δείκτης είναι πάνω σε σημάδι, το γεγονός δεν φτάνει στο πέρασμα του IFC (perasma.js), ώστε να μη βγαίνουν δύο υποδείξεις.
 * @returns {{katastrofi: () => void, trexon: () => object | null}}
 */
export function deseSimeia3d(cv, { pare, perigrafi = null, sxediase = () => {}, otanPerasma = () => {}, ypomnima = true, simeiaMs = SIMEIA_MS } = {}) {
  if (!cv?.addEventListener || typeof pare !== 'function') return { katastrofi() {}, trexon: () => null };
  const doc = cv.ownerDocument, goneas = cv.parentElement;
  const yp = doc && goneas ? ypodeixi(doc, { goneas, klaseis: 'v3-simeia-ypodeixi' }) : null;
  if (yp?.stoixeio?.style) yp.stoixeio.style.whiteSpace = 'pre-line';
  const ym = ypomnima && doc && goneas ? ypomnimaSimeion(doc, goneas, pare()?.riza) : null;
  let trexon = null, epanafora = null, teleytaia = -Infinity;

  function fotise(o) {
    if (o === trexon) return;
    epanafora?.(); epanafora = null; trexon = o;
    otanPerasma(einaiSimeio(o) ? o.userData.i : null);
    if (o) {
      if (einaiLavida(o)) {   // το μέγεθος της λαβής το ορίζει το tomes.js σε κάθε σχεδίαση: τονισμός με χρώμα
        const c = o.material.color, x = c.getHex();
        c.lerp(new c.constructor(0xffffff), 0.45);
        epanafora = () => c.setHex(x);
      } else if (o.userData.statheroPx) {   // το μέγεθος της ετικέτας το ορίζει το etiketes_ypsous.js σε κάθε σχεδίαση
        o.userData.megethynsi = MEGEFINSI;
        epanafora = () => { o.userData.megethynsi = 1; };
      } else {
        const s = o.scale.clone();
        o.scale.multiplyScalar(MEGEFINSI);
        epanafora = () => o.scale.copy(s);
      }
      cv.style.cursor = einaiLavida(o) ? 'grab' : 'pointer';
    } else cv.style.cursor = '';
    sxediase();
  }
  function svise() { fotise(null); yp?.krypse?.(); }

  const kinisi = e => {
    if (e.pointerType !== 'mouse' || e.buttons) { if (trexon) svise(); return; }
    const t = (globalThis.performance?.now?.() ?? Date.now());
    if (t - teleytaia >= simeiaMs) {
      teleytaia = t;
      const { THREE, camera, riza, lavides } = pare() ?? {};
      const o = vresSimeio({ THREE, camera, riza, lavides, clientX: e.clientX, clientY: e.clientY, rect: cv.getBoundingClientRect() });
      const pin = trexon;
      fotise(o);
      if (o && !pin) cv.dispatchEvent?.(new (doc?.defaultView?.PointerEvent || Event)('pointerleave', { pointerType: 'mouse' }));   // σβήνει το πέρασμα του IFC
      if (o) yp?.deixe?.(keimenoSimeiou(perigrafiSimeiou(o, { perigrafi })), e.clientX, e.clientY);
      else yp?.krypse?.();
    } else if (trexon) yp?.metakinise?.(e.clientX, e.clientY);
    if (trexon) e.stopImmediatePropagation();
  };
  const fyge = e => { if (e.isTrusted !== false && trexon) svise(); };
  const plikto = e => { if (e.key === 'Escape') yp?.krypse?.(); };
  cv.addEventListener('pointermove', kinisi, true);
  cv.addEventListener('pointerleave', fyge);
  const pata = () => yp?.krypse?.();
  goneas?.addEventListener?.('pointerdown', pata, true);   // στον γονέα: το pointerdown του καμβά μένει στους δικούς του
  doc?.addEventListener?.('keydown', plikto);
  return {
    trexon: () => trexon,
    ypomnima: ym,
    katastrofi() {
      svise();
      cv.removeEventListener('pointermove', kinisi, true);
      cv.removeEventListener('pointerleave', fyge);
      goneas?.removeEventListener?.('pointerdown', pata, true);
      doc?.removeEventListener?.('keydown', plikto);
      yp?.katastrofi?.(); ym?.katastrofi?.();
    },
  };
}
