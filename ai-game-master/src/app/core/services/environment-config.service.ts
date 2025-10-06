import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface EnvironmentStatus {
  isConfigured: boolean;
  missingConfigs: string[];
  warnings: string[];
  serviceUrls: {
    supabase: string;
    ollama: string;
    comfyui: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class EnvironmentConfigService {
  
  constructor() {}

  /**
   * Check if the environment is properly configured
   */
  checkConfiguration(): EnvironmentStatus {
    const missing: string[] = [];
    const warnings: string[] = [];

    // Check required Supabase configuration
    if (!environment.supabase.url) {
      missing.push('Supabase URL');
    }
    if (!environment.supabase.anonKey) {
      missing.push('Supabase Anonymous Key');
    }

    // AI service URLs are optional - users can configure in Settings
    if (!environment.ai.ollamaUrl) {
      warnings.push('Ollama URL not configured - can be set in Settings');
    }
    if (!environment.ai.comfyuiUrl) {
      warnings.push('ComfyUI URL not configured - can be set in Settings');
    }

    // Check for development warnings
    if (!environment.production) {
      if (environment.supabase.url.includes('localhost')) {
        warnings.push('Using local Supabase - ensure it\'s running');
      }
      if (environment.ai.ollamaUrl && environment.ai.ollamaUrl.includes('localhost')) {
        warnings.push('Using local Ollama - ensure it\'s running and has models');
      }
      if (environment.ai.comfyuiUrl && environment.ai.comfyuiUrl.includes('localhost')) {
        warnings.push('Using local ComfyUI - ensure it\'s running with models');
      }
    }

    // Production-specific checks
    if (environment.production) {
      if (environment.supabase.url.includes('localhost')) {
        missing.push('Production Supabase URL (currently using localhost)');
      }
      if (environment.ai.ollamaUrl && environment.ai.ollamaUrl.includes('localhost')) {
        warnings.push('Production Ollama URL using localhost - configure in Settings');
      }
      if (environment.ai.comfyuiUrl && environment.ai.comfyuiUrl.includes('localhost')) {
        warnings.push('Production ComfyUI URL using localhost - configure in Settings');
      }
    }

    return {
      isConfigured: missing.length === 0,
      missingConfigs: missing,
      warnings: warnings,
      serviceUrls: {
        supabase: environment.supabase.url,
        ollama: environment.ai.ollamaUrl,
        comfyui: environment.ai.comfyuiUrl
      }
    };
  }

  /**
   * Get environment information for debugging
   */
  getEnvironmentInfo() {
    return {
      environment: environment.production ? 'production' : 
                  environment.staging ? 'staging' : 'development',
      version: environment.version,
      appName: environment.appName,
      features: environment.features,
      performance: environment.performance,
      security: environment.security
    };
  }

  /**
   * Check if a specific service URL is accessible
   */
  async checkServiceHealth(service: 'supabase' | 'ollama' | 'comfyui'): Promise<boolean> {
    try {
      let url: string;
      let endpoint: string;

      switch (service) {
        case 'supabase':
          url = environment.supabase.url;
          endpoint = '/rest/v1/';
          break;
        case 'ollama':
          url = environment.ai.ollamaUrl;
          endpoint = '/api/tags';
          // Skip health check if URL is not configured
          if (!url) {
            console.log('Ollama URL not configured - skipping health check');
            return false;
          }
          break;
        case 'comfyui':
          url = environment.ai.comfyuiUrl;
          endpoint = '/system_stats';
          // Skip health check if URL is not configured
          if (!url) {
            console.log('ComfyUI URL not configured - skipping health check');
            return false;
          }
          break;
        default:
          return false;
      }

      const response = await fetch(`${url}${endpoint}`, {
        method: 'GET',
        headers: service === 'supabase' ? {
          'apikey': environment.supabase.anonKey,
          'Authorization': `Bearer ${environment.supabase.anonKey}`
        } : {},
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });

      return response.ok;
    } catch (error) {
      console.warn(`Health check failed for ${service}:`, error);
      return false;
    }
  }

  /**
   * Get configuration recommendations
   */
  getConfigurationRecommendations(): string[] {
    const recommendations: string[] = [];
    const status = this.checkConfiguration();

    if (!status.isConfigured) {
      recommendations.push('Complete the configuration setup using: npm run setup');
    }

    if (status.warnings.length > 0) {
      const hasAIWarnings = status.warnings.some(w => w.includes('Ollama') || w.includes('ComfyUI'));
      if (hasAIWarnings) {
        recommendations.push('Configure AI services in Settings for full functionality');
      }
      const hasServiceWarnings = status.warnings.some(w => w.includes('running'));
      if (hasServiceWarnings) {
        recommendations.push('Start required local services before using the application');
      }
    }

    if (!environment.production && environment.features.enablePerformanceMonitor) {
      recommendations.push('Performance monitoring is enabled - check the performance tab');
    }

    if (environment.production && environment.logging.enableConsole) {
      recommendations.push('Consider disabling console logging in production');
    }

    return recommendations;
  }

  /**
   * Log configuration status to console (development only)
   */
  logConfigurationStatus(): void {
    if (!environment.logging.enableConsole) return;

    const status = this.checkConfiguration();
    const info = this.getEnvironmentInfo();

    console.group('🎮 AI Game Master Configuration');
    console.log('Environment:', info.environment);
    console.log('Version:', info.version);
    console.log('Configuration Status:', status.isConfigured ? '✅ Complete' : '❌ Incomplete');

    if (status.missingConfigs.length > 0) {
      console.warn('Missing Configuration:', status.missingConfigs);
    }

    if (status.warnings.length > 0) {
      console.warn('Warnings:', status.warnings);
    }

    console.log('Service URLs:', status.serviceUrls);
    console.groupEnd();

    const recommendations = this.getConfigurationRecommendations();
    if (recommendations.length > 0) {
      console.group('💡 Recommendations');
      recommendations.forEach(rec => console.log(`• ${rec}`));
      console.groupEnd();
    }
  }
}