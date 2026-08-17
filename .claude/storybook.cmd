@echo off
set "PATH=C:\nvm4w\nodejs;%PATH%"
rem Run from design-system/ so Storybook resolves .storybook/, the story globs
rem and the vite config relative to the package (the npm script did this via
rem --prefix). Bind to the port the harness assigned (autoPort), falling back to
rem Storybook's default when run by hand -- the design-system npm script
rem hardcodes -p 6006, so call the local binary directly instead. --ci skips the
rem "port in use" prompt and suppresses auto-opening a browser.
cd /d "%~dp0..\design-system" || exit /b 1
if "%PORT%"=="" set "PORT=6006"
call "node_modules\.bin\storybook.cmd" dev -p %PORT% --ci
