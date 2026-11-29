@echo off
rem Run Tauri CLI inside the MSVC environment with correct linker + Windows SDK.
rem Works on Windows with VS Build Tools 18; adjust vcvars path if your VS differs.
if exist "C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools\VC\Auxiliary\Build\vcvars64.bat" (
  call "C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools\VC\Auxiliary\Build\vcvars64.bat" >nul 2>&1
) else if exist "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat" (
  call "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat" >nul 2>&1
)
set "PATH=%USERPROFILE%\.cargo\bin;%PATH%"
set "PATH=%PATH:C:\Program Files\Git\usr\bin;=%"
npx tauri %*
