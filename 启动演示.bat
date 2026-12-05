@echo off
chcp 936 >nul
title 巡天星眸 · 本地演示服务（请保持此窗口开启）
cd /d "%~dp0"

rem ------------------------------------------------------------
rem  巡天星眸 · 一键启动本地演示
rem  完全离线：内置迷你服务器，不需要联网、不需要安装 Python。
rem  把整个文件夹拷贝到任意 Windows 电脑，双击本文件即可。
rem ------------------------------------------------------------

set "STATE=NONE"
set "PORT="
for /f "tokens=1,2" %%a in ('powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0assets\vendor\server\pick_port.ps1" 2^>nul') do (
  set "STATE=%%a"
  set "PORT=%%b"
)

if "%PORT%"=="" goto :noport
if /i "%STATE%"=="RUN" goto :reuse
if /i "%STATE%"=="FREE" goto :start
goto :noport

:reuse
echo 检测到演示服务已在运行，正在打开浏览器...
if /i not "%~1"=="--no-browser" start "" "http://127.0.0.1:%PORT%/index.html"
exit /b 0

:start
echo ============================================
echo   巡天星眸 · 正在启动本地演示（离线模式）
echo.
echo   浏览器会自动打开；如果没有，请手动访问：
echo   http://127.0.0.1:%PORT%/index.html
echo.
echo   演示期间请保持此窗口开启，关闭窗口即停止服务
echo ============================================
if /i not "%~1"=="--no-browser" start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Milliseconds 900; Start-Process 'http://127.0.0.1:%PORT%/index.html'"

if exist "%~dp0assets\vendor\server\miniserve.exe" goto :miniserve
echo 提示：未找到内置服务器文件，尝试改用 Python 启动...
where python >nul 2>nul
if errorlevel 1 goto :nopython
python -m http.server %PORT% --bind 127.0.0.1
goto :stopped

:miniserve
"%~dp0assets\vendor\server\miniserve.exe" --port %PORT% --interfaces 127.0.0.1 --index index.html --quiet "%~dp0."
goto :stopped

:noport
echo.
echo [错误] 端口 8767-8769 都被其他程序占用了，无法启动演示服务。
echo 请关闭其他程序后重试。
echo.
pause
exit /b 1

:nopython
echo.
echo [错误] 未找到内置服务器文件：
echo   %~dp0assets\vendor\server\miniserve.exe
echo.
echo 请确认拷贝了整个文件夹（assets 文件夹不能漏），不要只拷贝 index.html。
echo.
pause
exit /b 1

:stopped
echo.
echo 演示服务已停止。按任意键关闭窗口。
pause >nul
exit /b
