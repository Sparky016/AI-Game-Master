// Template for environment configuration
// Copy this file to environment.prod.ts and fill in your actual values
// DO NOT commit environment.prod.ts to version control

export const environment = {
  production: true,
  staging: false,
  appName: 'AI Game Master',
  version: '1.0.0',
  supabase: {
    url: 'YOUR_SUPABASE_URL_HERE', // e.g., 'https://your-project.supabase.co'
    anonKey: 'YOUR_SUPABASE_ANON_KEY_HERE' // Your Supabase anonymous key
  },
  ai: {
    ollamaUrl: '', // Optional - can be configured in user settings
    comfyuiUrl: 'http://localhost:8188',
    requestTimeout: 30000,
    maxRetries: 3
  },
  performance: {
    enableMonitoring: true,
    metricsInterval: 5000,
    cacheSize: 100
  },
  security: {
    enableCSP: true,
    enableRateLimit: true,
    maxRequestsPerMinute: 60
  },
  features: {
    enableServiceWorker: true,
    enablePerformanceMonitor: true,
    enableErrorReporting: true
  },
  logging: {
    level: 'warn', // Less verbose in production
    enableConsole: false
  }
};