# AI Game Master - Project Structure

## Overview
This Angular application follows a feature-based architecture with clear separation of concerns.

## Directory Structure

```
src/app/
├── core/                    # Core services and singletons
│   ├── services/           # Core services (Supabase, etc.)
│   ├── interceptors/       # HTTP interceptors
│   └── guards/            # Route guards
├── features/              # Feature modules
│   ├── auth/             # Authentication feature
│   ├── game/             # Game interface feature
│   ├── character/        # Character management feature
│   └── campaign/         # Campaign selection feature
├── shared/               # Shared components and utilities
│   ├── components/       # Reusable components
│   ├── services/         # Shared services
│   ├── guards/          # Shared guards
│   └── pipes/           # Custom pipes
├── models/              # TypeScript interfaces and types
└── environments/        # Environment configurations
```

## Key Features

- **TypeScript Strict Mode**: Enabled for better type safety
- **ESLint**: Configured for code quality and consistency
- **Supabase Integration**: Ready for backend services
- **Modular Architecture**: Feature-based organization
- **Routing**: Angular Router configured
- **SCSS**: Styling with Sass support

## Getting Started

1. Install dependencies: `npm install`
2. Configure Supabase credentials in `src/environments/environment.ts`
3. Start development server: `ng serve`
4. Build for production: `ng build`

## Development Guidelines

- Place feature-specific code in respective feature modules
- Use shared module for reusable components
- Keep core services in the core module
- Follow Angular style guide conventions
- Use TypeScript interfaces for type safety