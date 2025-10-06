import { TestBed } from '@angular/core/testing';
import { of, throwError, timer } from 'rxjs';
import { delay } from 'rxjs/operators';

import { AiService } from './ai.service';
import { GameService } from './game.service';
import { NotificationService } from './notification.service';
import { TimeoutService } from './timeout.service';
import { FallbackContentService } from './fallback-content.service';
import { GlobalErrorHandlerService } from './global-error-handler.service';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';

describe('Error Handling Integration', () => {
  let aiService: jasmine.SpyObj<AiService>;
  let gameService: GameService;
  let notificationService: NotificationService;
  let timeoutService: TimeoutService;
  let fallbackContentService: FallbackContentService;
  let globalErrorHandler: GlobalErrorHandlerService;
  let supabaseService: jasmine.SpyObj<SupabaseService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    const aiServiceSpy = jasmine.createSpyObj('AiService', [
      'processGameMasterAction',
      'generateSceneImage'
    ]);
    const supabaseServiceSpy = jasmine.createSpyObj('SupabaseService', ['client']);
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['getCurrentUser']);

    TestBed.configureTestingModule({
      providers: [
        GameService,
        NotificationService,
        TimeoutService,
        FallbackContentService,
        GlobalErrorHandlerService,
        { provide: AiService, useValue: aiServiceSpy },
        { provide: SupabaseService, useValue: supabaseServiceSpy },
        { provide: AuthService, useValue: authServiceSpy }
      ]
    });

    gameService = TestBed.inject(GameService);
    notificationService = TestBed.inject(NotificationService);
    timeoutService = TestBed.inject(TimeoutService);
    fallbackContentService = TestBed.inject(FallbackContentService);
    globalErrorHandler = TestBed.inject(GlobalErrorHandlerService);
    aiService = TestBed.inject(AiService) as jasmine.SpyObj<AiService>;
    supabaseService = TestBed.inject(SupabaseService) as jasmine.SpyObj<SupabaseService>;
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;

    // Setup default mocks
    authService.getCurrentUser.and.returnValue({
      id: 'test-user',
      email: 'test@example.com'
    } as any);

    const mockClient = {
      from: jasmine.createSpy('from').and.returnValue({
        upsert: jasmine.createSpy('upsert').and.returnValue(
          Promise.resolve({ data: null, error: null })
        )
      })
    };
    Object.defineProperty(supabaseService, 'client', {
      value: mockClient,
      writable: true
    });
  });

  describe('AI Service Timeout Handling', () => {
    it('should handle Game Master timeout with fallback content', (done) => {
      // Mock AI service to timeout
      aiService.processGameMasterAction.and.returnValue(
        throwError(() => new Error('Operation timed out after 30000ms'))
      );

      // Create a game state first
      gameService.createNewGame('campaign-1', 'character-1', 'act-1', 'milestone-1')
        .subscribe(() => {
          // Process an action that will timeout
          gameService.processPlayerAction('test action').subscribe({
            next: (result) => {
              // Should get fallback content instead of failure
              expect(result.success).toBe(true);
              expect(result.narrative).toBeTruthy();
              
              // Check that notification was shown
              notificationService.notifications$.subscribe(notifications => {
                const errorNotification = notifications.find(n => n.type === 'error');
                expect(errorNotification).toBeTruthy();
                expect(errorNotification?.message).toContain('unavailable');
                done();
              });
            },
            error: () => fail('Should not error with fallback content')
          });
        });
    });

    it('should handle image generation failure with fallback image', (done) => {
      // Mock successful GM response but failed image generation
      aiService.processGameMasterAction.and.returnValue(of({
        narrative: 'Test narrative',
        imagePrompt: 'Test prompt'
      }));

      aiService.generateSceneImage.and.returnValue(
        throwError(() => new Error('Image generation failed'))
      );

      gameService.createNewGame('campaign-1', 'character-1', 'act-1', 'milestone-1')
        .subscribe(() => {
          gameService.processPlayerAction('test action').subscribe({
            next: (result) => {
              expect(result.success).toBe(true);
              expect(result.narrative).toBe('Test narrative');
              
              // Should have fallback image
              gameService.currentImage$.subscribe(imageUrl => {
                expect(fallbackContentService.isFallbackImage(imageUrl)).toBe(true);
              });

              // Check that warning notification was shown
              notificationService.notifications$.subscribe(notifications => {
                const warningNotification = notifications.find(n => n.type === 'warning');
                expect(warningNotification).toBeTruthy();
                expect(warningNotification?.message).toContain('fallback image');
                done();
              });
            }
          });
        });
    });
  });

  describe('Retry Logic Integration', () => {
    it('should retry failed operations and eventually succeed', (done) => {
      let attemptCount = 0;
      
      // Mock AI service to fail twice then succeed
      aiService.processGameMasterAction.and.callFake(() => {
        attemptCount++;
        if (attemptCount < 3) {
          return throwError(() => new Error('Temporary failure'));
        }
        return of({
          narrative: 'Success after retries',
          imagePrompt: 'Success prompt'
        });
      });

      aiService.generateSceneImage.and.returnValue(of({
        imageUrl: 'success-image-url'
      }));

      gameService.createNewGame('campaign-1', 'character-1', 'act-1', 'milestone-1')
        .subscribe(() => {
          gameService.processPlayerAction('test action').subscribe({
            next: (result) => {
              expect(result.success).toBe(true);
              expect(result.narrative).toBe('Success after retries');
              expect(attemptCount).toBe(3); // Should have retried twice
              done();
            },
            error: () => fail('Should succeed after retries')
          });
        });
    });

    it('should show loading notifications during retry attempts', (done) => {
      let notificationStates: string[] = [];
      
      // Track notification changes
      notificationService.notifications$.subscribe(notifications => {
        notifications.forEach(n => {
          if (n.type === 'loading') {
            notificationStates.push(`loading: ${n.message}`);
          } else if (n.type === 'success') {
            notificationStates.push(`success: ${n.message}`);
          }
        });
      });

      // Mock AI service to succeed after delay
      aiService.processGameMasterAction.and.returnValue(
        timer(100).pipe(delay(50)).pipe(() => of({
          narrative: 'Success',
          imagePrompt: 'Success prompt'
        }))
      );

      aiService.generateSceneImage.and.returnValue(of({
        imageUrl: 'success-image-url'
      }));

      gameService.createNewGame('campaign-1', 'character-1', 'act-1', 'milestone-1')
        .subscribe(() => {
          gameService.processPlayerAction('test action').subscribe({
            next: () => {
              // Should have shown loading notification
              expect(notificationStates.some(state => 
                state.includes('loading') && state.includes('Processing')
              )).toBe(true);
              
              // Should have shown success notification
              expect(notificationStates.some(state => 
                state.includes('success')
              )).toBe(true);
              
              done();
            }
          });
        });
    });
  });

  describe('Global Error Handler Integration', () => {
    it('should catch and handle unhandled errors', () => {
      const testError = new Error('Unhandled test error');
      
      // Spy on console.error to verify logging
      spyOn(console, 'error');
      
      globalErrorHandler.handleError(testError);
      
      expect(console.error).toHaveBeenCalledWith('Global error caught:', testError);
      
      globalErrorHandler.errors$.subscribe(errors => {
        expect(errors.length).toBe(1);
        expect(errors[0].message).toBe('Unhandled test error');
        expect(errors[0].type).toBe('error');
      });
    });

    it('should provide user-friendly error messages', () => {
      const networkError = new Error('Failed to fetch');
      
      globalErrorHandler.handleError(networkError);
      
      globalErrorHandler.errors$.subscribe(errors => {
        expect(errors[0].message).toBe(
          'Unable to connect to the server. Please check your internet connection.'
        );
      });
    });
  });

  describe('Fallback Content Integration', () => {
    it('should provide appropriate fallback content based on context', () => {
      // Test character context
      const characterFallback = fallbackContentService.getFallbackImage(
        'character appears',
        'character-123'
      );
      expect(characterFallback.alt).toContain('Character');

      // Test environment context
      const environmentFallback = fallbackContentService.getFallbackImage(
        'mysterious location'
      );
      expect(environmentFallback.alt).toContain('Environment');

      // Test error-specific fallback
      const timeoutFallback = fallbackContentService.getErrorFallbackContent('timeout');
      expect(timeoutFallback.narrative).toContain('longer than usual');
    });

    it('should create valid SVG fallback images', () => {
      const fallbackImage = fallbackContentService.getFallbackImage();
      
      expect(fallbackImage.url).toMatch(/^data:image\/svg\+xml;base64,/);
      expect(fallbackContentService.isFallbackImage(fallbackImage.url)).toBe(true);
      
      // Should be valid base64
      const base64Part = fallbackImage.url.split(',')[1];
      expect(() => atob(base64Part)).not.toThrow();
    });
  });

  describe('Notification System Integration', () => {
    it('should manage notification lifecycle correctly', (done) => {
      let notificationCount = 0;
      
      notificationService.notifications$.subscribe(notifications => {
        notificationCount = notifications.length;
      });

      // Show various notification types
      const successId = notificationService.showSuccess('Success', 100);
      const errorId = notificationService.showError('Error');
      const loadingId = notificationService.showLoading('Loading');

      // Initially should have 3 notifications
      expect(notificationCount).toBe(3);

      // Update loading progress
      notificationService.updateProgress(loadingId, 50);
      notificationService.completeLoading(loadingId, 'Completed');

      // Dismiss error
      notificationService.dismiss(errorId);

      // Wait for success to auto-dismiss
      setTimeout(() => {
        expect(notificationCount).toBe(1); // Only the completed loading (now success)
        done();
      }, 150);
    });
  });

  describe('End-to-End Error Recovery', () => {
    it('should handle complete service failure and recovery', (done) => {
      let recoveryAttempts = 0;
      
      // Mock complete service failure initially
      aiService.processGameMasterAction.and.callFake(() => {
        recoveryAttempts++;
        if (recoveryAttempts < 2) {
          return throwError(() => new Error('Service unavailable'));
        }
        return of({
          narrative: 'Service recovered',
          imagePrompt: 'Recovery prompt'
        });
      });

      aiService.generateSceneImage.and.returnValue(of({
        imageUrl: 'recovery-image-url'
      }));

      gameService.createNewGame('campaign-1', 'character-1', 'act-1', 'milestone-1')
        .subscribe(() => {
          // First attempt should fail and show error notification
          gameService.processPlayerAction('test action').subscribe({
            next: (result) => {
              if (recoveryAttempts === 1) {
                // First attempt failed, should have fallback content
                expect(result.success).toBe(false);
                
                // Retry should succeed
                gameService.processPlayerAction('retry action').subscribe({
                  next: (retryResult) => {
                    expect(retryResult.success).toBe(true);
                    expect(retryResult.narrative).toBe('Service recovered');
                    expect(recoveryAttempts).toBe(2);
                    done();
                  }
                });
              }
            }
          });
        });
    });
  });
});