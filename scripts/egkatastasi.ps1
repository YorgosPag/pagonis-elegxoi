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
& schtasks.exe /Create /TN 'Pagonis\Anevasma elegxon' /SC MINUTE /MO 1 /TR "wscript.exe $vbs" /F | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Η δημιουργία της προγραμματισμένης εργασίας απέτυχε.' }
# Το schtasks δεν έχει επιλογή προτεραιότητας: βάζει 7 (BelowNormal). 5 = κανονική (BOT-ΦΟΡΤΟΣ-01)
$ergasia = Get-ScheduledTask -TaskPath '\Pagonis\' -TaskName 'Anevasma elegxon'
$ergasia.Settings.Priority = 5
Set-ScheduledTask -InputObject $ergasia | Out-Null
Write-Host '✓ Αυτόματο ανέβασμα: έλεγχος κάθε 1 λεπτό (Task Scheduler: Pagonis\Anevasma elegxon)'

# 3. Πρώτος γύρος τώρα
Write-Host ''
Write-Host 'Πρώτος γύρος τώρα:'
Push-Location $riza
try { & node (Join-Path $riza 'scripts\sygxronismos.mjs') --tora } finally { Pop-Location }
Write-Host ''
Write-Host 'Τέλος. Από εδώ και πέρα δεν χρειάζεται να κάνεις τίποτα· το κουμπί είναι για όταν το θέλεις αμέσως.'
