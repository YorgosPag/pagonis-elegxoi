// Η υποχρεωτική ταινία «Πρόχειρο» πάνω στο 3D (ADR-0044). Λέει τι άλλαξε, με υπόμνημα των χρωμάτων (και με πλήθος, όχι μόνο με χρώμα,
// WCAG 1.4.1), και ότι οι αριθμοί της σελίδας είναι της προηγούμενης έκδοσης. Δεν κλείνει και δεν γράφει ποτέ «περνά».
import { XROMATA_ALLAGON } from './xromata_allagon.js';
import { ADIAFANEIA_EFYGE, XROMATA_SIMEIOU } from './xromata_simeiou.js';

export const PROEIDOPOIISI = 'Τετραγωνικά, ποσοστά, έλεγχοι και κατόψεις είναι της προηγούμενης έκδοσης.';
export const PALIO_PROXEIRO = 'Το πρόχειρο δεν φορτώθηκε. Φαίνεται η εγκεκριμένη έκδοση. Κάνε ανανέωση της σελίδας.';
const YPOMNIMA = Object.freeze([['nea', 'νέα'], ['efygan', 'έφυγαν'], ['allaxan', 'άλλαξαν']]);

const ora = t => { const d = new Date(t ?? NaN); return Number.isNaN(+d) ? '' : `, ${d.toLocaleString('el-GR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}`; };

/** Στη γραμμή εργαλείων του 3D, ώστε να μη σκεπάζει το κτίριο· σε σελίδα χωρίς αυτή, πάνω στον καμβά. api: {prin, xromata, katastasi} του proxeiro_3d.js → { grapse(), stoixeio, katastrofi() } */
export function proxeiroTainia(goneas, api, signal = null) {
  const egg = goneas.ownerDocument;
  const el = (tag, klasi, keimeno = '') => { const e = egg.createElement(tag); if (klasi) e.className = klasi; e.textContent = keimeno; return e; };
  const riza = el('section', 'v3-proxeiro');
  riza.setAttribute('aria-label', 'Πρόχειρο 3D');
  const grammiErgaleion = goneas.closest?.('.v3p')?.querySelector('.v3bar') ?? null;
  Object.assign(riza.style, {
    ...(grammiErgaleion ? { flex: '1 0 100%', order: '-1' } : { position: 'absolute', left: '10px', bottom: '48px', zIndex: '4', maxWidth: 'calc(100% - 20px)' }),
    boxSizing: 'border-box', padding: 'var(--sp-1) var(--sp-3)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-1) var(--sp-3)',
    background: 'var(--card)', color: 'var(--ink)', border: '2px solid var(--orange)', borderRadius: 'var(--r-md)', font: 'var(--fw-regular) var(--fs-xs)/1.35 var(--font)',
  });
  const titlos = el('strong', ''), ypomnima = el('div', ''), simeiosi = el('div', '', PROEIDOPOIISI), grammi = el('div', '');
  for (const x of [ypomnima, grammi]) Object.assign(x.style, { display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-1) var(--sp-3)', alignItems: 'center' });
  titlos.setAttribute('role', 'status');

  const { synopsi, ora: t, simeia } = api.katastasi(), mazi = [];   // mazi: ό,τι εξηγεί χρώματα, φαίνεται μόνο με αναμμένα τα χρώματα
  const deixe = (xroma, keimeno, { perigramma = 'var(--line)', adiafaneia = 1, monoXroma = false } = {}) => {
    const x = el('span', ''), deigma = el('span', '');
    deigma.setAttribute('aria-hidden', 'true');
    Object.assign(deigma.style, { display: 'inline-block', width: '10px', height: '10px', marginRight: 'var(--sp-1)', border: `1px solid ${perigramma}`, background: xroma, opacity: String(adiafaneia) });
    x.append(deigma, keimeno);
    ypomnima.append(x);
    mazi.push([monoXroma ? x : deigma, monoXroma ? '' : 'inline-block']);
  };
  YPOMNIMA.forEach(([kleidi, onoma], i) => deixe(simeia && kleidi === 'allaxan' ? XROMATA_SIMEIOU.stoixeio : XROMATA_ALLAGON[i], `${synopsi?.[kleidi] ?? 0} ${onoma}`));
  if (simeia) {   // οι δύο τόνοι του κίτρινου, με απλά λόγια
    deixe(XROMATA_SIMEIOU.neo, 'εδώ άλλαξε', { perigramma: 'var(--ink)', monoXroma: true });
    deixe(XROMATA_SIMEIOU.efyge, 'κομμάτι που αφαιρέθηκε', { perigramma: 'var(--ink)', adiafaneia: ADIAFANEIA_EFYGE, monoXroma: true });
  }

  const koumpi = (goneasKoumpiou, klasi, keimeno, f) => { const b = el('button', klasi, keimeno); b.type = 'button'; b.addEventListener('click', f, signal ? { signal } : undefined); goneasKoumpiou.append(b); return b; };
  const seg = el('div', 'k-seg');
  seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Σύγκριση');
  const prin = koumpi(seg, 'k-seg-epilogi', 'Πριν', () => api.prin(true)), meta = koumpi(seg, 'k-seg-epilogi', 'Μετά', () => api.prin(false));
  grammi.append(seg);
  const xromata = koumpi(grammi, 'k-chip', 'Χρώματα αλλαγών', () => api.xromata(!api.xromata())), xromataTora = el('span', '');
  xromataTora.setAttribute('aria-hidden', 'true');   // το ίδιο το λέει το aria-pressed
  xromata.append(xromataTora);
  riza.append(titlos, ypomnima, grammi, simeiosi);
  if (grammiErgaleion) grammiErgaleion.prepend(riza); else goneas.append(riza);

  function grapse() {
    const k = api.katastasi();
    titlos.textContent = k.apetyxe ? PALIO_PROXEIRO : k.prin ? 'Εγκεκριμένη έκδοση, πριν από το πρόχειρο' : `Πρόχειρο${ora(t)}`;
    for (const x of [ypomnima, grammi, simeiosi]) x.style.display = k.apetyxe ? 'none' : x === simeiosi ? '' : 'flex';
    prin.setAttribute('aria-pressed', String(k.prin)); meta.setAttribute('aria-pressed', String(!k.prin)); xromata.setAttribute('aria-pressed', String(k.xromata));
    xromataTora.textContent = k.xromata ? '· ανοιχτά' : '· σβηστά';
    for (const [x, display] of mazi) x.style.display = k.xromata ? display : 'none';
  }
  grapse();
  return { grapse, stoixeio: riza, katastrofi() { riza.remove(); } };
}
