# Έλεγχοι έργου: ιδιωτική σελίδα

Σελίδα με τους ελέγχους ενός οικοδομικού έργου (ΝΟΚ, δόμηση, κατόψεις). Τα δεδομένα τα βλέπουν μόνο οι λογαριασμοί Google που έχουν εγκριθεί για το συγκεκριμένο έργο.

- Σύνδεσμος: `https://pagonis-elegxoi.web.app/?ergo=<ergo>`
- Firebase project: `pagonis-elegxoi`, πλάνο Spark, **χωρίς billing**. Δεν συνδέουμε ποτέ billing.
- Δεν έχει καμία σχέση με το Nestor.

## Πώς δουλεύει

| Πού | Τι |
|---|---|
| Hosting (δημόσιο) | Μόνο ο viewer, χωρίς κανένα δεδομένο έργου |
| Realtime Database | Τα δεδομένα, στο `/erga/<έργο>` |
| `/epitrepomenoi/<έργο>/<email>` | Ποιος βλέπει ποιο έργο |

Κάθε αρχείο δεδομένων αποθηκεύεται ως **ένα κείμενο JSON**, επειδή η βάση σβήνει τα `null` και τους κενούς πίνακες. Από τη σελίδα δεν γράφεται τίποτα.

## Ανέβασμα δεδομένων

```
node scripts/anevasma.mjs <ergo>
```

Ανεβάζει όλα τα αρχεία μαζί, τα διαβάζει πίσω και τα συγκρίνει με τα τοπικά. Νέοι έλεγχοι (`elegxos_<νέος>.js`) ανεβαίνουν μόνοι τους, αρκεί να είναι στη λίστα `arxeia` του `ergo.js`. Με `--elegxos` στο τέλος κάνει μόνο έλεγχο, χωρίς να ανεβάσει.

## Αυτόματο ανέβασμα και κουμπί

Εγκατάσταση μία φορά: διπλό κλικ στο `EGKATASTASI_ANEVASMATOS.cmd` (χωρίς δικαιώματα διαχειριστή). Φτιάχνει:

- **Αυτόματο ανέβασμα, έλεγχος κάθε 1 λεπτό** (Task Scheduler: `Pagonis\Anevasma elegxon`, μόνο όσο είσαι συνδεδεμένος στα Windows, χωρίς παράθυρο). Ανεβάζει **μόνο ό,τι άλλαξε**: δεδομένα με το `anevasma.mjs` (με επαλήθευση), σελίδα με `viewer.mjs` + deploy μόνο του hosting. Ανεβάζει 30″ μετά την τελευταία αλλαγή, και μόνο αφού περάσουν οι έλεγχοι όλων όσων άλλαξαν (δεδομένα, μελέτες, μοντέλο 3D), ώστε να μην ανέβει μισή έκδοση. Αν αποτύχει, ξαναδοκιμάζει τα ίδια αρχεία κάθε 10 λεπτά· με νέα αλλαγή ή με το κουμπί, αμέσως.
- **Κουμπί «Ανέβασμα ελέγχων»** στην επιφάνεια εργασίας: το ίδιο, τώρα (`node scripts/sygxronismos.mjs --tora`).

Το «άλλαξε;» κρίνεται τοπικά (sha256 του τελευταίου επιτυχημένου ανεβάσματος στο `.katastasi/`), χωρίς ανάγνωση της βάσης· έτσι το αυτόματο δεν τρώει το μηνιαίο όριο λήψεων του Spark. Αποτέλεσμα (και κάθε σφάλμα, ακόμη και πριν από το ανέβασμα): `.katastasi/istoriko.log` και `_ANEVASMA_KATASTASI.txt` στον φάκελο του έργου. Αν γράφει σφάλμα σύνδεσης: `firebase login --reauth` και μετά το κουμπί. Και ένα χαλασμένο `config.json` φαίνεται στο αρχείο κατάστασης κάθε έργου (από τους φακέλους του τελευταίου σωστού γύρου, `.katastasi/fakeloi.json`)· deploy της σελίδας που απέτυχε ξαναδοκιμάζεται κάθε 10 λεπτά ώσπου να πετύχει. Δίχτυ ασφαλείας: και οποιοδήποτε απρόβλεπτο σφάλμα (π.χ. κλειδαριά που δεν φτιάχνεται λόγω δικαιωμάτων ή γεμάτου δίσκου) γράφεται στο αρχείο κατάστασης· «τρέχει ήδη» σημαίνει μόνο ότι υπάρχει η κλειδαριά. Το ανέβασμα σταματά σιωπηλά μόνο αν δεν φαίνεται ούτε ο φάκελος του έργου (τότε δεν υπάρχει πού να γραφτεί).

Αν αλλάξει το `ΕΛΕΓΧΟΙ.html`, αλλάζει και το `public/index.html` (για commit). Αφαίρεση: `schtasks /Delete /TN "Pagonis\Anevasma elegxon" /F` και σβήσιμο του εικονιδίου.

## Κάτοψη μελέτης ακινήτου

Δεύτερη σελίδα, με την ίδια σύνδεση Google και τον ίδιο έλεγχο πρόσβασης ανά έργο:

- Σύνδεσμος: `https://pagonis-elegxoi.web.app/meleti.html?ergo=<ergo>&akinito=<κωδικός ακινήτου>`
- Η σελίδα (`public/meleti.html`) είναι μία για όλα τα ακίνητα και δεν έχει δεδομένα. Φτιάχνεται από το `meleti.html` του φακέλου μελετών (`"meletes"` στο `config.json`) με `node scripts/meleti.mjs <ergo>`, που προσθέτει μόνο την οθόνη σύνδεσης και το `meleti-fortotis.js`. Μην αλλάζεις το `public/meleti.html` με το χέρι.
- Δεδομένα: κάθε `<κωδικός>.json` του φακέλου μελετών γίνεται `/meletes/<έργο>/<κλειδί>` (κλειδί = κωδικός με «.» → «_»), ως **ένα κείμενο** μαζί με sha256. Η σελίδα ελέγχει το sha256 πριν δείξει τη μελέτη.
- Ανέβασμα με το χέρι: `node scripts/meletes.mjs <ergo>` (ανέβασμα + ανάγνωση πίσω + σύγκριση). Με `--elegxos` μόνο έλεγχος.
- Το αυτόματο ανέβασμα βλέπει και τον φάκελο μελετών: `*.json` → βάση, `meleti.html` → σελίδα + deploy του hosting. Έργο χωρίς `"meletes"` στο `config.json` δεν έχει μελέτες· αν αφαιρεθεί το `"meletes"`, δεν σβήνεται τίποτα από τη βάση.

## Σχέδια άδειας

Τρίτη σελίδα (`public/sxedia.html`), με την ίδια σύνδεση Google και τον ίδιο έλεγχο πρόσβασης ανά έργο (ADR-0019):

- Σύνδεσμος: `https://pagonis-elegxoi.web.app/sxedia.html?ergo=<ergo>&sxedio=<id>`. Χωρίς `sxedio` ανοίγει η λίστα, που είναι και κατάλογος ελέγχου: όσα απαιτούνται και δεν υπάρχουν φαίνονται «Λείπει», με μέτρηση «Ν από Μ έτοιμα».
- Πηγή: ο φάκελος `"sxedia"` του έργου στο `config.json` (προαιρετικός) με το `sxedia_index.json` και τα `.svg`.
- Σχήμα (`public/sxedia-koina.js`, κοινό για script και σελίδα): `{ v: 1, sxedia: [{ id, eidos, kodikos, onoma, klimaka, katastasi, anatheorisi, imerominia, pigi, nomos, arxeio, sha256, bytes }] }`
  - `eidos`: `kalypsi`, `topografiko`, `perivallon`, `katopsi`, `opsi`, `tomi`, `apeikonisi_3d`, `leptomereia`
  - `katastasi`: `etoimo`, `proxeiro`, `leipei`. Με `leipei` τα `arxeio`, `sha256`, `bytes` είναι `null`· αλλιώς είναι υποχρεωτικά, μαζί με το `pigi`
  - `id`: λατινικά, αριθμοί, `_` και `-`, έως 60, μοναδικό, όχι `index`· `imerominia`: ΕΕΕΕ-ΜΜ-ΗΗ ή `null`· `arxeio`: σκέτο όνομα `.svg`
- Κάθε SVG είναι αυτόνομο: κάτω από 10 MB, UTF-8, με `xmlns` και διαστάσεις, χωρίς script, `foreignObject` ή εξωτερικές αναφορές. Με `width` / `height` σε mm η εκτύπωση βγαίνει στο μέγεθος του φύλλου.
- Βάση: `/sxedia/<έργο>/index` = `{sha, json}` και `/sxedia/<έργο>/<id>` = `{sha, svg}`. Η σελίδα ελέγχει το sha256 και κατεβάζει μόνο το σχέδιο που ανοίγει.
- Ανέβασμα με το χέρι: `node scripts/sxedia.mjs <ergo>` (μία εγγραφή + ανάγνωση πίσω + σύγκριση). Με `--elegxos` μόνο έλεγχος, χωρίς σύνδεση· με `--elegxos-vasis` και απέναντι στη βάση, χωρίς εγγραφή.
- Η εγγραφή αντικαθιστά όλα τα σχέδια του έργου. Αν το νέο ευρετήριο δεν έχει κάποια λεπτομέρεια για συνεργείο ή κάποια έγκριση που υπάρχει τώρα στη βάση, το ανέβασμα (και το αυτόματο) σταματά και τις ονομάζει. Αν αυτό είναι το ζητούμενο: `node scripts/sxedia.mjs <ergo> --afairesi-leptomereion`.
- Το αυτόματο ανέβασμα βλέπει και αυτόν τον φάκελο. Αν αφαιρεθεί το `"sxedia"` από το `config.json`, δεν σβήνεται τίποτα από τη βάση.
- Πριν από το πρώτο ανέβασμα ανεβαίνουν οι κανόνες της βάσης: `firebase deploy --only database --project pagonis-elegxoi`.

## Λεπτομέρειες

Σελίδα `public/leptomereies.html` για τα σχέδια που δίνονται στα συνεργεία (ADR-0029). Ίδιος φάκελος, ίδιο ευρετήριο και ίδιο ανέβασμα με τα «Σχέδια άδειας»:

- Σύνδεσμος: `https://pagonis-elegxoi.web.app/leptomereies.html?ergo=<ergo>&sxedio=<id>`. Τα φίλτρα γράφονται στη διεύθυνση, π.χ. `&f_synergeio=ktistes&f_ktirio=Α`.
- Σχέδιο για συνεργείο έχει στο `sxedia_index.json` και το πεδίο `kataskevi` (σχήμα: `public/leptomereies-koina.js`): `{ synergeia: [], katigoria, ktiria: [], orofoi: [], thesi, montela: [{ ktirio, arxeio, sha256 }], egkrisi }`
  - `synergeia`: ένα ή περισσότερα από `mpeta`, `ktistes`, `sovades`, `monoseis`, `koufomata`, `sideras`, `plakas`, `ydraylikos`, `ilektrologos`, `stegi`, `perifraxi`, `ekskafes`
  - `katigoria`: ένα από `koufomata`, `stegi`, `toixoi`, `dapeda`, `skales`, `mpeta`, `ydraylika`, `ilektrologika`, `perivallon`
  - `orofoi`: `-1`, `0`, `1`, …, `st`· κενό = όλοι. `montela`: τα IFC από τα οποία βγήκε το σχέδιο
    Κάθε κτίριο του `ktiria` θέλει το δικό του IFC στο `montela`
  - `egkrisi`: `null`, ή `{ onoma, imerominia, sha256 }` με το sha256 του ίδιου του φύλλου
- Πορεία ενός φύλλου: `P01`, `P02`, … = «ΠΡΟΧΕΙΡΟ». Το τελικό βγαίνει ως `C01` χωρίς `egkrisi` και η σελίδα το δείχνει «ΠΡΟΣ ΕΓΚΡΙΣΗ». Μόλις ο ιδιοκτήτης το εγκρίνει, συμπληρώνεται μόνο το `egkrisi`: το αρχείο δεν ξαναβγαίνει, άρα στο συνεργείο πηγαίνει ακριβώς ό,τι είδε. Φύλλο `C..` που γράφει μέσα του «ΠΡΟΧΕΙΡΟ» δεν ανεβαίνει.
- Με `eidos: "kataskevi"` το σχέδιο φαίνεται μόνο εδώ και `katastasi` είναι `proxeiro` ώσπου να εγκριθεί, μετά `etoimo`. Με `leptomereia` φαίνεται και στα «Σχέδια άδειας», με την ίδια σήμανση πάνω του· εκεί η `katastasi` λέει μόνο για την άδεια.
- Το SVG δηλώνει `width` και `height` σε mm και αφήνει κενά τα 10 mm πάνω και κάτω, έξω από το πλαίσιο: εκεί γράφει η σελίδα κατάσταση, κωδικό, αναθεώρηση και πότε έγινε ο έλεγχος. Δεν έχει `<style>` ούτε τίποτα μετά το `</svg>`.
- **Σειρά όταν αλλάζει το σχήμα του ευρετηρίου** (νέο `eidos`, νέο πεδίο): πρώτα merge και επιβεβαίωση ότι ο κώδικας είναι ζωντανός, μετά το πακέτο στον φάκελο. Το αυτόματο ανέβασμα γράφει τη βάση πριν από τη σελίδα, και η παλιά σελίδα απορρίπτει ευρετήριο που δεν ξέρει: τα «Σχέδια άδειας» δεν θα άνοιγαν.

## Χιλιοστά

Τέταρτη σελίδα (`public/xiliosta.html`), με την ίδια σύνδεση και τον ίδιο έλεγχο πρόσβασης ανά έργο (ADR-0025). Δείχνει, δεν υπολογίζει:

- Σύνδεσμος: `https://pagonis-elegxoi.web.app/xiliosta.html?ergo=<ergo>&pinakas=<1…5>`.
- Πηγή: το αρχείο `"xiliosta"` του έργου στο `config.json` (προαιρετικό), δηλαδή η έξοδος `--json` της εντολής `xiliosta` του pagonis-bim, αυτούσια.
- Βάση: `/xiliosta/<έργο>` = `{sha, json, anevike}`. Script και σελίδα ελέγχουν το ίδιο σχήμα (`public/xiliosta-koina.js`)· ό,τι δεν στέκει ούτε ανεβαίνει ούτε φαίνεται.
- Έλεγχος χωρίς σύνδεση: `node scripts/xiliosta.mjs <ergo> --elegxos`. Ανέβασμα: το ίδιο χωρίς `--elegxos`. Το αυτόματο ανέβασμα δεν το αγγίζει.
- Πριν από το πρώτο ανέβασμα ανεβαίνουν οι κανόνες της βάσης: `firebase deploy --only database --project pagonis-elegxoi`.

## Χρήστες

```
node scripts/prosvasi.mjs <ergo> lista
node scripts/prosvasi.mjs <ergo> prosthese onoma@gmail.com
node scripts/prosvasi.mjs <ergo> afairese  onoma@gmail.com
```

Τα email γίνονται μόνα τους μικρά γράμματα. Η αφαίρεση ισχύει από το επόμενο άνοιγμα της σελίδας.

## Νέο έργο

1. Πρόσθεσε το έργο και τον φάκελό του στο τοπικό `config.local.json` (εκτός git· πρότυπο: `config.example.json`, ADR-0012). Το όνομα είναι ίδιο με το `id` του `ergo.js`. Η σελίδα (`public/index.html`) είναι μία για όλα τα έργα και φτιάχνεται από το `ΕΛΕΓΧΟΙ.html` του έργου `"selida"` του `config.json`· με πολλά έργα χωρίς `"selida"`, το αυτόματο ανέβασμα ανεβάζει μόνο τα δεδομένα.
2. `node scripts/anevasma.mjs <έργο>`
3. `node scripts/prosvasi.mjs <έργο> prosthese <email>` για κάθε άνθρωπο.
4. Σύνδεσμος: `https://pagonis-elegxoi.web.app/?ergo=<έργο>`

## Όταν αλλάξει ο viewer

```
node scripts/viewer.mjs <ergo>
firebase deploy --only hosting --project pagonis-elegxoi
```

Το πρώτο ξαναφτιάχνει το `public/index.html` από το `ΕΛΕΓΧΟΙ.html`, αλλάζοντας μόνο τον φορτωτή. Μην αλλάζεις το `index.html` με το χέρι.

Όταν αλλάξουν οι κανόνες: `firebase deploy --only database --project pagonis-elegxoi`

## Εγκατάσταση σε νέο υπολογιστή

1. Node 24 (ίδια έκδοση με τα workflows· η 22 δεν συνιστάται για τα τεστ), Firebase CLI (`firebase login`) και [gitleaks](https://github.com/gitleaks/gitleaks/releases).
2. `git config core.hooksPath .githooks` για τον έλεγχο μυστικών πριν από κάθε commit.

## Ασφάλεια

- Κανένα μυστικό στο repository: ούτε service account, ούτε token, ούτε `.env`.
- Κανένα νέο API key, καμία Cloud Function, κανένα billing.
- Οι ρυθμίσεις Firebase έρχονται από το Hosting (`/__/firebase/init.json`) και δεν γράφονται στον κώδικα.

Αλλαγή σελίδας (ΑΝΕΒ-02): ό,τι αφορά τον viewer 3D → μόνο `public/v3/*.js` (ανεβαίνει όπως είναι)· νέο κουμπί του viewer σε υπάρχον δοχείο (π.χ. `#v3emf`) → γραμμή στο `public/v3/koumpia_viewer.json`, που ο `viewer.mjs` βάζει στη σελίδα όταν λείπει από το `ΕΛΕΓΧΟΙ.html`· οτιδήποτε άλλο μέσα στη σελίδα (κουμπιά, δοχεία) → μπάλωμα προς τον Claude στο `ΑΠΟ_VSCODE\ΠΡΟΣ_CLAUDE_ΕΛΕΓΧΟΙ_ΜΠΑΛΩΜΑ_…`. Το `public/index.html` και το `public/meleti.html` είναι παραγόμενα: PR που τα αλλάζει αποτυγχάνει (έλεγχος `paragogo`), εκτός από ετικέτα `paragogi` όταν το commit είναι ακριβώς η έξοδος του `viewer.mjs` / `meleti.mjs`. Ο `viewer.mjs` σταματά, χωρίς deploy, αν λείπει από τη σελίδα κάτι από το `public/v3/apaitoumena_dom.json`.
