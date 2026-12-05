@echo off
chcp 65001 >nul
title 巡天星眸 · 本地演示服务
cd /d "%~dp0"

where python >nul 2>nul
if %errorlevel% neq 0 (
  echo ============================================
  echo   未检测到 Python，无法启动本地服务。
  echo   请改用在线链接打开，或联系准备人员安装 Python。
  echo ============================================
  pause
  exit /b 1
)

echo ============================================
echo   巡天星眸 · 正在启动本地演示服务...
echo   如果弹出防火墙提示，请点"允许访问"
echo   关闭这个黑色窗口即可停止演示服务
echo ============================================
start "" http://localhost:8767/index.html
python -m http.server 8767
pause
