// Σελίδα «Λεπτομέρειες»: πώς χωρίζεται η λίστα σε ομάδες (ανά κατηγορία, όπως χωρίζουν τα φύλλα ανά ειδικότητα το Autodesk Construction
// Cloud και το Procore), με ποια σειρά, και ποιες έκλεισε ο χρήστης. Χωρίς DOM: τη λίστα τη ζωγραφίζει το leptomereies.js.
import { mnimi } from './mnimi-selidas.js';

const { compare } = new Intl.Collator('el', { numeric: true });

/** «Ομάδες ανά»: κλειδί ενός φίλτρου (FILTRA), ή «xoris» = μία λίστα. Το πρώτο είναι η προεπιλογή και δεν γράφεται στη διεύθυνση. */
export const OMADES_ANA = Object.freeze(['katigoria', 'synergeio', 'orofos', 'xoris']);
/** Τιμή της διεύθυνσης → έγκυρη επιλογή. */
export const omadesAna = v => (OMADES_ANA.includes(v) ? v : OMADES_ANA[0]);

/** Ο αριθμός του φύλλου: το τελευταίο αριθμητικό κομμάτι του κωδικού (ISO 19650). Κωδικός χωρίς αριθμό πάει στο τέλος. */
const arithmos = s => Number(/\d+(?=\D*$)/.exec(s.kodikos)?.[0] ?? Infinity);
/** Κατά κωδικό, με τον αριθμό πρώτα: τα φύλλα ανά κτίριο γράφουν το κτίριο πριν από αυτόν, και έτσι μένουν μαζί. */
export const kataKodiko = (a, b) => arithmos(a) - arithmos(b) || compare(a.kodikos, b.kodikos);

/**
 * Οι ομάδες που έχουν σχέδια → [{ timi, titlos, sxedia }], τα σχέδια κατά κωδικό. f: η γραμμή του FILTRA, ή undefined = μία ομάδα χωρίς
 * τίτλο. times: οι τιμές της με τη σειρά τους. epileg: οι τιμές που ζητά το φίλτρο, κενό = όλες. Σχέδιο με δύο τιμές φαίνεται και στις
 * δύο· σχέδιο χωρίς τιμή ισχύει για όλες και έχει δική του ομάδα στο τέλος (f.gia_oles).
 */
export function omades(sxedia, f, times, epileg) {
  const l = [...sxedia].sort(kataKodiko);
  const o = f ? [...times.filter(v => !epileg.size || epileg.has(v)).map(v => ({ timi: v, titlos: f.onoma(v), sxedia: l.filter(s => f.times(s).includes(v)) })),
    { timi: '', titlos: f.gia_oles, sxedia: l.filter(s => !f.times(s).length) }] : [{ timi: '', titlos: null, sxedia: l }];
  return o.filter(x => x.sxedia.length);
}

/**
 * Μέσα σε μία ομάδα: όταν κάποια φύλλα της είναι ανά κατοικία, χωρίζουν σε κτίριο και όροφο, και μέσα εκεί κατά κατοικία. Φύλλο για πολλούς
 * ορόφους (μεζονέτα) μπαίνει στον κάτω, φύλλο για όλους ή για πολλά κτίρια μπαίνει πρώτο. Αλλιώς μένει όπως είναι: μία, χωρίς τίτλο.
 * seiraOrofon, onomaOrofou: όπως στα φίλτρα. → [{ titlos, sxedia }]
 */
export function ypoomades(sxedia, seiraOrofon, onomaOrofou) {
  if (!sxedia.some(s => s.kataskevi.katoikia)) return [{ titlos: null, sxedia }];
  const m = new Map();
  for (const s of sxedia) {
    const { ktiria, orofoi } = s.kataskevi, ktirio = ktiria.length === 1 ? ktiria[0] : null, orofos = orofoi.length ? [...orofoi].sort(seiraOrofon)[0] : null, k = JSON.stringify([ktirio, orofos]);
    if (!m.has(k)) m.set(k, { ktirio, orofos, sxedia: [] });
    m.get(k).sxedia.push(s);
  }
  const me = (a, b, f) => (a === null || b === null ? (b === null) - (a === null) : f(a, b));   // το null πρώτο
  return [...m.values()].sort((a, b) => me(a.ktirio, b.ktirio, compare) || me(a.orofos, b.orofos, seiraOrofon)).map(o => ({
    titlos: [o.ktirio === null ? 'Όλα τα κτίρια' : `Κτίριο ${o.ktirio}`, o.orofos === null ? 'όλοι οι όροφοι' : onomaOrofou(o.orofos)].join(', '),
    sxedia: o.sxedia.sort((a, b) => me(a.kataskevi.katoikia, b.kataskevi.katoikia, compare) || kataKodiko(a, b)) }));
}

/** «6, λείπουν 2»: όσα δείχνει η ομάδα, και πόσα από αυτά δεν υπάρχουν ακόμη. */
export function plithos(sxedia) {
  const n = sxedia.filter(s => !s.arxeio).length;
  return `${sxedia.length}${n ? `, ${n === 1 ? 'λείπει' : 'λείπουν'} ${n}` : ''}`;
}

const KLEIDI = 'leptomereies.kleistes';
/** Οι ομάδες που έκλεισε ο χρήστης, μόνο σε αυτή τη συσκευή. Χωρίς αποθήκη (ιδιωτική περιήγηση) δεν τις θυμάται. */
export function kleistesOmades(apothiki = mnimi) {
  let l = null;
  try { l = JSON.parse(apothiki?.getItem(KLEIDI) ?? null); } catch { /* χαλασμένη τιμή: όλες ανοιχτές */ }
  const kleistes = new Set(Array.isArray(l) ? l : []);
  return {
    has: k => kleistes.has(k),
    orise(k, kleisti) {
      if (kleisti) kleistes.add(k); else kleistes.delete(k);
      try { apothiki?.setItem(KLEIDI, JSON.stringify([...kleistes])); } catch { /* δεν θυμάται, η σελίδα δουλεύει */ }
    },
  };
}
