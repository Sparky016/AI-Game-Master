import { TestBed } from '@angular/core/testing';
import { of, throwError, timer } from 'rxjs';
import { delay } from 'rxjs/operators';
import { TimeoutService } from './timeout.service';

describe('TimeoutService', () => {
  let service: TimeoutService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TimeoutService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('executeWithTimeout', () => {
    it('should complete successfully within timeout', (done) => {
      const operation = () => of('success');
      
      service.executeWithTimeout(operation, { timeout: 1000 }).subscribe({
        next: (result) => {
          expect(result).toBe('success');
          done();
        },
        error: () => fail('Should not error')
      });
    });

    it('should timeout if operation takes too long', (done) => {
      const operation = () => timer(2000).pipe(delay(100)); // Takes longer than timeout
      
      service.executeWithTimeout(operation, { timeout: 100 }).subscribe({
        next: () => fail('Should not complete'),
        error: (error) => {
          expect(error.message).toContain('timed out');
          done();
        }
      });
    });

    it('should retry on failure', (done) => {
      let attemptCount = 0;
      const operation = () => {
        attemptCount++;
        if (attemptCount < 3) {
          return throwError(() => new Error('Temporary failure'));
        }
        return of('success after retries');
      };

      service.executeWithTimeout(
        operation,
        { timeout: 1000, retryAttempts: 3, retryDelay: 10 }
      ).subscribe({
        next: (result) => {
          expect(result).toBe('success after retries');
          expect(attemptCount).toBe(3);
          done();
        },
        error: () => fail('Should not error after successful retry')
      });
    });

    it('should fail after max retries', (done) => {
      let attemptCount = 0;
      const operation = () => {
        attemptCount++;
        return throwError(() => new Error('Persistent failure'));
      };

      service.executeWithTimeout(
        operation,
        { timeout: 1000, retryAttempts: 2, retryDelay: 10 }
      ).subscribe({
        next: () => fail('Should not complete'),
        error: (error) => {
          expect(error.message).toContain('failed after 3 attempts');
          expect(attemptCount).toBe(3); // Initial + 2 retries
          done();
        }
      });
    });

    it('should apply exponential backoff', (done) => {
      let attemptTimes: number[] = [];
      const operation = () => {
        attemptTimes.push(Date.now());
        return throwError(() => new Error('Always fails'));
      };

      service.executeWithTimeout(
        operation,
        { 
          timeout: 1000, 
          retryAttempts: 2, 
          retryDelay: 100,
          backoffMultiplier: 2
        }
      ).subscribe({
        next: () => fail('Should not complete'),
        error: () => {
          expect(attemptTimes.length).toBe(3);
          
          // Check that delays increase (allowing for some timing variance)
          const delay1 = attemptTimes[1] - attemptTimes[0];
          const delay2 = attemptTimes[2] - attemptTimes[1];
          
          expect(delay1).toBeGreaterThan(90); // ~100ms
          expect(delay2).toBeGreaterThan(190); // ~200ms (100 * 2)
          done();
        }
      });
    });
  });

  describe('executeGameMasterRequest', () => {
    it('should use appropriate timeout for GM requests', (done) => {
      const operation = () => of('GM response');
      
      service.executeGameMasterRequest(operation).subscribe({
        next: (result) => {
          expect(result).toBe('GM response');
          done();
        },
        error: () => fail('Should not error')
      });
    });

    it('should timeout GM requests after 30 seconds', (done) => {
      const operation = () => timer(35000); // Longer than GM timeout
      
      service.executeGameMasterRequest(operation).subscribe({
        next: () => fail('Should not complete'),
        error: (error) => {
          expect(error.message).toContain('AI Game Master Request');
          expect(error.message).toContain('timed out');
          done();
        }
      });
    });
  });

  describe('executeImageGeneration', () => {
    it('should use appropriate timeout for image generation', (done) => {
      const operation = () => of('image-url');
      
      service.executeImageGeneration(operation).subscribe({
        next: (result) => {
          expect(result).toBe('image-url');
          done();
        },
        error: () => fail('Should not error')
      });
    });

    it('should timeout image generation after 60 seconds', (done) => {
      const operation = () => timer(65000); // Longer than image timeout
      
      service.executeImageGeneration(operation).subscribe({
        next: () => fail('Should not complete'),
        error: (error) => {
          expect(error.message).toContain('Image Generation Request');
          expect(error.message).toContain('timed out');
          done();
        }
      });
    });
  });

  describe('executeDatabaseOperation', () => {
    it('should use appropriate timeout for database operations', (done) => {
      const operation = () => of('db-result');
      
      service.executeDatabaseOperation(operation).subscribe({
        next: (result) => {
          expect(result).toBe('db-result');
          done();
        },
        error: () => fail('Should not error')
      });
    });

    it('should timeout database operations after 10 seconds', (done) => {
      const operation = () => timer(15000); // Longer than DB timeout
      
      service.executeDatabaseOperation(operation).subscribe({
        next: () => fail('Should not complete'),
        error: (error) => {
          expect(error.message).toContain('Database Operation');
          expect(error.message).toContain('timed out');
          done();
        }
      });
    });
  });

  describe('withTimeout', () => {
    it('should wrap observable with timeout', (done) => {
      const source = of('result');
      
      service.withTimeout(source, 1000).subscribe({
        next: (result) => {
          expect(result).toBe('result');
          done();
        },
        error: () => fail('Should not error')
      });
    });

    it('should timeout wrapped observable', (done) => {
      const source = timer(2000);
      
      service.withTimeout(source, 100, 'Custom timeout message').subscribe({
        next: () => fail('Should not complete'),
        error: (error) => {
          expect(error.message).toBe('Custom timeout message');
          done();
        }
      });
    });
  });

  describe('createTimeout', () => {
    it('should create timeout observable', (done) => {
      service.createTimeout(100, 'Test timeout').subscribe({
        next: () => fail('Should not emit'),
        error: (error) => {
          expect(error.message).toBe('Test timeout');
          done();
        }
      });
    });
  });
});