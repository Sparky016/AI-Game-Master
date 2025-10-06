import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface AppConfig {
  production: boolean;
  staging: boolean;
  appName: string;
  version: string;
  supabase: {
    url: string;
    anonKey: string;
  };
  ai: {
    ollamaUrl: string;
    comfyuiUrl: string;
    requestTimeout: number;
    maxRetries: number;
  };
  performance: {
    enableMonitoring: boolean;
    metricsInterval: number;
    cacheSize: number;
  };
  security: {
    enableCSP: boolean;
    enableRateLimit: boolean;
    maxRequestsPerMinute: number;
  };
  features: {
    enableServiceWorker: boolean;
    enablePerformanceMonitor: boolean;
    enableErrorReporting: boolean;
  };
  logging: {
    level: string;
    enableConsole: boolean;
  };
}

@Injectable({
  providedIn: 'root'
})
export class ConfigService {
  private config: AppConfig = environment as AppConfig;

  constructor() {
    this.validateConfig();
  }

  /**
   * Get the complete configuration object
   */
  getConfig(): AppConfig {
    return { ...this.config };
  }

  /**
   * Get a specific configuration section
   */
  getSection<K extends keyof AppConfig>(section: K): AppConfig[K] {
    return this.config[section];
  }

  /**
   * Check if we're in production mode
   */
  isProduction(): boolean {
    return this.config.production;
  }

  /**
   * Check if we're in staging mode
   */
  isStaging(): boolean {
    return this.config.staging;
  }

  /**
   * Check if we're in development mode
   */
  isDevelopment(): boolean {
    return !this.config.production && !this.config.staging;
  }

  /**
   * Get environment name
   */
  getEnvironmentName(): string {
    if (this.config.production) return 'production';
    if (this.config.staging) return 'staging';
    return 'development';
  }

  /**
   * Check if a feature is enabled
   */
  isFeatureEnabled(feature: keyof AppConfig['features']): boolean {
    return this.config.features[feature];
  }

  /**
   * Get API URLs with fallbacks
   */
  getApiUrls() {
    return {
      supabase: this.config.supabase.url,
      ollama: this.config.ai.ollamaUrl,
      comfyui: this.config.ai.comfyuiUrl
    };
  }

  /**
   * Validate configuration on startup
   */
  private validateConfig(): void {
    const errors: string[] = [];

    // Validate required Supabase configuration
    if (!this.config.supabase.url) {
      errors.push('Supabase URL is required');
    }
    if (!this.config.supabase.anonKey) {
      errors.push('Supabase anonymous key is required');
    }

    // Validate AI service URLs in production
    if (this.config.production) {
      if (!this.config.ai.ollamaUrl) {
        errors.push('Ollama URL is required in production');
      }
      if (!this.config.ai.comfyuiUrl) {
        errors.push('ComfyUI URL is required in production');
      }
    }

    // Validate numeric values
    if (this.config.ai.requestTimeout <= 0) {
      errors.push('AI request timeout must be positive');
    }
    if (this.config.ai.maxRetries < 0) {
      errors.push('AI max retries must be non-negative');
    }
    if (this.config.performance.metricsInterval <= 0) {
      errors.push('Performance metrics interval must be positive');
    }
    if (this.config.performance.cacheSize <= 0) {
      errors.push('Cache size must be positive');
    }
    if (this.config.security.maxRequestsPerMinute <= 0) {
      errors.push('Max requests per minute must be positive');
    }

    if (errors.length > 0) {
      console.error('Configuration validation errors:', errors);
      if (this.config.production) {
        throw new Error(`Configuration validation failed: ${errors.join(', ')}`);
      }
    }
  }

  /**
   * Log configuration info (excluding sensitive data)
   */
  logConfigInfo(): void {
    if (!this.config.logging.enableConsole) return;

    const safeConfig = {
      environment: this.getEnvironmentName(),
      appName: this.config.appName,
      version: this.config.version,
      features: this.config.features,
      performance: this.config.performance,
      security: {
        enableCSP: this.config.security.enableCSP,
        enableRateLimit: this.config.security.enableRateLimit,
        maxRequestsPerMinute: this.config.security.maxRequestsPerMinute
      }
    };

    console.log('App Configuration:', safeConfig);
  }
}