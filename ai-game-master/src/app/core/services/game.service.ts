import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, from, throwError, combineLatest, of } from 'rxjs';
import { map, catchError, tap, switchMap, retry, delay } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';
import { AiService, GameMasterRequest, GameMasterResponse, ImageGenerationRequest } from './ai.service';
import { AuthService } from './auth.service';
import { CampaignService } from './campaign.service';
import { GameState, Message } from '../../models/game.model';
import { validateGameState, validateMessage } from '../../models/validation';
import { NotificationService } from './notification.service';
import { TimeoutService } from './timeout.service';
import { FallbackContentService } from './fallback-content.service';
import { ConversationPaginationService } from './conversation-pagination.service';

export interface GameServiceState {
  gameState: GameState | null;
  isProcessing: boolean;
  currentNarrative: string;
  currentImage: string;
  error: string | null;
  isImageGenerating: boolean;
}

export interface ProcessActionResult {
  success: boolean;
  narrative?: string;
  imageUrl?: string;
  error?: string;
  milestoneCompleted?: boolean;
  newMilestone?: string;
  newAct?: string;
}

@Injectable({
  providedIn: 'root'
})
export class GameService {
  private readonly initialState: GameServiceState = {
    gameState: null,
    isProcessing: false,
    currentNarrative: '',
    currentImage: '',
    error: null,
    isImageGenerating: false
  };

  private stateSubject = new BehaviorSubject<GameServiceState>(this.initialState);
  
  // Public observables for components to subscribe to
  public readonly state$ = this.stateSubject.asObservable();
  public readonly gameState$ = this.state$.pipe(map(state => state.gameState));
  public readonly isProcessing$ = this.state$.pipe(map(state => state.isProcessing));
  public readonly currentNarrative$ = this.state$.pipe(map(state => state.currentNarrative));
  public readonly currentImage$ = this.state$.pipe(map(state => state.currentImage));
  public readonly error$ = this.state$.pipe(map(state => state.error));
  public readonly isImageGenerating$ = this.state$.pipe(map(state => state.isImageGenerating));
  public readonly conversationHistory$ = this.gameState$.pipe(
    map(gameState => gameState?.conversationHistory || [])
  );

  constructor(
    private supabaseService: SupabaseService,
    private aiService: AiService,
    private authService: AuthService,
    private campaignService: CampaignService,
    private notificationService: NotificationService,
    private timeoutService: TimeoutService,
    private fallbackContentService: FallbackContentService,
    private conversationPaginationService: ConversationPaginationService
  ) {}

  /**
   * Load a game state from the database with progress restoration
   */
  loadGame(campaignId: string, characterId: string): Observable<GameState | null> {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      return throwError(() => new Error('User not authenticated'));
    }

    this.updateState({ isProcessing: true, error: null });

    return from(
      this.supabaseService.client
        .from('game_states')
        .select('*')
        .eq('user_id', currentUser.id)
        .eq('campaign_id', campaignId)
        .eq('character_id', characterId)
        .single()
    ).pipe(
      switchMap(({ data, error }) => {
        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
          throw new Error(`Failed to load game: ${error.message}`);
        }

        if (!data) {
          return of(null); // No existing game state
        }

        const gameState = this.transformDatabaseToGameState(data);
        const validation = validateGameState(gameState);
        
        if (!validation.isValid) {
          throw new Error(`Invalid game state: ${validation.errors.join(', ')}`);
        }

        // Synchronize progress with game state and validate/recover if needed
        return this.campaignService.synchronizeProgressWithGameState(
          currentUser.id,
          campaignId,
          gameState.currentAct,
          gameState.currentMilestone
        ).pipe(
          switchMap(progress => 
            this.campaignService.validateAndRecoverProgress(progress)
          ),
          map(validatedProgress => {
            // Update game state with validated progress if needed
            const updatedGameState = {
              ...gameState,
              currentAct: validatedProgress.currentAct,
              currentMilestone: validatedProgress.currentMilestone
            };

            this.updateState({
              gameState: updatedGameState,
              isProcessing: false,
              currentNarrative: this.getLastAssistantMessage(updatedGameState.conversationHistory),
              error: null
            });

            // Initialize conversation pagination
            this.conversationPaginationService.initializeConversation(
              updatedGameState.id,
              updatedGameState.conversationHistory
            );

            return updatedGameState;
          }),
          catchError(progressError => {
            console.warn('Progress synchronization failed, continuing with game state:', progressError);
            
            this.updateState({
              gameState,
              isProcessing: false,
              currentNarrative: this.getLastAssistantMessage(gameState.conversationHistory),
              error: null
            });

            // Initialize conversation pagination
            this.conversationPaginationService.initializeConversation(
              gameState.id,
              gameState.conversationHistory
            );

            return of(gameState);
          })
        );
      }),
      catchError(error => {
        this.updateState({ 
          isProcessing: false, 
          error: error.message || 'Failed to load game' 
        });
        return throwError(() => error);
      })
    );
  }

  /**
   * Create a new game state
   */
  createNewGame(campaignId: string, characterId: string, currentAct: string, currentMilestone: string): Observable<GameState> {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      return throwError(() => new Error('User not authenticated'));
    }

    const newGameState: GameState = {
      id: crypto.randomUUID(),
      userId: currentUser.id,
      campaignId,
      characterId,
      currentAct,
      currentMilestone,
      conversationHistory: [],
      lastSaved: new Date()
    };

    const validation = validateGameState(newGameState);
    if (!validation.isValid) {
      return throwError(() => new Error(`Invalid game state: ${validation.errors.join(', ')}`));
    }

    this.updateState({ 
      gameState: newGameState,
      isProcessing: false,
      currentNarrative: '',
      currentImage: '',
      error: null
    });

    return this.saveGameState().pipe(
      map(() => newGameState)
    );
  }

  /**
   * Process a player action through the AI Game Master
   */
  processPlayerAction(action: string): Observable<ProcessActionResult> {
    const currentState = this.stateSubject.value;
    
    if (!currentState.gameState) {
      return throwError(() => new Error('No active game state'));
    }

    if (currentState.isProcessing) {
      return throwError(() => new Error('Already processing an action'));
    }

    if (!action.trim()) {
      return throwError(() => new Error('Action cannot be empty'));
    }

    this.updateState({ isProcessing: true, error: null });

    // Add user message to conversation history
    const userMessage: Message = {
      role: 'user',
      content: action.trim(),
      timestamp: new Date()
    };

    const updatedGameState = {
      ...currentState.gameState,
      conversationHistory: [...currentState.gameState.conversationHistory, userMessage],
      lastSaved: new Date()
    };

    this.updateState({ gameState: updatedGameState });

    // Prepare request for AI Game Master
    const gmRequest: GameMasterRequest = {
      action: action.trim(),
      gameState: {
        campaignId: updatedGameState.campaignId,
        currentAct: updatedGameState.currentAct,
        currentMilestone: updatedGameState.currentMilestone,
        characterId: updatedGameState.characterId
      },
      conversationHistory: updatedGameState.conversationHistory.map(msg => ({
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp.toISOString()
      }))
    };

    // Show loading notification
    const loadingNotificationId = this.notificationService.showLoading('Processing your action...');

    return this.aiService.processGameMasterAction(gmRequest).pipe(
      switchMap((gmResponse: GameMasterResponse) => {
        // Complete loading notification
        this.notificationService.completeLoading(loadingNotificationId, 'Action processed successfully');

        // Add AI response to conversation history
        const assistantMessage: Message = {
          role: 'assistant',
          content: gmResponse.narrative,
          timestamp: new Date()
        };

        const finalGameState = {
          ...updatedGameState,
          conversationHistory: [...updatedGameState.conversationHistory, assistantMessage],
          lastSaved: new Date()
        };

        this.updateState({
          gameState: finalGameState,
          currentNarrative: gmResponse.narrative,
          isProcessing: false
        });

        // Update conversation pagination with new message
        this.conversationPaginationService.addMessage(assistantMessage);

        // Check for milestone completion
        const milestoneCheckOperation = this.checkAndUpdateMilestoneProgress(finalGameState);
        
        // Save game state and generate image in parallel
        const saveOperation = this.timeoutService.executeDatabaseOperation(() => this.saveGameState());
        const imageOperation = this.generateSceneImage(gmResponse.imagePrompt, finalGameState.characterId);

        return combineLatest([saveOperation, imageOperation, milestoneCheckOperation]).pipe(
          map(([, imageUrl, milestoneUpdate]) => {
            // Update game state if milestone was completed
            if (milestoneUpdate.progressUpdated) {
              const updatedGameState = {
                ...finalGameState,
                currentAct: milestoneUpdate.newAct || finalGameState.currentAct,
                currentMilestone: milestoneUpdate.newMilestone || finalGameState.currentMilestone
              };
              
              this.updateState({ gameState: updatedGameState });
              
              // Save updated game state if milestone changed
              if (milestoneUpdate.newAct || milestoneUpdate.newMilestone) {
                this.saveGameState().subscribe({
                  error: (error) => console.error('Failed to save updated game state:', error)
                });
              }
            }

            return {
              success: true,
              narrative: gmResponse.narrative,
              imageUrl,
              milestoneCompleted: milestoneUpdate.milestoneCompleted,
              newMilestone: milestoneUpdate.newMilestone,
              newAct: milestoneUpdate.newAct
            };
          }),
          catchError(error => {
            console.error('Error in post-processing:', error);
            this.notificationService.showWarning('Game saved, but some features may be unavailable');
            // Even if save/image fails, we still have the narrative
            return of({
              success: true,
              narrative: gmResponse.narrative,
              error: 'Failed to save game or generate image'
            });
          })
        );
      }),
      catchError(error => {
        // Dismiss loading notification
        this.notificationService.dismiss(loadingNotificationId);
        
        // Show error notification with retry option
        this.notificationService.showError(
          error.message || 'Failed to process action',
          () => this.processPlayerAction(action).subscribe()
        );

        this.updateState({ 
          isProcessing: false, 
          error: error.message || 'Failed to process action' 
        });
        
        return of({
          success: false,
          error: error.message || 'Failed to process action'
        });
      })
    );
  }

  /**
   * Generate a scene image
   */
  private generateSceneImage(imagePrompt: string, characterId?: string): Observable<string> {
    this.updateState({ isImageGenerating: true });

    // Show image generation notification
    const imageNotificationId = this.notificationService.showLoading('Generating scene image...', 0);

    const imageRequest: ImageGenerationRequest = {
      imagePrompt,
      characterId
    };

    return this.aiService.generateSceneImage(imageRequest).pipe(
      tap(() => {
        // Update progress periodically
        setTimeout(() => this.notificationService.updateProgress(imageNotificationId, 30), 5000);
        setTimeout(() => this.notificationService.updateProgress(imageNotificationId, 60), 15000);
        setTimeout(() => this.notificationService.updateProgress(imageNotificationId, 90), 25000);
      }),
      map(response => {
        // Complete image generation notification
        this.notificationService.completeLoading(imageNotificationId, 'Scene image generated');
        
        this.updateState({ 
          currentImage: response.imageUrl,
          isImageGenerating: false 
        });
        return response.imageUrl;
      }),
      catchError(error => {
        console.error('Image generation failed:', error);
        
        // Dismiss loading notification
        this.notificationService.dismiss(imageNotificationId);
        
        // Get fallback image
        const fallbackImage = this.fallbackContentService.getFallbackImage(imagePrompt, characterId);
        
        this.updateState({ 
          currentImage: fallbackImage.url,
          isImageGenerating: false
        });
        
        return of(fallbackImage.url);
      })
    );
  }

  /**
   * Save the current game state to the database
   */
  saveGameState(): Observable<void> {
    const currentState = this.stateSubject.value;
    
    if (!currentState.gameState) {
      return throwError(() => new Error('No game state to save'));
    }

    const gameState = {
      ...currentState.gameState,
      lastSaved: new Date()
    };

    const validation = validateGameState(gameState);
    if (!validation.isValid) {
      return throwError(() => new Error(`Invalid game state: ${validation.errors.join(', ')}`));
    }

    const dbData = this.transformGameStateToDatabase(gameState);

    return from(
      this.supabaseService.client
        .from('game_states')
        .upsert(dbData)
    ).pipe(
      map(({ error }) => {
        if (error) {
          throw new Error(`Failed to save game: ${error.message}`);
        }
        
        this.updateState({ gameState });
      }),
      catchError(error => {
        console.error('Save game error:', error);
        return throwError(() => new Error(error.message || 'Failed to save game'));
      })
    );
  }

  /**
   * Reset the game service state
   */
  resetGame(): void {
    this.stateSubject.next(this.initialState);
  }

  /**
   * Clear any error state
   */
  clearError(): void {
    this.updateState({ error: null });
  }

  /**
   * Get the current game state synchronously
   */
  getCurrentGameState(): GameState | null {
    return this.stateSubject.value.gameState;
  }

  /**
   * Update milestone progress
   */
  updateMilestone(newAct: string, newMilestone: string): Observable<void> {
    const currentState = this.stateSubject.value;
    
    if (!currentState.gameState) {
      return throwError(() => new Error('No active game state'));
    }

    const updatedGameState = {
      ...currentState.gameState,
      currentAct: newAct,
      currentMilestone: newMilestone,
      lastSaved: new Date()
    };

    this.updateState({ gameState: updatedGameState });
    
    return this.saveGameState();
  }

  // Private helper methods

  private updateState(updates: Partial<GameServiceState>): void {
    const currentState = this.stateSubject.value;
    this.stateSubject.next({ ...currentState, ...updates });
  }

  private transformDatabaseToGameState(dbData: any): GameState {
    return {
      id: dbData.id,
      userId: dbData.user_id,
      campaignId: dbData.campaign_id,
      characterId: dbData.character_id,
      currentAct: dbData.current_act,
      currentMilestone: dbData.current_milestone,
      conversationHistory: (dbData.conversation_history || []).map((msg: any) => ({
        role: msg.role,
        content: msg.content,
        timestamp: new Date(msg.timestamp)
      })),
      lastSaved: new Date(dbData.last_saved)
    };
  }

  private transformGameStateToDatabase(gameState: GameState): any {
    return {
      id: gameState.id,
      user_id: gameState.userId,
      campaign_id: gameState.campaignId,
      character_id: gameState.characterId,
      current_act: gameState.currentAct,
      current_milestone: gameState.currentMilestone,
      conversation_history: gameState.conversationHistory.map(msg => ({
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp.toISOString()
      })),
      last_saved: gameState.lastSaved.toISOString()
    };
  }

  private getLastAssistantMessage(conversationHistory: Message[]): string {
    const lastAssistantMessage = conversationHistory
      .filter(msg => msg.role === 'assistant')
      .pop();
    
    return lastAssistantMessage?.content || '';
  }

  /**
   * Check for milestone completion and update progress
   */
  private checkAndUpdateMilestoneProgress(gameState: GameState): Observable<{
    progressUpdated: boolean;
    milestoneCompleted: boolean;
    newMilestone?: string;
    newAct?: string;
  }> {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      return of({ progressUpdated: false, milestoneCompleted: false });
    }

    return this.campaignService.detectMilestoneCompletion(
      gameState.campaignId,
      gameState.currentAct,
      gameState.currentMilestone,
      gameState.conversationHistory
    ).pipe(
      switchMap(detection => {
        if (!detection.shouldComplete) {
          return of({ progressUpdated: false, milestoneCompleted: false });
        }

        // Milestone completed, advance progress
        return this.campaignService.advanceProgress(
          currentUser.id,
          gameState.campaignId,
          gameState.currentMilestone,
          detection.nextAct,
          detection.nextMilestone
        ).pipe(
          map(updatedProgress => {
            // Show milestone completion notification
            this.notificationService.showSuccess(
              detection.nextMilestone 
                ? 'Milestone completed! Moving to next objective.'
                : 'Campaign completed! Congratulations!'
            );

            return {
              progressUpdated: true,
              milestoneCompleted: true,
              newMilestone: detection.nextMilestone,
              newAct: detection.nextAct
            };
          }),
          catchError(error => {
            console.error('Failed to update milestone progress:', error);
            return of({ progressUpdated: false, milestoneCompleted: true });
          })
        );
      }),
      catchError(error => {
        console.error('Failed to check milestone completion:', error);
        return of({ progressUpdated: false, milestoneCompleted: false });
      })
    );
  }
}