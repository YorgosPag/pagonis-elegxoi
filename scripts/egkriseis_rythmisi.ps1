# Ρύθμιση μία φορά των εγκρίσεων PR μέσω Telegram (ΡΟΗ-01), στον υπολογιστή του γραφείου.
#   powershell -ExecutionPolicy Bypass -File scripts\egkriseis_rythmisi.ps1
# Πριν: νέο bot στο @BotFather (ΟΧΙ το @Pagonis_Elegxoi_bot) και /start από το ΠΡΟΣΩΠΙΚΟ Telegram του Γιώργου.
# Ασφάλεια: ο κωδικός (token) ΔΕΝ γράφεται ποτέ σε αρχείο του έργου ή σε συνομιλία. Επικολλάται εδώ μία φορά και
# φυλάσσεται κρυπτογραφημένος με DPAPI στο %LOCALAPPDATA%\Pagonis\egkriseis_telegram.xml (τον ανοίγει μόνο ο ίδιος
# χρήστης στον ίδιο υπολογιστή). Το chat id (δεν είναι μυστικό) γράφεται στο egkriseis_telegram.json.
$ErrorActionPreference = 'Stop'
$PALIO_BOT = 'Pagonis_Elegxoi_bot'
$CREDDIR = Join-Path $env:LOCALAPPDATA 'Pagonis'
$CRED = Join-Path $CREDDIR 'egkriseis_telegram.xml'
$RYTHMISEIS = Join-Path $CREDDIR 'egkriseis_telegram.json'
$script:TOKEN = $null

function Tg([string]$methodos, $swma) {
    $url = 'https://api.telegram.org/bot' + $script:TOKEN + '/' + $methodos
    $bytes = [Text.Encoding]::UTF8.GetBytes(($swma | ConvertTo-Json -Depth 5 -Compress))
    try {
        $r = Invoke-WebRequest -Uri $url -Method Post -Body $bytes -ContentType 'application/json; charset=utf-8' -UseBasicParsing -TimeoutSec 30
    } catch {
        # το μήνυμα σφάλματος περιέχει τη διεύθυνση, άρα και τον κωδικό: δεν τυπώνεται
        throw "Το Telegram δεν δέχτηκε την κλήση $methodos (λάθος κωδικός ή χωρίς δίκτυο)."
    }
    $j = [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray()) | ConvertFrom-Json
    if (-not $j.ok) { throw "Telegram ${methodos}: $($j.description)" }
    return $j.result
}

Write-Host ''
Write-Host 'ΡΥΘΜΙΣΗ ΕΓΚΡΙΣΕΩΝ PR ΜΕΣΩ TELEGRAM'
Write-Host 'Επικόλλησε τον κωδικό (token) του ΝΕΟΥ bot εγκρίσεων από τον BotFather και πάτα Enter.'
Write-Host '(Δεν θα φαίνεται καθώς τον επικολλάς — είναι κανονικό.)'
$sec = Read-Host -AsSecureString 'Κωδικός bot'
$script:TOKEN = (New-Object Net.NetworkCredential('x', $sec)).Password.Trim()
if (-not $script:TOKEN) { throw 'Δεν δόθηκε κωδικός.' }
$me = Tg 'getMe' @{}
if ($me.username -eq $PALIO_BOT) { throw "Αυτός είναι ο κωδικός του @$PALIO_BOT (ανακοινώσεις ομάδας). Για τις εγκρίσεις χρειάζεται ΧΩΡΙΣΤΟ bot." }
Write-Host "Σωστός κωδικός: @$($me.username)."

$chat = $null
for ($i = 1; $i -le 3 -and -not $chat; $i++) {
    $ens = Tg 'getUpdates' @{ timeout = 0; allowed_updates = @('message') }
    $idiotika = @($ens | Where-Object { $_.message -and $_.message.chat.type -eq 'private' -and $_.message.text -like '/start*' } |
        ForEach-Object { $_.message.chat } | Sort-Object id -Unique)
    if ($idiotika.Count -gt 1) { throw "Το /start ήρθε από $($idiotika.Count) διαφορετικούς λογαριασμούς. Ξανατρέξε αφού στείλει /start ΜΟΝΟ ο Γιώργος." }
    if ($idiotika.Count -eq 1) { $chat = $idiotika[0] }
    else {
        Write-Host ''
        Write-Host "Στείλε από το ΠΡΟΣΩΠΙΚΟ σου Telegram στο @$($me.username) το μήνυμα:  /start"
        Read-Host 'και μετά πάτα Enter εδώ' | Out-Null
    }
}
if (-not $chat) { throw 'Δεν ήρθε /start. Ξανατρέξε τη ρύθμιση.' }
$onoma = (@($chat.first_name, $chat.last_name) | Where-Object { $_ }) -join ' '
Write-Host "Βρέθηκε ο λογαριασμός: $onoma (@$($chat.username)), chat id $($chat.id)."
$nai = Read-Host 'Είναι ο ΔΙΚΟΣ σου λογαριασμός; (ναι/όχι)'
if ($nai -ne 'ναι') { throw 'Σταμάτησε: ο λογαριασμός δεν επιβεβαιώθηκε.' }

New-Item -ItemType Directory -Force -Path $CREDDIR | Out-Null
ConvertTo-SecureString $script:TOKEN -AsPlainText -Force | Export-Clixml -Path $CRED
[IO.File]::WriteAllText($RYTHMISEIS, (@{ chat_id = [string]$chat.id; bot = $me.username; repo = 'YorgosPag/pagonis-elegxoi' } | ConvertTo-Json), (New-Object Text.UTF8Encoding($false)))
Tg 'sendMessage' @{ chat_id = $chat.id; text = '✅ ΔΟΚΙΜΗ: οι εγκρίσεις PR μέσω Telegram ρυθμίστηκαν σε αυτόν τον υπολογιστή.' } | Out-Null
Write-Host ''
Write-Host "✓ Αποθηκεύτηκε (DPAPI): $CRED"
Write-Host "✓ Στάλθηκε δοκιμαστικό μήνυμα στο Telegram σου."
Write-Host ''
Write-Host 'Επόμενο βήμα (Secrets του GitHub, τα πληκτρολογείς εσύ):'
Write-Host '    gh secret set TELEGRAM_EGKRISI_TOKEN -R YorgosPag/pagonis-elegxoi      (επικόλλησε τον ίδιο κωδικό)'
Write-Host "    gh secret set TELEGRAM_EGKRISI_CHAT_ID -R YorgosPag/pagonis-elegxoi --body $($chat.id)"
