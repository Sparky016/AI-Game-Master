@echo off
setlocal enabledelayedexpansion

REM AI Game Master Deployment Script for Windows
set ENVIRONMENT=%1
if "%ENVIRONMENT%"=="" set ENVIRONMENT=staging

set BUILD_DIR=dist\ai-game-master
set BACKUP_DIR=backups\%date:~-4,4%%date:~-10,2%%date:~-7,2%_%time:~0,2%%time:~3,2%%time:~6,2%
set BACKUP_DIR=%BACKUP_DIR: =0%

echo 🚀 Starting deployment for environment: %ENVIRONMENT%

REM Validate environment
if not "%ENVIRONMENT%"=="development" if not "%ENVIRONMENT%"=="staging" if not "%ENVIRONMENT%"=="production" (
    echo ❌ Invalid environment. Use: development, staging, or production
    exit /b 1
)

REM Check prerequisites
echo 📋 Checking prerequisites...
where node >nul 2>nul
if errorlevel 1 (
    echo ❌ Node.js is required but not installed.
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo ❌ npm is required but not installed.
    exit /b 1
)

REM Install dependencies
echo 📦 Installing dependencies...
call npm ci
if errorlevel 1 (
    echo ❌ Failed to install dependencies
    exit /b 1
)

REM Run tests
echo 🧪 Running tests...
call npm run test:ci
if errorlevel 1 (
    echo ❌ Tests failed
    exit /b 1
)

REM Build application
echo 🔨 Building application for %ENVIRONMENT%...
if "%ENVIRONMENT%"=="production" (
    call npm run build:prod
) else if "%ENVIRONMENT%"=="staging" (
    call npm run build:staging
) else (
    call npm run build
)

if errorlevel 1 (
    echo ❌ Build failed
    exit /b 1
)

REM Validate build
if not exist "%BUILD_DIR%" (
    echo ❌ Build failed - output directory not found
    exit /b 1
)

echo ✅ Build completed successfully

REM Create backup if deploying to production
if "%ENVIRONMENT%"=="production" (
    echo 💾 Creating backup...
    if not exist "backups" mkdir backups
    mkdir "%BACKUP_DIR%"
    if exist "current" (
        xcopy current\* "%BACKUP_DIR%\" /E /I /Q
        echo ✅ Backup created at %BACKUP_DIR%
    )
)

REM Deploy files
echo 🚀 Deploying files...
if exist "current" rmdir /S /Q current
mkdir current
xcopy "%BUILD_DIR%\*" current\ /E /I /Q

REM Health check
echo 🏥 Performing health check...
if exist "current\index.html" (
    echo ✅ Health check passed
) else (
    echo ❌ Health check failed - index.html not found
    exit /b 1
)

REM Update version info
echo 📝 Updating version info...
for /f "tokens=*" %%i in ('npm run --silent version') do set VERSION=%%i
echo {"version":"%VERSION%","environment":"%ENVIRONMENT%","deployedAt":"%date:~-4,4%-%date:~-10,2%-%date:~-7,2%T%time:~0,2%:%time:~3,2%:%time:~6,2%Z"} > current\version.json

echo 🎉 Deployment completed successfully!
echo Environment: %ENVIRONMENT%
echo Build directory: %BUILD_DIR%
echo Deployed to: current\

REM Cleanup old backups (keep last 5)
if "%ENVIRONMENT%"=="production" (
    echo 🧹 Cleaning up old backups...
    cd backups
    for /f "skip=5 delims=" %%i in ('dir /b /o-d') do rmdir /S /Q "%%i" 2>nul
    cd ..
    echo ✅ Cleanup completed
)

echo ✨ Deployment process finished!
endlocal