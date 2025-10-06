import { Injectable } from '@angular/core';
import { Observable, Subject, BehaviorSubject, timer, EMPTY } from 'rxjs';
import { debounceTime, throttleTime, switchMap, tap, catchError, share, distinctUntilChanged } from 'rxjs/operators';

export interface ThrottleConfig {
  debounceMs?: number;
  throttleMs?: number;
  maxConcurrent?: number;
  retryAttempts?: number;
  retryDelayMs?: number;
}

export interface RequestMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  throttledRequests: number;
  averageResponseTime: number;
  currentConcurrent: number;
  maxConcurrentReached: number;
}

interface PendingRequest {
  id: string;
  timestamp: Date;
  operation: () => Observable<any>;
  config: ThrottleConfig;
  retryCount: number;
}

@Injectable({
  providedIn: 'root'
})
export class RequestThrottlingService {
  private readonly DEFAULT_CONFIG: ThrottleConfig = {
    debounceMs: 300,
    throttleMs: 1000,
    maxConcurrent: 3,
    retryAttempts: 2,
    retryDelayMs: 1000
  };

  // Action-specific subjects
  private gameActionSubject = new Subject<() => Observable<any>>();
  private imageGenerationSubject = new Subject<() => Observable<any>>();
  private apiRequestSubject = new Subject<() => Observable<any>>();
  private searchSubject = new Subject<string>();

  // Metrics tracking
  private metricsSubject = new BehaviorSubject<RequestMetrics>({
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    throttledRequests: 0,
    averageResponseTime: 0,
    currentConcurrent: 0,
    maxConcurrentReached: 0
  });

  private currentConcurrent = 0;
  private responseTimes: number[] = [];
  private requestQueue: PendingRequest[] = [];
  private activeRequests = new Map<string, Date>();

  public readonly metrics$ = this.metricsSubject.asObservable();

  // Throttled observables
  public readonly throttledGameActions$ = this.gameActionSubject.pipe(
    debounceTime(500), // Longer debounce for game actions
    throttleTime(2000), // Prevent rapid game actions
    switchMap(operation => this.executeWithThrottling(operation, {
      ...this.DEFAULT_CONFIG,
      debounceMs: 500,
      throttleMs: 2000,
      maxConcurrent: 1 // Only one game action at a time
    })),
    share()
  );

  public readonly throttledImageGeneration$ = this.imageGenerationSubject.pipe(
    debounceTime(1000), // Debounce image requests
    throttleTime(3000), // Throttle image generation
    switchMap(operation => this.executeWithThrottling(operation, {
      ...this.DEFAULT_CONFIG,
      debounceMs: 1000,
      throttleMs: 3000,
      maxConcurrent: 2 // Allow 2 concurrent image generations
    })),
    share()
  );

  public readonly throttledApiRequests$ = this.apiRequestSubject.pipe(
    debounceTime(200), // Short debounce for API requests
    throttleTime(500), // Moderate throttling
    switchMap(operation => this.executeWithThrottling(operation, this.DEFAULT_CONFIG)),
    share()
  );

  public readonly throttledSearch$ = this.searchSubject.pipe(
    debounceTime(300), // Debounce search input
    distinctUntilChanged(), // Only emit when search term changes
    switchMap(searchTerm => this.performSearch(searchTerm)),
    share()
  );

  constructor() {
    this.initializeSubscriptions();
  }

  /**
   * Submit a game action with throttling
   */
  submitGameAction(operation: () => Observable<any>): Observable<any> {
    this.gameActionSubject.next(operation);
    return this.throttledGameActions$;
  }

  /**
   * Submit an image generation request with throttling
   */
  submitImageGeneration(operation: () => Observable<any>): Observable<any> {
    this.imageGenerationSubject.next(operation);
    return this.throttledImageGeneration$;
  }

  /**
   * Submit an API request with throttling
   */
  submitApiRequest(operation: () => Observable<any>): Observable<any> {
    this.apiRequestSubject.next(operation);
    return this.throttledApiRequests$;
  }

  /**
   * Submit a search query with debouncing
   */
  submitSearch(searchTerm: string): void {
    this.searchSubject.next(searchTerm);
  }

  /**
   * Execute operation with custom throttling configuration
   */
  executeWithCustomThrottling(
    operation: () => Observable<any>, 
    config: ThrottleConfig
  ): Observable<any> {
    return this.executeWithThrottling(operation, { ...this.DEFAULT_CONFIG, ...config });
  }

  /**
   * Check if a request type is currently throttled
   */
  isThrottled(requestType: 'game' | 'image' | 'api'): boolean {
    const now = Date.now();
    const config = this.getConfigForType(requestType);
    
    // Check if we're at max concurrent requests
    if (this.currentConcurrent >= (config.maxConcurrent || 3)) {
      return true;
    }

    // Check throttle timing
    const lastRequestTime = this.getLastRequestTime(requestType);
    if (lastRequestTime && (now - lastRequestTime) < (config.throttleMs || 1000)) {
      return true;
    }

    return false;
  }

  /**
   * Get current request metrics
   */
  getMetrics(): RequestMetrics {
    return this.metricsSubject.value;
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metricsSubject.next({
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      throttledRequests: 0,
      averageResponseTime: 0,
      currentConcurrent: 0,
      maxConcurrentReached: 0
    });
    this.responseTimes = [];
    this.currentConcurrent = 0;
  }

  /**
   * Get queue status
   */
  getQueueStatus(): {
    queueLength: number;
    oldestRequest: Date | null;
    estimatedWaitTime: number;
  } {
    const queueLength = this.requestQueue.length;
    const oldestRequest = queueLength > 0 ? this.requestQueue[0].timestamp : null;
    const estimatedWaitTime = queueLength * 1000; // Rough estimate

    return {
      queueLength,
      oldestRequest,
      estimatedWaitTime
    };
  }

  /**
   * Cancel all pending requests
   */
  cancelPendingRequests(): void {
    this.requestQueue = [];
    this.updateMetrics({ throttledRequests: this.metricsSubject.value.throttledRequests + this.requestQueue.length });
  }

  // Private methods

  private initializeSubscriptions(): void {
    // Subscribe to throttled observables to initialize them
    this.throttledGameActions$.subscribe();
    this.throttledImageGeneration$.subscribe();
    this.throttledApiRequests$.subscribe();
    this.throttledSearch$.subscribe();
  }

  private executeWithThrottling(
    operation: () => Observable<any>, 
    config: ThrottleConfig
  ): Observable<any> {
    const requestId = this.generateRequestId();
    
    // Check if we should throttle
    if (this.shouldThrottle(config)) {
      this.updateMetrics({ throttledRequests: this.metricsSubject.value.throttledRequests + 1 });
      return EMPTY;
    }

    // Track concurrent requests
    this.currentConcurrent++;
    this.activeRequests.set(requestId, new Date());
    
    const metrics = this.metricsSubject.value;
    this.updateMetrics({ 
      currentConcurrent: this.currentConcurrent,
      maxConcurrentReached: Math.max(metrics.maxConcurrentReached, this.currentConcurrent),
      totalRequests: metrics.totalRequests + 1
    });

    const startTime = Date.now();

    return operation().pipe(
      tap(() => {
        // Success metrics
        const responseTime = Date.now() - startTime;
        this.recordResponseTime(responseTime);
        this.updateMetrics({ successfulRequests: metrics.successfulRequests + 1 });
      }),
      catchError(error => {
        // Error metrics
        this.updateMetrics({ failedRequests: metrics.failedRequests + 1 });
        
        // Retry logic
        if (config.retryAttempts && config.retryAttempts > 0) {
          return this.retryOperation(operation, config, 1);
        }
        
        throw error;
      }),
      tap({
        finalize: () => {
          // Cleanup
          this.currentConcurrent--;
          this.activeRequests.delete(requestId);
          this.updateMetrics({ currentConcurrent: this.currentConcurrent });
        }
      })
    );
  }

  private retryOperation(
    operation: () => Observable<any>, 
    config: ThrottleConfig, 
    attempt: number
  ): Observable<any> {
    if (attempt > (config.retryAttempts || 0)) {
      throw new Error('Max retry attempts reached');
    }

    const retryDelay = (config.retryDelayMs || 1000) * Math.pow(2, attempt - 1); // Exponential backoff
    
    return timer(retryDelay).pipe(
      switchMap(() => operation()),
      catchError(error => {
        if (attempt < (config.retryAttempts || 0)) {
          return this.retryOperation(operation, config, attempt + 1);
        }
        throw error;
      })
    );
  }

  private shouldThrottle(config: ThrottleConfig): boolean {
    return this.currentConcurrent >= (config.maxConcurrent || 3);
  }

  private recordResponseTime(responseTime: number): void {
    this.responseTimes.push(responseTime);
    
    // Keep only last 100 response times
    if (this.responseTimes.length > 100) {
      this.responseTimes = this.responseTimes.slice(-100);
    }

    const averageResponseTime = this.responseTimes.reduce((sum, time) => sum + time, 0) / this.responseTimes.length;
    this.updateMetrics({ averageResponseTime: Math.round(averageResponseTime) });
  }

  private updateMetrics(updates: Partial<RequestMetrics>): void {
    const currentMetrics = this.metricsSubject.value;
    this.metricsSubject.next({ ...currentMetrics, ...updates });
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getConfigForType(requestType: 'game' | 'image' | 'api'): ThrottleConfig {
    switch (requestType) {
      case 'game':
        return { ...this.DEFAULT_CONFIG, debounceMs: 500, throttleMs: 2000, maxConcurrent: 1 };
      case 'image':
        return { ...this.DEFAULT_CONFIG, debounceMs: 1000, throttleMs: 3000, maxConcurrent: 2 };
      case 'api':
        return this.DEFAULT_CONFIG;
      default:
        return this.DEFAULT_CONFIG;
    }
  }

  private getLastRequestTime(requestType: string): number | null {
    // This would typically be stored in a more sophisticated way
    // For now, we'll use a simple approach
    const key = `lastRequest_${requestType}`;
    const stored = sessionStorage.getItem(key);
    return stored ? parseInt(stored, 10) : null;
  }

  private performSearch(searchTerm: string): Observable<any> {
    // This would integrate with your search service
    // For now, return empty observable
    return EMPTY;
  }
}

// Decorator for automatic throttling
export function Throttled(config?: ThrottleConfig) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    
    descriptor.value = function (...args: any[]) {
      const throttlingService = new RequestThrottlingService();
      const operation = () => method.apply(this, args);
      
      return throttlingService.executeWithCustomThrottling(operation, config || {});
    };
  };
}

// Utility functions for common throttling patterns
export class ThrottlingUtils {
  static createDebouncedFunction<T>(
    fn: (...args: any[]) => T, 
    delay: number
  ): (...args: any[]) => void {
    let timeoutId: any;
    
    return (...args: any[]) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => fn(...args), delay);
    };
  }

  static createThrottledFunction<T>(
    fn: (...args: any[]) => T, 
    delay: number
  ): (...args: any[]) => void {
    let lastCall = 0;
    
    return (...args: any[]) => {
      const now = Date.now();
      if (now - lastCall >= delay) {
        lastCall = now;
        fn(...args);
      }
    };
  }

  static createRateLimiter(maxRequests: number, windowMs: number) {
    const requests: number[] = [];
    
    return {
      canMakeRequest(): boolean {
        const now = Date.now();
        const windowStart = now - windowMs;
        
        // Remove old requests
        while (requests.length > 0 && requests[0] < windowStart) {
          requests.shift();
        }
        
        if (requests.length < maxRequests) {
          requests.push(now);
          return true;
        }
        
        return false;
      },
      
      getTimeUntilNextRequest(): number {
        if (requests.length < maxRequests) {
          return 0;
        }
        
        const oldestRequest = requests[0];
        const windowStart = Date.now() - windowMs;
        return Math.max(0, oldestRequest - windowStart);
      }
    };
  }
}