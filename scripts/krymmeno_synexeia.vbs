' ΡΟΗ-04: τρέχει «lorides.mjs synexeia-oriou <A|B>» χωρίς παράθυρο. Το ξεκινά το Task Scheduler κάθε 10'.  Χρήση: wscript krymmeno_synexeia.vbs B
Set fso = CreateObject("Scripting.FileSystemObject")
riza = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
If WScript.Arguments.Count < 1 Then WScript.Quit 1
l = WScript.Arguments(0)
If l <> "A" And l <> "B" Then WScript.Quit 1
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = riza
' ΡΟΗ-04 (946): ένα ημερολόγιο ανά λωρίδα (το cmd κρατά το αρχείο κλειδωμένο όσο τρέχει η συνομιλία). Ο κωδικός εξόδου φτάνει στο Task Scheduler.
WScript.Quit sh.Run("cmd /c node scripts\lorides.mjs synexeia-oriou " & l & " >> """ & sh.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\Pagonis\lorides\synexeia_" & l & ".log"" 2>&1", 0, True)
