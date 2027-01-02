# Εγκατάσταση (μία φορά, με διπλό κλικ στο EGKATASTASI_ANEVASMATOS.cmd, χωρίς δικαιώματα διαχειριστή):
#   1. κουμπί «Ανέβασμα ελέγχων» στην επιφάνεια εργασίας (scripts\anevasma_tora.cmd)
#   2. αυτόματο ανέβασμα: έλεγχος κάθε 1 λεπτό στον Task Scheduler («Pagonis\Anevasma elegxon»), μόνο όσο είσαι συνδεδεμένος
#      στα Windows, χωρίς παράθυρο (scripts\krymmeno.vbs). Ανεβάζει μόνο ό,τι άλλαξε.
#   3. ένας πρώτος γύρος τώρα, για να φανεί ότι όλα δουλεύουν.
# Αφαίρεση: schtasks /Delete /TN "Pagonis\Anevasma elegxon" /F   και σβήσιμο του εικονιδίου.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$riza = Split-Path -Parent $PSScriptRoot
if ($riza -match '\s') { throw "Η διαδρομή $riza έχει κενό· η εγκατάσταση θέλει φάκελο χωρίς κενά." }
foreach ($e in 'node', 'firebase') {
  if (-not (Get-Command $e -ErrorAction SilentlyContinue)) { throw "Δεν βρέθηκε το $e στον υπολογιστή." }
}

# 1. Κουμπί στην επιφάνεια εργασίας
$desktop = [Environment]::GetFolderPath('Desktop')
$lnk = Join-Path $desktop 'Ανέβασμα ελέγχων.lnk'
$ws = New-Object -ComObject WScript.Shell
$s = $ws.CreateShortcut($lnk)
$s.TargetPath = Join-Path $riza 'scripts\anevasma_tora.cmd'
$s.WorkingDirectory = $riza
$s.Description = 'Ανεβάζει τώρα στη σελίδα pagonis-elegxoi.web.app ό,τι άλλαξε στους ελέγχους'
$s.IconLocation = "$env:SystemRoot\System32\shell32.dll,13"
$s.Save()
Write-Host "✓ Κουμπί: $lnk"

# 2. Αυτόματο ανέβασμα: έλεγχος κάθε 1 λεπτό (μόνο όταν είσαι συνδεδεμένος, με τον δικό σου λογαριασμό)
$vbs = Join-Path $riza 'scripts\krymmeno.vbs'
$xristis = "$env:USERDOMAIN\$env:USERNAME"
$energeia = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$vbs`"" -WorkingDirectory $riza
$enausma = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 1)   # χωρίς διάρκεια = για πάντα
# Μία εγγραφή με όλα μαζί: το schtasks δεν έχει επιλογή προτεραιότητας, και το Set-ScheduledTask πάνω στην εργασία του
# απέτυχε στα Windows του γραφείου (UserId: The parameter is incorrect). 5 = κανονική, η προεπιλογή 7 = BelowNormal (BOT-ΦΟΡΤΟΣ-01)
$rythmiseis = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -Priority 5
$xrisis = New-ScheduledTaskPrincipal -UserId $xristis -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskPath '\Pagonis\' -TaskName 'Anevasma elegxon' -Action $energeia -Trigger $enausma `
  -Settings $rythmiseis -Principal $xrisis -Force | Out-Null
Write-Host '✓ Αυτόματο ανέβασμα: έλεγχος κάθε 1 λεπτό (Task Scheduler: Pagonis\Anevasma elegxon)'

# 3. Πρώτος γύρος τώρα
Write-Host ''
Write-Host 'Πρώτος γύρος τώρα:'
Push-Location $riza
try { & node (Join-Path $riza 'scripts\sygxronismos.mjs') --tora } finally { Pop-Location }
Write-Host ''
Write-Host 'Τέλος. Από εδώ και πέρα δεν χρειάζεται να κάνεις τίποτα· το κουμπί είναι για όταν το θέλεις αμέσως.'
