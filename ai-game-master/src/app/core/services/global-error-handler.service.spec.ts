import { TestBed } from '@angular/core/testing';
import { NgZone } from '@angular/core';
import { GlobalErrorHandlerService, AppError } from './global-error-handler.service';

describe('GlobalErrorHandlerService', () => {
  let service: GlobalErrorHandlerService;
  let ngZone: jasmine.SpyObj<NgZone>;

  beforeEach(() => {
    const ngZoneSpy = jasmine.createSpyObj('NgZone', ['run']);

    TestBed.configureTestingModule({
      providers: [
        { provide: NgZone, useValue: ngZoneSpy }
      ]
    });
    
    service = TestBed.inject(GlobalErrorHandlerService);
    ngZone = TestBed.inject(NgZone) as jasmine.SpyObj<NgZone>;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('handleError', () => {
    it('should handle Error objects', () => {
      const error = new Error('Test error');
      ngZone.run.and.callFake((fn: Function) => fn());

      service.handleError(error);

      service.errors$.subscribe(errors => {
        expect(errors.length).toBe(1);
        expect(errors[0].message).toBe('Test error');
        expect(errors[0].type).toBe('error');
      });
    });

    it('should handle string errors', () => {
      const error = 'String error';
      ngZone.run.and.callFake((fn: Function) => fn());

      service.handleError(error);

      service.errors$.subscribe(errors => {
        expect(errors.length).toBe(1);
        expect(errors[0].message).toBe('String error');
        expect(errors[0].type).toBe('error');
      });
    });

    it('should handle unknown error types', () => {
      const error = { unknown: 'error' };
      ngZone.run.and.callFake((fn: Function) => fn());

      service.handleError(error);

      service.errors$.subscribe(errors => {
        expect(errors.length).toBe(1);
        expect(errors[0].message).toBe('An unexpected error occurred');
        expect(errors[0].type).toBe('error');
      });
    });
  });

  describe('addError', () => {
    it('should add error to the list', () => {
      const error: AppError = {
        id: 'test-id',
        message: 'Test message',
        type: 'error',
        timestamp: new Date()
      };

      service.addError(error);

      service.errors$.subscribe(errors => {
        expect(errors.length).toBe(1);
        expect(errors[0]).toEqual(error);
      });
    });

    it('should auto-remove non-error types after timeout', (done) => {
      const warning: AppError = {
        id: 'test-warning',
        message: 'Test warning',
        type: 'warning',
        timestamp: new Date()
      };

      service.addError(warning);

      // Check that warning is initially present
      service.errors$.subscribe(errors => {
        if (errors.length === 1) {
          expect(errors[0]).toEqual(warning);
        } else if (errors.length === 0) {
          // Warning should be auto-removed
          done();
        }
      });
    });
  });

  describe('removeError', () => {
    it('should remove error by ID', () => {
      const error: AppError = {
        id: 'test-id',
        message: 'Test message',
        type: 'error',
        timestamp: new Date()
      };

      service.addError(error);
      service.removeError('test-id');

      service.errors$.subscribe(errors => {
        expect(errors.length).toBe(0);
      });
    });
  });

  describe('clearAllErrors', () => {
    it('should clear all errors', () => {
      const error1: AppError = {
        id: 'test-1',
        message: 'Test 1',
        type: 'error',
        timestamp: new Date()
      };

      const error2: AppError = {
        id: 'test-2',
        message: 'Test 2',
        type: 'warning',
        timestamp: new Date()
      };

      service.addError(error1);
      service.addError(error2);
      service.clearAllErrors();

      service.errors$.subscribe(errors => {
        expect(errors.length).toBe(0);
      });
    });
  });

  describe('showError', () => {
    it('should add error with retry action', () => {
      const retryAction = jasmine.createSpy('retryAction');
      
      service.showError('Test error', 'Error details', retryAction);

      service.errors$.subscribe(errors => {
        expect(errors.length).toBe(1);
        expect(errors[0].message).toBe('Test error');
        expect(errors[0].details).toBe('Error details');
        expect(errors[0].canRetry).toBe(true);
        expect(errors[0].retryAction).toBe(retryAction);
      });
    });
  });

  describe('showWarning', () => {
    it('should add warning message', () => {
      service.showWarning('Test warning', 'Warning details');

      service.errors$.subscribe(errors => {
        expect(errors.length).toBe(1);
        expect(errors[0].message).toBe('Test warning');
        expect(errors[0].type).toBe('warning');
        expect(errors[0].details).toBe('Warning details');
      });
    });
  });

  describe('showInfo', () => {
    it('should add info message', () => {
      service.showInfo('Test info', 'Info details');

      service.errors$.subscribe(errors => {
        expect(errors.length).toBe(1);
        expect(errors[0].message).toBe('Test info');
        expect(errors[0].type).toBe('info');
        expect(errors[0].details).toBe('Info details');
      });
    });
  });

  describe('getUserFriendlyMessage', () => {
    it('should map technical errors to user-friendly messages', () => {
      const testCases = [
        { input: 'Network Error', expected: 'Unable to connect to the server. Please check your internet connection.' },
        { input: 'Failed to fetch', expected: 'Unable to connect to the server. Please check your internet connection.' },
        { input: 'Timeout', expected: 'The request took too long to complete. Please try again.' },
        { input: 'Unauthorized', expected: 'Your session has expired. Please log in again.' },
        { input: 'Unknown error', expected: 'Unknown error' }
      ];

      testCases.forEach(testCase => {
        ngZone.run.and.callFake((fn: Function) => fn());
        service.handleError(new Error(testCase.input));

        service.errors$.subscribe(errors => {
          const latestError = errors[errors.length - 1];
          expect(latestError.message).toBe(testCase.expected);
        });
      });
    });
  });
});