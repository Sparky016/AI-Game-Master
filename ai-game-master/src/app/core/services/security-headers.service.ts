import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SecurityHeadersService implements HttpInterceptor {
  private readonly securityHeaders = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  };

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Add security headers to outgoing requests
    let secureReq = req;
    
    // Add CSRF token if available
    const csrfToken = this.getCSRFToken();
    if (csrfToken) {
      secureReq = req.clone({
        setHeaders: {
          'X-CSRF-Token': csrfToken
        }
      });
    }

    // Add other security headers for API requests
    if (this.isAPIRequest(req.url)) {
      secureReq = secureReq.clone({
        setHeaders: {
          ...this.securityHeaders,
          'Content-Type': 'application/json'
        }
      });
    }

    return next.handle(secureReq);
  }

  /**
   * Initialize security headers in the document
   */
  initializeSecurityHeaders(): void {
    // Set Content Security Policy
    this.setCSP();
    
    // Set other security meta tags
    this.setSecurityMetaTags();
    
    // Initialize CSRF protection
    this.initializeCSRF();
  }

  /**
   * Set Content Security Policy
   */
  private setCSP(): void {
    // Build connect-src based on environment
    const connectSources = this.buildConnectSources();
    
    const cspDirectives = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // Angular needs unsafe-eval
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      `connect-src ${connectSources}`,
      "media-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'"
    ];

    // Only add upgrade-insecure-requests in production
    if (environment.production) {
      cspDirectives.push("upgrade-insecure-requests");
    }

    const csp = cspDirectives.join('; ');
    
    // Try to set via meta tag (fallback)
    let metaTag = document.querySelector('meta[http-equiv="Content-Security-Policy"]') as HTMLMetaElement;
    if (!metaTag) {
      metaTag = document.createElement('meta');
      metaTag.httpEquiv = 'Content-Security-Policy';
      document.head.appendChild(metaTag);
    }
    metaTag.content = csp;
  }

  /**
   * Build connect-src directive based on environment
   */
  private buildConnectSources(): string {
    const sources = ["'self'"];
    
    // Add Supabase URLs
    if (environment.supabase.url) {
      const supabaseUrl = new URL(environment.supabase.url);
      sources.push(supabaseUrl.origin);
      
      // Add WebSocket URL for Supabase realtime
      if (supabaseUrl.protocol === 'https:') {
        sources.push(`wss://${supabaseUrl.host}`);
      } else {
        sources.push(`ws://${supabaseUrl.host}`);
      }
    }
    
    // Add AI service URLs in development
    if (!environment.production) {
      if (environment.ai?.ollamaUrl) {
        try {
          const ollamaUrl = new URL(environment.ai.ollamaUrl);
          sources.push(ollamaUrl.origin);
        } catch (e) {
          console.warn('Invalid Ollama URL in environment:', environment.ai.ollamaUrl);
        }
      }
      
      if (environment.ai?.comfyuiUrl) {
        try {
          const comfyuiUrl = new URL(environment.ai.comfyuiUrl);
          sources.push(comfyuiUrl.origin);
        } catch (e) {
          console.warn('Invalid ComfyUI URL in environment:', environment.ai.comfyuiUrl);
        }
      }
      
      // Allow localhost connections in development
      sources.push('http://localhost:*');
      sources.push('ws://localhost:*');
    }
    
    return sources.join(' ');
  }

  /**
   * Set security-related meta tags
   */
  private setSecurityMetaTags(): void {
    const securityMetas = [
      { name: 'referrer', content: 'strict-origin-when-cross-origin' },
      { httpEquiv: 'X-Content-Type-Options', content: 'nosniff' },
      { httpEquiv: 'X-Frame-Options', content: 'DENY' },
      { httpEquiv: 'X-XSS-Protection', content: '1; mode=block' },
      { httpEquiv: 'Permissions-Policy', content: 'camera=(), microphone=(), geolocation=()' }
    ];

    securityMetas.forEach(meta => {
      let metaTag: HTMLMetaElement;
      
      if (meta.name) {
        metaTag = document.querySelector(`meta[name="${meta.name}"]`) as HTMLMetaElement;
        if (!metaTag) {
          metaTag = document.createElement('meta');
          metaTag.name = meta.name;
          document.head.appendChild(metaTag);
        }
      } else if (meta.httpEquiv) {
        metaTag = document.querySelector(`meta[http-equiv="${meta.httpEquiv}"]`) as HTMLMetaElement;
        if (!metaTag) {
          metaTag = document.createElement('meta');
          metaTag.httpEquiv = meta.httpEquiv;
          document.head.appendChild(metaTag);
        }
      }
      
      if (metaTag!) {
        metaTag.content = meta.content;
      }
    });
  }

  /**
   * Initialize CSRF protection
   */
  private initializeCSRF(): void {
    // Generate CSRF token if not exists
    if (!this.getCSRFToken()) {
      const token = this.generateCSRFToken();
      this.setCSRFToken(token);
    }
  }

  /**
   * Generate a CSRF token
   */
  generateCSRFToken(): string {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Get CSRF token from storage
   */
  private getCSRFToken(): string | null {
    try {
      return sessionStorage.getItem('csrf-token');
    } catch {
      return null;
    }
  }

  /**
   * Set CSRF token in storage
   */
  setCSRFToken(token: string): void {
    try {
      sessionStorage.setItem('csrf-token', token);
    } catch {
      // Fallback to memory storage if sessionStorage is not available
      (window as any).__csrfToken = token;
    }
  }

  /**
   * Check if request is to API endpoint
   */
  private isAPIRequest(url: string): boolean {
    return url.includes('/api/') || 
           url.includes('supabase.co') || 
           url.includes('/functions/');
  }

  /**
   * Validate CSRF token
   */
  validateCSRFToken(token: string): boolean {
    const storedToken = this.getCSRFToken();
    return storedToken !== null && storedToken === token;
  }

  /**
   * Refresh CSRF token
   */
  refreshCSRFToken(): string {
    const newToken = this.generateCSRFToken();
    this.setCSRFToken(newToken);
    return newToken;
  }

  /**
   * Clear security tokens (on logout)
   */
  clearSecurityTokens(): void {
    try {
      sessionStorage.removeItem('csrf-token');
    } catch {
      // Clear memory fallback
      delete (window as any).__csrfToken;
    }
  }

  /**
   * Check if current context is secure (HTTPS)
   */
  isSecureContext(): boolean {
    return window.isSecureContext || location.protocol === 'https:';
  }

  /**
   * Validate request origin
   */
  validateOrigin(origin: string): boolean {
    const allowedOrigins = [window.location.origin];
    
    // Add Supabase origin
    if (environment.supabase.url) {
      try {
        const supabaseUrl = new URL(environment.supabase.url);
        allowedOrigins.push(supabaseUrl.origin);
      } catch (e) {
        console.warn('Invalid Supabase URL in environment');
      }
    }
    
    // In development, allow localhost origins
    if (!environment.production) {
      allowedOrigins.push('http://localhost:54321'); // Supabase local
      allowedOrigins.push('http://localhost:11434'); // Ollama
      allowedOrigins.push('http://localhost:8188');  // ComfyUI
    }
    
    return allowedOrigins.includes(origin);
  }

  /**
   * Sanitize URL to prevent open redirects
   */
  sanitizeRedirectURL(url: string): string {
    try {
      const parsedURL = new URL(url, window.location.origin);
      
      // Only allow same-origin redirects
      if (parsedURL.origin !== window.location.origin) {
        return '/';
      }
      
      return parsedURL.pathname + parsedURL.search;
    } catch {
      // Invalid URL, return safe default
      return '/';
    }
  }

  /**
   * Generate nonce for inline scripts/styles
   */
  generateNonce(): string {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    return btoa(String.fromCharCode(...array));
  }
}