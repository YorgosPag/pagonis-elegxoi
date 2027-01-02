// Πού είναι η λωρίδα και τι ακολουθεί (ΡΟΗ-02). Μόνο ανάγνωση. Το καλεί το hook SessionStart του Claude Code
// (.claude/settings.json: startup | resume | clear | compact), ώστε μετά από κάθε σύμπτυξη ή νέα συνεδρία η λωρίδα
// να ξαναπαίρνει μόνη της την κατάσταση· η έξοδος μπαίνει στη συνεδρία.
//   node scripts/synexeia_loridas.mjs <Α|Β>      (δεκτά και τα λατινικά A / B)
// Τυπώνει ≤ 60 γραμμές: το αρχείο συνέχειας της λωρίδας (_CLAUDE\ΑΠΟ_VSCODE\ΣΥΝΕΧΕΙΑ_ΛΩΡΙΔΑ_<Χ>.md) και την πρώτη γραμμή
// της ενότητάς της στο _CLAUDE\ΣΕΙΡΑ_ΛΩΡΙΔΩΝ.md που δεν είναι «ΕΓΙΝΕ», με την αρχή της προδιαγραφής που δείχνει.
// Και (ΡΟΗ-03) τα ανοιχτά PR της λωρίδας με την απόφαση του καθενός, ≤ 10 γραμμές ακόμη· για την Α και τα ανοιχτά θέματα 3D
// (thema-3d του pagonis-elegxoi, χωρίς PR) ως εγκεκριμένη δουλειά, ≤ 8 γραμμές ακόμη (κανόνας Γιώργου 21/12/2026).
// Στη συνεδρία του συντονιστή και το τελευταίο σημείωμα παράδοσης, ή ότι λείπει (ADR-0013), ≤ 3 γραμμές ακόμη.
// Αρχείο που λείπει ⇒ το λέει καθαρά («δεν βρέθηκε … — ρώτα»). Ποτέ δεν γράφει.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { kanonikiLorida } from './anamoni_apofasis.mjs';
import { diavaseConfig } from './rythmiseis.mjs';

export const MEGISTO = 60;
const MEGISTO_SYNEXEIAS = 30;
export const ARXEIO_SEIRAS = 'ΣΕΙΡΑ_ΛΩΡΙΔΩΝ.md';
export const arxeioSynexeias = lorida => join('ΑΠΟ_VSCODE', `ΣΥΝΕΧΕΙΑ_ΛΩΡΙΔΑ_${lorida}.md`);

const grammes = keimeno => keimeno.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n');
export const kelia = g => g.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(k => k.trim());
/** Κείμενο για ταίριασμα χωρίς τόνους και πεζά (Unicode UAX #15: NFD, χωρίς \p{M}, τελικό σίγμα → σ). */
export const aplo = t => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ');
/** Εφικτή κατάσταση γραμμής της σειράς: αρχίζει με «ΕΓΚΡΙΘΗΚΕ» / «ΣΕ ΕΞΕΛΙΞΗ» και δεν έχει επιφύλαξη
 *  («ΕΓΚΡΙΘΗΚΕ, αλλά **περιμένει προϋποθέσεις** … Δεν ξεκινά», «ΕΓΚΡΙΘΗΚΕ — ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ» = αναμονή). Ρίζες σε
 *  κείμενο χωρίς τόνους / κεφαλαία: αλλα (ολόκληρη λέξη), περιμεν, δεν ξεκιν, αναμον. */
export const efiktiKatastasi = (k, re = /^(ΕΓΚΡΙΘΗΚΕ|ΣΕ ΕΞΕΛΙΞΗ)/) =>
  re.test(String(k || '').trim()) && !/(?<!\p{L})αλλα(?!\p{L})|περιμεν|δεν\s+ξεκιν|αναμον/u.test(aplo(k).replace(/\*/g, ''));

/** Οι γραμμές του πίνακα της ενότητας «## ΛΩΡΙΔΑ <Χ>» (χωρίς επικεφαλίδα και διαχωριστικό). null = δεν βρέθηκε ενότητα. */
export function grammesLoridas(seira, lorida) {
  const gs = grammes(seira);
  const i = gs.findIndex(g => new RegExp(`^##\\s+ΛΩΡΙΔΑ\\s+${lorida}(\\s|$)`).test(g));
  if (i < 0) return null;
  const telos = gs.findIndex((g, j) => j > i && /^#{1,2}\s/.test(g));
  return gs.slice(i + 1, telos < 0 ? undefined : telos)
    .filter(g => g.trim().startsWith('|'))
    .slice(2);   // επικεφαλίδα + διαχωριστικό
}

/** Η πρώτη γραμμή που δεν είναι «ΕΓΙΝΕ»: { grammi, ti, prodiagrafi, katastasi } ή null. */
export function epomeni(seira, lorida) {
  const g = (grammesLoridas(seira, lorida) || []).find(x => !/^ΕΓΙΝΕ/.test(kelia(x).at(-1) || ''));
  if (!g) return null;
  const k = kelia(g);
  return { grammi: g.trim(), prodiagrafi: k.at(-2) || '', katastasi: k.at(-1) || '' };
}

/** Το αρχείο προδιαγραφών από τη γραμμή «Προδιαγραφές: `…`» της κεφαλίδας του ΣΕΙΡΑ_ΛΩΡΙΔΩΝ.md. */
export const arxeioProdiagrafon = seira => /Προδιαγραφές:\s*`([^`]+)`/.exec(seira)?.[1] || null;

/** Η ενότητα της προδιαγραφής: η επικεφαλίδα που περιέχει το πρώτο «…» της στήλης, ως την επόμενη ίδιου ή ανώτερου επιπέδου. */
export function enotitaProdiagrafis(keimeno, prodiagrafi) {
  const titlos = /«([^»]+)»/.exec(prodiagrafi)?.[1];
  if (!titlos) return null;
  const gs = grammes(keimeno);
  const i = gs.findIndex(g => /^#{1,6}\s/.test(g) && g.includes(titlos));
  if (i < 0) return { arxi: 0, grammes: [] };
  const epipedo = /^#+/.exec(gs[i])[0].length;
  const telos = gs.findIndex((g, j) => j > i && /^#+\s/.test(g) && /^#+/.exec(g)[0].length <= epipedo);
  return { arxi: i + 1, grammes: gs.slice(i, telos < 0 ? undefined : telos) };
}

/** Το κείμενο που τυπώνεται (≤ MEGISTO γραμμές). diavase(διαδρομή) → κείμενο ή null αν λείπει. */
export function synexeia({ fakelosClaude, lorida, diavase }) {
  const L = kanonikiLorida(lorida);
  if (!L) return ['ΡΟΗ-02: άγνωστη λωρίδα — δώσε Α ή Β.'];
  const out = [`# ΡΟΗ-02 — ΛΩΡΙΔΑ ${L}: συνέχεια (synexeia_loridas.mjs, μόνο ανάγνωση)`];
  const fSyn = join(fakelosClaude, arxeioSynexeias(L));
  const syn = diavase(fSyn);
  out.push('', `## Αρχείο συνέχειας: ${fSyn}`);
  if (syn == null) out.push(`δεν βρέθηκε ${fSyn} — ρώτα.`);
  else {
    const gs = grammes(syn);
    out.push(...gs.slice(0, MEGISTO_SYNEXEIAS));
    if (gs.length > MEGISTO_SYNEXEIAS) out.push(`(… κόπηκε: ${gs.length} γραμμές, όριο ${MEGISTO_SYNEXEIAS})`);
  }
  const fSeira = join(fakelosClaude, ARXEIO_SEIRAS);
  const seira = diavase(fSeira);
  out.push('', `## Επόμενο στη σειρά (${fSeira})`);
  if (seira == null) return [...out, `δεν βρέθηκε ${fSeira} — ρώτα.`].slice(0, MEGISTO);
  if (grammesLoridas(seira, L) == null) return [...out, `δεν βρέθηκε ενότητα «ΛΩΡΙΔΑ ${L}» — ρώτα.`].slice(0, MEGISTO);
  const e = epomeni(seira, L);
  if (!e) return [...out, 'καμία γραμμή που να μην είναι «ΕΓΙΝΕ» — ρώτα τον Claude για νέα σειρά.'].slice(0, MEGISTO);
  out.push(e.grammi, `Κατάσταση: ${e.katastasi}${efiktiKatastasi(e.katastasi) ? '' : ' ⇒ ΔΕΝ την ξεκινάς: ρώτα με ΕΡΩΤ-01 (αν δεν το έκανες) και πιάσε άλλη εφικτή δουλειά (ΡΟΗ-03).'}`);
  const fProd = arxeioProdiagrafon(seira);
  if (!fProd) return [...out, 'δεν βρέθηκε η γραμμή «Προδιαγραφές:» στη σειρά — ρώτα.'].slice(0, MEGISTO);
  const prod = diavase(fProd);
  if (prod == null) return [...out, `δεν βρέθηκε ${fProd} — ρώτα.`].slice(0, MEGISTO);
  const en = enotitaProdiagrafis(prod, e.prodiagrafi);
  if (!en) return [...out, `Προδιαγραφή: ${e.prodiagrafi} (όχι ενότητα του ${fProd})`].slice(0, MEGISTO);
  if (!en.grammes.length) return [...out, `δεν βρέθηκε η ενότητα ${e.prodiagrafi} στο ${fProd} — ρώτα.`].slice(0, MEGISTO);
  const xwros = MEGISTO - out.length - 3;   // κενή γραμμή + επικεφαλίδα + σημείωση αποκοπής
  out.push('', `## Προδιαγραφή: ${fProd}, γραμμή ${en.arxi}`);
  if (en.grammes.length <= xwros + 1) return [...out, ...en.grammes];
  return [...out, ...en.grammes.slice(0, xwros), `(… συνέχεια: γραμμή ${en.arxi + xwros} του αρχείου, ${en.grammes.length} γραμμές η ενότητα)`];
}

/** Ο φάκελος _CLAUDE: γονικός του φακέλου ΕΛΕΓΧΟΙ της σελίδας (config.json, "selida"). */
export function fakelosClaude(riza) {
  const config = diavaseConfig(riza);
  return dirname(config.erga[config.selida].fakelos);
}

const SIMEIOMA = /^ΠΑΡΑΔΟΣΗ_ΣΥΝΤΟΝΙΣΤΗ_.+\.md$/;
const imeraTopiki = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;

/** Τα σημειώματα παράδοσης του φακέλου: [{ onoma, allagi (Date) }]. */
export const vreSimeiomata = fakelos => readdirSync(fakelos).filter(o => SIMEIOMA.test(o.normalize('NFC')))
  .map(onoma => ({ onoma, allagi: statSync(join(fakelos, onoma)).mtime }));

/** ADR-0013: στην αρχή της συνεδρίας του συντονιστή, το τελευταίο σημείωμα παράδοσης. Αν δεν είναι σημερινό ή χθεσινό,
 *  το λέει καθαρά. Μετρά η τελευταία αλλαγή του αρχείου σε τοπικές ημέρες, όχι το όνομα (η μορφή της ημερομηνίας εκεί
 *  δεν είναι ορισμένη). */
export function grammesSimeiomatos(simeiomata, tora = new Date()) {
  const titlos = ['', '## Σημείωμα παράδοσης του συντονιστή (ADR-0013)'];
  const t = [...simeiomata].sort((a, b) => b.allagi - a.allagi)[0];
  if (!t) return [...titlos, 'ΛΕΙΠΕΙ: δεν υπάρχει κανένα ΠΑΡΑΔΟΣΗ_ΣΥΝΤΟΝΙΣΤΗ_<ημερομηνία>.md στον φάκελο _CLAUDE.'];
  const imeres = imeraTopiki(tora) - imeraTopiki(t.allagi);
  return [...titlos, imeres <= 1 ? `Ξεκίνα από αυτό: ${t.onoma}`
    : `ΛΕΙΠΕΙ πρόσφατο: το τελευταίο είναι το ${t.onoma}, πριν από ${imeres} ημέρες. Αν δούλεψε συντονιστής από τότε, δεν άφησε σημείωμα.`];
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const riza = join(dirname(fileURLToPath(import.meta.url)), '..');
  let fakelos = null;
  // χωρίς ρυθμίσεις (π.χ. worktree χωρίς PAGONIS_CONFIG, ADR-0012): μία γραμμή, και συνεχίζει με τα ανοιχτά PR
  try { fakelos = fakelosClaude(riza); } catch (e) { console.log(`ΡΟΗ-02: δεν διαβάστηκαν οι ρυθμίσεις (${e.message}) — ρώτα.`); }
  const diavase = f => (existsSync(f) ? readFileSync(f, 'utf8') : null);
  if (fakelos) console.log(synexeia({ fakelosClaude: fakelos, lorida: process.argv[2], diavase }).join('\n'));
  // ΡΟΗ-03: και τα ανοιχτά PR της λωρίδας με την απόφαση του καθενός (μία ερώτηση το καθένα· σφάλμα = μία γραμμή)
  const L = kanonikiLorida(process.argv[2]);
  // ΟΧΙ top-level await: το lorides.mjs εισάγει αυτό το αρχείο (κυκλική εξάρτηση)· αν το περιμέναμε μέσα στην
  // αποτίμηση του ίδιου του αρχείου, κανένα από τα δύο δεν τελείωνε («Detected unsettled top-level await»).
  // Η εισαγωγή γίνεται αφού τελειώσει η αποτίμηση, με then/catch.
  if (L) {
    import('./lorides.mjs').then(({ ghLoridas, anafora, grammesThematon, synedria }) => {
      if (fakelos && synedria(L).syntonistis) {
        try { console.log(grammesSimeiomatos(vreSimeiomata(fakelos)).join('\n')); }
        catch (e) { console.log(`ADR-0013: δεν διαβάστηκαν τα σημειώματα παράδοσης (${String(e.message).slice(0, 120)})`); }
      }
      const gh = ghLoridas(L);
      let grammes;
      try {
        const pr = gh.anoixtaPR();
        grammes = pr.length ? pr.slice(0, 8).map(p => `${anafora(p)} (${p.klados}) ${p.grammi}`) : ['κανένα'];
      } catch (e) { grammes = [`δεν διαβάστηκαν (${e.message.slice(0, 120)})`]; }
      console.log(['', '## Ανοιχτά PR της λωρίδας (ΡΟΗ-03)', ...grammes, ...grammesThematon(L, gh)].join('\n'));
    }).catch(e => console.log(['', '## Ανοιχτά PR της λωρίδας (ΡΟΗ-03)', `δεν διαβάστηκαν (${String(e.message).slice(0, 120)})`].join('\n')));
  }
}
