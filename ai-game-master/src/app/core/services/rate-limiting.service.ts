import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, throwError } from 'rxjs';

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  blockDurationMs?: number;
}

interface RequestRecord {
  timestamp: number;
  count: number;
}

@Injectable({
  providedIn: 'root'
})
export class RateLimitingService {
  private readonly requestHistory = new Map<string, RequestRecord[]>();
  private readonly blockedUsers = new Map<string, number>();
  
  // Rate limit configurations for different services
  private readonly rateLimits: Record<string, RateLimitConfig> = {
    'ai-narrative': {
      maxRequests: 10,
      windowMs: 60000, // 1 minute
      blockDurationMs: 300000 // 5 minutes
    },
    'ai-image': {
      maxRequests: 5,
      windowMs: 60000, // 1 minute
      blockDurationMs: 600000 // 10 minutes
    },
    'auth': {
      maxRequests: 5,
      windowMs: 300000, // 5 minutes
      blockDurationMs: 900000 // 15 minutes
    },
    'character-creation': {
      maxRequests: 3,
      windowMs: 60000, // 1 minute
      blockDurationMs: 180000 // 3 minutes
    },
    'game-save': {
      maxRequests: 20,
      windowMs: 60000, // 1 minute
      blockDurationMs: 60000 // 1 minute
    }
  };

  private readonly rateLimitStatus = new BehaviorSubject<{[key: string]: boolean}>({});

  /**
   * Check if a request is allowed for the given service and user
   */
  checkRateLimit(serviceType: string, userId: string): Observable<boolean> {
    const key = `${serviceType}:${userId}`;
    
    // Check if user is currently blocked
    if (this.isUserBlocked(key)) {
      return throwError(() => new Error(`Rate limit exceeded for ${serviceType}. Please try again later.`));
    }

    const config = this.rateLimits[serviceType];
    if (!config) {
      // No rate limit configured for this service
      return new BehaviorSubject(true).asObservable();
    }

    const now = Date.now();
    const windowStart = now - config.windowMs;

    // Get or create request history for this key
    let history = this.requestHistory.get(key) || [];
    
    // Remove old requests outside the window
    history = history.filter(record => record.timestamp > windowStart);

    // Count requests in current window
    const requestCount = history.reduce((sum, record) => sum + record.count, 0);

    if (requestCount >= config.maxRequests) {
      // Rate limit exceeded - block user
      this.blockUser(key, config.blockDurationMs || 300000);
      this.updateRateLimitStatus(serviceType, false);
      return throwError(() => new Error(`Rate limit exceeded for ${serviceType}. Maximum ${config.maxRequests} requests per ${config.windowMs / 1000} seconds.`));
    }

    // Add current request to history
    history.push({ timestamp: now, count: 1 });
    this.requestHistory.set(key, history);

    this.updateRateLimitStatus(serviceType, true);
    return new BehaviorSubject(true).asObservable();
  }

  /**
   * Record a successful request
   */
  recordRequest(serviceType: string, userId: string): void {
    const key = `${serviceType}:${userId}`;
    const now = Date.now();
    
    let history = this.requestHistory.get(key) || [];
    history.push({ timestamp: now, count: 1 });
    this.requestHistory.set(key, history);
  }

  /**
   * Check if user is currently blocked
   */
  private isUserBlocked(key: string): boolean {
    const blockUntil = this.blockedUsers.get(key);
    if (!blockUntil) return false;

    if (Date.now() > blockUntil) {
      // Block has expired
      this.blockedUsers.delete(key);
      return false;
    }

    return true;
  }

  /**
   * Block a user for the specified duration
   */
  private blockUser(key: string, durationMs: number): void {
    const blockUntil = Date.now() + durationMs;
    this.blockedUsers.set(key, blockUntil);
  }

  /**
   * Get remaining requests for a service
   */
  getRemainingRequests(serviceType: string, userId: string): number {
    const key = `${serviceType}:${userId}`;
    const config = this.rateLimits[serviceType];
    
    if (!config) return Infinity;

    const now = Date.now();
    const windowStart = now - config.windowMs;
    const history = this.requestHistory.get(key) || [];
    
    const requestCount = history
      .filter(record => record.timestamp > windowStart)
      .reduce((sum, record) => sum + record.count, 0);

    return Math.max(0, config.maxRequests - requestCount);
  }

  /**
   * Get time until rate limit resets
   */
  getResetTime(serviceType: string, userId: string): number {
    const key = `${serviceType}:${userId}`;
    const config = this.rateLimits[serviceType];
    
    if (!config) return 0;

    const history = this.requestHistory.get(key) || [];
    if (history.length === 0) return 0;

    const oldestRequest = Math.min(...history.map(r => r.timestamp));
    const resetTime = oldestRequest + config.windowMs;
    
    return Math.max(0, resetTime - Date.now());
  }

  /**
   * Get rate limit status observable
   */
  getRateLimitStatus(): Observable<{[key: string]: boolean}> {
    return this.rateLimitStatus.asObservable();
  }

  /**
   * Update rate limit status
   */
  private updateRateLimitStatus(serviceType: string, allowed: boolean): void {
    const current = this.rateLimitStatus.value;
    this.rateLimitStatus.next({
      ...current,
      [serviceType]: allowed
    });
  }

  /**
   * Clear rate limit history for a user (admin function)
   */
  clearUserHistory(userId: string): void {
    const keysToDelete: string[] = [];
    
    for (const key of this.requestHistory.keys()) {
      if (key.endsWith(`:${userId}`)) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => {
      this.requestHistory.delete(key);
      this.blockedUsers.delete(key);
    });
  }

  /**
   * Get current rate limit configuration
   */
  getRateLimitConfig(serviceType: string): RateLimitConfig | null {
    return this.rateLimits[serviceType] || null;
  }

  /**
   * Clean up old entries (should be called periodically)
   */
  cleanup(): void {
    const now = Date.now();
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours

    // Clean up request history
    for (const [key, history] of this.requestHistory.entries()) {
      const filteredHistory = history.filter(record => 
        now - record.timestamp < maxAge
      );
      
      if (filteredHistory.length === 0) {
        this.requestHistory.delete(key);
      } else {
        this.requestHistory.set(key, filteredHistory);
      }
    }

    // Clean up expired blocks
    for (const [key, blockUntil] of this.blockedUsers.entries()) {
      if (now > blockUntil) {
        this.blockedUsers.delete(key);
      }
    }
  }
}