// ΜΕΛ-ΕΠΙΛ-02: τι είναι κάθε στοιχείο των στρώσεων της μελέτης (έπιπλο, φύλλο, συρτάρι, σημείο Η/Μ, χώρος), στα ΙΔΙΑ πεδία
// με τα στοιχεία του IFC (features του GLB: n, ly, typos, goneas), ώστε επιλογή, υπόδειξη, «Όμοια» και σύνολα να μην
// ξεχωρίζουν πηγή. Όταν τα έπιπλα έρθουν ως IfcFurniture, τα πεδία θα τα γράφει το GLB και αυτό το αρχείο φεύγει.
// Πηγή: τα δεδομένα της μελέτης (epipla, metopes, rooms). Η αντιστοίχιση γίνεται με τη θέση, όχι με τη σειρά: το πλέγμα
// χτίζεται από τα ίδια νούμερα (εκ. σελίδας). Κανένα GlobalId δεν επινοείται: τα στοιχεία αυτά δεν έχουν `gid`.
// Καθαρή λογική: χωρίς three.js και χωρίς DOM.

/** Ανοχή ταύτισης θέσης (εκ.): τα φύλλα χτίζονται με αρμό και πάχος ως 2 εκ. γύρω από τη γραμμή τους. */
export const PROEPILOGES_TAYTISIS = Object.freeze({ epiploEk: 1.5, metopiEk: 3 });

/** Ονόματα των στρώσεων της σελίδας (userData.l) για την υπόδειξη· άγνωστη στρώση: χωρίς όνομα, ποτέ ο ωμός κωδικός. */
export const ONOMATA_STROSEON = Object.freeze({
  epipla_e: 'Έπιπλα', exopl_k: 'Κουζίνα', exopl_y: 'Υγιεινή', exopl_s: 'Συσκευές', fylla_ntoul: 'Ντουλάπια', fylla_ntoulapes: 'Ντουλάπες',
  fylla_sysk: 'Πόρτες συσκευών', syrtaria: 'Συρτάρια', stiles: 'Στήλες, φρεάτια', klima: 'Κλιματισμός', syllektes: 'Συλλέκτες',
  zwnes: 'Ζώνες χρήσης', diadromh: 'Διαδρομή', zwni_synt: 'Ζώνη συντήρησης',
});

const oria = p => { const x = p.map(q => q[0]), y = p.map(q => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
const polygono = p => Array.isArray(p) && p.length > 2 && p.every(q => Number.isFinite(q?.[0]) && Number.isFinite(q?.[1]));
const apoklisi = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const syn = (...x) => x.map(t => String(t ?? '').trim()).filter(Boolean).join(' — ');

/** «60 × 55 × 90 εκ.» (πλάτος × βάθος × ύψος): τετράπλευρο = οι δύο πλευρές του (και λοξό), αλλιώς το ορθογώνιο γύρω του. */
export function keimenoDiastaseon(kouti, p = null) {
  const m = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [w, d] = p?.length === 4 ? [m(p[0], p[1]), m(p[1], p[2])] : [kouti[2] - kouti[0], kouti[3] - kouti[1]];
  return `${[w, d, kouti[5] - kouti[4]].map(Math.round).join(' × ')} εκ.`;
}

/** Το ορθογώνιο της κλειστής μετώπης στην κάτοψη: από τον μεντεσέ ως το κλείσιμο, ή a0…a1 πάνω στη γραμμή fc. */
function oriaMetopis(m) {
  if (Array.isArray(m.h) && Array.isArray(m.c)) return oria([m.h, m.c]);
  return m.ax === 'x' ? [m.fc, m.a0, m.fc, m.a1] : [m.a0, m.fc, m.a1, m.fc];
}

/** Ταυτίζεται η μετώπη με το κουτί; Κατά μήκος και καθ' ύψος ίδια άκρα· κάθετα αρκεί να την περιέχει (το συρτάρι έχει βάθος). */
function taytizetai(m, k, an) {
  const o = oriaMetopis(m), x = o[2] - o[0] < o[3] - o[1];   // x = στενή κατά x
  const [a0, a1, b0, b1] = x ? [1, 3, 0, 2] : [0, 2, 1, 3];
  return Math.abs(k[a0] - o[a0]) <= an && Math.abs(k[a1] - o[a1]) <= an && k[b0] - an <= o[b0] && k[b1] + an >= o[b1]
    && Math.abs(k[4] - m.y0) <= an && Math.abs(k[5] - m.y1) <= an;
}

/**
 * Περιγραφέας των στοιχείων μιας μελέτης D → συνάρτηση ({kouti, l, titlos}) → πεδία του στοιχείου.
 * kouti = [x0, y0, x1, y1, υψ0, υψ1] σε εκ. της μελέτης· l = στρώση της σελίδας· titlos = ο τίτλος της σελίδας, αν τον έδωσε.
 * Έπιπλο = κεφαλή συνόλου (`kleidi`)· φύλλα και συρτάρια με τον ίδιο κωδικό = μέρη του (`goneas`), όπως τα IfcRelAggregates.
 */
export function perigrafeasMeletis(D, parametroi = {}) {
  const P = { ...PROEPILOGES_TAYTISIS, ...parametroi };
  const epipla = (D?.epipla ?? []).map((f, i) => ({ f, i })).filter(({ f }) => polygono(f?.p)).map(x => ({ ...x, o: [...oria(x.f.p), Number(x.f.y0) || 0, Number(x.f.y1) || 0] }));
  const metopes = (D?.metopes ?? []).filter(m => Number.isFinite(m?.y0) && Number.isFinite(m?.y1));
  const xoroi = (D?.rooms ?? []).filter(r => polygono(r?.p)).map(r => ({ r, o: oria(r.p) }));
  const kleidi = i => `meleti:${i}`;
  const kentro = o => [(o[0] + o[2]) / 2, (o[1] + o[3]) / 2];
  /** Το έπιπλο της μετώπης: ίδιος κωδικός, το πιο κοντινό (ο κωδικός μπορεί να επαναλαμβάνεται). */
  const epiploTis = (m, k) => {
    const c = kentro(k), d = o => Math.hypot(kentro(o)[0] - c[0], kentro(o)[1] - c[1]);
    return epipla.filter(e => e.f.kwd && e.f.kwd === m.kwd).sort((a, b) => d(a.o) - d(b.o))[0] ?? null;
  };
  return ({ kouti: k, l = '', titlos = null }) => {
    const ly = ONOMATA_STROSEON[String(l).split(' ')[0]] ?? '', koina = { ly, diastaseis: keimenoDiastaseon(k) };
    const m = metopes.find(x => (!x.l || x.l === l) && taytizetai(x, k, P.metopiEk));
    if (m) {
      const e = epiploTis(m, k);
      return { ...koina, n: titlos || syn(m.kwd, m.per), typos: syn(m.n, m.per) || null, goneas: e ? kleidi(e.i) : null };
    }
    const e = epipla.find(x => apoklisi(x.o.slice(0, 4), k.slice(0, 4)) <= P.epiploEk && Math.abs(x.o[4] - k[4]) <= P.epiploEk && Math.abs(x.o[5] - k[5]) <= P.epiploEk);
    if (e) return { ...koina, n: titlos || syn(e.f.kwd, e.f.perigrafh) || e.f.n, typos: e.f.perigrafh || e.f.n || null, kleidi: kleidi(e.i), diastaseis: keimenoDiastaseon(k, e.f.p) };
    const x = xoroi.find(q => l === '' && apoklisi(q.o, k.slice(0, 4)) <= P.epiploEk);
    if (x) return { ly: 'Χώροι', n: titlos || x.r.name, typos: null };
    return { ...koina, n: titlos || ly || 'Στοιχείο της μελέτης', typos: titlos || ly || null };
  };
}
