import { Injectable } from '@angular/core';
import { Observable, throwError, timer, race } from 'rxjs';
import { map, switchMap, catchError } from 'rxjs/operators';

export interface TimeoutConfig {
  timeout: number; // milliseconds
  retryAttempts?: number;
  retryDelay?: number; // milliseconds
  backoffMultiplier?: number;
}

export interface RetryableOperation<T> {
  operation: () => Observable<T>;
  config: TimeoutConfig;
  operationName?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TimeoutService {
  private readonly DEFAULT_CONFIG: TimeoutConfig = {
    timeout: 30000, // 30 seconds
    retryAttempts: 2,
    retryDelay: 1000, // 1 second
    backoffMultiplier: 2
  };

  /**
   * Execute an operation with timeout and retry logic
   */
  executeWithTimeout<T>(
    operation: () => Observable<T>,
    config: Partial<TimeoutConfig> = {},
    operationName = 'Operation'
  ): Observable<T> {
    const fullConfig = { ...this.DEFAULT_CONFIG, ...config };
    
    return this.executeWithRetry({
      operation,
      config: fullConfig,
      operationName
    }, 0);
  }

  /**
   * Execute AI Game Master request with appropriate timeout
   */
  executeGameMasterRequest<T>(operation: () => Observable<T>): Observable<T> {
    return this.executeWithTimeout(
      operation,
      {
        timeout: 30000, // 30 seconds for narrative generation
        retryAttempts: 2,
        retryDelay: 2000,
        backoffMultiplier: 1.5
      },
      'AI Game Master Request'
    );
  }

  /**
   * Execute image generation request with appropriate timeout
   */
  executeImageGeneration<T>(operation: () => Observable<T>): Observable<T> {
    return this.executeWithTimeout(
      operation,
      {
        timeout: 60000, // 60 seconds for image generation
        retryAttempts: 1, // Only retry once for images
        retryDelay: 3000,
        backoffMultiplier: 1
      },
      'Image Generation Request'
    );
  }

  /**
   * Execute database operation with timeout
   */
  executeDatabaseOperation<T>(operation: () => Observable<T>): Observable<T> {
    return this.executeWithTimeout(
      operation,
      {
        timeout: 10000, // 10 seconds for database operations
        retryAttempts: 3,
        retryDelay: 500,
        backoffMultiplier: 2
      },
      'Database Operation'
    );
  }

  private executeWithRetry<T>(
    retryableOp: RetryableOperation<T>,
    attempt: number
  ): Observable<T> {
    const { operation, config, operationName } = retryableOp;
    
    // Create timeout observable
    const timeoutObs = timer(config.timeout).pipe(
      switchMap(() => throwError(() => new Error(`${operationName} timed out after ${config.timeout}ms`)))
    );

    // Race the operation against the timeout
    return race(operation(), timeoutObs).pipe(
      catchError(error => {
        const isLastAttempt = attempt >= (config.retryAttempts || 0);
        
        if (isLastAttempt) {
          // No more retries, throw the error
          return throwError(() => this.enhanceError(error, operationName || 'Operation', attempt + 1));
        }

        // Calculate delay for next retry with exponential backoff
        const delay = (config.retryDelay || 1000) * Math.pow(config.backoffMultiplier || 2, attempt);
        
        console.warn(`${operationName} failed (attempt ${attempt + 1}), retrying in ${delay}ms:`, error);

        // Wait and retry
        return timer(delay).pipe(
          switchMap(() => this.executeWithRetry(retryableOp, attempt + 1))
        );
      })
    );
  }

  private enhanceError(error: any, operationName: string, totalAttempts: number): Error {
    let message = `${operationName} failed after ${totalAttempts} attempts`;
    
    if (error instanceof Error) {
      if (error.message.includes('timed out')) {
        message = `${operationName} timed out after ${totalAttempts} attempts`;
      } else if (error.message.includes('Network Error') || error.message.includes('Failed to fetch')) {
        message = `${operationName} failed due to network issues after ${totalAttempts} attempts`;
      } else {
        message = `${operationName} failed: ${error.message}`;
      }
    }

    const enhancedError = new Error(message);
    enhancedError.stack = error.stack;
    return enhancedError;
  }

  /**
   * Create a timeout observable that throws after specified time
   */
  createTimeout(timeoutMs: number, errorMessage?: string): Observable<never> {
    return timer(timeoutMs).pipe(
      switchMap(() => throwError(() => new Error(errorMessage || `Operation timed out after ${timeoutMs}ms`)))
    );
  }

  /**
   * Wrap an observable with a simple timeout
   */
  withTimeout<T>(source: Observable<T>, timeoutMs: number, errorMessage?: string): Observable<T> {
    return race(
      source,
      this.createTimeout(timeoutMs, errorMessage)
    );
  }
}