# AI Game Master - Quick Start Guide

Get up and running with AI Game Master in minutes!

## Prerequisites

- **Node.js 20+** - [Download here](https://nodejs.org/)
- **Git** - [Download here](https://git-scm.com/)

## Option 1: Automated Setup (Recommended)

### 1. Clone and Install
```bash
git clone <your-repo-url>
cd ai-game-master
npm install
```

### 2. Run Setup Wizard
```bash
npm run setup
```
The wizard will guide you through configuration for your environment.

### 3. Validate Configuration
```bash
npm run validate:config
```

### 4. Start the Application
```bash
npm start
```

Visit `http://localhost:4200` to see your application!

## Option 2: Manual Setup

### 1. Clone and Install
```bash
git clone <your-repo-url>
cd ai-game-master
npm install
```

### 2. Create Configuration
```bash
cp .env.example .env.local
```

### 3. Edit Configuration
Edit `.env.local` with your API keys and URLs:

```env
# Supabase (required)
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_key

# AI Services (required)
OLLAMA_URL=http://localhost:11434
COMFYUI_URL=http://localhost:8188
```

### 4. Start Required Services

#### Local Supabase (Required)
```bash
npm install -g supabase
supabase start
```

#### AI Services (Optional - can be configured later in Settings)
AI services are now optional and can be configured at runtime:

**Ollama (AI Text Generation) - Optional**
```bash
# Install Ollama from https://ollama.ai
ollama serve
ollama pull llama2
```

**ComfyUI (AI Image Generation) - Optional**
```bash
# Clone and setup ComfyUI
git clone https://github.com/comfyanonymous/ComfyUI.git
cd ComfyUI
pip install -r requirements.txt
python main.py --listen 0.0.0.0 --port 8188
```

**Note:** You can skip the AI services setup and configure them later through the Settings page in the application.

### 5. Validate and Start
```bash
npm run validate:config
npm start
```

## Service URLs

Once everything is running, you should have:

- **Application**: http://localhost:4200
- **Supabase**: http://localhost:54321
- **Ollama**: http://localhost:11434
- **ComfyUI**: http://localhost:8188

## Troubleshooting

### Common Issues

#### "Service not accessible" errors
1. Check if the service is running
2. Verify the URL in your configuration
3. Check firewall/network settings

#### Supabase connection issues
```bash
# Check status
supabase status

# Restart if needed
supabase stop && supabase start
```

#### Ollama connection issues
```bash
# Check if running
curl http://localhost:11434/api/tags

# Install models if needed
ollama pull llama2
```

#### ComfyUI connection issues
```bash
# Check if running
curl http://localhost:8188/system_stats

# Common fixes:
# - Install missing Python dependencies
# - Download models to models/checkpoints/
# - Check port 8188 isn't in use
```

### Getting Help

1. **Run diagnostics**: `npm run validate:config`
2. **Check logs**: Browser console (F12)
3. **Review documentation**: 
   - `CONFIGURATION.md` - Detailed setup
   - `DEPLOYMENT.md` - Production deployment
   - `TESTING.md` - Testing guide

## Next Steps

### Development
- Explore the codebase
- Run tests: `npm test`
- Check code coverage: `npm run test:coverage`

### Production Deployment
- Review `DEPLOYMENT.md`
- Set up CI/CD pipeline
- Configure production services

### Customization
- Modify campaigns in `supabase/migrations/`
- Customize character classes
- Add new AI models

## Available Scripts

### Development
- `npm start` - Start development server
- `npm run build` - Build for production
- `npm run setup` - Run setup wizard
- `npm run validate:config` - Validate configuration

### Testing
- `npm test` - Run unit tests
- `npm run test:e2e` - Run end-to-end tests
- `npm run test:comprehensive` - Run all tests

### Deployment
- `npm run build:prod` - Production build
- `npm run validate:deployment` - Validate build
- `npm run deploy:production` - Deploy to production

## Support

Need help? Check these resources:

1. **Configuration Issues**: See `CONFIGURATION.md`
2. **Deployment Issues**: See `DEPLOYMENT.md`
3. **Testing Issues**: See `TESTING.md`
4. **Security Concerns**: See `SECURITY.md`

## What's Next?

Once you have the application running:

1. **Create an account** - Register a new user
2. **Create a character** - Choose a class and customize
3. **Start a campaign** - Select from available campaigns
4. **Begin your adventure** - Interact with the AI Game Master!

Enjoy your AI-powered tabletop RPG experience! 🎮✨