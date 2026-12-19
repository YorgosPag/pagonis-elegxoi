# ΡΟΗ-04 · Εγκατάσταση (μία φορά, χωρίς δικαιώματα διαχειριστή): οι λωρίδες Α / Β ξαναξεκινούν μόνες τους μετά το όριο χρήσης.
#   Task Scheduler «Pagonis\Synexeia Oriou A» και «… B»: κάθε 10', τρέχουν «lorides.mjs synexeia-oriou <Λ>» χωρίς παράθυρο.
#   Όταν δεν υπάρχει σταμάτημα για όριο, κάθε εκτέλεση τελειώνει αμέσως (διαβάζει ένα αρχείο). Καμία αλλαγή μητρώου ή ρυθμίσεων Windows.
#   Τρέχει με τον ΔΙΚΟ σου λογαριασμό, μόνο όσο είσαι συνδεδεμένος· δεν χρειάζεται κλειδί (το claude είναι ήδη συνδεδεμένο).
# Το script που τρέχει είναι αυτό του φακέλου από τον οποίο εγκαθιστάς (το scripts\ δίπλα σε αυτό το αρχείο).
# Αφαίρεση: schtasks /Delete /TN "Pagonis\Synexeia Oriou A" /F  (και B)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$riza = Split-Path -Parent $PSScriptRoot
foreach ($e in 'node', 'claude', 'wscript') {
  if (-not (Get-Command $e -ErrorAction SilentlyContinue)) { throw "Δεν βρέθηκε το $e στον υπολογιστή." }
}
# Χωρίς shell (ποτέ shell:true) το node βρίσκει μόνο claude.exe, όχι claude.cmd (εγκατάσταση με npm).
$claudeEntoli = if ($env:PAGONIS_CLAUDE) { $env:PAGONIS_CLAUDE } else { (Get-Command claude -CommandType Application -ErrorAction SilentlyContinue | Where-Object { $_.Extension -in '.exe','.com' } | Select-Object -First 1).Source }
if (-not $claudeEntoli -or [IO.Path]::GetExtension($claudeEntoli) -ne '.exe') {
  throw "Το claude ($claudeEntoli) δεν είναι .exe. Εγκατάστησε τον επίσημο native installer (https://code.claude.com/docs/en/setup) ή όρισε PAGONIS_CLAUDE με την πλήρη διαδρομή του claude.exe."
}
$vbs = Join-Path $riza 'scripts\krymmeno_synexeia.vbs'
if (-not (Test-Path $vbs)) { throw "Λείπει το $vbs" }
$xristis = "$env:USERDOMAIN\$env:USERNAME"
$rythmiseis = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 4) `
  -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
$xrisis = New-ScheduledTaskPrincipal -UserId $xristis -LogonType Interactive -RunLevel Limited
foreach ($l in 'A', 'B') {
  $energeia = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$vbs`" $l" -WorkingDirectory $riza
  $enausma = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 10)
  Register-ScheduledTask -TaskPath '\Pagonis\' -TaskName "Synexeia Oriou $l" -Action $energeia -Trigger $enausma `
    -Settings $rythmiseis -Principal $xrisis -Description "ΡΟΗ-04: συνέχεια της λωρίδας $l μετά το όριο χρήσης (lorides.mjs synexeia-oriou)" -Force | Out-Null
  Write-Host "✓ Task Scheduler: Pagonis\Synexeia Oriou $l (κάθε 10 λεπτά, από $riza)"
}
