// ΗΛΙΟΣ-3D (#450): η ΜΙΑ πηγή αλήθειας για τον ήλιο (Revit Sun Settings / Sun Path, ArchiCAD Sun).
// Καθαρές συναρτήσεις, χωρίς three.js και χωρίς DOM: θέση ήλιου από ημερομηνία-ώρα και θέση έργου, ώρα Ελλάδας
// με θερινή ώρα ΕΕ, κατεύθυνση στη σκηνή του v3 από τον πραγματικό βορρά, κατάσταση στο URL, αποκλεισμός Ήλιος / Νύχτα.
// Θέση έργου και βορράς έρχονται ΠΑΝΤΑ από τα δεδομένα του έργου (IfcSite του IFC, Κ-099)· καμία σκληρή τιμή εδώ.
// Ο αλγόριθμος είναι ο sunPos του meleti.html (NOAA / Αστρονομικό Almanac, ακρίβεια ~0,01° για 1950–2050).

const R = Math.PI / 180;

/** Προεπιλογές: κάθε τιμή της λειτουργίας είναι παράμετρος (ilios_ui.js / realistiki.js τις παίρνουν από εδώ). */
export const PROEPILOGES = Object.freeze({
  zoni: Object.freeze({ xeimonas: 2, therini: 3 }),          // ώρα Ελλάδας: UTC+2, με θερινή UTC+3 (κανόνας ΕΕ, οδηγία 2000/84/ΕΚ)
  ora: '12:00',                                               // ώρα όταν ανοίγει ο Ήλιος χωρίς τιμή στο URL
  ilios: Object.freeze({ entasi: 2.2, entasiXamila: 0.6, periballon: 0.9, periballonNyxta: 0.25 }),   // ένταση ήλιου (ψηλά / στον ορίζοντα), φως περιβάλλοντος
  meleti: Object.freeze({ vimaLepta: 10, diastimaMs: 200, taxytites: Object.freeze([1, 2, 4, 8]) }),  // μελέτη ημέρας: βήμα, ρυθμός, ταχύτητες
  nyxta: Object.freeze({ fonto: '#0b1020', fos: '#ffd6a0', entasi: 12, apostasi: 8, ptosi: 2, periballon: 0.08, megistaFota: 48 }),
  klaseisFotistikon: Object.freeze(['IfcLightFixture', 'IfcLamp']),
});

/** Έτοιμες επιλογές (μήνας-ημέρα· οι ισημερίες ±1 ημέρα ανά έτος). */
export const ETOIMES = Object.freeze([
  Object.freeze({ kleidi: 'therino', md: '06-21', etiketa: 'Θερινό ηλιοστάσιο' }),
  Object.freeze({ kleidi: 'xeimerino', md: '12-21', etiketa: 'Χειμερινό ηλιοστάσιο' }),
  Object.freeze({ kleidi: 'earini', md: '03-20', etiketa: 'Εαρινή ισημερία' }),
  Object.freeze({ kleidi: 'fthinoporini', md: '09-22', etiketa: 'Φθινοπωρινή ισημερία' }),
]);

export const TROPOI = Object.freeze(['kanoniko', 'ilios', 'nyxta']);

/**
 * Θέση ήλιου τη στιγμή ms (UTC, χιλιοστά) στη θέση geo = {lat, lon} (μοίρες, ανατολικά θετικά).
 * → {az, el}: αζιμούθιο από τον ΠΡΑΓΜΑΤΙΚΟ βορρά, δεξιόστροφα (0 = Β, 90 = Α), και ύψος πάνω από τον ορίζοντα (γεωμετρικό).
 */
export function thesiIliou(ms, { lat, lon }) {
  const n = ms / 86400000 + 2440587.5 - 2451545.0;
  const L = (280.460 + 0.9856474 * n) % 360, g = ((357.528 + 0.9856003 * n) % 360) * R;
  const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * R, eps = (23.439 - 0.0000004 * n) * R;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const gmst = ((18.697374558 + 24.06570982441908 * n) % 24 + 24) % 24;
  const ha = (gmst * 15 + lon) * R - ra, la = lat * R;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(ha));
  return { az: ((az / R) % 360 + 360) % 360, el: el / R };
}

/** Ημέρα του μήνα της τελευταίας Κυριακής (mo: 0 = Ιανουάριος). */
export function teleftaiaKyriaki(y, mo) {
  const d = new Date(Date.UTC(y, mo + 1, 0));
  return d.getUTCDate() - d.getUTCDay();
}

/** Ώρες από το UTC στην Ελλάδα τη στιγμή ms: θερινή από την τελευταία Κυριακή του Μαρτίου 01:00 UTC ως την τελευταία του Οκτωβρίου 01:00 UTC. */
export function ofsetEllados(ms, zoni = PROEPILOGES.zoni) {
  const y = new Date(ms).getUTCFullYear();
  const s1 = Date.UTC(y, 2, teleftaiaKyriaki(y, 2), 1), s2 = Date.UTC(y, 9, teleftaiaKyriaki(y, 9), 1);
  return ms >= s1 && ms < s2 ? zoni.therini : zoni.xeimonas;
}

const MORFI = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** 'YYYY-MM-DDTHH:MM' (ώρα Ελλάδας) → ms UTC· άκυρη τιμή → null. Στη διπλή ώρα του Οκτωβρίου κρατά τη θερινή. */
export function apoTopiki(s, zoni = PROEPILOGES.zoni) {
  const m = MORFI.exec(String(s ?? ''));
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  if (mo < 1 || mo > 12 || d < 1 || h > 23 || mi > 59) return null;
  const t = Date.UTC(y, mo - 1, d, h, mi);
  if (new Date(t).getUTCDate() !== d) return null;   // π.χ. 31 Απριλίου
  const kalokairi = t - zoni.therini * 3600e3;
  return ofsetEllados(kalokairi, zoni) === zoni.therini ? kalokairi : t - zoni.xeimonas * 3600e3;
}

/** ms UTC → 'YYYY-MM-DDTHH:MM' σε ώρα Ελλάδας. */
export function seTopiki(ms, zoni = PROEPILOGES.zoni) {
  const d = new Date(ms + ofsetEllados(ms, zoni) * 3600e3), p = x => String(x).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

/**
 * Μοναδιαία κατεύθυνση ΠΡΟΣ τον ήλιο στη σκηνή του v3 (x = x_ifc, y = πάνω, z = −y_ifc).
 * vorras_deg: η δεξιόστροφη γωνία του πραγματικού βορρά από το +y της κάτοψης (ίδια με το kyvos.vorras() / VORRAS.deg της σελίδας).
 */
export function kateythynsiSkinis({ az, el }, vorras_deg = 0) {
  const a = (az + (Number(vorras_deg) || 0)) * R, e = el * R;
  return { x: Math.sin(a) * Math.cos(e), y: Math.sin(e), z: -Math.cos(a) * Math.cos(e) };
}

/** Θέση έργου από το ευρετήριο των δεδομένων 3D (IfcSite: oikopedo.geo_platos / geo_mikos) → {lat, lon} ή null. */
export function geoApoIndex(ix) {
  const o = ix?.oikopedo, lat = Number(o?.geo_platos), lon = Number(o?.geo_mikos);
  if (o?.geo_platos == null || o?.geo_mikos == null || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}

/**
 * Ανατολή και δύση (ύψος 0°, γεωμετρικό) της ημέρας 'YYYY-MM-DD' (ώρα Ελλάδας) → {anatoli, dysi} σε ms, ή null
 * (πολική ημέρα / νύχτα). Σάρωση με βήμα vimaLepta και διχοτόμηση ως το δευτερόλεπτο.
 */
export function anatoliDysi(imera, geo, { vimaLepta = 5 } = {}) {
  const arxi = apoTopiki(`${imera}T00:00`);
  if (arxi == null || !geo) return null;
  const el = t => thesiIliou(t, geo).el, vima = vimaLepta * 60e3, telos = arxi + 24 * 3600e3;
  const tomi = (a, b) => { for (let i = 0; i < 40 && b - a > 1000; i++) { const m = (a + b) / 2; if ((el(a) > 0) === (el(m) > 0)) a = m; else b = m; } return Math.round((a + b) / 2); };
  let anatoli = null, dysi = null;
  for (let t = arxi; t < telos; t += vima) {
    const a = el(t) > 0, b = el(Math.min(t + vima, telos)) > 0;
    if (!a && b && anatoli == null) anatoli = tomi(t, Math.min(t + vima, telos));
    if (a && !b && anatoli != null) dysi = tomi(t, Math.min(t + vima, telos));
  }
  return anatoli != null && dysi != null ? { anatoli, dysi } : null;
}

/** Κατάσταση φωτισμού από το URL: ?ilios=2026-06-21T14:00 ή ?nyxta=1. Αποκλείονται: με τα δύο, κερδίζει ο ήλιος. */
export function fotismosApoUrl(search) {
  const p = new URLSearchParams(String(search ?? '').replace(/^\?/, ''));
  const s = p.get('ilios');
  if (s != null && apoTopiki(s) != null) return { tropos: 'ilios', stigmi: s };
  if (s === '' || s === '1') return { tropos: 'ilios', stigmi: null };   // χωρίς ώρα: η προεπιλογή
  if (p.get('nyxta') === '1') return { tropos: 'nyxta', stigmi: null };
  return { tropos: 'kanoniko', stigmi: null };
}

/** Το href με την κατάσταση φωτισμού· ό,τι άλλο έχει το URL μένει ως έχει. */
export function urlMeFotismo(href, { tropos, stigmi = null }) {
  const u = new URL(href);
  u.searchParams.delete('ilios'); u.searchParams.delete('nyxta');
  if (tropos === 'ilios') u.searchParams.set('ilios', stigmi ?? '1');
  else if (tropos === 'nyxta') u.searchParams.set('nyxta', '1');
  return u.toString();
}

/** Αποκλεισμός Ήλιος / Νύχτα: το πάτημα του ενεργού τον κλείνει, το πάτημα του άλλου τον αντικαθιστά. */
export function epomenosTropos(trexon, patithike) {
  if (!TROPOI.includes(patithike) || patithike === 'kanoniko') return 'kanoniko';
  return trexon === patithike ? 'kanoniko' : patithike;
}

/** Ένταση του ήλιου κατά το ύψος (0 κάτω από τον ορίζοντα: καμία σκιά). */
export function entasiIliou(el, p = PROEPILOGES.ilios) {
  if (!(el > 0)) return 0;
  return p.entasiXamila + (p.entasi - p.entasiXamila) * Math.min(1, Math.sin(el * R) / Math.sin(30 * R));
}

/** Η ένδειξη: «ύψος 25,6° · αζιμούθιο 173,3°» (+ «κάτω από τον ορίζοντα»). */
export function endeixiIliou({ az, el }) {
  const f = x => x.toFixed(1).replace('.', ',');
  return `ύψος ${f(el)}° · αζιμούθιο ${f(az)}°${el > 0 ? '' : ' · κάτω από τον ορίζοντα'}`;
}
