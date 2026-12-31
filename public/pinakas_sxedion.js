// ADR-0037: ένας πίνακας για κάθε σχέδιο. Πάχος, χρώμα και διακοπή γραμμής ανά είδος, γέμισμα και διαγράμμιση ανά υλικό.
// Τον διαβάζουν η κάτοψη μελέτης, η τομή του 3D και τα φύλλα. Αλλαγή μόνο εδώ, και το πρόγραμμα των φύλλων σταματά όσο διαφέρει το δικό του.
// Απλό script και module μαζί: <script src> ή import, και μετά globalThis.PINAKAS_SXEDION.
// Διαγράμμιση: [γωνία, βήμα σε mm χαρτιού, πάχος, χρώμα, διακοπή, διακοπή κάθε δεύτερης γραμμής]. Γωνίες με τα μάτια του αναγνώστη: 45 = /, 135 = \.
(() => {
const pinakas = {
  "grammes": {
    "efarmogi": {"lepti": 0.7, "mesaia": 1.2, "paxia": 2, "px_ana_mm": 2.36},
    "tomi_3d": {"akmes": 1, "perigramma": 3},
    "omades": [{"platos_eos": 600, "lepti": 0.13, "mesaia": 0.25, "paxia": 0.5}, {"platos_eos": 850, "lepti": 0.18, "mesaia": 0.35, "paxia": 0.7}, {"platos_eos": null, "lepti": 0.25, "mesaia": 0.5, "paxia": 1.0}],
    "min_antithesi": 4.5,
    "eidi": {
      "tomi": {"onoma": "Ό,τι κόβεται: κολόνα, τοιχίο, τοίχος, πλάκα σε τομή", "paxos": "paxia", "xroma": "#000"},
      "dokari": {"onoma": "Δοκάρι σε κάτοψη", "paxos": "mesaia", "xroma": "#4a4434"},
      "plaka": {"onoma": "Άκρη πλάκας σε κάτοψη", "paxos": "mesaia", "xroma": "#1d4f8c"},
      "zoni_plakas": {"onoma": "Αλλαγή πάχους ή στάθμης μέσα στην πλάκα", "paxos": "lepti", "xroma": "#1d4f8c", "diakopi": "2 1.2"},
      "lorida": {"onoma": "Κρυφή λωρίδα οπλισμού μέσα στην πλάκα", "paxos": "lepti", "xroma": "#c2410c", "diakopi": "1.2 .8"},
      "orato": {"onoma": "Ό,τι φαίνεται πίσω από την τομή", "paxos": "mesaia", "xroma": "#000"},
      "provoli": {"onoma": "Προβολή: κορδόνι, κρέμαση, ό,τι είναι πάνω ή κάτω από το επίπεδο", "paxos": "lepti", "xroma": "#555", "diakopi": "1.5 1"},
      "anoigma": {"onoma": "Κενό στην πλάκα", "paxos": "mesaia", "xroma": "#7a4aa0"},
      "anoigma_x": {"onoma": "Διαγώνιες κενού", "paxos": "lepti", "xroma": "#7a4aa0"},
      "opi": {"onoma": "Οπή δικτύου, με το χρώμα του δικτύου", "paxos": "paxia", "xroma": null},
      "opi_axones": {"onoma": "Σταυρός οπής", "paxos": "lepti", "xroma": null},
      "ydrorroi": {"onoma": "Τρύπα υδρορροής", "paxos": "mesaia", "xroma": "#00707a"},
      "protasi": {"onoma": "Όπως θα γίνει, δεν είναι ακόμη στο μοντέλο", "paxos": "mesaia", "xroma": "#0a7d2c", "diakopi": "3 1.3"},
      "protasi_tomi": {"onoma": "Νέο κομμένο στοιχείο", "paxos": "paxia", "xroma": "#0a7d2c", "diakopi": "3 1.3"},
      "fevgei": {"onoma": "Φεύγει από το μοντέλο", "paxos": "lepti", "xroma": "#0a7d2c", "diakopi": "2 1.2"},
      "axonas": {"onoma": "Άξονας", "paxos": "lepti", "xroma": "#a33", "diakopi": "6 1.5 1 1.5"},
      "axonas_kyklos": {"onoma": "Κύκλος άξονα", "paxos": "mesaia", "xroma": "#a33"},
      "diastasi": {"onoma": "Γραμμή διάστασης", "paxos": "lepti", "xroma": "#000"},
      "diastasi_akro": {"onoma": "Άκρο διάστασης", "paxos": "mesaia", "xroma": "#000"},
      "odigos": {"onoma": "Οδηγός ετικέτας, με το χρώμα της ετικέτας", "paxos": "lepti", "xroma": null},
      "plaisio": {"onoma": "Πλαίσιο φύλλου", "paxos": "paxia", "xroma": "#000"},
      "pinakas": {"onoma": "Γραμμές πίνακα και πινακίδας", "paxos": "lepti", "xroma": "#000"},
      "kokkino": {"onoma": "Κόκκινο: θέλει απάντηση", "paxos": "paxia", "xroma": "#b00000"},
      "allagi": {"onoma": "Εγκεκριμένη διατομή που άλλαξε σε σχέση με το μοντέλο", "paxos": "paxia", "xroma": "#0a7d2c"},
      "ravdos": {"onoma": "Ράβδος οπλισμού σε όψη, στα φύλλα οπλισμού", "paxos": "paxia", "xroma": "#000"},
      "syndetiras": {"onoma": "Συνδετήρας, στα φύλλα οπλισμού", "paxos": "mesaia", "xroma": "#000"},
      "anamoni": {"onoma": "Αναμονή οπλισμού", "paxos": "mesaia", "xroma": "#000", "diakopi": "3 1.3"},
      "fonto": {"onoma": "Φόντο: αρχιτεκτονικός τοίχος σε ξυλότυπο, σώμα σκυροδέματος σε φύλλο οπλισμού", "paxos": "lepti", "xroma": "#555"}
    }
  },
  "ylika": {
    "skyr": {"onoma": "Οπλισμένο σκυρόδεμα", "gemisma": "#6f7880", "diagrammisi": "enal", "xroma": "#000"},
    "senaz": {"onoma": "Σενάζ / πρέκι (σκυρόδεμα)", "gemisma": "#9aa2aa", "diagrammisi": "xiasti", "xroma": "#000"},
    "touvlo": {"onoma": "Οπτοπλινθοδομή", "gemisma": "#aeb6be", "diagrammisi": "135", "xroma": "#000"},
    "eps": {"onoma": "EPS με γραφίτη", "gemisma": "#f2cf5b", "diagrammisi": "kyma", "xroma": "#a87900"},
    "petro": {"onoma": "Πετροβάμβακας", "gemisma": "#f3c9a5", "diagrammisi": "kymapykno", "xroma": "#8a4b12"},
    "xps": {"onoma": "XPS", "gemisma": "#f7e39a", "diagrammisi": "xiastiarai", "xroma": "#a87900"},
    "marm": {"onoma": "Μάρμαρο", "gemisma": "#f1efe8", "diagrammisi": "60", "xroma": "#000"},
    "episr": {"onoma": "Επίστρωση / τσιμεντοκονία", "gemisma": "#e6e0d2", "diagrammisi": "stigmes", "xroma": "#000"},
    "dap": {"onoma": "Τελικό δάπεδο", "gemisma": "#c9a77c", "diagrammisi": null, "xroma": "#000"},
    "asf": {"onoma": "Ασφαλτόπανο", "gemisma": "#111", "diagrammisi": null, "xroma": "#000"},
    "fragma": {"onoma": "Φράγμα υδρατμών", "gemisma": "#7d3fa0", "diagrammisi": null, "xroma": "#7d3fa0"},
    "tzami": {"onoma": "Υαλοπίνακας", "gemisma": "#d6ecf5", "diagrammisi": null, "xroma": "#3a68b0"},
    "koufoma": {"onoma": "Προφίλ κουφώματος", "gemisma": "#fff", "diagrammisi": null, "xroma": "#3a68b0"},
    "rolo": {"onoma": "Ρολό", "gemisma": "#eef2f8", "diagrammisi": null, "xroma": "#3a68b0"},
    "metallo": {"onoma": "Μέταλλο", "gemisma": "#3b3f44", "diagrammisi": null, "xroma": "#000"},
    "xroma": {"onoma": "Επίχρισμα / χρώμα εξώστη", "gemisma": "#fff", "diagrammisi": null, "xroma": "#555"},
    "diak": {"onoma": "Διακοσμητικό στοιχείο", "gemisma": "#fff", "diagrammisi": null, "xroma": "#000"},
    "allo": {"onoma": "Άλλο", "gemisma": "#fff", "diagrammisi": null, "xroma": "#666"},
    "edaf": {"onoma": "Φυσικό έδαφος", "gemisma": "#e9dcc3", "diagrammisi": "45", "xroma": "#6b5a35"},
    "epix": {"onoma": "Επίχωση συμπυκνωμένη", "gemisma": "#f0e8d6", "diagrammisi": "stigmes", "xroma": "#6b5a35"},
    "skyra": {"onoma": "Σκύρα", "gemisma": "#d9d2c5", "diagrammisi": "stigmes", "xroma": "#5a5140"},
    "kath": {"onoma": "Σκυρόδεμα καθαριότητας", "gemisma": "#e3e1db", "diagrammisi": "45", "xroma": "#000"},
    "koito": {"onoma": "Κοιτόστρωση", "gemisma": "#8fa0ae", "diagrammisi": "enal", "xroma": "#000"},
    "steg": {"onoma": "Στεγανωτική μεμβράνη", "gemisma": "#111", "diagrammisi": null, "xroma": "#000"},
    "geo": {"onoma": "Γεωύφασμα", "gemisma": "#d0342c", "diagrammisi": null, "xroma": "#d0342c"},
    "prost": {"onoma": "Προστασία μεμβράνης", "gemisma": "#2f7d55", "diagrammisi": null, "xroma": "#1d5237"},
    "gypso": {"onoma": "Γυψοσανίδα", "gemisma": "#f3f3f3", "diagrammisi": null, "xroma": "#444"},
    "ydror": {"onoma": "Υδρορροή", "gemisma": "#c9ced4", "diagrammisi": null, "xroma": "#000"},
    "afros": {"onoma": "Αφρός / αρμός κουφώματος", "gemisma": "#f4d58a", "diagrammisi": null, "xroma": "#a87900"},
    "fer": {"onoma": "Φέρουσα μόνωση", "gemisma": "#ffd34d", "diagrammisi": "45", "xroma": "#8a6a00"},
    "takos": {"onoma": "Τάκος, προφίλ βάσης", "gemisma": "#8d99a6", "diagrammisi": null, "xroma": "#111"},
    "kolla": {"onoma": "Κόλλα, κονίαμα μαρμάρου", "gemisma": "#cfc6b2", "diagrammisi": null, "xroma": "#5a5140"},
    "wstop": {"onoma": "Ταινία στεγάνωσης αρμού", "gemisma": "#1f6fb2", "diagrammisi": null, "xroma": "#123f66"},
    "thd": {"onoma": "Θέση θερμοδιακοπής", "gemisma": "#ffe08a", "diagrammisi": "135", "xroma": "#0f7a3d"},
    "epal": {"onoma": "Επαλειφόμενη στεγάνωση", "gemisma": "#1f6fb2", "diagrammisi": null, "xroma": "#1f6fb2"}
  },
  "diagrammiseis": {
    "enal": {"grammes": [[45, 1.6, 0.13, "#000", null, "1.2 .6"]]},
    "xiasti": {"grammes": [[45, 2.2, 0.13, "#000"], [135, 2.2, 0.13, "#000"]]},
    "135": {"grammes": [[135, 2.0, 0.13, "#333"]]},
    "60": {"grammes": [[60, 1.1, 0.09, "#777"]]},
    "xiastiarai": {"grammes": [[45, 2.4, 0.09, "#a87900"], [135, 2.4, 0.09, "#a87900"]]},
    "stigmes": {"grammes": [[30, 1.1, 0.25, "#8a7f68", ".25 1.5"]]},
    "45": {"grammes": [[45, 2.0, 0.13, "#555"]], "_": "πρόταση: ο πίνακας τη ζητούσε, αλλά καμία ρουτίνα δεν τη ζωγράφιζε"},
    "kyma": {"kyma": 0.9},
    "kymapykno": {"kyma": 0.38}
  }
};
/** Οι ιδιότητες SVG μιας γραμμής: πάχος σε pixel, ίδιο σε κάθε ζουμ. Για είδη χωρίς δικό τους χρώμα, και όπου το χρώμα λέει κάτι άλλο, δίνεται xroma. */
const grammi = (eidos, xroma) => {
  const e = pinakas.grammes.eidi[eidos];
  if (!e) throw new Error(`άγνωστο είδος γραμμής: ${eidos}`);
  if (!e.xroma && !xroma) throw new Error(`το είδος «${eidos}» θέλει χρώμα`);
  const { px_ana_mm: k, ...px } = pinakas.grammes.efarmogi;
  return { stroke: xroma || e.xroma, 'stroke-width': px[e.paxos], 'vector-effect': 'non-scaling-stroke',
    ...(e.diakopi ? { 'stroke-dasharray': e.diakopi.split(' ').map(v => +(v * k).toFixed(1)).join(' ') } : {}) };
};
/** Οι οικογένειες γραμμών ενός υλικού σε μονάδες μοντέλου: { strofi: μοίρες για rotate() κατακόρυφης γραμμής, vima, xroma, diakopi, enal }. mm = πόσες μονάδες είναι 1 mm χαρτιού. */
const diagrammisi = (yliko, mm) => {
  const seira = t => (t ? t.split(' ').map(v => +(v * mm).toFixed(3)).join(' ') : null);
  const d = pinakas.diagrammiseis[pinakas.ylika[yliko].diagrammisi];
  return (d?.grammes || []).map(([gonia, vima, , xroma, diakopi, enal]) => ({ strofi: 90 - gonia, vima: +(vima * mm).toFixed(3), xroma, diakopi: seira(diakopi), enal: seira(enal) }));
};
const pagose = o => { Object.values(o).forEach(v => v && typeof v === 'object' && pagose(v)); return Object.freeze(o); };
globalThis.PINAKAS_SXEDION = Object.freeze({ ...pagose(pinakas), grammi, diagrammisi });
})();
