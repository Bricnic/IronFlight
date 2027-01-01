@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1

set "DRYRUN="
if /i "%~1"=="--dry-run" set "DRYRUN=1"
if not "%~1"=="" if not defined DRYRUN goto usage
if not "%~2"=="" goto usage

where git >nul 2>nul || (
    echo Git is required. Install Git and try again.
    goto error
)
git rev-parse --show-toplevel >nul || goto error

set "RUN_DIR=%TEMP%\llm-pull-push-%RANDOM%-%RANDOM%"
mkdir "%RUN_DIR%" || goto error
set "PULL_LOG=%RUN_DIR%\pull.log"
set "TASK_FILE=%RUN_DIR%\task.md"
set "RESULT_FILE=%RUN_DIR%\result.txt"

if defined DRYRUN (
    echo Fetching origin/main for read-only analysis...
    git fetch origin main || goto failed
    >"%TASK_FILE%" echo Mode: DRY RUN
    goto resolve
)

echo Attempting a normal pull first...
call :pull
if not errorlevel 1 goto plain_push

git ls-files --unmerged | findstr . >nul && goto conflict
findstr /c:"would be overwritten by merge" "%PULL_LOG%" >nul || goto failed
echo Saving local changes before retrying the pull...
call :save_changes || goto failed
call :pull
if not errorlevel 1 goto plain_push
git ls-files --unmerged | findstr . >nul || goto failed

:conflict
git rev-parse --verify -q MERGE_HEAD >nul || (
    echo Unmerged files outside a normal merge. Resolve them manually.
    goto failed
)
>"%TASK_FILE%" echo Mode: RESOLVE

:resolve
if not exist "llm_pull_push.prompt.md" (
    echo Missing llm_pull_push.prompt.md.
    goto failed
)
type "llm_pull_push.prompt.md" >>"%TASK_FILE%" || goto failed
set "PROVIDER="
if exist "llm_pull_push.config" set /p "PROVIDER="<"llm_pull_push.config"
setlocal EnableDelayedExpansion
if /i "!PROVIDER!"=="codex" (endlocal & goto codex)
if /i "!PROVIDER!"=="muse" (endlocal & goto muse)
endlocal
echo Set llm_pull_push.config to codex or muse.
goto failed

:codex
set "CLI="
for /f "delims=" %%C in ('where $PATH:codex 2^>nul') do if not "%%~xC"=="" if not defined CLI set "CLI=%%C"
rem Explorer may not have the Codex desktop app's CLI on PATH.
if not defined CLI for /f "delims=" %%C in ('powershell.exe -NoProfile -Command "(Get-AppxPackage OpenAI.Codex).InstallLocation"') do set "CLI=%%C\app\resources\codex.exe"
if not exist "%CLI%" (
    echo Install the Codex CLI or the Codex desktop app and sign in.
    goto failed
)
set "SANDBOX=workspace-write"
if defined DRYRUN set "SANDBOX=read-only"
echo Invoking Codex...
call "%CLI%" exec --sandbox %SANDBOX% --output-last-message "%RESULT_FILE%" - <"%TASK_FILE%"
if errorlevel 1 goto failed
goto check_result

:muse
set "CLI="
for /f "delims=" %%C in ('where $PATH:muse 2^>nul') do if not "%%~xC"=="" if not defined CLI set "CLI=%%C"
if not defined CLI (
    echo Install Muse and add it to PATH.
    goto failed
)
echo Invoking Muse...
call "%CLI%" exec --approval-mode never --prompt-file "%TASK_FILE%" --disable-request-user-input >"%RESULT_FILE%"
if errorlevel 1 goto failed
type "%RESULT_FILE%"

:check_result
if not exist "%RESULT_FILE%" (
    echo The resolver did not write a result file.
    goto failed
)
rem SET /P can consume the entire LF-only reply. Read exactly one UTF-8 line.
powershell.exe -NoProfile -NonInteractive -Command "if ((Get-Content -LiteralPath $env:RESULT_FILE -Encoding UTF8 -TotalCount 1 -ErrorAction Stop) -ceq 'OK') { exit 0 } else { exit 1 }"
if not errorlevel 1 goto resolved
echo Expected OK on the first line of the resolver response. Review the output above.
goto failed

:resolved
if defined DRYRUN (
    echo Dry run complete. No changes staged, committed or pushed.
    goto success
)
rem Check for leftover markers before staging removes the conflict stages.
git -c core.whitespace=-blank-at-eol,-blank-at-eof,-space-before-tab diff --check || (
    echo Merge verification failed. Review the files above.
    goto failed
)
git add --all || goto failed
git commit --no-edit || goto failed
goto push

:plain_push
echo Pull succeeded without conflicts. No LLM needed.
call :save_changes || goto failed

:push
git push origin HEAD:main || goto failed
echo Pulled and pushed remote main successfully.

:success
call :cleanup
pause
exit /b 0

:pull
git pull --no-rebase --no-edit origin main >"%PULL_LOG%" 2>&1
set "PULL_RC=%errorlevel%"
type "%PULL_LOG%"
exit /b %PULL_RC%

:save_changes
git add --all || exit /b 1
git diff --cached --quiet
if errorlevel 2 exit /b 1
if not errorlevel 1 exit /b 0
git commit -m "Update game files"
exit /b %errorlevel%

:cleanup
for %%F in ("%PULL_LOG%" "%TASK_FILE%" "%RESULT_FILE%") do if exist "%%~F" del "%%~F"
rmdir "%RUN_DIR%"
exit /b 0

:usage
echo Usage: %~nx0 [--dry-run]
goto error

:failed
call :cleanup
echo Operation failed. Review the output and git status before retrying.
:error
pause
exit /b 1
