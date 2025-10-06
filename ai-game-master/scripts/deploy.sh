#!/bin/bash

# AI Game Master Deployment Script
set -e

# Configuration
ENVIRONMENT=${1:-staging}
BUILD_DIR="dist/ai-game-master"
BACKUP_DIR="backups/$(date +%Y%m%d_%H%M%S)"

echo "🚀 Starting deployment for environment: $ENVIRONMENT"

# Validate environment
if [[ ! "$ENVIRONMENT" =~ ^(development|staging|production)$ ]]; then
    echo "❌ Invalid environment. Use: development, staging, or production"
    exit 1
fi

# Check prerequisites
echo "📋 Checking prerequisites..."
command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required but not installed."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "❌ npm is required but not installed."; exit 1; }

# Install dependencies
echo "📦 Installing dependencies..."
npm ci

# Run tests
echo "🧪 Running tests..."
npm run test:ci

# Build application
echo "🔨 Building application for $ENVIRONMENT..."
case $ENVIRONMENT in
    "production")
        npm run build:prod
        ;;
    "staging")
        npm run build:staging
        ;;
    *)
        npm run build
        ;;
esac

# Validate build
if [ ! -d "$BUILD_DIR" ]; then
    echo "❌ Build failed - output directory not found"
    exit 1
fi

echo "✅ Build completed successfully"

# Create backup if deploying to production
if [ "$ENVIRONMENT" = "production" ]; then
    echo "💾 Creating backup..."
    mkdir -p "$BACKUP_DIR"
    if [ -d "current" ]; then
        cp -r current/* "$BACKUP_DIR/"
        echo "✅ Backup created at $BACKUP_DIR"
    fi
fi

# Deploy files
echo "🚀 Deploying files..."
if [ -d "current" ]; then
    rm -rf current
fi
mkdir -p current
cp -r "$BUILD_DIR"/* current/

# Set permissions
chmod -R 755 current/

# Health check
echo "🏥 Performing health check..."
if [ -f "current/index.html" ]; then
    echo "✅ Health check passed"
else
    echo "❌ Health check failed - index.html not found"
    exit 1
fi

# Update version info
echo "📝 Updating version info..."
echo "{\"version\":\"$(npm run --silent version)\",\"environment\":\"$ENVIRONMENT\",\"deployedAt\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}" > current/version.json

echo "🎉 Deployment completed successfully!"
echo "Environment: $ENVIRONMENT"
echo "Build directory: $BUILD_DIR"
echo "Deployed to: current/"

# Cleanup old backups (keep last 5)
if [ "$ENVIRONMENT" = "production" ]; then
    echo "🧹 Cleaning up old backups..."
    cd backups
    ls -t | tail -n +6 | xargs -r rm -rf
    cd ..
    echo "✅ Cleanup completed"
fi

echo "✨ Deployment process finished!"