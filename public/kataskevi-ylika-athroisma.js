// Υλικά πολλών ορόφων μαζί (ADR-0038): οι γραμμές του ίδιου υλικού γίνονται μία. Χωρίς DOM.
// Σύνολο υπάρχει μόνο όταν το έχουν όλοι οι όροφοι της γραμμής· αλλιώς η γραμμή «λείπει» και κρατά χωριστά όσα μετρήθηκαν (`merika`).
const einai = n => typeof n === 'number' && Number.isFinite(n);
const metrimeni = g => einai(g.kathari) && g.katastasi !== 'leipei';
const monadikes = l => [...new Set(l)];
// Το όνομα και η μονάδα δεν μπαίνουν στο κλειδί: γραμμή που λείπει μπορεί να μην έχει μονάδα, και θα χανόταν από το σύνολό της.
const kleidi = g => [g.synergeio, g.ergasia, g.yliko, g.ktirio, g.ekdoxi].filter(Boolean).join('/');
const athroisma = (l, timi) => Math.round(l.reduce((a, x) => a + timi(x), 0) * 1e6) / 1e6;

/** Οι λόγοι των ορόφων σε ένα κείμενο: ο ίδιος λόγος μία φορά, με τους ορόφους του όταν δεν τον έχουν όλοι. */
function logoi(ana) {
  const m = new Map();
  for (const { onoma, g } of ana) {
    if (g.katastasi === 'metrimeni') continue;
    const t = [g.logos || 'Δεν γράφει τον λόγο.', g.to_dinei ? `Το δίνει: ${g.to_dinei}.` : ''].filter(Boolean).join(' ');
    m.set(t, [...(m.get(t) ?? []), onoma]);
  }
  return [...m].map(([t, o]) => (o.length === ana.length ? t : `${o.join(', ')}: ${t}`)).join(' ');
}

/**
 * Οι παραγγελίες των ορόφων, μία ανά μονάδα, συσκευασία και φύρα (ξύλα 5 m και 6 m δεν προστίθενται). Κάθε όροφος είναι ήδη στρογγυλεμένος, άρα
 * το άθροισμα είναι ίσο ή λίγο μεγαλύτερο από μία παραγγελία για όλους. leipoun: όροφοι χωρίς νούμερο παραγγελίας, όταν άλλοι έχουν.
 */
function paraggelies(ana) {
  if (!ana.some(({ g }) => g.paraggelia)) return { paraggelies: [], paraggeliaLeipei: [] };
  const m = new Map(), leipei = [];
  for (const { onoma, g: { paraggelia: p } } of ana) {
    if (!einai(p?.posotita)) { leipei.push(onoma); continue; }
    const k = JSON.stringify([p.monada, p.syskevasia || '', p.fyra_pct ?? 0]);
    m.set(k, [...(m.get(k) ?? []), p]);
  }
  return { paraggelies: [...m.values()].map(l => ({ ...l[0], posotita: athroisma(l, p => p.posotita) })), paraggeliaLeipei: leipei };
}

function enose(id, ana) {
  const proti = ana[0].g, me = ana.filter(x => metrimeni(x.g)), leipoun = ana.filter(x => !metrimeni(x.g)).map(x => x.onoma);
  const monades = monadikes(me.map(x => x.g.monada)), idia = monades.length < 2, poso = me.length && idia ? athroisma(me, x => x.g.kathari) : null;
  const pliris = poso !== null && !leipoun.length, stoixeia = ana.filter(x => x.g.stoixeia?.length), paradoxes = monadikes(ana.flatMap(x => [...(x.g.paradoxes ?? []), ...(x.g.paraggelia?.paradoxes ?? [])]));
  return {
    ...proti, id, ana, orofos: (stoixeia[0] ?? ana[0]).g.orofos, monada: monades[0] ?? proti.monada, kathari: pliris ? poso : null,
    katastasi: !pliris ? 'leipei' : ana.some(x => x.g.katastasi !== 'metrimeni') ? 'endeiktiki' : 'metrimeni',
    logos: [idia ? '' : 'Η μονάδα αλλάζει από όροφο σε όροφο, άρα δεν αθροίζεται.', leipoun.length && me.length ? `Λείπει: ${leipoun.join(', ')}.` : '', logoi(ana)].filter(Boolean).join(' '), to_dinei: null,
    merika: !pliris && poso !== null ? { kathari: poso, orofoi: me.map(x => x.onoma) } : null,
    paradoxes, paraggelia: null, ...paraggelies(ana), stoixeia: ana.flatMap(x => x.g.stoixeia ?? []),
  };
}

/** [{ onoma, grammes }] ανά όροφο, από κάτω προς τα πάνω → μία γραμμή ανά υλικό. Υλικό που δεν έχει γραμμή σε έναν όροφο δεν χρειάζεται εκεί. */
export function athroise(orofoi) {
  const m = new Map();
  for (const { onoma, grammes } of orofoi) for (const g of grammes) { const k = kleidi(g); m.set(k, [...(m.get(k) ?? []), { onoma, g }]); }
  return [...m].map(([k, ana]) => enose(k, ana));
}
