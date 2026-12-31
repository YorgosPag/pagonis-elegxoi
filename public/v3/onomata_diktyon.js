// ΙΔΙΟΤ-ΔΙΚΤ-01: ελληνικά ονόματα και μονάδες για τις ιδιότητες των δικτύων και των εκσκαφών (Pset του γραφείου, PGE_*).
// Συμπληρώνει το onomata_ifc.js, που το διαβάζει. Μόνο πίνακες και καθαρές συναρτήσεις.
// Η μονάδα βγαίνει από την κατάληξη του πεδίου (Mikos_m → μ.), ώστε νέο πεδίο να έχει μονάδα χωρίς αλλαγή εδώ.

/** Ομάδα ιδιοτήτων → όπως φαίνεται στην κάρτα. */
export const OMADES_DIKTYON = Object.freeze({
  PGE_Diktyo: 'Δίκτυο', PGE_Hlektrologika: 'Ηλεκτρολογικά', PGE_Kykloma: 'Κύκλωμα', PGE_Ekskafi: 'Εκσκαφή', PGE_Strosi: 'Στρώση', PGE_Typos: 'Τύπος φωτιστικού',
});

/** Κατάληξη πεδίου → μονάδα. Η μεγαλύτερη κατάληξη πρώτη. */
const KATALIKSEIS = Object.freeze([
  ['_moires', '°'], ['_l_s', 'l/s'], ['_l_min', 'l/min'], ['_l_h', 'l/h'], ['_kPa', 'kPa'], ['_C', '°C'], ['_m_s', 'm/s'], ['_kVA', 'kVA'], ['_pct', '%'], ['_mm2', 'χιλ²'], ['_mm', 'χιλ.'], ['_cm', 'εκ.'], ['_m3', 'μ³'], ['_m2', 'μ²'],
  ['_mA', 'mA'], ['_lm', 'lm'], ['_lx', 'lx'], ['_m', 'μ.'], ['_W', 'W'], ['_A', 'A'], ['_K', 'K'],
]);

/** Πεδίο → [όνομα, μονάδα, συντελεστής]. Χωρίς μονάδα εδώ → από την κατάληξη. */
export const IDIOTITES_DIKTYON = Object.freeze({
  // κατάσταση και πηγές
  Katastasi: ['Κατάσταση'], Egkrisi: ['Έγκριση'], Prosoxi: ['Προσοχή'], Paradoxi: ['Παραδοχή'], Pigi: ['Πηγή'], Pigi_antoxis: ['Πηγή παροχετευτικότητας'],
  Pigi_stathmis: ['Πηγή στάθμης φωτισμού'], Simeiosi: ['Σημείωση'], Perigrafi: ['Περιγραφή'],
  Erotisi: ['Ερώτηση'], Rotima: ['Ερώτημα'], Statikos: ['Στατικός'], Kanonas: ['Κανόνας'], Pigi_apaitiseon: ['Πηγή απαιτήσεων'], Apaiteitai_kleidoma: ['Απαίτηση, κλείδωμα'],
  Apaiteitai_7_5_1: ['Απαίτηση §7.5.1'], Apaiteitai_7_5_2: ['Απαίτηση §7.5.2'], Apaiteitai_7_5_3: ['Απαίτηση §7.5.3'], Apaiteitai_8_3_1: ['Απαίτηση §8.3.1'], Apaiteitai_8_3_2: ['Απαίτηση §8.3.2'],
  Apaiteitai_8_3_3: ['Απαίτηση §8.3.3'], Apaiteitai_8_3_4: ['Απαίτηση §8.3.4'], Apaiteitai_8_3_5: ['Απαίτηση §8.3.5'], Apaiteitai_8_3_6: ['Απαίτηση §8.3.6'],
  // πού ανήκει
  Ktirio: ['Κτίριο'], Orofos: ['Όροφος'], Akinito: ['Ακίνητο'], Diamerisma: ['Διαμέρισμα'], Perioxi: ['Περιοχή'], Stili: ['Στήλη'], Kormos: ['Κορμός'],
  Ydrorroi: ['Υδρορροή'], Pyli: ['Πύλη'], Thesi: ['Θέση'], Theseis: ['Θέσεις'], Xoros: ['Χώρος'], Pou: ['Πού'], Feron_toixio: ['Φέρον τοιχίο'], Apothiki: ['Αποθήκη'],
  // σωλήνες
  DN: ['Ονομαστική διάμετρος DN'], Diametros: ['Διάμετρος'], Diatomi: ['Διατομή'], Diastasi: ['Διάσταση'], Diataxi: ['Διάταξη'],
  D_exoteriki_mm: ['Εξωτερική διάμετρος'], D_esoteriki_mm: ['Εσωτερική διάμετρος'], Gonia_moires: ['Γωνία'],
  Klisi: ['Κλίση, ποσοστό', '%', 100], Klisi_keimeno: ['Κλίση'], Mikos_m: ['Μήκος'],
  Klisi_yp_oro: ['Κλίση υπό όρο'], Klisi_yp_oro_ok: ['Ο όρος της κλίσης καλύπτεται'], Orio_plirosis: ['Όριο πλήρωσης'], Esoteriki_diametros_m: ['Εσωτερική διάμετρος'],
  Paroxi_pros_pliri: ['Παροχή προς πλήρη', '%', 100], Epifaneiaki_paroxi_l_s: ['Παροχή από την επιφάνεια'], Senario_stathmon: ['Σενάριο στάθμης'], Vasi: ['Βάση'],
  Paroxi_l_s: ['Παροχή'], Taxytita_m_s: ['Ταχύτητα'], AWs: ['Μονάδες απορροής συσκευής', 'l/s'], SAWs: ['Άθροισμα μονάδων απορροής', 'l/s'],
  Antoxi_l_s: ['Παροχετευτικότητα'], Antoxi_6x12_l_s: ['Παροχετευτικότητα υδρορροής 6×12'], Plirosi_h_d: ['Πλήρωση ύψους', '%', 100],
  Plirosi_paroxis: ['Πλήρωση παροχής', '%', 100], Vathos_rois_m: ['Βάθος ροής'], Vroxi: ['Βροχόπτωση'], Vroxi_aixmis_l_s: ['Παροχή αιχμής βροχής'],
  Emvadon_pou_pianei_m2: ['Εμβαδόν που πιάνει στην κάτοψη'], Metavasi: ['Μετάβαση διατομής'], Metakinisi: ['Απόσταση από τη μελέτη'], Efedriko_reuma: ['Εφεδρικό ρεύμα'],
  Plithos: ['Πλήθος'], Manometriko_m: ['Μανομετρικό ύψος'], Fortio: ['Κατηγορία φορτίου'], Pyrofragi: ['Πυροφραγή'], Dielefsi: ['Διέλευση'],
  Trypa_mm: ['Τρύπα'], Eidos: ['Είδος'], Grammi: ['Γραμμή'], Ypodoxeas: ['Υποδοχέας'], Ypo_piesi: ['Υπό πίεση'], Protypo: ['Πρότυπο'], Eleytheros_xoros: ['Ελεύθερος χώρος'],
  Qs_l_s: ['Παροχή λυμάτων Qs'], Qp_l_s: ['Παροχή άντλησης Qp'], Plirosi_Qs_syn_Qp: ['Πλήρωση παροχής, Qs και Qp', '%', 100], Paroxi_antlias_l_s: ['Παροχή αντλίας'],
  Ptosi_mm: ['Πτώση'], Anoigma_mm: ['Άνοιγμα'], Anoigma_min_mm2: ['Ελάχιστο άνοιγμα'], Esoteriko_m: ['Εσωτερικές διαστάσεις (μ.)'], Skalopatia: ['Σκαλοπάτια'],
  Dapedo: ['Δάπεδο'], Dromos: ['Δρόμος'], Apostasi_apo_osmopagida_m: ['Απόσταση από την οσμοπαγίδα'], Ypsos_apomonosis_mm: ['Ύψος απομόνωσης'], Ammopagida_m: ['Αμμοπαγίδα'], Anypsosi_membranis_m: ['Ανύψωση μεμβράνης'],
  Pano_apo_stegi_m: ['Πάνω από τη στέγη'], Perithorio_os_sxara_m: ['Περιθώριο ως τη σχάρα'], Yperypsosi_cm: ['Υπερύψωση'],
  // ύδρευση
  Ypsos_apo_dapedo_m: ['Ύψος από το δάπεδο'], Exypiretei_kai: ['Εξυπηρετεί και'], Monosi_mm: ['Πάχος μόνωσης'], D_me_monosi_mm: ['Διάμετρος με τη μόνωση'],
  Metrites: ['Μετρητές'], Exodoi: ['Έξοδοι συλλέκτη'], Diametros_m: ['Διάμετρος'], Ekroi_asfalistikis: ['Εκροή ασφαλιστικής βαλβίδας'],
  // θέρμανση και ενδοδαπέδια
  Fyllo: ['Φύλλο'], Vima_cm: ['Βήμα'], Thermokrasia_prosagogis_C: ['Θερμοκρασία προσαγωγής'], Thermokrasia_epistrofis_C: ['Θερμοκρασία επιστροφής'], Thermokrasia_dapedou_C: ['Θερμοκρασία δαπέδου'],
  Paroxi_l_min: ['Παροχή'], Paroxi_l_h: ['Παροχή'], Ptosi_piesis_kPa: ['Πτώση πίεσης'], Isxys_apolleion_W: ['Ισχύς απωλειών'], Ypsos_podion_m: ['Ύψος ποδιών'],
  // στάθμες
  Ano_akro_m: ['Στάθμη πάνω άκρου'], Kato_akro_m: ['Στάθμη κάτω άκρου'], Pythmenas_ananti_m: ['Πυθμένας ανάντη'], Pythmenas_katanti_m: ['Πυθμένας κατάντη'],
  Pythmenas_apolyto_m: ['Απόλυτη στάθμη πυθμένα'], Pythmenas_montelou_m: ['Στάθμη πυθμένα στο μοντέλο'], Stathmi_ano_m: ['Πάνω στάθμη'], Stathmi_pano_m: ['Πάνω στάθμη'],
  Stathmi_kato_m: ['Κάτω στάθμη'], Stathmi_apolixis_m: ['Στάθμη απόληξης'], Stathmi_pythmena_m: ['Στάθμη πυθμένα'], Stathmi_rois_m: ['Στάθμη ροής'],
  Stathmi_skepis_m: ['Στάθμη καλύμματος'], Stathmi_yperypsosis_m: ['Στάθμη υπερύψωσης'], Koryfi_thilias_m: ['Κορυφή θηλιάς'],
  Stathmi_nerou_m: ['Στάθμη νερού'], Stathmi_kalymmatos_m: ['Στάθμη καλύμματος'], Stathmi_kalymmatos_apolyti_m: ['Απόλυτη στάθμη καλύμματος'],
  Pythmenas_eisodou_m: ['Πυθμένας εισόδου'], Pythmenas_exodou_m: ['Πυθμένας εξόδου'], Pythmenas_exodou_apolytos_m: ['Απόλυτη στάθμη πυθμένα εξόδου'],
  Vathos_roi_m: ['Βάθος ροής'], Vathos_pythmena_paradoxi_m: ['Βάθος πυθμένα, παραδοχή'], Axonas_m: ['Στάθμη άξονα'], Axonas_apolytos_m: ['Απόλυτη στάθμη άξονα'],
  // διαστάσεις
  Platos_m: ['Πλάτος'], Platos_cm: ['Πλάτος'], Vathos_m: ['Βάθος'], Vathos_cm: ['Βάθος'], Vathos_megisto_m: ['Μέγιστο βάθος'], Vathos_meso_m: ['Μέσο βάθος'],
  Vathos_elaxisto_m: ['Ελάχιστο βάθος'], Vathos_pato_m: ['Βάθος πυθμένα'], Xoma_pano_min_m: ['Ελάχιστο χώμα από πάνω'], Apostasi_m: ['Απόσταση'], Vathos_apo_fysiko_megisto_m: ['Μέγιστο βάθος από φυσικό έδαφος'], Ypsos_m: ['Ύψος'], Ypsos_kentrou_m: ['Ύψος κέντρου'], Ypsos_kato_apo_solina_m: ['Ύψος κάτω από τον σωλήνα'],
  Ypsos_apo_edafos_m: ['Ύψος από το έδαφος'], Emvadon_m2: ['Εμβαδόν'], Emvado_m2: ['Εμβαδόν'], Memvrani_m2: ['Μεμβράνη'], Paxos_m: ['Πάχος'], Paxos_megisto_m: ['Μέγιστο πάχος'], Paxos_meso_m: ['Μέσο πάχος'],
  // εκσκαφές και στρώσεις
  Ogkos_m3: ['Όγκος'], Ogkos_sympagis_m3: ['Όγκος συμπαγής'], Ogkos_xalaros_m3: ['Όγκος χαλαρός'], Ogkos_katharos_m3: ['Όγκος καθαρός'], Ogkos_stereou_m3: ['Όγκος στερεού'],
  Ogkos_stroseon_mesa_m3: ['Όγκος στρώσεων μέσα'], Epiplisma: ['Συντελεστής επιπλήσματος'], Sympyknosi: ['Συμπύκνωση'], Pano_epifaneia: ['Πάνω επιφάνεια'], Kalyptei: ['Καλύπτει'],
  // ηλεκτρολογικά
  Kykloma: ['Κύκλωμα'], Kyklomata: ['Κυκλώματα'], Pinakas: ['Πίνακας'], Kalodio: ['Καλώδιο'], Paroxi: ['Παροχή'], Shmeia: ['Σημεία'], Faseis: ['Φάσεις'], Seires_DIN: ['Σειρές DIN'],
  Asfaleia_A: ['Ασφάλεια'], MCB: ['Μικροαυτόματος'], RCD: ['Ρελέ διαφυγής'], Diaforiko_mA: ['Ρελέ διαφυγής'], Revma_A: ['Ρεύμα'], I_A: ['Ρεύμα'], Ptosi_tasis_pct: ['Πτώση τάσης'],
  W: ['Ισχύς', 'W'], Isxys_W: ['Ισχύς'], Isxys_kVA: ['Ισχύς'], Isxys_sxediasmou_W: ['Ισχύς σχεδιασμού'], Isxys_perivallontos_xorou_W: ['Ισχύς γραμμών περιβάλλοντος χώρου'],
  Mikos_max_m: ['Μακρύτερη διαδρομή ως σημείο'], Mikos_xaraxis_m: ['Μήκος χάραξης'], Mikos_prometrisis_m: ['Μήκος προμέτρησης'], Orio_90m_ok: ['Μέσα στο όριο των 90 μ.'], Enoseis: ['Ενώσεις'],
  Koino_xantaki: ['Κοινό χαντάκι'], Syndesi: ['Σύνδεση'], Prostasia: ['Βαθμός προστασίας'], Roi_lm: ['Φωτεινή ροή'], Xroma_K: ['Θερμοκρασία χρώματος'], Stathmi_stoxos_lx: ['Στόχος φωτισμού'],
  Fotismos_asfaleias: ['Φωτισμός ασφαλείας'], Asfaleia_lm: ['Ροή ασφαλείας'], Aktina_m: ['Ακτίνα κάλυψης'],
  Dromoi: ['Δρόμοι διακόπτη'], Ale_retour: ['Αλέ ρετούρ'], Oudeteros_sto_kouti: ['Ουδέτερος στο κουτί'], Topothetisi: ['Τοποθέτηση'], Omada: ['Ομάδα'], Epifaneia: ['Επιφάνεια'],
  Kodikos: ['Κωδικός'], Diaforikos: ['Διαφορικός διακόπτης'], Paratirisi: ['Παρατήρηση'], Pachos_toixou_m: ['Πάχος τοίχου'],
});

/** Ό,τι φαίνεται μόνο με «Τεχνικά πεδία»: παράμετροι σχεδίασης των φωτιστικών, η έτοιμη ετικέτα των μετρήσεων και τα GlobalId άλλων στοιχείων. */
export const einaiTexnikiDiktyou = (omada, onoma = '') => omada === 'PGE_Typos' || (Object.hasOwn(OMADES_DIKTYON, omada) && (onoma === 'Etiketa' || onoma.endsWith('_GlobalId')));

/** Το όνομα ενός πεδίου δικτύου, ή undefined όταν η ομάδα δεν είναι δικτύου ή το πεδίο είναι άγνωστο. */
export const onomaDiktyou = (omada, onoma) => (Object.hasOwn(OMADES_DIKTYON, omada) && Object.hasOwn(IDIOTITES_DIKTYON, onoma) ? IDIOTITES_DIKTYON[onoma][0] : undefined);

/** Μονάδα και συντελεστής ενός πεδίου δικτύου → [μονάδα, συντελεστής]. */
export function monadaDiktyou(onoma) {
  const x = Object.hasOwn(IDIOTITES_DIKTYON, onoma) ? IDIOTITES_DIKTYON[onoma] : [];
  return [x[1] ?? KATALIKSEIS.find(([k]) => String(onoma).endsWith(k))?.[1] ?? '', x[2] ?? 1];
}
