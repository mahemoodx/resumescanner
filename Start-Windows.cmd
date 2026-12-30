@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 24 first. & pause & exit /b 1)
set "ONNXRUNTIME_NODE_INSTALL_CUDA=skip"
if not exist "node_modules\@huggingface\transformers\package.json" (
  call npm ci --no-audit --no-fund
  if errorlevel 1 (echo Installation failed. Review the error above. & pause & exit /b 1)
)
if not exist ".env" copy /Y ".env.example" ".env" >nul
echo Open http://127.0.0.1:5000 in your browser once the server starts.
echo To enable AI rewriting, add your private key to .env and restart.
call npm start
pause
