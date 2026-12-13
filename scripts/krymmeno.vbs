' Runs the automatic upload (sygxronismos.mjs) without a window. Started by Task Scheduler every 10 minutes.
Set fso = CreateObject("Scripting.FileSystemObject")
riza = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = riza
sh.Run "cmd /c node scripts\sygxronismos.mjs", 0, True
