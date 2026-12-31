@echo off
rem Compiles and opens the Windows host. Blood has no bindings for WinForms or WebView2.
setlocal
if not "%~1"=="" set "watch=%~f1"
cd /d "%~dp0"
"%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" @BloodReview.rsp
if errorlevel 1 exit /b 1
if not defined watch set "watch=%~dp0live"
if not "%~2"=="" set "T3CODE_THREAD_ID=%~2"
start "" "%~dp0BloodReview.exe" "%watch%"
