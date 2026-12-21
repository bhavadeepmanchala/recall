@echo off
setlocal
title Recall - Dev Server

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required ^(v22.12 or newer^). Install Node.js and try again.
  pause
  exit /b 1
)

cd /d "%~dp0app"
if errorlevel 1 (
  echo Could not find the app folder at "%~dp0app".
  pause
  exit /b 1
)

if /i "%~1"=="mock" (
  set "VITE_DATA_SOURCE=mock"
  echo Starting Recall in demo ^(mock^) mode...
) else if /i "%~1"=="supabase" (
  set "VITE_DATA_SOURCE=supabase"
  echo Starting Recall in Supabase mode...
) else (
  echo Starting Recall...
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo npm install failed. Check your network connection and try again.
    pause
    exit /b 1
  )
)

call npm run dev -- --open
if errorlevel 1 (
  echo Recall stopped with an error.
  pause
  exit /b 1
)
