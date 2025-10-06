import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CSPDebugService {

  constructor() {}

  /**
   * Log current CSP configuration for debugging
   */
  logCSPConfiguration(): void {
    if (!environment.logging.enableConsole) return;

    console.group('🔒 Content Security Policy Debug');
    
    // Get current CSP from meta tag
    const cspMeta = document.querySelector('meta[http-equiv="Content-Security-Policy"]') as HTMLMetaElement;
    if (cspMeta) {
      console.log('Current CSP:', cspMeta.content);
      
      // Parse and display connect-src specifically
      const connectSrcMatch = cspMeta.content.match(/connect-src ([^;]+)/);
      if (connectSrcMatch) {
        console.log('Connect sources:', connectSrcMatch[1].split(' '));
      }
    } else {
      console.warn('No CSP meta tag found');
    }

    // Log environment URLs
    console.log('Environment URLs:');
    console.log('- Supabase:', environment.supabase.url);
    console.log('- Ollama:', environment.ai?.ollamaUrl);
    console.log('- ComfyUI:', environment.ai?.comfyuiUrl);
    console.log('- Production:', environment.production);

    console.groupEnd();
  }

  /**
   * Test if a URL would be allowed by current CSP
   */
  testCSPAllowance(url: string): boolean {
    try {
      const testUrl = new URL(url);
      const cspMeta = document.querySelector('meta[http-equiv="Content-Security-Policy"]') as HTMLMetaElement;
      
      if (!cspMeta) {
        console.warn('No CSP found, assuming allowed');
        return true;
      }

      const connectSrcMatch = cspMeta.content.match(/connect-src ([^;]+)/);
      if (!connectSrcMatch) {
        console.warn('No connect-src directive found');
        return false;
      }

      const allowedSources = connectSrcMatch[1].split(' ');
      
      // Check if URL matches any allowed source
      for (const source of allowedSources) {
        if (source === "'self'" && testUrl.origin === window.location.origin) {
          return true;
        }
        if (source === testUrl.origin) {
          return true;
        }
        if (source.includes('localhost:*') && testUrl.hostname === 'localhost') {
          return true;
        }
      }

      return false;
    } catch (error) {
      console.error('Error testing CSP allowance:', error);
      return false;
    }
  }

  /**
   * Validate that all required URLs are allowed by CSP
   */
  validateEnvironmentURLs(): { valid: boolean; issues: string[] } {
    const issues: string[] = [];
    
    // Test Supabase URL
    if (environment.supabase.url) {
      if (!this.testCSPAllowance(environment.supabase.url)) {
        issues.push(`Supabase URL not allowed by CSP: ${environment.supabase.url}`);
      }
    }

    // Test AI service URLs in development
    if (!environment.production) {
      if (environment.ai?.ollamaUrl && !this.testCSPAllowance(environment.ai.ollamaUrl)) {
        issues.push(`Ollama URL not allowed by CSP: ${environment.ai.ollamaUrl}`);
      }
      
      if (environment.ai?.comfyuiUrl && !this.testCSPAllowance(environment.ai.comfyuiUrl)) {
        issues.push(`ComfyUI URL not allowed by CSP: ${environment.ai.comfyuiUrl}`);
      }
    }

    return {
      valid: issues.length === 0,
      issues
    };
  }

  /**
   * Log CSP validation results
   */
  logCSPValidation(): void {
    if (!environment.logging.enableConsole) return;

    const validation = this.validateEnvironmentURLs();
    
    console.group('🔍 CSP Validation Results');
    
    if (validation.valid) {
      console.log('✅ All environment URLs are allowed by CSP');
    } else {
      console.warn('❌ CSP validation failed:');
      validation.issues.forEach(issue => console.warn(`  • ${issue}`));
    }
    
    console.groupEnd();
  }

  /**
   * Suggest CSP fixes for common issues
   */
  suggestCSPFixes(): string[] {
    const suggestions: string[] = [];
    const validation = this.validateEnvironmentURLs();
    
    if (!validation.valid) {
      suggestions.push('Update SecurityHeadersService to include missing URLs in connect-src');
      
      if (validation.issues.some(issue => issue.includes('localhost'))) {
        suggestions.push('Ensure localhost URLs are allowed in development environment');
      }
      
      if (validation.issues.some(issue => issue.includes('Supabase'))) {
        suggestions.push('Check that Supabase URL in environment matches CSP configuration');
      }
    }
    
    return suggestions;
  }
}