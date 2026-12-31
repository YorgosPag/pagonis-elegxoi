// Με ποια σειρά ζητούνται οι όροφοι που φαίνονται: πρώτα ο τρέχων, μετά οι διπλανοί του, στο τέλος τα πακέτα που δεν είναι όροφοι (έδαφος,
// οκνά). Η βάση απαντά με τη σειρά που ρωτήθηκε, άρα με αυτή τη σειρά εμφανίζονται.
export function seiraFortosis(ids, trexon, orofoi) {
  const t = orofoi.indexOf(String(trexon));
  const makria = id => { const i = orofoi.indexOf(String(id)); return i < 0 ? Infinity : Math.abs(i - Math.max(t, 0)); };
  return ids.map((id, i) => [makria(id), i, id]).sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] - b[0])).map(x => x[2]);
}
