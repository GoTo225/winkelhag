@echo off
title Winkelhag
cd /d "%~dp0"
node server.mjs
if errorlevel 1 pause
