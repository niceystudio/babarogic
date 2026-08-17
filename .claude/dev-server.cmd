@echo off
set "PATH=C:\nvm4w\nodejs;%PATH%"
rem Bind to the port the harness assigned (autoPort). Hardcoding 4323 here made
rem Astro silently fall through to 4324 while the preview pointed at the assigned
rem port, so the preview tab loaded nothing.
if "%PORT%"=="" set "PORT=4323"
npm run dev -- --port %PORT%
