# Εγκατάσταση (μία φορά, με διπλό κλικ στο EGKATASTASI_EGKRISEON.cmd, χωρίς δικαιώματα διαχειριστή):
# οι εγκρίσεις PR μέσω Telegram (scripts\egkriseis_telegram.mjs) ξεκινούν μόνες τους με τα Windows, χωρίς παράθυρο.
#   - Task Scheduler «Pagonis\Egkriseis Telegram»: στη σύνδεση στα Windows + κάθε 15' έλεγχος «ζει;».
#     Αν η διεργασία έπεσε (π.χ. χωρίς δίκτυο για πολύ), ξαναξεκινά· αν ζει, η νέα εκκίνηση αγνοείται
#     (MultipleInstances IgnoreNew + κλειδαριά του ίδιου του script: ποτέ δύο αντίγραφα).
#   - Τρέχει με τον ΔΙΚΟ σου λογαριασμό και μόνο όσο είσαι συνδεδεμένος: το κλειδί (DPAPI) ανοίγει μόνο έτσι.
# Προϋπόθεση: έχει γίνει η ρύθμιση (scripts\egkriseis_rythmisi.ps1) και το gh είναι συνδεδεμένο.
# Διακοπή: node scripts\egkriseis_telegram.mjs --stamata (το Stop-ScheduledTask κλείνει ΜΟΝΟ το wscript, όχι το node).
# Αφαίρεση: πρώτα η διακοπή, μετά schtasks /Delete /TN "Pagonis\Egkriseis Telegram" /F
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$riza = Split-Path -Parent $PSScriptRoot
$FAKELOS = Join-Path $env:LOCALAPPDATA 'Pagonis'
foreach ($e in 'node', 'gh') {
  if (-not (Get-Command $e -ErrorAction SilentlyContinue)) { throw "Δεν βρέθηκε το $e στον υπολογιστή." }
}
foreach ($a in 'egkriseis_telegram.xml', 'egkriseis_telegram.json') {
  if (-not (Test-Path (Join-Path $FAKELOS $a))) { throw "Λείπει το ${a}: τρέξε πρώτα τη ρύθμιση (scripts\egkriseis_rythmisi.ps1)." }
}
& gh auth status *> $null
if ($LASTEXITCODE -ne 0) { throw 'Το gh δεν είναι συνδεδεμένο: γραμμή εντολών → gh auth login' }

$vbs = Join-Path $riza 'scripts\krymmeno_egkriseis.vbs'
$xristis = "$env:USERDOMAIN\$env:USERNAME"
$energeia = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$vbs`"" -WorkingDirectory $riza
$enausma = New-ScheduledTaskTrigger -AtLogOn -User $xristis
# επανάληψη κάθε 15' χωρίς τέλος (κενή διάρκεια = για πάντα): ο «φύλακας» που ξαναξεκινά ό,τι έπεσε
$enausma.Repetition = (New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 15)).Repetition
$enausma.Repetition.Duration = ''
$rythmiseis = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) `
  -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
  -Priority 5   # κανονική προτεραιότητα· η προεπιλογή 7 είναι BelowNormal και το bot έμενε χωρίς χρόνο (BOT-ΦΟΡΤΟΣ-01)
$xrisis = New-ScheduledTaskPrincipal -UserId $xristis -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskPath '\Pagonis\' -TaskName 'Egkriseis Telegram' -Action $energeia -Trigger $enausma `
  -Settings $rythmiseis -Principal $xrisis -Description 'Εγκρίσεις PR μέσω Telegram (ΡΟΗ-01): scripts\egkriseis_telegram.mjs' -Force | Out-Null
Write-Host '✓ Task Scheduler: Pagonis\Egkriseis Telegram (στη σύνδεση στα Windows + έλεγχος κάθε 15 λεπτά)'

# Αν τρέχει ήδη, σταματά πρώτα: η νέα προτεραιότητα ισχύει μόνο για νέα διεργασία
& node (Join-Path $riza 'scripts\egkriseis_telegram.mjs') --stamata
# Όσο το παλιό wscript δεν έχει κλείσει, το IgnoreNew αγνοεί τη νέα εκκίνηση σιωπηλά: περιμένει έως 30''
$orio = (Get-Date).AddSeconds(30)
while ((Get-ScheduledTask -TaskPath '\Pagonis\' -TaskName 'Egkriseis Telegram').State -eq 'Running' -and (Get-Date) -lt $orio) { Start-Sleep -Milliseconds 500 }
Start-ScheduledTask -TaskPath '\Pagonis\' -TaskName 'Egkriseis Telegram'
# Με φορτωμένο υπολογιστή το node αργεί: περιμένει την κλειδαριά έως 60''
$kl = Join-Path $FAKELOS 'egkriseis_telegram.lock'
$orio = (Get-Date).AddSeconds(60)
while (-not (Test-Path $kl) -and (Get-Date) -lt $orio) { Start-Sleep -Seconds 1 }
if (Test-Path $kl) {
  Write-Host "✓ Τρέχει τώρα (διεργασία $(Get-Content $kl)). Ιστορικό: $(Join-Path $FAKELOS 'egkriseis_telegram.log')"
} else {
  Write-Host "⚠ Δεν φαίνεται να ξεκίνησε. Δες το $(Join-Path $FAKELOS 'egkriseis_telegram.log') ή τρέξε με το χέρι: node scripts\egkriseis_telegram.mjs --mia"
}
