# AI Game Master 🎮

An AI-powered tabletop RPG experience that brings your adventures to life with intelligent game mastering, dynamic storytelling, and AI-generated content.

## Features

- 🤖 **AI Game Master** - Intelligent storytelling and campaign management
- 🎨 **AI-Generated Content** - Dynamic character portraits and scene images
- 👥 **Character Creation** - Customizable characters with unique classes
- 📚 **Campaign System** - Pre-built campaigns with branching storylines
- 🔐 **User Authentication** - Secure user accounts and progress tracking
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile
- ⚡ **Real-time Updates** - Live game state synchronization
- 🛡️ **Security First** - Built-in security measures and input validation

## Quick Start

### Option 1: Automated Setup (Recommended)

```bash
# Clone the repository
git clone <your-repo-url>
cd ai-game-master

# Install dependencies
npm install

# Run the setup wizard
npm run setup

# Validate configuration
npm run validate:config

# Start the application
npm start
```

### Option 2: Manual Setup

See [QUICKSTART.md](QUICKSTART.md) for detailed manual setup instructions.

## Documentation

- 📋 **[Quick Start Guide](QUICKSTART.md)** - Get running in minutes
- ⚙️ **[Configuration Guide](CONFIGURATION.md)** - Detailed setup instructions
- 🚀 **[Deployment Guide](DEPLOYMENT.md)** - Production deployment
- 🧪 **[Testing Guide](TESTING.md)** - Testing and quality assurance
- 🔒 **[Security Guide](SECURITY.md)** - Security considerations

## Architecture

### Frontend (Angular 19)
- **Framework**: Angular 19 with standalone components
- **Styling**: SCSS with responsive design
- **State Management**: RxJS observables
- **Testing**: Jasmine/Karma + Playwright E2E

### Backend Services
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **AI Text Generation**: Ollama
- **AI Image Generation**: ComfyUI
- **Edge Functions**: Supabase Functions

### Infrastructure
- **Deployment**: Docker + Docker Compose
- **CI/CD**: GitHub Actions
- **Monitoring**: Built-in performance monitoring
- **Security**: CSP, rate limiting, input sanitization

## Development

### Prerequisites
- Node.js 20+
- npm or yarn
- Git

### Local Development Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up services**
   ```bash
   # Start Supabase (required)
   supabase start
   
   # AI Services (optional - can be configured later in Settings)
   # Start Ollama (optional)
   ollama serve
   ollama pull llama2
   
   # Start ComfyUI (optional)
   python main.py --listen 0.0.0.0 --port 8188
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

4. **Start development server**
   ```bash
   npm start
   ```

### Available Scripts

#### Development
- `npm start` - Start development server
- `npm run build` - Build for production
- `npm run setup` - Run configuration wizard
- `npm run validate:config` - Validate configuration

#### Testing
- `npm test` - Run unit tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:e2e` - Run end-to-end tests
- `npm run test:comprehensive` - Run all tests

#### Deployment
- `npm run build:prod` - Production build
- `npm run build:staging` - Staging build
- `npm run validate:deployment` - Validate deployment
- `npm run deploy:production` - Deploy to production

## Configuration

The application requires several services to be configured:

### Required Services

1. **Supabase** - Database and authentication
   - Local: `supabase start`
   - Hosted: Create project at [supabase.com](https://supabase.com)

2. **Ollama** - AI text generation
   - Install from [ollama.ai](https://ollama.ai)
   - Pull models: `ollama pull llama2`

3. **ComfyUI** - AI image generation
   - Clone from [GitHub](https://github.com/comfyanonymous/ComfyUI)
   - Install dependencies and models

### Environment Variables

Create `.env.local` with:

```env
# Supabase
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_key

# AI Services
OLLAMA_URL=http://localhost:11434
COMFYUI_URL=http://localhost:8188
```

See [CONFIGURATION.md](CONFIGURATION.md) for complete setup instructions.

## Deployment

### Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d
```

### Manual Deployment

```bash
# Build for production
npm run build:prod

# Validate deployment
npm run validate:deployment

# Deploy using your preferred method
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed deployment instructions.

## Testing

The application includes comprehensive testing:

- **Unit Tests** - Component and service testing
- **Integration Tests** - Service integration testing
- **E2E Tests** - Full user workflow testing
- **Performance Tests** - Load and performance testing
- **Security Tests** - Vulnerability and security testing

```bash
# Run all tests
npm run test:comprehensive

# Run specific test types
npm run test:unit
npm run test:integration
npm run test:e2e
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Run the test suite
6. Submit a pull request

### Development Guidelines

- Follow Angular style guide
- Write tests for new features
- Update documentation
- Follow security best practices
- Use semantic commit messages

## Security

Security is a top priority. The application includes:

- Input sanitization and validation
- Content Security Policy (CSP)
- Rate limiting and DDoS protection
- Secure authentication flow
- Regular security audits

See [SECURITY.md](SECURITY.md) for detailed security information.

## Performance

The application is optimized for performance:

- Lazy loading and code splitting
- Service worker for offline support
- Efficient caching strategies
- Performance monitoring
- Bundle size optimization

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

- 📖 **Documentation**: Check the guides in this repository
- 🐛 **Bug Reports**: Open an issue on GitHub
- 💡 **Feature Requests**: Open an issue with the enhancement label
- 💬 **Discussions**: Use GitHub Discussions for questions

## Acknowledgments

- [Angular](https://angular.io/) - Frontend framework
- [Supabase](https://supabase.com/) - Backend as a service
- [Ollama](https://ollama.ai/) - Local AI models
- [ComfyUI](https://github.com/comfyanonymous/ComfyUI) - AI image generation
- [Playwright](https://playwright.dev/) - E2E testing

---

**Ready to start your AI-powered adventure?** 🚀

Run `npm run setup` to get started!