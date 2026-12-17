# Κανόνες για κάθε βοηθό (Claude, βοηθός του VS Code, οποιοσδήποτε άλλος)

Απαντάς πάντα στα ελληνικά. Το repository είναι ιδιωτικό (`YorgosPag/pagonis-elegxoi`) και δεν έχει καμία σχέση με το Nestor.

## Ροή εργασίας (ΡΟΗ-01)

**Εισιτήριο → κλάδος → PR → έλεγχοι → έγκριση → merge.**

1. Κάθε εργασία = **εισιτήριο** (issue) με κωδικό (π.χ. ΑΝΕΒ-01), από το πρότυπο «Εργασία».
2. Δουλειά σε **κλάδο**, ποτέ κατευθείαν στο `main`. Αν ο φάκελος `C:\pagonis-elegxoi` χρησιμοποιείται από το αυτόματο ανέβασμα, δουλεύεις σε ξεχωριστό `git worktree`, όχι με checkout εκεί.
3. **PR** με το πρότυπο: `Closes #n`, «Τι άλλαξε» (φτάνει ως περίληψη στο Telegram), δοκιμές, λίστα ελέγχου.
4. **Έλεγχοι** (`.github/workflows/elegxoi-pr.yml`): gitleaks, κανένα αρχείο μοντέλου στο `public/`, `node --check`, τεστ.
5. **Έγκριση** μόνο από τον Γιώργο: κουμπί στο προσωπικό του Telegram (ή merge από το GitHub Mobile). Ο βοηθός **δεν** κάνει merge.
   Το ίδιο bot εξυπηρετεί **και** το `YorgosPag/pagonis-bim` (BLD-03): ο κωδικός του repository ταξιδεύει μέσα στο κουμπί (`APOTHETIRIA` στο `scripts/egkriseis_koina.mjs`· κουμπί χωρίς κωδικό = pagonis-elegxoi). Νέο repository = νέα γραμμή εκεί, με PR — κουμπί με άγνωστο κωδικό απορρίπτεται.
6. **Merge** μόνο με πράσινους ελέγχους, από το `scripts/egkriseis_telegram.mjs` (ίχνος: σχόλιο «Εγκρίθηκε από Γιώργο Παγώνη μέσω Telegram, <ημερομηνία ώρα>» + ετικέτα `egkrithike`).
   **Πύλη ελέγχου (ΠΥΛΗ-01):** merge **μόνο** με την ετικέτα `elegxthike-claude`, που τη βάζει ο Claude όταν ο έλεγχός του είναι «δεκτό»· χωρίς αυτήν το «Εγκρίνω» απαντά «⏳ περιμένει τον έλεγχο του Claude» και τα κουμπιά μένουν. Νέο commit στο PR ⇒ η ετικέτα φεύγει (`akyrosi-elegxou.yml`). Ισχύει και για το pagonis-bim.
   **Εξαίρεση κατά διαδρομή (ΠΥΛΗ-02, όπως τα CODEOWNERS):** χωρίς ετικέτα μόνο αν ο κλάδος αρχίζει με `kanonas/` **και** όλα τα αρχεία του PR (μαζί με τα παλιά ονόματα στις μετονομασίες) είναι κάτω από `mitroo/`· λίστα αρχείων που δεν διαβάστηκε ολόκληρη ⇒ χρειάζεται έλεγχο.
   **Νέο repository → πρώτα τα 2 Secrets** `TELEGRAM_EGKRISI_TOKEN` / `TELEGRAM_EGKRISI_CHAT_ID` (και η ετικέτα `elegxthike-claude`), αλλιώς η εργασία `eidopoiisi-telegram` βγαίνει **κόκκινη** («ΔΕΝ στάλθηκε ειδοποίηση — λείπει …»)· ποτέ σιωπηλή παράλειψη.

7. **Συγχρονισμός φακέλου:** μετά από κάθε έγκριση και κάθε 15', το `scripts/sygxronismos_fakelou.mjs` φέρνει τον `C:\pagonis-elegxoi` στο `origin/main` **μόνο με fast-forward**. Δεν ενημερώνει (και στέλνει **μία** ειδοποίηση στο Telegram) αν ο φάκελος δεν είναι στο `main`, έχει αλλαγές σε αρχεία του git, έχει τοπικό commit ή τρέχει ανέβασμα (`.katastasi/lock`). Τα αρχεία εκτός git δεν μετρούν. Άρα **ποτέ** αδέσμευτη δουλειά στον `C:\pagonis-elegxoi`: μόνο σε worktree.
8. **Νέος κώδικας του bot:** αν ο συγχρονισμός φέρει αλλαγή σε `scripts/*.mjs`, το `egkriseis_telegram.mjs` ελευθερώνει την κλειδαριά του και ξαναξεκινά μόνο του, για να τρέξει ο νέος κώδικας. Στο πάτημα του Telegram απαντά **αμέσως** («⏳»), γιατί το Telegram δέχεται απάντηση μόνο για ~15''· το αποτέλεσμα έρχεται ως μήνυμα («✅» / «❌» / «⚠️» / «ℹ️»).

Το `egkriseis_telegram.mjs` ξεκινά μόνο του με τα Windows (`EGKATASTASI_EGKRISEON.cmd`, μία φορά: Task Scheduler «Pagonis\Egkriseis Telegram»). Το workflow του Telegram τρέχει **μόνο κώδικα του main** (`pull_request_target`, χωρίς checkout του PR), επειδή κρατά το κλειδί του bot. Το βήμα του μηνύματος ζει σε **ένα** κοινό action (`.github/actions/telegram-egkrisi`), που το καλεί και το `pagonis-bim` καρφωμένο σε SHA (BLD-07)· κάθε εξωτερικό action στα workflows είναι καρφωμένο σε SHA 40 ψηφίων με σχόλιο έκδοσης (το ελέγχει τεστ). Προστασία του `main`: δες «Πρόταση» στο PR του BLD-07 (θέλει GitHub Pro για ιδιωτικό repository).

Ετικέτες: `apo-claude`, `selida`, `asfaleia`, `anamoni-egkrisis`, `egkrithike`, `aporrifthike`.

## Commit και push

- Commit και push γίνονται **από τα Windows** (τον υπολογιστή του γραφείου), με ρητή λίστα αρχείων.
- Το hook `.githooks/pre-commit` τρέχει gitleaks· **ποτέ** `--no-verify`.
- Push μόνο με εντολή του Γιώργου.

## Απαγορεύσεις

- **Ποτέ αρχεία μοντέλου στο `public/`** (`.glb`, `.gltf`, `.bin`, `montelo_*`): τα μοντέλα ζουν μόνο στη βάση. Το ελέγχουν το αυτόματο ανέβασμα και ο έλεγχος του PR.
- **Ποτέ κλειδιά** (tokens, κωδικοί, service accounts) σε αρχεία ή σε συνομιλία. Τα κλειδιά τα βάζει ο ίδιος ο Γιώργος: GitHub Secrets (`gh secret set`) ή DPAPI στον υπολογιστή του γραφείου.
- Πλάνο Firebase **Spark** μόνο (ποτέ Blaze/Storage/Functions)· κάθε εντολή Firebase με `--project pagonis-elegxoi`.

## Ποιος αλλάζει τι

- Τα αρχεία του φακέλου **`_CLAUDE`** (ΕΛΕΓΧΟΙ.html, ΕΚΔΟΣΕΙΣ.json, μελέτες, μοντέλο 3D κ.λπ.) τα αλλάζει **μόνο ο Claude**.
- Τα αρχεία του **repository** τα αλλάζει **μόνο ο βοηθός του VS Code**.
- Το `HANDOFF.md` δεν το αγγίζει κανείς άλλος εκτός από όποιον το έγραψε.
