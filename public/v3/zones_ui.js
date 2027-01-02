// ΖΩΝΕΣ-ΛΕΙΤ-01: οι συγκρούσεις ζωνών λειτουργίας στο 3D του κτιρίου, με τον ίδιο κώδικα στις δύο σελίδες
// (ΕΛΕΓΧΟΙ.html, meleti.html). Το module δένεται μέσα από το kiniseis_ui.js, άρα δεν χρειάζεται αλλαγή στις σελίδες.
// Στοιχεία:
// - λίστα ευρημάτων μέσα σε <details>· κάθε εύρημα είναι <button>: κλικ, Enter ή Space επιλέγει τα δύο στοιχεία και
//   εστιάζει την κάμερα·
// - ίδιο ζεύγος ονομάτων στον ίδιο όροφο = μία γραμμή με πλήθος· κάθε πάτημα πάει στο επόμενο του ζεύγους·
// - όσα στοιχεία γύρω από φύλλο δεν κρίθηκαν μένουν στη λίστα με τον λόγο·
// - ένδειξη: το περίγραμμα της ζώνης (κάτω και πάνω), όσο η λίστα είναι ανοιχτή.
// Το χρώμα έρχεται από token του koino.css (σκοτεινό θέμα μέσω light-dark)· χρώμα και διαστάσεις είναι παράμετροι
// με προεπιλογές.
// Πρότυπο: WAI-ARIA disclosure (native <details>) και native buttons, ώστε να δουλεύει με πληκτρολόγιο (WCAG 2.1.1).
import { trigonaStoixeion } from './parathyro_apomonosis.js';
import { pigaineSe } from './pigaine_se.js';
import { simeiaKosmou } from './ylika.js';
import { zonesOrofou } from './zones_orofou.js';

/** Ένδειξη της ζώνης: token του χρώματος, εφεδρικό χρώμα, ανύψωση πάνω από το δάπεδο της ζώνης (μ.), αδιαφάνεια. */
export const PROEPILOGES_ENDEIXIS = Object.freeze({ token: '--bad', efedriko: '#c0003a', anypsosi: 0.01, adiafaneia: 0.9 });

/** Μία γραμμή της λίστας (κείμενο, ποτέ HTML). */
export const grammiZonis = e => `${e.orofos} · ${e.t}`;

/**
 * Η γραμμή μιας ομάδας: ένα εύρημα όπως είναι· περισσότερα με το πλήθος, χωρίς βάθος (διαφέρει από το ένα στο άλλο)· μετά το
 * πάτημα, το τρέχον (θέση 0…) με το δικό του βάθος.
 */
export function grammiOmadas(omada, thesi = -1) {
  const n = omada.length, t = grammiZonis(omada[Math.max(thesi, 0)]);
  if (n === 1) return t;
  return thesi < 0 ? `${t.replace(/ \(\d+ εκ\.\)$/, '')} · ${n} φορές` : `${t} · ${thesi + 1} από ${n}`;
}

/** Ομάδες ευρημάτων με ίδιο όροφο, κανόνα και ζεύγος ονομάτων, με τη σειρά που πρωτοεμφανίζονται. */
export function omadesZonon(lista) {
  const m = new Map();
  for (const e of lista) {
    const k = JSON.stringify([e.orofos, e.kanonas, e.onomata]);
    m.has(k) ? m.get(k).push(e) : m.set(k, [e]);
  }
  return [...m.values()];
}

/** Η σύνοψη πάνω από τη λίστα. akrita = πόσα στοιχεία δεν κρίθηκαν. */
export function synopsiZonon(l, akrita = 0) {
  const n = l.length;
  return `Ζώνες λειτουργίας: ${n} ${n === 1 ? 'σύγκρουση' : 'συγκρούσεις'}${akrita ? ` · ${akrita} χωρίς κρίση` : ''}`;
}

/** Τα τρίγωνα στοιχείων στον κόσμο από τα πλέγματα ενός ορόφου: Map δείκτης → [x, y, z × 3 ανά τρίγωνο]. */
export function trigonaOrofou(plegmata, ids) {
  const out = new Map();
  for (const o of plegmata || []) {
    const zita = ids.filter(i => !o.userData?.ids || o.userData.ids.includes(i));
    if (!zita.length) continue;
    const { thesi, fid, deiktes } = simeiaKosmou(o);
    for (const id of zita) {
      const t = out.get(id) ?? [];
      for (const i of trigonaStoixeion(fid, deiktes, [id])) t.push(thesi[i * 3], thesi[i * 3 + 1], thesi[i * 3 + 2]);
      if (t.length) out.set(id, t);
    }
  }
  return out;
}

/** Το αποτέλεσμα ενός ορόφου, μία φορά όσο μένει φορτωμένος. */
function apotelesma(rec, mnimi, epiloges) {
  let r = mnimi.get(rec);
  if (!r) { r = zonesOrofou(rec.feats, { trigona: ids => trigonaOrofou(rec.meshes, ids), ...epiloges }); mnimi.set(rec, r); }
  return r;
}

/**
 * Τα ευρήματα όλων των φορτωμένων ορόφων. Η είσοδος είναι [{id, feats}] (οι εγγραφές του v3.eswteriko.FL).
 * Η μνήμη (WeakMap ανά εγγραφή) κρατά το αποτέλεσμα όσο ο όροφος μένει φορτωμένος.
 * @returns {{orofos, a, b, kanonas, onomata, t, zoni}[]}  a = κινητό, b = εμπόδιο (θέσεις στο feats του ορόφου)
 */
export function evrimataOrofon(eggrafes, { mnimi = new WeakMap(), epiloges = {} } = {}) {
  const out = [];
  for (const rec of eggrafes || []) {
    if (!rec?.feats?.length) continue;
    const r = apotelesma(rec, mnimi, epiloges);
    for (const e of r.evrimata) {
      out.push({ orofos: rec.id, a: e.a, b: e.b, kanonas: e.kanonas, onomata: [e.a, e.b].map(i => rec.feats[i]?.n ?? i), t: e.t,
        zoni: r.zones.find(z => z.id === e.a) ?? null });
    }
  }
  return out;
}

/** Τα στοιχεία γύρω από κλειστό φύλλο που δεν κρίθηκαν, με τον λόγο: {orofos, a, b, t}[], a = φύλλο, b = στοιχείο. */
export function akritaOrofon(eggrafes, { mnimi = new WeakMap(), epiloges = {} } = {}) {
  return [...(eggrafes || [])].filter(rec => rec?.feats?.length).flatMap(rec => apotelesma(rec, mnimi, epiloges).paraleifthikan
    .filter(p => p.zoni != null).map(p => ({ orofos: rec.id, a: p.zoni, b: p.index, t: `${p.onoma}: ${p.logos}` })));
}

/** Τα άκρα των τμημάτων της ένδειξης ([x, y, z] ανά δύο): κλειστό περίγραμμα στο κάτω (y0 + anypsosi) και στο πάνω ύψος. */
export function grammesEndeixis(zoni, { anypsosi = PROEPILOGES_ENDEIXIS.anypsosi } = {}) {
  const p = zoni?.polygono || [];
  if (p.length < 2 || !Array.isArray(zoni.y)) return [];
  const out = [];
  for (const y of [zoni.y[0] + anypsosi, zoni.y[1]]) {
    p.forEach(([x, z], i) => { const [x2, z2] = p[(i + 1) % p.length]; out.push([x, y, z], [x2, y, z2]); });
  }
  return out;
}

/** Το χρώμα του token, ή το εφεδρικό όταν δεν ορίζεται (π.χ. χωρίς CSS). */
export function xromaToken(egg, { token = PROEPILOGES_ENDEIXIS.token, efedriko = PROEPILOGES_ENDEIXIS.efedriko } = {}) {
  const rz = egg?.documentElement, para = egg?.defaultView;
  const v = rz && para?.getComputedStyle ? para.getComputedStyle(rz).getPropertyValue(token).trim() : '';
  return v || efedriko;
}

/**
 * Δένει τη λίστα στο #zonesLeit μέσα στη `riza`. Αν λείπει, φτιάχνει ένα <details> αμέσως μετά το #kinEpipla.
 * Επιστρέφει την ενημέρωση, που καλείται όταν αλλάζουν οι φορτωμένοι όροφοι. Χωρίς θέση στη σελίδα επιστρέφει κενή
 * συνάρτηση.
 */
export function syndeseZones(THREE, v3, riza, { endeixi = {}, epiloges = {} } = {}) {
  const egg = riza?.ownerDocument || riza;
  let d = riza?.querySelector?.('#zonesLeit');
  if (!d) {
    const kin = riza?.querySelector?.('#kinEpipla');
    if (typeof kin?.after !== 'function' || typeof egg?.createElement !== 'function') return () => {};
    d = egg.createElement('details');
    d.id = 'zonesLeit'; d.className = 'fl pk'; d.hidden = true;
    const s = egg.createElement('summary'); s.className = 'k-synopsi';
    d.append(s, egg.createElement('ul'));
    kin.after(d);
  }
  const summary = d.querySelector('summary'), ul = d.querySelector('ul');
  const E = { ...PROEPILOGES_ENDEIXIS, ...endeixi };
  const mnimi = new WeakMap();
  let lista = [], vgale = null;

  const krypseEndeixi = () => { vgale?.(); vgale = null; };
  const deixeEndeixi = () => {
    krypseEndeixi();
    if (!d.open || !THREE?.BufferGeometry || !v3?.stroseis?.vale) return;
    const simeia = lista.flatMap(e => grammesEndeixis(e.zoni, E));
    if (!simeia.length) return;
    const g = new THREE.BufferGeometry().setFromPoints(simeia.map(s => new THREE.Vector3(...s)));
    const m = new THREE.LineBasicMaterial({ color: xromaToken(egg, E), transparent: E.adiafaneia < 1, opacity: E.adiafaneia, depthTest: false });
    const o = new THREE.LineSegments(g, m);
    o.renderOrder = 999; o.name = 'zones-leitourgias';
    const fyge = v3.stroseis.vale(o);
    vgale = () => { fyge?.(); g.dispose(); m.dispose(); };
  };
  d.addEventListener?.('toggle', deixeEndeixi);

  const pigaine = async e => {
    await pigaineSe(v3, [{ orofos: e.orofos, id: e.a }, { orofos: e.orofos, id: e.b }], 'zones');
  };

  return () => {
    const eggrafes = [...(v3?.eswteriko?.FL?.values?.() ?? [])];
    lista = evrimataOrofon(eggrafes, { mnimi, epiloges });
    const akrita = akritaOrofon(eggrafes, { mnimi, epiloges });
    d.hidden = !lista.length && !akrita.length;
    summary.textContent = synopsiZonon(lista, akrita.length);
    ul.replaceChildren(...[...omadesZonon(lista), ...akrita.map(e => [e])].map(omada => {
      const li = egg.createElement('li'), b = egg.createElement('button');
      let thesi = -1;
      b.type = 'button';
      b.textContent = grammiOmadas(omada);
      b.onclick = () => {
        thesi = (thesi + 1) % omada.length;
        b.textContent = grammiOmadas(omada, thesi);
        return pigaine(omada[thesi]);
      };
      li.append(b);
      return li;
    }));
    deixeEndeixi();
  };
}
