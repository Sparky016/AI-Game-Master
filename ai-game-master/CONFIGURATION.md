# AI Game Master - Configuration Guide

This guide will help you set up all the necessary API keys and URLs required to run the AI Game Master application.

## Quick Start

1. **Copy the environment template:**
   ```bash
   cp .env.example .env.local
   ```

2. **Edit `.env.local` with your actual values**

3. **Start the required services** (see sections below)

## Required Services Setup

### 1. Supabase Setup (Database & Authentication) - REQUIRED

Supabase provides the database and authentication backend for the application.

#### Option A: Local Development (Recommended for development)
```bash
# Install Supabase CLI
npm install -g supabase

# Start local Supabase
cd ai-game-master
supabase start

# The local instance will be available at:
# URL: http://localhost:54321
# Anon Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0
```

#### Option B: Hosted Supabase (For production/staging)
1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Go to Settings > API
4. Copy your Project URL and anon/public key
5. Update your environment variables:
   ```env
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_ANON_KEY=your-anon-key-here
   ```

## Optional AI Services Setup

**Note: AI services are now optional and can be configured at runtime through the Settings page.**

### 2. Ollama Setup (Text Generation AI) - OPTIONAL

Ollama provides the text generation capabilities for the game master. Users can configure this in the Settings page.

#### Local Installation (Optional)
```bash
# Install Ollama
# Visit: https://ollama.ai/download

# For Windows: Download and run the installer
# For macOS: brew install ollama
# For Linux: curl -fsSL https://ollama.ai/install.sh | sh

# Start Ollama service
ollama serve

# Pull required models
ollama pull llama2  # or your preferred model
ollama pull mistral # alternative model

# Ollama will be available at: http://localhost:11434
```

#### Remote Ollama Server (Optional)
Users can configure remote Ollama servers in the Settings page.

### 3. ComfyUI Setup (Image Generation) - OPTIONAL

ComfyUI provides image generation capabilities for character portraits and scenes. Users can configure this in the Settings page.

#### Local Installation (Optional)
```bash
# Clone ComfyUI
git clone https://github.com/comfyanonymous/ComfyUI.git
cd ComfyUI

# Install dependencies
pip install -r requirements.txt

# Download models (place in models/checkpoints/)
# Recommended: Stable Diffusion 1.5 or SDXL

# Start ComfyUI
python main.py --listen 0.0.0.0 --port 8188

# ComfyUI will be available at: http://localhost:8188
```

#### Remote ComfyUI Server (Optional)
Users can configure remote ComfyUI servers in the Settings page.

## Environment Configuration Files

### Development (.env.local)
```env
# Supabase (Local)
SUPABASE_URL=http://localhost:54321
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0

# AI Services (Local)
OLLAMA_URL=http://localhost:11434
COMFYUI_URL=http://localhost:8188
```

### Staging Environment Variables
```env
# Supabase (Staging)
SUPABASE_STAGING_URL=https://your-staging-project.supabase.co
SUPABASE_STAGING_ANON_KEY=your-staging-anon-key

# AI Services (Staging)
OLLAMA_STAGING_URL=https://your-staging-ollama.com
COMFYUI_STAGING_URL=https://your-staging-comfyui.com
```

### Production Environment Variables
```env
# Supabase (Production)
SUPABASE_URL=https://your-production-project.supabase.co
SUPABASE_ANON_KEY=your-production-anon-key

# AI Services (Production)
OLLAMA_URL=https://your-production-ollama.com
COMFYUI_URL=https://your-production-comfyui.com
```

## Service Verification

### Test Supabase Connection
```bash
# Check if Supabase is accessible
curl -H "apikey: YOUR_ANON_KEY" \
     -H "Authorization: Bearer YOUR_ANON_KEY" \
     "YOUR_SUPABASE_URL/rest/v1/"
```

### Test Ollama Connection
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Test text generation
curl http://localhost:11434/api/generate -d '{
  "model": "llama2",
  "prompt": "Hello, world!",
  "stream": false
}'
```

### Test ComfyUI Connection
```bash
# Check if ComfyUI is running
curl http://localhost:8188/system_stats

# Check available models
curl http://localhost:8188/object_info
```

## Alternative AI Service Providers

If you prefer not to run local AI services, you can use these alternatives:

### OpenAI API (Alternative to Ollama)
```env
OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-3.5-turbo
```

### Replicate API (Alternative to ComfyUI)
```env
REPLICATE_API_TOKEN=your-replicate-token
```

### Hugging Face API
```env
HUGGINGFACE_API_KEY=your-huggingface-token
```

## Docker Configuration

If using Docker, create a `.env` file for docker-compose:

```env
# .env file for docker-compose
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
OLLAMA_URL=http://ollama:11434
COMFYUI_URL=http://comfyui:8188
BUILD_ENV=production
PORT=80
DOMAIN=yourdomain.com
```

## CI/CD Configuration

For GitHub Actions, set these as repository secrets:

### Required Secrets
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `OLLAMA_URL`
- `COMFYUI_URL`

### Optional Secrets
- `SUPABASE_STAGING_URL`
- `SUPABASE_STAGING_ANON_KEY`
- `OLLAMA_STAGING_URL`
- `COMFYUI_STAGING_URL`
- `CODECOV_TOKEN` (if using code coverage)

## Troubleshooting

### Common Issues

#### Supabase Connection Issues
```bash
# Check if Supabase is running (local)
supabase status

# Reset local Supabase
supabase stop
supabase start
```

#### Ollama Connection Issues
```bash
# Check Ollama status
ollama list

# Restart Ollama service
# Windows: Restart from system tray
# macOS/Linux: killall ollama && ollama serve
```

#### ComfyUI Connection Issues
```bash
# Check if ComfyUI is running
curl http://localhost:8188/system_stats

# Common issues:
# - Missing models in models/checkpoints/
# - Python dependencies not installed
# - Port 8188 already in use
```

### Environment Variable Loading Issues

The application loads environment variables in this order:
1. System environment variables
2. `.env.local` file (development)
3. `.env` file (fallback)
4. Default values in environment files

### CORS Issues

If you encounter CORS issues with local AI services:

#### Ollama CORS
```bash
# Start Ollama with CORS enabled
OLLAMA_ORIGINS="http://localhost:4200" ollama serve
```

#### ComfyUI CORS
Add CORS headers to ComfyUI or use a proxy.

## Security Considerations

### Development
- Use local services when possible
- Keep API keys in `.env.local` (not committed to git)
- Use different keys for different environments

### Production
- Use environment variables, not files
- Rotate API keys regularly
- Use HTTPS for all external services
- Enable rate limiting and monitoring

## Getting Help

If you encounter issues:

1. Check the service logs
2. Verify network connectivity
3. Confirm API keys are correct
4. Check the troubleshooting section above
5. Review the application logs in browser console

For service-specific help:
- [Supabase Documentation](https://supabase.com/docs)
- [Ollama Documentation](https://ollama.ai/docs)
- [ComfyUI Documentation](https://github.com/comfyanonymous/ComfyUI)