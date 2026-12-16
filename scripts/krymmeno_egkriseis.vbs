' Runs the Telegram approvals (egkriseis_telegram.mjs) without a window. Started by Task Scheduler at logon (+ every 15' if it stopped).
Set fso = CreateObject("Scripting.FileSystemObject")
riza = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = riza
sh.Run "cmd /c node scripts\egkriseis_telegram.mjs", 0, True
