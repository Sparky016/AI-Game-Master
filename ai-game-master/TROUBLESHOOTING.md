# AI Game Master - Troubleshooting Guide

This guide helps resolve common issues with the AI Game Master application.

## Authentication Issues

### Problem: "Refused to connect" CSP Error

**Error Message:**
```
Refused to connect to 'http://localhost:54321/auth/v1/signup' because it violates the following Content Security Policy directive: "connect-src 'self' https://api.supabase.co"
```

**Cause:** Content Security Policy (CSP) is blocking connections to local Supabase instance.

**Solutions:**

#### Quick Fix
```bash
# Run the CSP diagnostic tool
npm run fix:csp

# Apply automatic fixes
npm run fix:csp:auto

# Restart the application
npm start
```

#### Manual Fix
1. **Check environment configuration:**
   ```bash
   npm run validate:config
   ```

2. **Verify .env.local file exists:**
   ```bash
   cp .env.example .env.local
   ```

3. **Clear browser cache and hard refresh** (Ctrl+Shift+R)

4. **Check browser console** for specific CSP violations

### Problem: Supabase Connection Failed

**Symptoms:**
- Authentication requests fail
- Database queries don't work
- "Connection refused" errors

**Solutions:**

#### For Local Supabase
```bash
# Check if Supabase is running
supabase status

# Start Supabase if not running
supabase start

# Reset Supabase if corrupted
supabase stop
supabase start
```

#### For Hosted Supabase
1. **Verify credentials in .env.local:**
   ```env
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_ANON_KEY=your-anon-key
   ```

2. **Check Supabase dashboard** for service status

3. **Test connection:**
   ```bash
   npm run validate:config
   ```

### Problem: Registration/Login Not Working

**Symptoms:**
- Forms submit but nothing happens
- No error messages shown
- Network requests fail silently

**Solutions:**

1. **Check browser console** for JavaScript errors

2. **Verify auth service configuration:**
   - Open browser dev tools
   - Check Network tab for failed requests
   - Look for CSP violations in Console tab

3. **Test authentication endpoints:**
   ```bash
   # The app will automatically test auth on startup
   # Check browser console for test results
   npm start
   ```

4. **Verify Supabase configuration:**
   ```bash
   curl -H "apikey: YOUR_ANON_KEY" \
        -H "Authorization: Bearer YOUR_ANON_KEY" \
        "YOUR_SUPABASE_URL/rest/v1/"
   ```

## AI Service Issues

### Problem: Ollama Not Responding

**Symptoms:**
- AI text generation fails
- "Connection refused" to localhost:11434

**Solutions:**

1. **Check if Ollama is running:**
   ```bash
   curl http://localhost:11434/api/tags
   ```

2. **Start Ollama:**
   ```bash
   ollama serve
   ```

3. **Install required models:**
   ```bash
   ollama pull llama2
   ollama pull mistral
   ```

4. **Check Ollama logs** for errors

### Problem: ComfyUI Not Responding

**Symptoms:**
- Image generation fails
- "Connection refused" to localhost:8188

**Solutions:**

1. **Check if ComfyUI is running:**
   ```bash
   curl http://localhost:8188/system_stats
   ```

2. **Start ComfyUI:**
   ```bash
   cd ComfyUI
   python main.py --listen 0.0.0.0 --port 8188
   ```

3. **Install required models** in `ComfyUI/models/checkpoints/`

4. **Check Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

## Build and Development Issues

### Problem: Build Fails

**Common Errors:**
- TypeScript compilation errors
- Missing dependencies
- Angular CLI issues

**Solutions:**

1. **Clear node_modules and reinstall:**
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

2. **Check Node.js version:**
   ```bash
   node --version  # Should be 20+
   ```

3. **Update Angular CLI:**
   ```bash
   npm install -g @angular/cli@latest
   ```

4. **Check for TypeScript errors:**
   ```bash
   npm run build
   ```

### Problem: Tests Failing

**Solutions:**

1. **Run specific test suites:**
   ```bash
   npm run test:unit
   npm run test:integration
   npm run test:e2e
   ```

2. **Check test configuration:**
   ```bash
   npm run validate:config
   ```

3. **Clear test cache:**
   ```bash
   npm run test -- --clearCache
   ```

## Performance Issues

### Problem: Slow Loading

**Solutions:**

1. **Check bundle size:**
   ```bash
   npm run build:prod
   npm run validate:deployment
   ```

2. **Enable performance monitoring:**
   - Check browser dev tools Performance tab
   - Monitor network requests
   - Check for memory leaks

3. **Optimize images and assets**

### Problem: High Memory Usage

**Solutions:**

1. **Check for memory leaks** in browser dev tools

2. **Disable performance monitoring** in production:
   ```typescript
   // In environment.prod.ts
   features: {
     enablePerformanceMonitor: false
   }
   ```

3. **Reduce cache sizes** in configuration

## Network and Connectivity Issues

### Problem: CORS Errors

**Solutions:**

1. **For local development:**
   ```bash
   # Start Ollama with CORS enabled
   OLLAMA_ORIGINS="http://localhost:4200" ollama serve
   ```

2. **For ComfyUI:** Add CORS headers or use proxy

3. **Check CSP configuration** allows required origins

### Problem: Firewall Blocking Connections

**Solutions:**

1. **Allow ports in firewall:**
   - 4200 (Angular dev server)
   - 54321 (Supabase local)
   - 11434 (Ollama)
   - 8188 (ComfyUI)

2. **Check antivirus software** for blocking

3. **Use different ports** if conflicts exist

## Diagnostic Tools

### Built-in Diagnostics

```bash
# Run comprehensive configuration check
npm run validate:config

# Check deployment readiness
npm run validate:deployment

# Fix CSP issues
npm run fix:csp

# Run setup wizard
npm run setup
```

### Browser Diagnostics

1. **Open Developer Tools** (F12)
2. **Check Console tab** for errors
3. **Check Network tab** for failed requests
4. **Check Security tab** for CSP violations

### Service Health Checks

```bash
# Test Supabase
curl http://localhost:54321/rest/v1/

# Test Ollama
curl http://localhost:11434/api/tags

# Test ComfyUI
curl http://localhost:8188/system_stats
```

## Getting Help

### Before Asking for Help

1. **Run diagnostics:**
   ```bash
   npm run validate:config
   npm run fix:csp
   ```

2. **Check logs:**
   - Browser console (F12)
   - Service logs (Supabase, Ollama, ComfyUI)
   - Application logs

3. **Try basic fixes:**
   - Clear browser cache
   - Restart services
   - Check network connectivity

### Information to Include

When reporting issues, include:

- **Error messages** (exact text)
- **Browser and version**
- **Operating system**
- **Node.js version**
- **Configuration** (without sensitive keys)
- **Steps to reproduce**

### Resources

- **Configuration Guide:** [CONFIGURATION.md](CONFIGURATION.md)
- **Deployment Guide:** [DEPLOYMENT.md](DEPLOYMENT.md)
- **Security Guide:** [SECURITY.md](SECURITY.md)
- **Quick Start:** [QUICKSTART.md](QUICKSTART.md)

## Common Solutions Summary

| Problem | Quick Fix |
|---------|-----------|
| CSP Errors | `npm run fix:csp:auto` |
| Auth Issues | `npm run validate:config` |
| Build Fails | `rm -rf node_modules && npm install` |
| Services Down | Check service status and restart |
| Slow Performance | Check bundle size and optimize |
| Network Issues | Check firewall and CORS settings |

Remember: Most issues can be resolved by ensuring all services are running and properly configured! 🚀