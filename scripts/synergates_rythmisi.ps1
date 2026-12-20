# Ρύθμιση μία φορά (από τον Γιώργο) του bot «Έλεγχοι Παγώνης» για τις ειδοποιήσεις ΑΝΕΒΑΣΜΑΤΟΣ προς συνεργάτες (#126).
#   powershell -ExecutionPolicy Bypass -File scripts\synergates_rythmisi.ps1
# Ο κωδικός (token) ΔΕΝ γράφεται ποτέ σε αρχείο του Git ή σε συνομιλία: επικολλάται εδώ (κρυφό πεδίο) και φυλάσσεται
# κρυπτογραφημένος με DPAPI στο %LOCALAPPDATA%\Pagonis\synergates_telegram.xml. Το chat id (δεν είναι μυστικό) πάει στο synergates_telegram.json.
# Στο bot αυτό στέλνονται ΜΟΝΟ «η σελίδα ανέβηκε / το ανέβασμα δεν έγινε / λειτουργεί ξανά»· ποτέ εγκρίσεις, PR ή κουμπιά.
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'Pagonis'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$kleidi = Read-Host 'Κωδικός (token) του bot «Έλεγχοι Παγώνης» από τον BotFather' -AsSecureString
$chat = Read-Host 'Chat id της ομάδας ή του καναλιού των συνεργατών (αριθμός, π.χ. -1001234567890)'
if ($chat -notmatch '^-?\d+$') { throw 'Το chat id πρέπει να είναι αριθμός.' }
$kleidi | Export-Clixml -LiteralPath (Join-Path $dir 'synergates_telegram.xml')
[IO.File]::WriteAllText((Join-Path $dir 'synergates_telegram.json'), (@{ chat_id = $chat } | ConvertTo-Json -Compress), (New-Object Text.UTF8Encoding($false)))
Write-Host 'Έτοιμο. Οι ειδοποιήσεις ανεβάσματος θα πηγαίνουν πλέον και στους συνεργάτες. Για διακοπή σβήσε τα δύο αρχεία synergates_telegram.* από τον φάκελο.'
