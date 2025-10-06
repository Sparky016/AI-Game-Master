import { ErrorHandler, Injectable, NgZone } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface AppError {
  id: string;
  message: string;
  type: 'error' | 'warning' | 'info';
  timestamp: Date;
  details?: string;
  canRetry?: boolean;
  retryAction?: () => void;
}

@Injectable({
  providedIn: 'root'
})
export class GlobalErrorHandlerService implements ErrorHandler {
  private errorsSubject = new BehaviorSubject<AppError[]>([]);
  public readonly errors$ = this.errorsSubject.asObservable();

  constructor(private ngZone: NgZone) {}

  handleError(error: any): void {
    console.error('Global error caught:', error);

    // Run inside Angular zone to ensure change detection
    this.ngZone.run(() => {
      const appError = this.createAppError(error);
      this.addError(appError);
    });
  }

  /**
   * Add a user-friendly error to the global error list
   */
  addError(error: AppError): void {
    const currentErrors = this.errorsSubject.value;
    this.errorsSubject.next([...currentErrors, error]);

    // Auto-remove error after 10 seconds for non-critical errors
    if (error.type !== 'error') {
      setTimeout(() => {
        this.removeError(error.id);
      }, 10000);
    }
  }

  /**
   * Remove an error by ID
   */
  removeError(errorId: string): void {
    const currentErrors = this.errorsSubject.value;
    const filteredErrors = currentErrors.filter(error => error.id !== errorId);
    this.errorsSubject.next(filteredErrors);
  }

  /**
   * Clear all errors
   */
  clearAllErrors(): void {
    this.errorsSubject.next([]);
  }

  /**
   * Add a user-friendly error message
   */
  showError(message: string, details?: string, retryAction?: () => void): void {
    const error: AppError = {
      id: this.generateErrorId(),
      message,
      type: 'error',
      timestamp: new Date(),
      details,
      canRetry: !!retryAction,
      retryAction
    };
    this.addError(error);
  }

  /**
   * Add a warning message
   */
  showWarning(message: string, details?: string): void {
    const warning: AppError = {
      id: this.generateErrorId(),
      message,
      type: 'warning',
      timestamp: new Date(),
      details
    };
    this.addError(warning);
  }

  /**
   * Add an info message
   */
  showInfo(message: string, details?: string): void {
    const info: AppError = {
      id: this.generateErrorId(),
      message,
      type: 'info',
      timestamp: new Date(),
      details
    };
    this.addError(info);
  }

  private createAppError(error: any): AppError {
    let message = 'An unexpected error occurred';
    let details = '';

    if (error instanceof Error) {
      message = this.getUserFriendlyMessage(error.message);
      details = error.stack || error.message;
    } else if (typeof error === 'string') {
      message = this.getUserFriendlyMessage(error);
      details = error;
    } else if (error?.message) {
      message = this.getUserFriendlyMessage(error.message);
      details = JSON.stringify(error);
    }

    return {
      id: this.generateErrorId(),
      message,
      type: 'error',
      timestamp: new Date(),
      details
    };
  }

  private getUserFriendlyMessage(errorMessage: string): string {
    // Map technical error messages to user-friendly ones
    const errorMappings: { [key: string]: string } = {
      'Network Error': 'Unable to connect to the server. Please check your internet connection.',
      'Failed to fetch': 'Unable to connect to the server. Please check your internet connection.',
      'Timeout': 'The request took too long to complete. Please try again.',
      'Unauthorized': 'Your session has expired. Please log in again.',
      'Forbidden': 'You don\'t have permission to perform this action.',
      'Not Found': 'The requested resource could not be found.',
      'Internal Server Error': 'A server error occurred. Please try again later.',
      'Bad Gateway': 'Server is temporarily unavailable. Please try again later.',
      'Service Unavailable': 'Service is temporarily unavailable. Please try again later.',
      'Failed to process action with AI Game Master': 'The AI Game Master is currently unavailable. Please try again in a moment.',
      'Failed to generate scene image': 'Unable to generate scene image. The game will continue without the image.',
      'User not authenticated': 'Please log in to continue.',
      'No active game state': 'No active game found. Please start a new game.',
      'Action cannot be empty': 'Please enter an action before submitting.',
      'Already processing an action': 'Please wait for the current action to complete.'
    };

    // Check for exact matches first
    if (errorMappings[errorMessage]) {
      return errorMappings[errorMessage];
    }

    // Check for partial matches
    for (const [key, value] of Object.entries(errorMappings)) {
      if (errorMessage.toLowerCase().includes(key.toLowerCase())) {
        return value;
      }
    }

    // Return the original message if no mapping found, but clean it up
    return errorMessage.charAt(0).toUpperCase() + errorMessage.slice(1);
  }

  private generateErrorId(): string {
    return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}