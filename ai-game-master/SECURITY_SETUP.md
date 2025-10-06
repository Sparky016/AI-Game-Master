# Security Setup Guide

## 🔒 Protecting Your API Keys and Secrets

This guide helps you properly configure your environment to keep sensitive information secure.

## ⚠️ CRITICAL: What NOT to Commit

**NEVER commit these files to version control:**
- `.env`
- `.env.local`
- `.env.production`
- `src/environments/environment.prod.ts` (with real keys)
- Any file containing real API keys or secrets

## 🛡️ Secure Environment Setup

### 1. Development Environment

For local development, you can use the provided local Supabase configuration:

```bash
# Copy the example file
cp .env.example .env.local

# Edit .env.local with your local settings (safe to use local keys)
```

### 2. Production Environment

**Option A: Environment Variables (Recommended)**
Set these in your hosting platform (Vercel, Netlify, etc.):

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-real-anon-key
```

**Option B: Production Environment File**
1. Copy `src/environments/environment.template.ts` to `src/environments/environment.prod.ts`
2. Fill in your real values
3. **NEVER commit this file**

### 3. CI/CD Secrets

For GitHub Actions, add these as repository secrets:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- Any other API keys you use

## 🔍 Security Checklist

- [ ] Real API keys are not in any committed files
- [ ] `.env` files are in `.gitignore`
- [ ] Production environment files are in `.gitignore`
- [ ] CI/CD uses encrypted secrets
- [ ] Local development uses safe/local keys only

## 🚨 If You Accidentally Committed Secrets

1. **Immediately rotate/regenerate** all exposed keys
2. Remove the secrets from git history:
   ```bash
   git filter-branch --force --index-filter 'git rm --cached --ignore-unmatch path/to/file' --prune-empty --tag-name-filter cat -- --all
   ```
3. Force push to overwrite history (⚠️ dangerous):
   ```bash
   git push origin --force --all
   ```

## 📋 Environment Variables Reference

### Required for Production
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_ANON_KEY` - Your Supabase anonymous key

### Optional
- `OLLAMA_URL` - Ollama server URL (can be configured in app)
- `COMFYUI_URL` - ComfyUI server URL (can be configured in app)
- `LOG_LEVEL` - Logging level (debug, info, warn, error)

## 🔧 Local Development

For local development, you can safely use the provided local Supabase configuration. The keys in the example files are for local development only and are safe to commit.

## 📞 Need Help?

If you're unsure about any security practices:
1. Check this guide first
2. Review the `.gitignore` file
3. Ensure no real secrets are in committed files
4. When in doubt, use environment variables instead of files