import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import { Observable, from, throwError } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { TimeoutService } from './timeout.service';
import { NotificationService } from './notification.service';
import { FallbackContentService } from './fallback-content.service';
import { ImageCacheService } from './image-cache.service';
import { RequestThrottlingService } from './request-throttling.service';
import { InputSanitizationService } from './input-sanitization.service';
import { RateLimitingService } from './rate-limiting.service';
import { ContentValidationService } from './content-validation.service';
import { AuthService } from './auth.service';
import { SettingsService } from './settings.service';

export interface GameMasterRequest {
  action: string;
  gameState: {
    campaignId: string;
    currentAct: string;
    currentMilestone: string;
    characterId: string;
  };
  conversationHistory: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
  }>;
}

export interface GameMasterResponse {
  narrative: string;
  imagePrompt: string;
}

export interface ImageGenerationRequest {
  imagePrompt: string;
  characterId?: string;
}

export interface ImageGenerationResponse {
  imageUrl: string;
}

@Injectable({
  providedIn: 'root'
})
export class AiService {
  private supabase: SupabaseClient;

  constructor(
    private timeoutService: TimeoutService,
    private notificationService: NotificationService,
    private fallbackContentService: FallbackContentService,
    private imageCacheService: ImageCacheService,
    private requestThrottlingService: RequestThrottlingService,
    private inputSanitizationService: InputSanitizationService,
    private rateLimitingService: RateLimitingService,
    private contentValidationService: ContentValidationService,
    private authService: AuthService,
    private settingsService: SettingsService
  ) {
    this.supabase = createClient(
      environment.supabase.url,
      environment.supabase.anonKey
    );
  }

  /**
   * Send player action to AI Game Master and get narrative response
   */
  processGameMasterAction(request: GameMasterRequest): Observable<GameMasterResponse> {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      return throwError(() => new Error('User must be authenticated'));
    }

    // Check rate limiting
    return this.rateLimitingService.checkRateLimit('ai-narrative', currentUser.id).pipe(
      switchMap(() => {
        // Sanitize input action
        try {
          const sanitizedAction = this.inputSanitizationService.sanitizeAIPrompt(request.action);
          const sanitizedRequest = {
            ...request,
            action: sanitizedAction
          };

          const operation = () => from(this.callGameMasterProxy(sanitizedRequest));
          
          return this.requestThrottlingService.submitGameAction(() =>
            this.timeoutService.executeGameMasterRequest(operation)
          ).pipe(
            switchMap(response => {
              // Validate AI response content
              const validation = this.contentValidationService.validateAIResponseStructure(response);
              if (!validation.isValid) {
                console.warn('AI response validation failed:', validation.issues);
                throw new Error('AI response failed content validation');
              }

              // Additional validation for narrative and image prompt
              const narrativeValidation = this.contentValidationService.validateNarrative(response.narrative);
              const promptValidation = this.contentValidationService.validateImagePrompt(response.imagePrompt);

              if (!narrativeValidation.isValid || !promptValidation.isValid) {
                console.warn('Content validation failed:', {
                  narrative: narrativeValidation.issues,
                  prompt: promptValidation.issues
                });
                throw new Error('AI content failed safety validation');
              }

              // Record successful request for rate limiting
              this.rateLimitingService.recordRequest('ai-narrative', currentUser.id);

              return from([{
                narrative: narrativeValidation.sanitizedContent!,
                imagePrompt: promptValidation.sanitizedContent!
              }]);
            })
          );
        } catch (sanitizationError) {
          return throwError(() => new Error(`Input validation failed: ${sanitizationError}`));
        }
      }),
      catchError(error => {
        console.error('Game Master API Error:', error);
        
        // Show user-friendly notification
        this.notificationService.showError(
          'AI Game Master is temporarily unavailable',
          () => this.processGameMasterAction(request).subscribe()
        );
        
        // Return fallback content for timeout/network errors
        if (error.message.includes('timed out') || error.message.includes('network')) {
          const fallback = this.fallbackContentService.getErrorFallbackContent(
            error.message.includes('timed out') ? 'timeout' : 'network'
          );
          
          return from([{
            narrative: fallback.narrative || 'The Game Master pauses to consider your action...',
            imagePrompt: 'A mysterious scene unfolds before you'
          }]);
        }
        
        return throwError(() => new Error('Failed to process action with AI Game Master'));
      })
    );
  }

  /**
   * Generate scene image based on prompt
   */
  generateSceneImage(request: ImageGenerationRequest): Observable<ImageGenerationResponse> {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      return throwError(() => new Error('User must be authenticated'));
    }

    // Check rate limiting for image generation
    return this.rateLimitingService.checkRateLimit('ai-image', currentUser.id).pipe(
      switchMap(() => {
        // Sanitize image prompt
        try {
          const sanitizedPrompt = this.inputSanitizationService.sanitizeAIPrompt(request.imagePrompt);
          const sanitizedRequest = {
            ...request,
            imagePrompt: sanitizedPrompt
          };

          // Validate character ID if provided
          if (request.characterId) {
            this.inputSanitizationService.sanitizeId(request.characterId);
          }

          // Check cache first
          return this.imageCacheService.getCachedImage(sanitizedRequest.imagePrompt, sanitizedRequest.characterId).pipe(
            switchMap(cachedUrl => {
              if (cachedUrl) {
                return from([{ imageUrl: cachedUrl }]);
              }
              
              // Generate new image with throttling
              const operation = () => from(this.callImageProxy(sanitizedRequest));
              
              return this.requestThrottlingService.submitImageGeneration(() =>
                this.timeoutService.executeImageGeneration(operation)
              ).pipe(
                switchMap(response => {
                  // Record successful request for rate limiting
                  this.rateLimitingService.recordRequest('ai-image', currentUser.id);

                  // Cache the generated image
                  return this.imageCacheService.cacheImage(
                    response.imageUrl, 
                    sanitizedRequest.imagePrompt, 
                    sanitizedRequest.characterId
                  ).pipe(
                    map(optimizedUrl => ({ imageUrl: optimizedUrl })),
                    catchError(() => from([response])) // Use original if caching fails
                  );
                })
              );
            })
          );
        } catch (sanitizationError) {
          return throwError(() => new Error(`Image prompt validation failed: ${sanitizationError}`));
        }
      }),
      catchError(error => {
        console.error('Image Generation API Error:', error);
        
        // Show warning notification for image generation failure
        this.notificationService.showWarning(
          'Scene image could not be generated, using fallback image'
        );
        
        // Return fallback image
        const fallbackImage = this.fallbackContentService.getFallbackImage(
          request.imagePrompt,
          request.characterId
        );
        
        return from([{ imageUrl: fallbackImage.url }]);
      })
    );
  }

  private async callGameMasterProxy(request: GameMasterRequest): Promise<GameMasterResponse> {
    const { data, error } = await this.supabase.functions.invoke('gm-proxy', {
      body: request
    });

    if (error) {
      throw new Error(`Game Master proxy error: ${error.message}`);
    }

    if (!data || !data.narrative || !data.imagePrompt) {
      throw new Error('Invalid response from Game Master');
    }

    return data as GameMasterResponse;
  }

  private async callImageProxy(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    const { data, error } = await this.supabase.functions.invoke('image-proxy', {
      body: request
    });

    if (error) {
      throw new Error(`Image proxy error: ${error.message}`);
    }

    if (!data || !data.imageUrl) {
      throw new Error('Invalid response from Image Generator');
    }

    return data as ImageGenerationResponse;
  }

  /**
   * Test connection to AI services
   */
  testConnection(): Observable<boolean> {
    const testRequest: GameMasterRequest = {
      action: 'test connection',
      gameState: {
        campaignId: 'test',
        currentAct: 'test',
        currentMilestone: 'test',
        characterId: 'test'
      },
      conversationHistory: []
    };

    const operation = () => from(this.callGameMasterProxy(testRequest));
    
    return this.timeoutService.executeWithTimeout(
      operation,
      { timeout: 10000, retryAttempts: 1 },
      'AI Service Connection Test'
    ).pipe(
      catchError(error => {
        console.warn('AI service connection test failed:', error);
        return from([false]);
      }),
      map(() => true)
    );
  }
}