@echo off
rem Windows launcher for the native desktop controls unavailable in Blood.
setlocal
if not "%~1"=="" set "watch=%~f1"
cd /d "%~dp0"
"%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /optimize+ /reference:System.Web.Extensions.dll /out:BloodReview.exe Review.cs
if errorlevel 1 exit /b 1
if not defined watch set "watch=%~dp0live"
if not "%~2"=="" set "T3CODE_THREAD_ID=%~2"
start "" "%~dp0BloodReview.exe" "%watch%"
