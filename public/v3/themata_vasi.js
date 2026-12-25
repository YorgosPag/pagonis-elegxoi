// ΣΥΝ-01 (θέματα ελέγχου, σημ. 7): ΚΟΙΝΑ θέματα 3D για όλη την ομάδα, στη Realtime Database (όπως BIMcollab / ACC Issues):
// themata/<έργο>/<guid> = { json, katastasi, ypefthynos, uid, stigmiotypo?, sxolia/<guid> = { uid, syggrafeas, keimeno, imerominia, opsi? } }.
// Ζωντανή ακρόαση (onValue), αισιόδοξη εμφάνιση (η αλλαγή φαίνεται αμέσως, γυρίζει πίσω αν η βάση την αρνηθεί).
// Τα κοινά πεδία (κατάσταση, υπεύθυνος, σχόλια) είναι ΞΕΧΩΡΙΣΤΟΙ κόμβοι, ώστε οι κανόνες (database.rules.json) να ελέγχουν:
// πρόσβαση στο έργο, συγγραφέας = auth.uid, «Κλειστό» ΜΟΝΟ ο διαχειριστής, κανείς δεν σβήνει ξένο θέμα ή σχόλιο.
// Χωρίς βάση (file:, χωρίς σύνδεση) → themataTopika: η αποθήκη του φυλλομετρητή, όπως πριν (μόνο αυτός ο φυλλομετρητής).
// Το module δεν αγγίζει καθολικά της σελίδας: η βάση (fb) και η τοπική αποθήκη δίνονται από τη σελίδα.
import { egkyroThema3d, KATASTASI_EGKRISIS } from './themata_bcf.js';
import { KATASTASEIS, EIDIKOTITES, neoGuid } from './themata.js';
import { eggrafiFotografias, xoros } from './fotografia_themata.js';

export const ORIO_JSON = 200_000;            // = database.rules.json themata/$ergo/$guid/json
export const ORIO_STIGMIOTYPOU_VASIS = 300_000;   // = database.rules.json …/stigmiotypo (PNG 640 px· αλλιώς μικραίνει ή φεύγει)
export const RIZA = 'themata';

/** Ίδια μετατροπή με το database.rules.json (και το scripts/koina.mjs kleidiEmail): μικρά, τελείες σε κόμματα. */
export const kleidiEmail = email => String(email || '').trim().toLowerCase().replaceAll('.', ',');

/** Θέμα 3D → εγγραφή της βάσης (χωρίς σχόλια: αυτά γράφονται ένα ένα) ή null (άκυρο / πολύ μεγάλο). */
export function eggrafiApoThema(thema3d, uid) {
  const t = egkyroThema3d(thema3d);
  if (!t || typeof uid !== 'string' || !uid) return null;
  let st = t.opseis[0].stigmiotypo;
  if (st && st.length > ORIO_STIGMIOTYPOU_VASIS) st = null;   // πολύ μεγάλο: το θέμα μπαίνει χωρίς εικόνα
  const json = JSON.stringify({ ...t, sxolia: [], opseis: t.opseis.map(o => ({ ...o, stigmiotypo: null })) });
  if (json.length > ORIO_JSON) return null;
  const e = { json, katastasi: t.thema.katastasi, ypefthynos: t.thema.ypefthynos, uid };
  if (st) e.stigmiotypo = st;
  return e;
}

/** Σχόλιο → εγγραφή της βάσης (ο συγγραφέας είναι ο συνδεδεμένος: uid). */
export function eggrafiSxoliou(c, uid) {
  const e = { uid, syggrafeas: c.syggrafeas, keimeno: c.keimeno, imerominia: c.imerominia };
  if (c.opsi) e.opsi = c.opsi;
  return e;
}

/** Εγγραφή της βάσης → θέμα 3D (κατάσταση / υπεύθυνος / σχόλια από τους δικούς τους κόμβους) ή null. */
export function themaApoEggrafi(guid, e) {
  if (!e || typeof e.json !== 'string') return null;
  let x;
  try { x = JSON.parse(e.json); } catch { return null; }
  if (!x || !x.thema || x.thema.guid !== guid || !Array.isArray(x.opseis) || !x.opseis.length) return null;
  const sxolia = Object.entries(e.sxolia && typeof e.sxolia === 'object' ? e.sxolia : {})
    .map(([g, c]) => ({ guid: g, syggrafeas: c?.syggrafeas, keimeno: c?.keimeno, imerominia: c?.imerominia, opsi: c?.opsi ?? null }))
    .sort((a, b) => String(a.imerominia).localeCompare(String(b.imerominia)) || a.guid.localeCompare(b.guid));
  const opseis = x.opseis.map((o, i) => (i === 0 && e.stigmiotypo ? { ...o, stigmiotypo: e.stigmiotypo } : o));
  const t = egkyroThema3d({ ...x, thema: { ...x.thema, katastasi: e.katastasi, ypefthynos: e.ypefthynos }, opseis, sxolia });
  return t && { ...t, uid: typeof e.uid === 'string' ? e.uid : null };
}

const taxi = l => l.sort((a, b) => a.thema.dimiourgia.localeCompare(b.thema.dimiourgia) || a.thema.guid.localeCompare(b.thema.guid));
const katharo = t => { const { uid, ...r } = t; return r; };   // το uid μένει στη βάση, όχι στο BCF

/**
 * ΚΟΙΝΗ αποθήκη θεμάτων στη Realtime Database.
 * @param fb { ref(diadromi), onValue(ref, ok, lathos) → unsubscribe, set(ref, v), update(ref, obj), remove(ref) } (firebase-database, ήδη δεμένο στο db)
 * @param xristis { uid, email }
 * @param allagi (themata3d[]) => void — σε κάθε αλλαγή (δική μας αμέσως, των άλλων ζωντανά)
 * @param sfalma (minima) => void — άρνηση της βάσης ή αποτυχία
 */
export function themataVasi({ fb, ergo, xristis, allagi = () => {}, sfalma = () => {} }) {
  const uid = xristis?.uid || null, riza = `${RIZA}/${ergo}`;
  let apoVasi = [], themata = [], diax = false, fortothike = false, fotoMeta = {};
  const steile = () => { themata = taxi(themata); allagi(themata.map(katharo)); };
  const vres = g => themata.find(t => t.thema.guid === g) || null;
  const piso = (minima, e) => { if (e) console.warn(minima, e?.message || e); themata = apoVasi.slice(); steile(); sfalma(minima); return false; };
  const arneitai = e => /permission[ _]denied/i.test(`${e?.code} ${e?.message}`);

  const akyrosi1 = fb.onValue(fb.ref(riza), s => {
    const v = s.val() || {};
    apoVasi = Object.entries(v).map(([g, e]) => themaApoEggrafi(g, e)).filter(Boolean);
    fotoMeta = Object.fromEntries(Object.entries(v).map(([g, e]) => [g, e && typeof e.fotografies === 'object' && e.fotografies ? e.fotografies : {}]));
    themata = apoVasi.slice(); fortothike = true; steile();
  }, e => sfalma(arneitai(e) ? 'Δεν έχεις πρόσβαση στα θέματα αυτού του έργου.' : 'Τα θέματα δεν διαβάστηκαν.'));
  const akyrosi2 = xristis?.email
    ? fb.onValue(fb.ref(`diaxeiristes/${kleidiEmail(xristis.email)}`), s => { diax = s.val() === true; steile(); }, () => { diax = false; })
    : () => {};

  async function grapse(ergasia, minima) {
    try { await ergasia(); return true; } catch (e) {
      return piso(arneitai(e) ? minima : 'Η αλλαγή δεν αποθηκεύτηκε στη βάση: ' + (e?.message || e), e);
    }
  }

  return {
    koini: true,
    fortothike: () => fortothike,
    themata: () => themata.map(katharo),
    diaxeiristis: () => diax,
    /** Ελαφριές εγγραφές φωτογραφιών ενός θέματος (νεότερη πρώτα). Τα δεδομένα διαβάζονται μία μία: fotografia(). */
    fotografies: guid => Object.entries(fotoMeta[guid] || {}).map(([g, f]) => ({ guid: g, ...f })).sort((a, b) => String(b.imerominia).localeCompare(String(a.imerominia))),
    /** Μετρητής χώρου όλων των φωτογραφιών του έργου (προειδοποίηση στο 70%). */
    xoros: () => xoros(Object.values(fotoMeta).map(fotografies => ({ fotografies }))),
    /** Νέα φωτογραφία (ήδη συμπιεσμένη, fotografia_themata.sympiesi) στο θέμα. Πρώτα τα βαριά δεδομένα, μετά η ελαφριά εγγραφή. */
    async prosthesiFotografias(guid, dedomena, tg = null) {
      if (!uid) return piso('Χωρίς σύνδεση δεν γράφεις φωτογραφία.');
      if (!vres(guid)) return piso('Το θέμα δεν υπάρχει πια.');
      if (this.xoros().gemato) return piso('Ο χώρος φωτογραφιών της βάσης γέμισε.');
      const e = eggrafiFotografias({ dedomena, uid, tg });
      if (!e) return piso('Η φωτογραφία είναι πολύ μεγάλη ή άκυρη (μόνο JPEG ως ~150 KB).');
      const f = neoGuid();
      fotoMeta = { ...fotoMeta, [guid]: { ...(fotoMeta[guid] || {}), [f]: e.elafri } }; steile();
      const vari = fb.ref(`fotografies/${ergo}/${guid}/${f}`);
      const ok = await grapse(async () => {
        await fb.set(vari, e.vari);
        try { await fb.set(fb.ref(`${riza}/${guid}/fotografies/${f}`), e.elafri); }
        catch (sf) { try { await fb.remove(vari); } catch { /* ok */ } throw sf; }   // όχι ορφανό βαρύ (δεν θα μετριόταν)
      }, 'Η βάση αρνήθηκε τη φωτογραφία.');
      if (!ok) { const { [f]: _, ...loipa } = fotoMeta[guid] || {}; fotoMeta = { ...fotoMeta, [guid]: loipa }; steile(); }
      return ok ? f : false;
    },
    /** Τα δεδομένα μίας φωτογραφίας (data URL) ή null. */
    fotografia: (guid, f) => new Promise(ok => {
      let akyro = () => {}, teliose = false;
      akyro = fb.onValue(fb.ref(`fotografies/${ergo}/${guid}/${f}`), s => { teliose = true; ok(s.val()?.dedomena ?? null); try { akyro(); } catch { /* ok */ } }, () => ok(null));
      if (teliose) try { akyro(); } catch { /* ok */ }
    }),
    async afairesiFotografias(guid, f) {
      return grapse(async () => { await fb.remove(fb.ref(`fotografies/${ergo}/${guid}/${f}`)); await fb.remove(fb.ref(`${riza}/${guid}/fotografies/${f}`)); }, 'Η βάση αρνήθηκε τη διαγραφή (μόνο ο συγγραφέας).');
    },
    /** Νέο θέμα (από τον συνδεδεμένο). */
    async prosthese(thema3d) {
      if (!uid) return piso('Χωρίς σύνδεση δεν γράφεις θέμα.');
      const e = eggrafiApoThema(thema3d, uid);
      if (!e) return piso('Το θέμα είναι πολύ μεγάλο για την κοινή βάση.');
      const t = themaApoEggrafi(thema3d.thema.guid, e);
      if (!t) return piso('Το θέμα δεν διαβάζεται.');
      if (t.thema.katastasi === KATASTASI_EGKRISIS && !diax) return piso('Μόνο ο διαχειριστής βάζει «Κλειστό».');
      themata = [...themata.filter(x => x.thema.guid !== t.thema.guid), { ...t, uid }]; steile();
      return grapse(() => fb.set(fb.ref(`${riza}/${t.thema.guid}`), e), 'Η βάση αρνήθηκε το νέο θέμα.');
    },
    /** Αλλαγή κατάστασης / υπεύθυνου από τη λίστα. «Κλειστό» (και έξοδος από αυτό) ΜΟΝΟ ο διαχειριστής. */
    async allaxe(guid, { katastasi, ypefthynos } = {}) {
      const t = vres(guid);
      if (!t) return piso('Το θέμα δεν υπάρχει πια.');
      const p = {};
      if (katastasi != null && katastasi !== t.thema.katastasi) {
        if (!KATASTASEIS.includes(katastasi)) return piso('Άγνωστη κατάσταση.');
        if ((katastasi === KATASTASI_EGKRISIS || t.thema.katastasi === KATASTASI_EGKRISIS) && !diax) return piso('Μόνο ο διαχειριστής κλείνει θέμα ή ξανανοίγει κλειστό.');
        p.katastasi = katastasi;
      }
      if (ypefthynos != null && ypefthynos !== t.thema.ypefthynos) {
        if (!EIDIKOTITES.includes(ypefthynos)) return piso('Άγνωστος υπεύθυνος.');
        p.ypefthynos = ypefthynos;
      }
      if (!Object.keys(p).length) return true;
      themata = themata.map(x => (x === t ? { ...x, thema: { ...x.thema, ...p } } : x)); steile();
      return grapse(() => fb.update(fb.ref(`${riza}/${guid}`), p), p.katastasi ? 'Η βάση αρνήθηκε την αλλαγή κατάστασης.' : 'Η βάση αρνήθηκε την αλλαγή.');
    },
    /** Νέο θέμα 3D από τη συζήτηση (syzitisiUI.allagi): γράφονται ΜΟΝΟ τα σχόλια που δεν υπάρχουν ακόμη. */
    async sxoliase(neo) {
      const t = vres(neo?.thema?.guid);
      if (!t || !uid) return piso('Χωρίς σύνδεση δεν γράφεις σχόλιο.');
      const ypirxan = new Set(t.sxolia.map(c => c.guid)), nea = (neo.sxolia || []).filter(c => !ypirxan.has(c.guid));
      if (!nea.length) return true;
      themata = themata.map(x => (x === t ? { ...x, sxolia: [...x.sxolia, ...nea] } : x)); steile();
      const p = Object.fromEntries(nea.map(c => [`sxolia/${c.guid}`, eggrafiSxoliou(c, uid)]));
      return grapse(() => fb.update(fb.ref(`${riza}/${t.thema.guid}`), p), 'Η βάση αρνήθηκε το σχόλιο.');
    },
    kleise() { try { akyrosi1(); akyrosi2(); } catch (e) { /* ήδη κλειστό */ } },
  };
}

/**
 * Εφεδρική αποθήκη ΜΟΝΟ αυτού του φυλλομετρητή (file:, χωρίς βάση): ίδιο API, ίδιο κλειδί με πριν (<SK>:themata).
 * @param apothiki { getItem, setItem } (η σελίδα δίνει την αποθήκη του φυλλομετρητή)
 */
export function themataTopika({ apothiki, kleidi, allagi = () => {}, sfalma = () => {} }) {
  let themata = (() => { try { return taxi((JSON.parse(apothiki.getItem(kleidi) || '[]') || []).map(egkyroThema3d).filter(Boolean)); } catch { return []; } })();
  const steile = () => allagi(themata.slice());
  const grapse = (neo) => {
    try { apothiki.setItem(kleidi, JSON.stringify(neo)); themata = taxi(neo); steile(); return true; }
    catch { sfalma('Δεν αποθηκεύτηκε: γέμισε η αποθήκη του φυλλομετρητή. Εξήγαγε τα θέματα σε .bcfzip.'); return false; }
  };
  return {
    koini: false,
    fortothike: () => true,
    themata: () => themata.slice(),
    diaxeiristis: () => true,   // ένας φυλλομετρητής, καμία ομάδα: τίποτα κοινό να εγκριθεί
    async prosthese(t3d) { const t = egkyroThema3d(t3d); return !!t && grapse([...themata.filter(x => x.thema.guid !== t.thema.guid), t]); },
    async allaxe(guid, p = {}) {
      const i = themata.findIndex(x => x.thema.guid === guid);
      const n = i < 0 ? null : egkyroThema3d({ ...themata[i], thema: { ...themata[i].thema, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v != null)) } });
      if (!n) return false;
      return grapse(themata.map((x, j) => (j === i ? n : x)));
    },
    async sxoliase(neo) {
      const n = egkyroThema3d(neo), i = n ? themata.findIndex(x => x.thema.guid === n.thema.guid) : -1;
      return i >= 0 && grapse(themata.map((x, j) => (j === i ? n : x)));
    },
    kleise() {},
  };
}

/** Η σελίδα διαλέγει: κοινή βάση όταν ο φορτωτής την έδωσε (http/https + σύνδεση), αλλιώς η τοπική. */
export function apothikiThematon({ vasi = null, ergo, apothiki = null, kleidi, allagi, sfalma }) {
  if (vasi && vasi.fb && vasi.xristis?.uid) return themataVasi({ fb: vasi.fb, ergo, xristis: vasi.xristis, allagi, sfalma });
  return themataTopika({ apothiki: apothiki || { getItem: () => null, setItem: () => { throw new Error('χωρίς αποθήκη'); } }, kleidi, allagi, sfalma });
}
