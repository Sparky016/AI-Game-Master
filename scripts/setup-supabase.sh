#!/bin/bash

# Setup script for Supabase backend infrastructure
echo "Setting up Supabase backend infrastructure..."

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "Supabase CLI not found. Installing..."
    npm install -g @supabase/cli
fi

# Check if Docker is running
if ! docker info &> /dev/null; then
    echo "Docker is not running. Please start Docker Desktop and run this script again."
    exit 1
fi

# Start Supabase local development
echo "Starting Supabase local development environment..."
supabase start

# Check if start was successful
if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Supabase backend infrastructure setup complete!"
    echo ""
    echo "Local Supabase URLs:"
    echo "- API URL: http://localhost:54321"
    echo "- Studio URL: http://localhost:54323"
    echo "- Database URL: postgresql://postgres:postgres@localhost:54322/postgres"
    echo ""
    echo "The database schema has been automatically applied with:"
    echo "- User profiles and authentication"
    echo "- Character classes and campaigns"
    echo "- Game states and progress tracking"
    echo "- Row Level Security policies"
    echo ""
    echo "You can now start the Angular development server."
else
    echo "❌ Failed to start Supabase. Please check the error messages above."
    exit 1
fi