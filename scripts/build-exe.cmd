@echo off
rem Rebuild standalone exe + installers after changes.
call "%~dp0tauri-msvc.cmd" build
echo.
echo exe: %CD%\src-tauri\target\release\devplot-studio.exe
echo MSI : %CD%\src-tauri\target\release\bundle\msi
echo NSIS: %CD%\src-tauri\target\release\bundle\nsis
