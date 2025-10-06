# AI Game Master - Deployment Guide

## Overview

This document provides comprehensive instructions for deploying the AI Game Master application to various environments.

## Prerequisites

- Node.js 20 or higher
- npm or yarn package manager
- Docker (optional, for containerized deployment)
- Git (for CI/CD pipeline)

## Build Configurations

### Development Build
```bash
npm run build
```

### Staging Build
```bash
npm run build:staging
```

### Production Build
```bash
npm run build:prod
```

## Environment Configuration

The application supports three environments with specific configurations:

### Development
- Full debugging enabled
- Local Supabase instance
- Performance monitoring enabled
- Console logging enabled

### Staging
- Reduced logging
- Staging Supabase instance
- Performance monitoring enabled
- Error reporting enabled

### Production
- Minimal logging (errors only)
- Production Supabase instance
- Service worker enabled
- Optimized bundle size

## Deployment Methods

### 1. Manual Deployment

#### Linux/macOS
```bash
# Deploy to staging
./scripts/deploy.sh staging

# Deploy to production
./scripts/deploy.sh production
```

#### Windows
```cmd
# Deploy to staging
scripts\deploy.bat staging

# Deploy to production
scripts\deploy.bat production
```

### 2. Docker Deployment

#### Build Docker Image
```bash
# For production
docker build -t ai-game-master .

# For staging
docker build --build-arg BUILD_ENV=staging -t ai-game-master:staging .
```

#### Run with Docker Compose
```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down
```

### 3. CI/CD Pipeline

The application includes a GitHub Actions workflow that automatically:
- Runs tests on pull requests
- Builds for staging on develop branch
- Builds for production on main branch
- Performs security scans
- Runs E2E tests

## Environment Variables

### Required Variables

#### Supabase Configuration
```env
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
```

#### AI Services (Production)
```env
OLLAMA_URL=your_ollama_server_url
COMFYUI_URL=your_comfyui_server_url
```

#### Staging Environment
```env
SUPABASE_STAGING_URL=your_staging_supabase_url
SUPABASE_STAGING_ANON_KEY=your_staging_supabase_anon_key
OLLAMA_STAGING_URL=your_staging_ollama_url
COMFYUI_STAGING_URL=your_staging_comfyui_url
```

## Pre-Deployment Validation

### Run All Tests
```bash
npm run test:ci
```

### Validate Build
```bash
npm run validate:deployment
```

### Run Final Integration Tests
```bash
npm run test:final
```

## Deployment Checklist

### Pre-Deployment
- [ ] All tests passing
- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] AI services accessible
- [ ] Security headers configured
- [ ] Performance budgets met

### Post-Deployment
- [ ] Application loads successfully
- [ ] Authentication works
- [ ] Game functionality operational
- [ ] AI services responding
- [ ] Error monitoring active
- [ ] Performance metrics collected

## Monitoring and Maintenance

### Health Checks
The application provides several health check endpoints:
- `/health` - Basic application health
- Application integration service monitors all core services

### Performance Monitoring
- Bundle size monitoring
- Runtime performance metrics
- Cache effectiveness tracking
- Network request monitoring

### Error Handling
- Global error handler captures unhandled exceptions
- Service-level error handling with retry logic
- User-friendly error messages
- Error reporting to monitoring services

## Rollback Procedures

### Manual Rollback
```bash
# Restore from backup (production only)
cp -r backups/YYYYMMDD_HHMMSS/* current/
```

### Docker Rollback
```bash
# Switch to previous image version
docker-compose down
docker tag ai-game-master:previous ai-game-master:latest
docker-compose up -d
```

## Security Considerations

### Build Security
- Dependencies scanned for vulnerabilities
- Security headers implemented
- Input sanitization enabled
- Rate limiting configured

### Runtime Security
- CSP headers configured
- XSS protection enabled
- CSRF protection implemented
- Secure authentication flow

## Performance Optimization

### Build Optimizations
- Tree shaking enabled
- Bundle splitting configured
- Asset optimization
- Compression enabled

### Runtime Optimizations
- Lazy loading implemented
- Caching strategies configured
- Service worker for offline support
- Performance monitoring active

## Troubleshooting

### Common Issues

#### Build Failures
1. Check Node.js version compatibility
2. Clear node_modules and reinstall
3. Verify environment variables
4. Check for TypeScript errors

#### Deployment Failures
1. Verify server permissions
2. Check network connectivity
3. Validate environment configuration
4. Review deployment logs

#### Runtime Issues
1. Check browser console for errors
2. Verify API connectivity
3. Check authentication status
4. Review network requests

### Support Resources
- Application logs in browser console
- Network tab for API issues
- Performance tab for optimization
- Error reporting service for production issues

## Version Information

- Application Version: 1.0.0
- Angular Version: 19.2.0
- Node.js Version: 20+
- Build Date: Generated during deployment

## Contact Information

For deployment issues or questions, please refer to the project documentation or contact the development team.