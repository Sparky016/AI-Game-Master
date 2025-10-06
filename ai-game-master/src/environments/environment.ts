export const environment = {
  production: false,
  staging: false,
  appName: 'AI Game Master',
  version: '1.0.0',
  supabase: {
    url: 'http://localhost:54321', // Local development - safe to commit
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxvY2FsaG9zdCIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNjQ1MTkyMDAwLCJleHAiOjE5NjA3NjgwMDB9.example-local-key' // Local development key
  },
  ai: {
    ollamaUrl: '', // Optional - can be configured in user 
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
    enableServiceWorker: false,
    enablePerformanceMonitor: true,
    enableErrorReporting: true
  },
  logging: {
    level: 'debug',
    enableConsole: true
  }
};