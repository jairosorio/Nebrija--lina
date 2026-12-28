@echo off
chcp 65001 >nul
title LINA en casa
cd /d "%~dp0"
set PYTHONUTF8=1
set "PATH=%PATH%;%USERPROFILE%\.local\bin;%LOCALAPPDATA%\Microsoft\WinGet\Links"
where uv >nul 2>nul
if errorlevel 1 (
  echo Preparando el computador. Solo pasa la primera vez.
  winget install --id astral-sh.uv -e --accept-source-agreements --accept-package-agreements
)
where uv >nul 2>nul
if errorlevel 1 powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://astral.sh/uv/install.ps1 | iex"
where uv >nul 2>nul
if errorlevel 1 (
  echo.
  echo No se pudo preparar el computador. Toma una foto de esta ventana y mandasela a Claude.
  pause
  exit /b 1
)
uv run --no-project --python 3.12 --with sherpa-onnx==2.0.4 --with "numpy<3" servidor.py
echo.
echo LINA se cerro. Si viste un error, toma una foto de esta ventana.
pause
