@echo off
REM Setup script for Supabase backend infrastructure on Windows
echo Setting up Supabase backend infrastructure...

REM Check if Supabase CLI is installed
supabase --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Supabase CLI not found. Installing...
    npm install -g @supabase/cli
)

REM Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo Docker is not running. Please start Docker Desktop and run this script again.
    exit /b 1
)

REM Start Supabase local development
echo Starting Supabase local development environment...
supabase start

REM Check if start was successful
if %errorlevel% equ 0 (
    echo.
    echo ✅ Supabase backend infrastructure setup complete!
    echo.
    echo Local Supabase URLs:
    echo - API URL: http://localhost:54321
    echo - Studio URL: http://localhost:54323
    echo - Database URL: postgresql://postgres:postgres@localhost:54322/postgres
    echo.
    echo The database schema has been automatically applied with:
    echo - User profiles and authentication
    echo - Character classes and campaigns
    echo - Game states and progress tracking
    echo - Row Level Security policies
    echo.
    echo You can now start the Angular development server.
) else (
    echo ❌ Failed to start Supabase. Please check the error messages above.
    exit /b 1
)