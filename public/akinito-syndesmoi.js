// Σελίδα «Ποσοστά»: ο κωδικός κάθε ιδιοκτησίας, σε κάθε πίνακα, ανοίγει μικρό μενού με συνδέσμους προς το 3D.
//   «3D διαμερίσματος»   η σελίδα μελέτης του στην καρτέλα 3D (meleti-fortotis.js). Αποθήκη και θέση στάθμευσης δεν έχουν δικό τους.
//   «Μέσα στο κτίριο»    το συνολικό 3D με όλα τα άλλα αχνά (v3/syndesmos_akinitou.js).
// Ό,τι δεν υπάρχει φαίνεται ανενεργό με τον λόγο του. Το μαθαίνουμε στο πρώτο άνοιγμα, μία φορά, από τα δεδομένα: ποιες μελέτες
// έχει το έργο, και ποιοι χώροι (IfcSpace) υπάρχουν στο μοντέλο. Καμία λίστα εδώ. Μόνο μέθοδοι DOM, ποτέ innerHTML.
// Πρότυπο: WAI-ARIA APG «Menu Button» με συνδέσμους, άρα Ctrl+κλικ και «άνοιγμα σε νέα καρτέλα» δουλεύουν όπως παντού.
import { epomenos } from './menou.js';
import { pigesMontelou } from './montela_piges.js';
import { featuresGlb, seBytes, sha256hex } from './v3/bytes_glb.js';
import { PARAM_KARTELA } from './v3/epipeda_meletis.js';
import { einaiXorosTouAkinitou } from './v3/mesa_akinito.js';
import { ftiaxeSyndesmoAkinitou } from './v3/syndesmos_akinitou.js';
import { KLEIDI_XORON } from './v3/xoroi3d.js';

export const KEIMENA = Object.freeze({
  diko: '3D διαμερίσματος',
  ktirio: 'Μέσα στο κτίριο',
  elegxos: 'Ελέγχεται αν υπάρχει…',
  xorisMeleti: 'Δεν έχει ανέβει ακόμη η μελέτη του.',
  xorisXoro: 'Δεν υπάρχει ακόμη στο 3D του κτιρίου.',
  xorisMontelo: 'Το έργο δεν έχει ακόμη 3D.',
});
const PERITHORIO = 8;   // px ανάμεσα στο μενού και στην άκρη της οθόνης

/** Όλες οι ιδιοκτησίες των δύο αποτελεσμάτων: κωδικός → 'katoikia' | 'apothiki' | 'thesi'. */
export function idioktisies(xiliosta, epifaneies) {
  const m = new Map(), vale = (eidos, l) => { for (const k of l) if (typeof k === 'string' && k.trim() && !m.has(k)) m.set(k, eidos); };
  vale('katoikia', [...(xiliosta?.katoikies ?? []), ...(epifaneies?.grammes ?? [])].map(x => x.kodikos));
  const e = (epifaneies?.grammes ?? []).map(g => g.enimerosi).filter(Boolean);
  vale('apothiki', [...(xiliosta?.apothikes ?? []), ...e.flatMap(x => x.apothikes ?? [])].map(x => x.kodikos));
  vale('thesi', [...(xiliosta?.theseis ?? []).map(x => x.kodikos), ...e.flatMap(x => x.theseis ?? [])]);
  return m;
}

/** Κείμενο κελιού → κομμάτια [κείμενο, κωδικός | null]. Ολόκληροι κωδικοί, και ο μακρύτερος πρώτα: η αποθήκη αρχίζει συχνά με τον κωδικό της κατοικίας της. */
export function komatiaKodikon(kodikoi) {
  const l = [...kodikoi].sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!l.length) return k => [[k, null]];
  const re = new RegExp(`(?<![\\p{L}\\p{N}._-])(?:${l.join('|')})(?![\\p{L}\\p{N}_-]|\\.[\\p{L}\\p{N}])`, 'gu');
  return keimeno => {
    const ap = [];
    let i = 0;
    for (const m of keimeno.matchAll(re)) {
      if (m.index > i) ap.push([keimeno.slice(i, m.index), null]);
      ap.push([m[0], m[0]]); i = m.index + m[0].length;
    }
    if (i < keimeno.length) ap.push([keimeno.slice(i), null]);
    return ap;
  };
}

/** Κάθε κωδικός μέσα στους πίνακες της riza γίνεται κουμπί μενού. Καλείται μετά από κάθε ζωγράφισμα. → πόσα κουμπιά μπήκαν */
export function valeKoumpia(riza, komatia) {
  const doc = riza.ownerDocument;
  let n = 0;
  for (const s of riza.querySelectorAll('tbody :is(th, td)[data-etiketa] > span:last-child')) {
    const l = komatia(s.textContent);
    if (!l.some(([, k]) => k)) continue;
    s.replaceChildren(...l.map(([keimeno, kodikos]) => {
      if (!kodikos) return keimeno;
      const b = doc.createElement('button');
      b.type = 'button'; b.className = 'xi-akinito'; b.dataset.akinito = kodikos; b.textContent = keimeno;
      b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false');
      n++;
      return b;
    }));
  }
  return n;
}

/**
 * Οι επιλογές ενός κωδικού: [{ keimeno, href, logos }]. logos = γιατί είναι ανενεργή. d = null όσο ελέγχεται, αλλιώς
 * { meletes: Set | null, xoroi: features | null, montelo }· null σημαίνει «δεν διαβάστηκε»: ο σύνδεσμος μένει ενεργός και απαντά η ίδια η σελίδα που ανοίγει.
 */
export function epilogesAkinitou(ergo, kodikos, eidos, d) {
  const l = [];
  if (eidos === 'katoikia') {
    const logos = !d ? KEIMENA.elegxos : d.meletes && !d.meletes.has(kodikos) ? KEIMENA.xorisMeleti : null;
    l.push({ keimeno: KEIMENA.diko, logos, href: `/meleti.html?${new URLSearchParams({ ergo, akinito: kodikos, [PARAM_KARTELA]: 'v3' })}` });
  }
  const logos = !d ? KEIMENA.elegxos : !d.montelo ? KEIMENA.xorisMontelo : d.xoroi && !d.xoroi.some(einaiXorosTouAkinitou(kodikos)) ? KEIMENA.xorisXoro : null;
  l.push({ keimeno: KEIMENA.ktirio, logos, href: ftiaxeSyndesmoAkinitou(ergo, kodikos) });
  return l;
}

/** Τι υπάρχει για το έργο: οι μελέτες από το ergo του /erga, οι χώροι από το GLB των χώρων. Κάθε μία χωριστά: αποτυχία της μίας δεν κρύβει την άλλη. */
export async function diavaseDiathesima({ db, ref, get, ergo }) {
  const [e, x] = await Promise.allSettled([
    get(ref(db, `erga/${ergo}/ergo`)).then(s => (s.exists() ? JSON.parse(s.val()) : null)),
    get(ref(db, `montela/${ergo}/${KLEIDI_XORON}`)).then(async s => {
      if (!s.exists()) return { montelo: (await pigesMontelou({ db, ref, get, ergo }).ktiria()).ktiria !== null, xoroi: [] };
      const { u, sha } = await seBytes(JSON.parse(s.val()));
      if (await sha256hex(u) !== sha) throw new Error('οι χώροι δεν ήρθαν ακέραιοι (sha256)');
      return { montelo: true, xoroi: featuresGlb(u) };
    }),
  ]);
  for (const r of [e, x]) if (r.status === 'rejected') console.warn('σύνδεσμοι προς το 3D:', r.reason);
  return {
    meletes: e.status === 'fulfilled' ? new Set((e.value?.meletes ?? []).map(m => m.kwd)) : null,
    ...(x.status === 'fulfilled' ? x.value : { montelo: true, xoroi: null }),
  };
}

/** Το ένα μενού της σελίδας, για όλα τα κουμπιά `.xi-akinito` μέσα στη riza. diathesima(): Promise του diavaseDiathesima, μία φορά. */
export function menouAkinitou(riza, { ergo, eidi, diathesima }) {
  const doc = riza.ownerDocument, win = doc.defaultView, lista = doc.createElement('div');
  lista.className = 'k-menou-lista xi-menou';
  lista.id = 'xi-menou';
  lista.setAttribute('role', 'menu');
  lista.hidden = true;
  doc.body.append(lista);
  let koumpi = null, d = null, yposxesi = null;
  const stoixeia = () => [...lista.children];

  function grapse() {
    const kodikos = koumpi.dataset.akinito, thesi = stoixeia().indexOf(doc.activeElement);
    lista.setAttribute('aria-label', `${kodikos}: άνοιγμα στο 3D`);
    lista.replaceChildren(...epilogesAkinitou(ergo, kodikos, eidi.get(kodikos), d).map(({ keimeno, href, logos }) => {
      const a = doc.createElement('a'), t = doc.createElement('span');
      a.setAttribute('role', 'menuitem'); a.tabIndex = -1;
      t.textContent = keimeno; a.append(t);
      if (logos) { const s = doc.createElement('small'); s.textContent = logos; a.append(s); a.setAttribute('aria-disabled', 'true'); } else a.href = href;
      return a;
    }));
    if (thesi >= 0) stoixeia()[thesi]?.focus();
    topothetise();
  }
  /** Κάτω από τον κωδικό, ή από πάνω όταν δεν χωρά, πάντα μέσα στην οθόνη. */
  function topothetise() {
    const k = koumpi.getBoundingClientRect(), r = lista.getBoundingClientRect(), platos = doc.documentElement.clientWidth, ypsos = win.innerHeight;
    const kato = k.bottom + 4 + r.height <= ypsos - PERITHORIO;
    lista.style.left = `${Math.max(PERITHORIO, Math.min(k.left, platos - r.width - PERITHORIO))}px`;
    lista.style.top = `${Math.max(PERITHORIO, kato ? k.bottom + 4 : k.top - 4 - r.height)}px`;
  }
  function klise(epistrofi = false) {
    if (!koumpi) return;
    const b = koumpi;
    koumpi = null; lista.hidden = true;
    b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-controls');
    if (epistrofi) b.focus();
  }
  function anoixe(b) {
    klise();
    koumpi = b; lista.hidden = false;
    b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-controls', lista.id);
    grapse();
    stoixeia()[0].focus({ preventScroll: true });   // και με ποντίκι ή αφή: Esc και βελάκια δουλεύουν αμέσως
    yposxesi ??= diathesima().then(x => { d = x; if (koumpi) grapse(); });
  }

  riza.addEventListener('click', e => { const b = e.target.closest('.xi-akinito'); if (b) { if (b === koumpi) klise(true); else anoixe(b); } });
  riza.addEventListener('keydown', e => { const b = e.target.closest('.xi-akinito'); if (b && e.key === 'ArrowDown') { e.preventDefault(); anoixe(b); } });
  lista.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); klise(true); return; }
    if (e.key === 'Tab') { klise(true); return; }   // από τον κωδικό το Tab συνεχίζει στη σειρά της σελίδας
    const l = stoixeia();
    if (e.key === ' ') { e.preventDefault(); doc.activeElement.click(); return; }
    const j = epomenos(e.key, l.indexOf(doc.activeElement), l.map(() => true));   // και τα ανενεργά παίρνουν εστίαση: ο λόγος τους διαβάζεται
    if (j !== null) { e.preventDefault(); l[j].focus(); }
  });
  lista.addEventListener('click', e => { if (e.target.closest('a[href]')) klise(true); });
  doc.addEventListener('pointerdown', e => { if (koumpi && !lista.contains(e.target) && !koumpi.contains(e.target)) klise(); });
  win.addEventListener('resize', () => klise());
  win.addEventListener('scroll', () => { if (koumpi) { if (koumpi.isConnected) topothetise(); else klise(); } }, { capture: true, passive: true });
  return { klise };
}
