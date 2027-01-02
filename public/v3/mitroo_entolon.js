// ΕΙΚ-01: ΜΗΤΡΩΟ ΕΝΤΟΛΩΝ της γραμμής εργαλείων — η ΜΙΑ πηγή για το κουμπί (εικονίδιο + ετικέτα), το tooltip, τη
// συντόμευση και την παλέτα εντολών (Ctrl+K). Το διαβάζουν η σελίδα ελέγχων και η σελίδα μελέτης (grammi_ergaleion.js)·
// κανένα κουμπί δεν έχει δικό του όνομα, εικονίδιο ή πλήκτρο εκτός από εδώ. Καθαρή λογική, χωρίς DOM: ελέγχεται με `node --test`.
//
// Μοτίβο των μεγάλων (APS / ACC Viewer, Revit, Figma, SketchUp): εικονίδιο + λέξη στα εξειδικευμένα, μόνο εικονίδιο στα
// καθιερωμένα, tooltip «Όνομα · Συντόμευση» με μία πρόταση από κάτω, παλέτα εντολών. Αποφάσεις Γιώργου 23/12/2026:
//   · ετικέτες προεπιλογή «Πάντα», «Συμπαγής» κάτω από ~1400 px (διακόπτης πάντα διαθέσιμος, θυμάται την επιλογή)·
//   · συντομεύσεις: ΕΝΑ γράμμα για εργαλείο, Shift + γράμμα για επίπεδο (τα επίπεδα είναι δεδομένα του έργου, όχι εντολές εδώ)·
//   · εικονίδια Tabler (outline, MIT), τοπικά στο public/v3/eikonidia/.

/** Κάτω από αυτό το πλάτος (px) η προεπιλογή γίνεται «Συμπαγής». */
export const ORIO_SYMPAGOUS = 1400;
/** ADR-0017, σημείο 9: κάτω από αυτό το πλάτος (px, κινητό) μόνο εικονίδια, ό,τι κι αν έχει επιλέξει ο χρήστης. */
export const ORIO_KINITOU = 768;
export const TROPOI_ETIKETON = Object.freeze(['panta', 'syntomi']);
export const KLEIDI_ETIKETON = 'pagonis.v3.etiketes';

/**
 * Μία εντολή:
 *   id           μοναδικό, λατινικά (χωρίς κενά)
 *   onoma        το όνομα στο tooltip, στην παλέτα και στο aria-label
 *   eikonidio    όνομα εικονιδίου Tabler που υπάρχει στο public/v3/eikonidia/sprite.js
 *   etiketa      'panta' (λέξη δίπλα στο εικονίδιο, εκτός «Συμπαγούς») | 'eikonidio' (μόνο εικονίδιο: καθιερωμένα)
 *   epiloges     CSS selectors των υπαρχόντων κουμπιών που παίρνουν αυτή την εντολή (η πρώτη ορατή και ενεργή τρέχει)
 *   syntomefsi   null | { gramma: 'T', shift?: true, pigi: 'grammi' | 'allo', kai?: { gramma, ctrl?, shift? } }
 *                kai: δεύτερος συνδυασμός για την ίδια εντολή (π.χ. H και Ctrl+H)· τον πιάνει κι αυτόν το άλλο module.
 *                pigi 'grammi': την πιάνει η γραμμή εργαλείων (πατά το κουμπί)· 'allo': την πιάνει ήδη άλλο module (ploigisi.js,
 *                pliktra.js, η σελίδα) και εδώ φαίνεται μόνο στο tooltip και στην παλέτα, ώστε να μην τρέξει δύο φορές.
 *   perigrafi    μία πρόταση κάτω από το όνομα στο tooltip
 */
const e = (id, onoma, eikonidio, etiketa, epiloges, syntomefsi, perigrafi) => Object.freeze({
  id, onoma, eikonidio, etiketa, epiloges: Object.freeze(epiloges), syntomefsi: syntomefsi && Object.freeze(syntomefsi), perigrafi,
});

export const MITROO = Object.freeze([
  // Παράθυρο
  e('katopsi', 'Κάτοψη', 'map', 'panta', ['button[data-p="katopsi"]', '.views #v2', '#back2d'], null, 'Μόνο η κάτοψη του ορόφου.'),
  e('3d', '3D', 'cube', 'panta', ['button[data-p="3d"]', '.views #v3', '#s3d'], null, 'Μόνο το τρισδιάστατο μοντέλο.'),
  e('dipla', 'Κάτοψη + 3D', 'layout-columns', 'panta', ['button[data-p="dipla"]'], null, 'Κάτοψη και 3D δίπλα-δίπλα, στον ίδιο όροφο.'),
  e('anaptygmata', 'Αναπτύγματα', 'wall', 'panta', ['.views #v4', '#wvel'], null, 'Κάθε τοίχος του χώρου όπως φαίνεται από μέσα.'),
  e('pinakes', 'Πίνακες', 'layout-rows', 'panta', ['#tdockb', '#tdock2', '.v3-fylla-grammi [data-proxy]'], null, 'Οι πίνακες της μελέτης σε συρτάρι κάτω από την κάτοψη.'),
  e('panel', 'Πάνελ', 'layout-sidebar-right', 'panta', ['#k5anoixe'], null, 'Ιδιότητες, δέντρο και θέματα του επιλεγμένου στοιχείου.'),
  e('dexi-panel', 'Δεξί πάνελ', 'layout-sidebar-right', 'panta', ['button[data-platos="pannel"]'], null, 'Πληροφορίες και πίνακες δεξιά: άνοιγμα / κλείσιμο.'),
  e('pliris-othoni', 'Πλήρης οθόνη', 'maximize', 'panta', ['button[data-platos="othoni"]'], null, 'Η προβολή σε όλη την οθόνη (έξοδος με Esc).'),
  e('exodos-othonis', 'Έξοδος από πλήρη οθόνη', 'logout', 'panta', ['.platos-exodos'], null, 'Πίσω στην κανονική σελίδα (Esc).'),
  // Προβολή
  e('estiasi', 'Εστίαση', 'focus-2', 'panta', ['#k2estiasi', '#v3fit', '.v3-grammi-epilogis .v3ge-estiasi'], { gramma: 'F', pigi: 'allo' }, 'Η κάμερα στην επιλογή, ή σε όλα τα ορατά αν δεν υπάρχει επιλογή.'),
  e('zoom-olo', 'Όλο', 'arrows-maximize', 'eikonidio', ['#zfit'], null, 'Όλη η κάτοψη στην οθόνη.'),
  e('zoom-mesa', 'Μεγέθυνση', 'plus', 'eikonidio', ['#zin'], null, 'Η κάτοψη πιο κοντά.'),
  e('zoom-exo', 'Σμίκρυνση', 'minus', 'eikonidio', ['#zout'], null, 'Η κάτοψη πιο μακριά.'),
  e('epipeda', 'Επίπεδα', 'stack-2', 'panta', ['#lyt'], null, 'Το μενού με τα επίπεδα: άνοιγμα / κλείσιμο.'),
  e('geniki-opsi', 'Γενική όψη', 'arrows-maximize', 'panta', ['#wvfit'], null, 'Όλο το διαμέρισμα στο 3D.'),
  e('ilios', 'Ήλιος', 'sun', 'panta', ['#sunb'], null, 'Φως και σκιές από τη θέση του ήλιου.'),
  e('nyxta', 'Νύχτα', 'moon', 'panta', ['#nightb'], null, 'Ενδεικτική νυχτερινή όψη με τα φωτιστικά.'),
  e('orofoi', 'Όροφοι', 'stack-3', 'panta', ['#v3modesk'], null, 'Ποιοι όροφοι φαίνονται στο 3D.'),
  e('kamera', 'Προοπτική', 'perspective', 'panta', ['button[data-v="prooptiki"]'], null, 'Προοπτική προβολή, για παρουσίαση (ISO 5456-4).'),
  e('kanavos', 'Κάναβος', 'grid-3x3', 'panta', ['#v3kanavos'], { gramma: 'G', pigi: 'allo' }, 'Κάναβος και ετικέτες ορόφων / χώρων: άνοιγμα / κλείσιμο.'),
  e('mikros-xartis', 'Μικρός χάρτης', 'map-pin', 'eikonidio', ['.v3-xartis-koumpi', '.v3-fylla-grammi [data-ergaleio="xartis"]'], null, 'Πού βρίσκεται η κάμερα πάνω στην κάτοψη του ορόφου.'),
  e('emfanisi', 'Εμφάνιση', 'adjustments', 'panta', ['#v3emfk'], null, 'Σκίαση, γραμμές, x-ray, σύρμα, ρεαλιστική.'),
  e('xromata', 'Χρωματισμός', 'palette', 'panta', ['#v3xrk'], null, 'Χρωματισμός των στοιχείων κατά κανόνα.'),
  e('ypovathro-pigi', 'Υπόβαθρο & πηγή', 'photo', 'panta', ['#v3pop-k'], { gramma: 'U', pigi: 'grammi' }, 'Η πηγή των νούμερων, το σχέδιο της κάτοψης και το υπόβαθρο.'),
  // Εργαλεία
  e('metrisi', 'Μέτρηση', 'ruler-measure', 'panta', ['#k2metrisi', '#v3metk', '#meas'], { gramma: 'M', pigi: 'grammi' }, 'Απόσταση, εμβαδό και γωνία πάνω στο σχέδιο.'),
  e('tomi', 'Τομή', 'slice', 'panta', ['#v3tomik', '.v3-fylla-grammi [data-ergaleio="tomi"]'], null, 'Οριζόντια ή κατακόρυφη τομή του μοντέλου.'),
  e('apomonosi', 'Απομόνωση', 'eye-check', 'panta', ['#v3apom', '.v3-grammi-epilogis .v3ge-apomonosi', '.v3-karta-energeies [data-e="apom"]'], { gramma: 'I', pigi: 'allo' }, 'Η επιλογή σε μικρό παράθυρο 3D.'),
  e('mono-ayto', 'Μόνο αυτό', 'target', 'panta', ['.v3-karta-energeies [data-e="mono"]'], null, 'Κρύβει όλα τα άλλα στοιχεία.'),
  e('krypse', 'Απόκρυψη', 'eye-off', 'panta', ['.v3-karta-energeies [data-e="krypse"]'], { gramma: 'H', pigi: 'allo', kai: Object.freeze({ gramma: 'H', ctrl: true }) }, 'Κρύβει την επιλογή (Ctrl+H).'),
  e('ola', 'Δείξε όλα', 'eye', 'panta', ['.v3-kryfa [data-e="ola"]', '.v3-karta-energeies [data-e="ola"]'], { gramma: 'H', shift: true, pigi: 'allo' }, 'Δείχνει ό,τι κρύφτηκε.'),
  e('proigoumeni-provoli', 'Προηγούμενη προβολή', 'eye', 'panta', ['.k-ep-ola [data-ep="prin"]'], null, 'Ένα βήμα πίσω: ό,τι φαινόταν πριν από την τελευταία αλλαγή στα επίπεδα.'),
  e('deixe-to', 'Δείξε το επιλεγμένο', 'pointer', 'panta', ['.v3-kryfa [data-e="deixe-to"]'], null, 'Δείχνει ξανά το στοιχείο που κρύφτηκε και το επιλέγει.'),
  e('telos-apomonosis', 'Τέλος απομόνωσης', 'x', 'panta', ['#isob'], null, 'Φαίνονται ξανά όλα τα στοιχεία.'),
  e('zoom-kouti', 'Ζουμ σε κουτί', 'marquee-2', 'eikonidio', ['.v3-grammi-epilogis .v3ge-zoom'], { gramma: 'Z', pigi: 'allo' }, 'Σύρε ορθογώνιο για μεγέθυνση (Esc = ακύρωση).'),
  e('zoom-3d', 'Ζουμ στο 3D', 'cube', 'panta', [], { gramma: '+', pigi: 'allo', kai: Object.freeze({ gramma: '-' }) }, 'Με τα πλήκτρα + και -: πιο κοντά, πιο μακριά.'),
  e('anoigma-fyllon', 'Άνοιγμα φύλλων', 'adjustments', 'panta', ['#v3fyllak', '#opn'], null, 'Ανοίγει και κλείνει τα φύλλα των κουφωμάτων (0–100 %), μόνο όπου το IFC έχει μεντεσέδες.'),
  // Μόνο στη γραμμή εργαλείων του 3D της μελέτης (grammi_3d.js)
  e('kinisi', 'Κίνηση', 'door', 'eikonidio', ['.v3-fylla-grammi [data-ergaleio="kinisi"]'], null, 'Ρολά, πόρτες και παράθυρα, έπιπλα: 0 / 50 / 100 %.'),
  e('ypomnima-simeion', 'Υπόμνημα', 'palette', 'eikonidio', ['.v3-fylla-grammi [data-fyllo="ypomnima"]'], null, 'Τι σημαίνουν τα χρώματα των σημείων στο 3D.'),
  e('ola-pliktra', 'Όλα τα πλήκτρα', 'command', 'panta', ['.v3-grammi-voitheia button'], null, 'Η πλήρης λίστα πλήκτρων του 3D.'),
  e('opsi-toixou', 'Όψη τοίχου', 'eye', 'eikonidio', ['.v3-fylla-grammi [data-ergaleio="opsi"]'], null, 'Η κάμερα απέναντι σε έναν τοίχο του χώρου.'),
  e('ergaleia-provolis', 'Προβολή', 'perspective', 'eikonidio', ['.v3-fylla-grammi [data-ergaleio="kamera"]'], null, 'Από πάνω, προοπτική, εστίαση και κάναβος.'),
  e('fos-aeras', 'Φως και αέρας', 'window', 'eikonidio', ['.v3-fylla-grammi [data-ergaleio="fosaeras"]'], null, 'Φυσικός φωτισμός και αερισμός των χώρων πάνω στο 3D.'),
  e('epilogi-poiotita', 'Επιλογή και ποιότητα', 'pointer', 'eikonidio', ['.v3-fylla-grammi [data-fyllo="epilogi"]'], null, 'Τι επιλέγει το κλικ, παράθυρο, όμοια, εξαγωγή και ποιότητα σχεδίασης.'),
  e('fos', 'Ήλιος / Νύχτα', 'sun', 'eikonidio', ['.v3-fylla-grammi [data-ergaleio="fos"]'], null, 'Σκιές για ημερομηνία και ώρα, ή νυχτερινή όψη.'),
  // Επιλογή στο 3D (ΕΙΚ-02: η γραμμή επιλογής grammi_epilogis.js περνά κι αυτή από το μητρώο)
  e('parathyro', 'Παράθυρο', 'marquee', 'panta', ['.v3-grammi-epilogis .v3ge-parathyro'], null, 'Επιλογή με παράθυρο (και Shift + σύρσιμο): δεξιά = ολόκληρα μέσα, αριστερά = ό,τι ακουμπά.'),
  e('omoia', 'Όμοια', 'select-all', 'panta', ['.v3-grammi-epilogis .v3ge-omoia'], null, 'Επιλέγει όλα τα στοιχεία με ίδιο τύπο (ή ίδια κλάση IFC στο ίδιο επίπεδο).'),
  e('pollapli', 'Πολλαπλή', 'hand-finger', 'panta', ['.v3-grammi-epilogis .v3ge-pollapli'], null, 'Αφή: κάθε άγγιγμα στο 3D προσθέτει ή βγάζει στοιχείο από την επιλογή.'),
  // Αλλαγές στο μοντέλο
  e('diagrafi', 'Διαγραφή', 'trash', 'panta', ['.v3-diagrafi'], null, 'Ζητά διαγραφή του επιλεγμένου στοιχείου.'),
  e('metakinisi', 'Μετακίνηση', 'arrows-move', 'panta', ['.v3-metakinisi'], null, 'Ζητά μετακίνηση του επιλεγμένου στοιχείου.'),
  // Περπάτημα μέσα στο μοντέλο
  e('mpes-mesa', 'Μπες μέσα', 'walk', 'eikonidio', ['.v3-mesa-anthropaki'], null, 'Περπάτημα στο ύψος ματιού: σύρε το ανθρωπάκι σε χώρο του 3D.'),
  e('exodos-mesa', 'Έξοδος από τον χώρο', 'logout', 'panta', ['.v3-mesa-exodos'], null, 'Πίσω στην όψη που είχες πριν (Esc).'),
  // Θέματα
  e('thema', 'Θέματα', 'message-report', 'panta', ['#k2thema', '#v3thk', '.v3-fylla-grammi [data-fyllo="themata"]'], { gramma: 'T', pigi: 'grammi' }, 'Θέματα BCF: νέο θέμα, λίστα, εισαγωγή και εξαγωγή.'),
  e('thema-neo', 'Νέο θέμα', 'message-plus', 'panta', ['#k2grig', '#v3thn', '.meleti-v3-thema', '.meleti-v3-grigoro'], null, 'Νέο θέμα καρφωμένο στο επιλεγμένο στοιχείο, με την όψη και στιγμιότυπο.'),
  e('eisagogi-bcf', 'Εισαγωγή BCF', 'file-import', 'panta', ['#v3thi'], null, 'Θέματα από αρχείο .bcfzip.'),
  e('ypagorefsi', 'Υπαγόρευση', 'microphone', 'panta', ['#v3thmic'], null, 'Γράφει την εντολή διόρθωσης με τη φωνή.'),
  e('exagogi-bcf', 'Εξαγωγή BCF', 'file-export', 'panta', ['#v3thb'], null, 'Όλα τα θέματα σε αρχείο .bcfzip.'),
  // Κοινές ενέργειες μέσα στα πάνελ της σελίδας ελέγχων
  e('kleisimo', 'Κλείσιμο', 'x', 'panta', ['#vdx', '#klimx', '#v3thc', '#k5kleise', '#tclose', '.v3-fylla-kleisimo', '.v3-pliktra-kleise', '.v3-exagogi-menou [data-e="kleisimo"]', '.v3-apom-kleise'], null, 'Κλείνει το πάνελ.'),
  e('apothikefsi', 'Αποθήκευση', 'device-floppy', 'panta', ['#klimf [value="ok"]', '#v3opsave', '#v3xr-apoth', '#v3thf button[type="submit"]'], null, 'Αποθηκεύει ό,τι δείχνει το πάνελ.'),
  e('apostoli', 'Αποστολή', 'send', 'panta', ['.v3-syzitisi-apostoli', '.v3-metakinisi-apostoli'], null, 'Στέλνει το σχόλιο ή το αίτημα.'),
  e('evresi', 'Εύρεση', 'search', 'panta', ['#k5anaz-vres'], null, 'Επιλέγει τα στοιχεία που ταιριάζουν.'),
  e('katharismos', 'Καθαρισμός', 'eraser', 'panta', ['#v3met [data-t="katharise"]', '#v3xr .v3-ypomnima-katharise'], null, 'Σβήνει τις μετρήσεις ή τον χρωματισμό.'),
  e('anastrofi-orizontia', 'Αναστροφή οριζόντιας τομής', 'switch-vertical', 'eikonidio', ['#v3hflip'], null, 'Μένει ό,τι είναι πάνω ή κάτω από την τομή.'),
  e('anastrofi-katheti', 'Αναστροφή κατακόρυφης τομής', 'switch-horizontal', 'eikonidio', ['#v3flip'], null, 'Μένει η άλλη πλευρά της τομής.'),
  // Παράθυρο απομόνωσης
  e('plaisiosi', 'Πλαισίωση ξανά', 'focus-2', 'eikonidio', ['.v3-apom-estiasi'], null, 'Τα απομονωμένα στοιχεία χωρούν ξανά στο παράθυρο.'),
  e('karfitsoma', 'Καρφίτσωμα', 'pin', 'eikonidio', ['.v3-apom-karf'], null, 'Κρατά αυτά τα στοιχεία όταν αλλάζει η επιλογή.'),
  // Άλλα
  e('perissotera', 'Περισσότερα', 'dots', 'eikonidio', ['.k-perissotera'], null, 'Τα υπόλοιπα εργαλεία της γραμμής.'),
  e('elegxoi', 'Έλεγχοι', 'arrow-left', 'panta', ['#backx'], null, 'Πίσω στη σελίδα ελέγχων.'),
  e('exagogi', 'Εξαγωγή', 'file-export', 'panta', ['.v3-exagogi'], null, 'Η όψη του 3D σε PNG ή PDF.'),
  e('antigrafo', 'Αντιγραφή', 'copy', 'panta', ['.meleti-v3-antigrafo'], null, 'Αντιγράφει το κείμενο του ακινήτου.'),
  e('paleta', 'Παλέτα εντολών', 'command', 'eikonidio', ['#v3-paleta-k'], { gramma: 'K', ctrl: true, pigi: 'grammi' }, 'Αναζήτηση και εκτέλεση κάθε εντολής.'),
  e('voitheia', 'Βοήθεια', 'help-circle', 'eikonidio', ['.v3-grammi-epilogis .v3ge-voitheia', '.v3-fylla-grammi [data-ergaleio="voitheia"]'], { gramma: '?', pigi: 'allo' }, 'Λίστα όλων των πλήκτρων του 3D.'),
]);

const KATEXEI = Symbol('katexei');

/** Η συντόμευση ως κείμενο: «T», «Shift+H», «Ctrl+K». */
export function keimenoSyntomefsis(s) {
  if (!s) return '';
  return [s.ctrl ? 'Ctrl' : '', s.shift ? 'Shift' : '', s.gramma].filter(Boolean).join('+');
}

/** Η τιμή του aria-keyshortcuts: όλοι οι συνδυασμοί της εντολής, με κενό ανάμεσα (WAI-ARIA), π.χ. «H Control+H». */
export const ariaSyntomefsis = s => (s ? [s, s.kai].filter(Boolean).map(x => keimenoSyntomefsis(x).replace('Ctrl', 'Control')).join(' ') : '');

/** Το tooltip: { titlos: «Όνομα · Συντόμευση», perigrafi } (χωρίς συντόμευση: μόνο το όνομα). */
export function tooltip(entoli) {
  const s = keimenoSyntomefsis(entoli.syntomefsi);
  return { titlos: s ? `${entoli.onoma} · ${s}` : entoli.onoma, perigrafi: entoli.perigrafi };
}

/**
 * Έλεγχος του μητρώου. Επιστρέφει λίστα προβλημάτων (άδεια = εντάξει): διπλό id, άγνωστο εικονίδιο, λάθος ετικέτα,
 * ίδια συντόμευση σε δύο εντολές (ΕΙΚ-01: «κανένα γράμμα δεν το παίρνουν δύο εντολές»), εντολή «grammi» χωρίς κουμπί.
 * @param {readonly object[]} mitroo
 * @param {Record<string,string>} eikonidia  το EIKONIDIA του sprite.js
 */
export function elegxosMitroou(mitroo, eikonidia) {
  const provlimata = [];
  const idSet = new Set(), syntomefseis = new Map();
  for (const x of mitroo) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(x.id ?? '')) provlimata.push(`Άκυρο id «${x.id}».`);
    if (idSet.has(x.id)) provlimata.push(`Διπλό id «${x.id}».`);
    idSet.add(x.id);
    if (typeof x.onoma !== 'string' || !x.onoma.trim()) provlimata.push(`Η εντολή «${x.id}» δεν έχει όνομα.`);
    if (!Object.hasOwn(eikonidia, x.eikonidio)) provlimata.push(`Η εντολή «${x.id}»: το εικονίδιο «${x.eikonidio}» δεν υπάρχει στο sprite.`);
    if (!['panta', 'eikonidio'].includes(x.etiketa)) provlimata.push(`Η εντολή «${x.id}»: άκυρη ετικέτα «${x.etiketa}».`);
    if (x.syntomefsi) {
      const k = keimenoSyntomefsis(x.syntomefsi);
      if (!x.syntomefsi.gramma) provlimata.push(`Η εντολή «${x.id}»: συντόμευση χωρίς γράμμα.`);
      if (!['grammi', 'allo'].includes(x.syntomefsi.pigi)) provlimata.push(`Η εντολή «${x.id}»: άκυρη πηγή συντόμευσης «${x.syntomefsi.pigi}».`);
      // Τα επίπεδα παίρνουν Shift+γράμμα (απόφαση 4): μόνο ό,τι υπήρχε ήδη (Shift+H «Δείξε όλα») επιτρέπεται με Shift.
      if (x.syntomefsi.shift && x.syntomefsi.pigi === 'grammi') provlimata.push(`Η εντολή «${x.id}»: το Shift+γράμμα ανήκει στα επίπεδα.`);
      if (syntomefseis.has(k)) provlimata.push(`Η συντόμευση «${k}» την έχουν και οι δύο: «${syntomefseis.get(k)}», «${x.id}».`);
      syntomefseis.set(k, x.id);
      if (x.syntomefsi.pigi === 'grammi' && !x.epiloges.length) provlimata.push(`Η εντολή «${x.id}» με συντόμευση «grammi» δεν έχει κουμπί.`);
    }
  }
  return provlimata;
}

export const vresEntoli = (id, mitroo = MITROO) => mitroo.find(x => x.id === id) ?? null;

/** Ποιος τρόπος ετικετών ισχύει: στο κινητό πάντα «Συμπαγής»· αλλιώς η αποθηκευμένη επιλογή, αλλιώς αυτόματα από το πλάτος. */
export function tropoEtiketon({ epilogi = null, platos = Infinity } = {}) {
  if (platos < ORIO_KINITOU) return 'syntomi';
  if (TROPOI_ETIKETON.includes(epilogi)) return epilogi;
  return platos < ORIO_SYMPAGOUS ? 'syntomi' : 'panta';
}

/** Η αντίθετη επιλογή, για τον διακόπτη «Ετικέτες: Πάντα / Συμπαγής». */
export const allagiEtiketon = tropos => (tropos === 'panta' ? 'syntomi' : 'panta');
export const keimenoDiakopti = tropos => `Ετικέτες: ${tropos === 'syntomi' ? 'Συμπαγής' : 'Πάντα'}`;

const PEDIO = /^(INPUT|TEXTAREA|SELECT)$/;
/** Στοιχείο όπου το πλήκτρο γράφει κείμενο: καμία συντόμευση δεν ενεργεί εκεί (WCAG 2.1.4). */
export function einaiPediouKeimenou(el) {
  if (!el) return false;
  if (PEDIO.test(el.tagName ?? '')) return true;
  const ce = el.isContentEditable === true || (typeof el.getAttribute === 'function' && ['', 'true', 'plaintext-only'].includes(el.getAttribute('contenteditable') ?? 'x'));
  return ce;
}

/** Το ελληνικό γράμμα στο ίδιο φυσικό πλήκτρο του λατινικού (όταν δεν υπάρχει e.code). */
const ELLINIKA = { Α: 'A', Β: 'B', Ψ: 'C', Δ: 'D', Ε: 'E', Φ: 'F', Γ: 'G', Η: 'H', Ι: 'I', Ξ: 'J', Κ: 'K', Λ: 'L', Μ: 'M', Ν: 'N', Ο: 'O', Π: 'P', Ρ: 'R', Σ: 'S', Τ: 'T', Θ: 'U', Ω: 'V', Χ: 'X', Υ: 'Y', Ζ: 'Z' };
const latinikoGramma = g => ELLINIKA[g] ?? g;

/**
 * Ποια εντολή ζητά το πλήκτρο (μόνο όσες έχει η γραμμή εργαλείων, pigi 'grammi'), ή null. Με e.code, ώστε να δουλεύει και με ελληνικό
 * πληκτρολόγιο. Όχι σε πεδίο κειμένου, όχι κρατημένο πλήκτρο, όχι με Alt / ⌘· το Ctrl μόνο για τις εντολές με ctrl.
 * @returns {object|null} η εντολή του μητρώου
 */
export function entoliPliktrou(ev, mitroo = MITROO) {
  if (!ev || ev.repeat || ev.altKey || ev.metaKey || ev.isComposing) return null;
  if (einaiPediouKeimenou(ev.target)) return null;
  const code = ev.code ?? '';
  const gramma = latinikoGramma(String(ev.key ?? '').length === 1 ? ev.key.toUpperCase() : '');
  return mitroo.find(x => {
    const s = x.syntomefsi;
    if (!s || s.pigi !== 'grammi') return false;
    if (!!s.ctrl !== !!(ev.ctrlKey)) return false;
    if (!s.ctrl && !!s.shift !== !!ev.shiftKey) return false;
    return code === `Key${s.gramma}` || gramma === s.gramma;
  }) ?? null;
}

const katharo = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('el');

/** Παλέτα: οι εντολές που ταιριάζουν στο κείμενο (όνομα, περιγραφή, συντόμευση), με πρώτες αυτές που ξεκινούν από αυτό. */
export function filtraPaletas(mitroo, keimeno) {
  const q = katharo(keimeno).trim();
  if (!q) return [...mitroo];
  const bathmos = x => {
    const o = katharo(x.onoma);
    if (o.startsWith(q)) return 0;
    if (o.includes(q)) return 1;
    if (katharo(x.perigrafi).includes(q) || katharo(keimenoSyntomefsis(x.syntomefsi)) === q) return 2;
    return KATEXEI;
  };
  return mitroo.map(x => [bathmos(x), x]).filter(([b]) => b !== KATEXEI).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
}
