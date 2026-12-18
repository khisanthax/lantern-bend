@echo off
setlocal
cd /d "%~dp0"
title Lantern Bend - Family preview
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24 from https://nodejs.org/ and open this file again.
  pause
  exit /b 1
)
node launch.mjs %*
if errorlevel 1 pause
