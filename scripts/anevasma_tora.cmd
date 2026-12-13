@echo off
rem Koumpi "Anevasma elegxon": anevazei TORA ta elegxoi pou allaxan (mono o,ti allaxe).
chcp 65001 >nul
cd /d "%~dp0.."
node scripts\sygxronismos.mjs --tora
echo.
pause
