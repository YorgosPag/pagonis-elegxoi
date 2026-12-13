# Έλεγχοι έργου: ιδιωτική σελίδα

Σελίδα με τους ελέγχους ενός οικοδομικού έργου (ΝΟΚ, δόμηση, κατόψεις). Τα δεδομένα τα βλέπουν μόνο οι λογαριασμοί Google που έχουν εγκριθεί για το συγκεκριμένο έργο.

- Σύνδεσμος: `https://pagonis-elegxoi.web.app/?ergo=kolokytha`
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
node scripts/anevasma.mjs kolokytha
```

Ανεβάζει όλα τα αρχεία μαζί, τα διαβάζει πίσω και τα συγκρίνει με τα τοπικά. Νέοι έλεγχοι (`elegxos_<νέος>.js`) ανεβαίνουν μόνοι τους, αρκεί να είναι στη λίστα `arxeia` του `ergo.js`. Με `--elegxos` στο τέλος κάνει μόνο έλεγχο, χωρίς να ανεβάσει.

## Αυτόματο ανέβασμα και κουμπί

Εγκατάσταση μία φορά: διπλό κλικ στο `EGKATASTASI_ANEVASMATOS.cmd` (χωρίς δικαιώματα διαχειριστή). Φτιάχνει:

- **Αυτόματο ανέβασμα κάθε 10 λεπτά** (Task Scheduler: `Pagonis\Anevasma elegxon`, μόνο όσο είσαι συνδεδεμένος στα Windows, χωρίς παράθυρο). Ανεβάζει **μόνο ό,τι άλλαξε**: δεδομένα με το `anevasma.mjs` (με επαλήθευση), σελίδα με `viewer.mjs` + deploy μόνο του hosting. Περιμένει τα αρχεία να μην έχουν αλλάξει 2 λεπτά, ώστε να μην ανέβει μισή έκδοση.
- **Κουμπί «Ανέβασμα ελέγχων»** στην επιφάνεια εργασίας: το ίδιο, τώρα (`node scripts/sygxronismos.mjs --tora`).

Το «άλλαξε;» κρίνεται τοπικά (sha256 του τελευταίου επιτυχημένου ανεβάσματος στο `.katastasi/`), χωρίς ανάγνωση της βάσης· έτσι το αυτόματο δεν τρώει το μηνιαίο όριο λήψεων του Spark. Αποτέλεσμα (και κάθε σφάλμα, ακόμη και πριν από το ανέβασμα): `.katastasi/istoriko.log` και `_ANEVASMA_KATASTASI.txt` στον φάκελο του έργου. Αν γράφει σφάλμα σύνδεσης: `firebase login --reauth` και μετά το κουμπί. Και ένα χαλασμένο `config.json` φαίνεται στο αρχείο κατάστασης κάθε έργου (από τους φακέλους του τελευταίου σωστού γύρου, `.katastasi/fakeloi.json`)· deploy της σελίδας που απέτυχε ξαναδοκιμάζεται σε κάθε γύρο ώσπου να πετύχει. Δίχτυ ασφαλείας: και οποιοδήποτε απρόβλεπτο σφάλμα (π.χ. κλειδαριά που δεν φτιάχνεται λόγω δικαιωμάτων ή γεμάτου δίσκου) γράφεται στο αρχείο κατάστασης· «τρέχει ήδη» σημαίνει μόνο ότι υπάρχει η κλειδαριά. Το ανέβασμα σταματά σιωπηλά μόνο αν δεν φαίνεται ούτε ο φάκελος του έργου (τότε δεν υπάρχει πού να γραφτεί).

Αν αλλάξει το `ΕΛΕΓΧΟΙ.html`, αλλάζει και το `public/index.html` (για commit). Αφαίρεση: `schtasks /Delete /TN "Pagonis\Anevasma elegxon" /F` και σβήσιμο του εικονιδίου.

## Χρήστες

```
node scripts/prosvasi.mjs kolokytha lista
node scripts/prosvasi.mjs kolokytha prosthese onoma@gmail.com
node scripts/prosvasi.mjs kolokytha afairese  onoma@gmail.com
```

Τα email γίνονται μόνα τους μικρά γράμματα. Η αφαίρεση ισχύει από το επόμενο άνοιγμα της σελίδας.

## Νέο έργο

1. Πρόσθεσε το έργο και τον φάκελό του στο `config.json`. Το όνομα είναι ίδιο με το `id` του `ergo.js`. Η σελίδα (`public/index.html`) είναι μία για όλα τα έργα και φτιάχνεται από το `ΕΛΕΓΧΟΙ.html` του έργου `"selida"` του `config.json` (σήμερα `kolokytha`)· με πολλά έργα χωρίς `"selida"`, το αυτόματο ανέβασμα ανεβάζει μόνο τα δεδομένα.
2. `node scripts/anevasma.mjs <έργο>`
3. `node scripts/prosvasi.mjs <έργο> prosthese <email>` για κάθε άνθρωπο.
4. Σύνδεσμος: `https://pagonis-elegxoi.web.app/?ergo=<έργο>`

## Όταν αλλάξει ο viewer

```
node scripts/viewer.mjs kolokytha
firebase deploy --only hosting --project pagonis-elegxoi
```

Το πρώτο ξαναφτιάχνει το `public/index.html` από το `ΕΛΕΓΧΟΙ.html`, αλλάζοντας μόνο τον φορτωτή. Μην αλλάζεις το `index.html` με το χέρι.

Όταν αλλάξουν οι κανόνες: `firebase deploy --only database --project pagonis-elegxoi`

## Εγκατάσταση σε νέο υπολογιστή

1. Node 22 ή νεότερο, Firebase CLI (`firebase login`) και [gitleaks](https://github.com/gitleaks/gitleaks/releases).
2. `git config core.hooksPath .githooks` για τον έλεγχο μυστικών πριν από κάθε commit.

## Ασφάλεια

- Κανένα μυστικό στο repository: ούτε service account, ούτε token, ούτε `.env`.
- Κανένα νέο API key, καμία Cloud Function, κανένα billing.
- Οι ρυθμίσεις Firebase έρχονται από το Hosting (`/__/firebase/init.json`) και δεν γράφονται στον κώδικα.
