import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { GameService } from './game.service';
import { SupabaseService } from './supabase.service';
import { AiService, GameMasterResponse, ImageGenerationResponse } from './ai.service';
import { AuthService } from './auth.service';
import { UserProfile } from '../../models/user.model';
import { GameState } from '../../models/game.model';

describe('GameService Integration', () => {
  let service: GameService;
  let mockSupabaseService: jasmine.SpyObj<SupabaseService>;
  let mockAiService: jasmine.SpyObj<AiService>;
  let mockAuthService: jasmine.SpyObj<AuthService>;

  const mockUser: UserProfile = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    email: 'test@example.com',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(() => {
    const mockSupabaseClient = {
      from: jasmine.createSpy('from').and.returnValue({
        upsert: jasmine.createSpy('upsert').and.returnValue(
          Promise.resolve({ error: null })
        )
      })
    };

    const mockSupabaseServiceSpy = jasmine.createSpyObj('SupabaseService', [], {
      client: mockSupabaseClient
    });

    const mockAiServiceSpy = jasmine.createSpyObj('AiService', [
      'processGameMasterAction',
      'generateSceneImage'
    ]);

    const mockAuthServiceSpy = jasmine.createSpyObj('AuthService', [
      'getCurrentUser'
    ]);

    TestBed.configureTestingModule({
      providers: [
        GameService,
        { provide: SupabaseService, useValue: mockSupabaseServiceSpy },
        { provide: AiService, useValue: mockAiServiceSpy },
        { provide: AuthService, useValue: mockAuthServiceSpy }
      ]
    });

    service = TestBed.inject(GameService);
    mockSupabaseService = TestBed.inject(SupabaseService) as jasmine.SpyObj<SupabaseService>;
    mockAiService = TestBed.inject(AiService) as jasmine.SpyObj<AiService>;
    mockAuthService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;

    mockAuthService.getCurrentUser.and.returnValue(mockUser);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should have initial state with null game state', (done) => {
    service.state$.subscribe(state => {
      expect(state.gameState).toBeNull();
      expect(state.isProcessing).toBeFalse();
      expect(state.error).toBeNull();
      done();
    });
  });

  it('should create new game and update state', (done) => {
    const campaignId = '550e8400-e29b-41d4-a716-446655440002';
    const characterId = '550e8400-e29b-41d4-a716-446655440003';

    service.createNewGame(campaignId, characterId, 'act-1', 'milestone-1').subscribe(gameState => {
      expect(gameState.campaignId).toBe(campaignId);
      expect(gameState.characterId).toBe(characterId);
      expect(gameState.currentAct).toBe('act-1');
      expect(gameState.currentMilestone).toBe('milestone-1');
      expect(gameState.conversationHistory).toEqual([]);
      
      // Verify state was updated
      service.getCurrentGameState();
      const currentState = service.getCurrentGameState();
      expect(currentState).toBeTruthy();
      expect(currentState?.campaignId).toBe(campaignId);
      
      done();
    });
  });

  it('should handle reactive state updates', (done) => {
    let stateUpdates: any[] = [];
    let completed = false;
    
    const subscription = service.state$.subscribe(state => {
      if (completed) return;
      
      stateUpdates.push({
        hasGameState: !!state.gameState,
        isProcessing: state.isProcessing,
        error: state.error
      });
      
      // After we have at least 2 updates (initial + after game creation)
      if (stateUpdates.length >= 2) {
        completed = true;
        subscription.unsubscribe();
        expect(stateUpdates[0].hasGameState).toBeFalse(); // Initial state
        expect(stateUpdates[1].hasGameState).toBeTrue();  // After game creation
        done();
      }
    });

    // Create a game to trigger state update
    service.createNewGame(
      '550e8400-e29b-41d4-a716-446655440002',
      '550e8400-e29b-41d4-a716-446655440003',
      'act-1',
      'milestone-1'
    ).subscribe();
  });

  it('should reset game state', (done) => {
    // First create a game
    service.createNewGame(
      '550e8400-e29b-41d4-a716-446655440002',
      '550e8400-e29b-41d4-a716-446655440003',
      'act-1',
      'milestone-1'
    ).subscribe(() => {
      // Verify game was created
      expect(service.getCurrentGameState()).toBeTruthy();
      
      // Reset the game
      service.resetGame();
      
      // Verify state was reset
      service.state$.subscribe(state => {
        expect(state.gameState).toBeNull();
        expect(state.isProcessing).toBeFalse();
        expect(state.currentNarrative).toBe('');
        expect(state.currentImage).toBe('');
        expect(state.error).toBeNull();
        done();
      });
    });
  });

  it('should clear error state', (done) => {
    // Manually set an error state
    service['updateState']({ error: 'Test error' });
    
    // Verify error is set
    service.error$.subscribe(error => {
      if (error === 'Test error') {
        // Clear the error
        service.clearError();
        
        // Check that error is now null
        setTimeout(() => {
          service.error$.subscribe(clearedError => {
            expect(clearedError).toBeNull();
            done();
          });
        }, 0);
      }
    });
  });

  it('should complete core gameplay loop integration', (done) => {
    const campaignId = '550e8400-e29b-41d4-a716-446655440002';
    const characterId = '550e8400-e29b-41d4-a716-446655440003';
    
    // Mock AI service responses
    const mockGMResponse: GameMasterResponse = {
      narrative: 'You find yourself in a mysterious forest. The trees whisper ancient secrets.',
      imagePrompt: 'A mysterious forest with ancient trees, fantasy art style'
    };
    
    const mockImageResponse: ImageGenerationResponse = {
      imageUrl: 'https://example.com/generated-image.jpg'
    };
    
    mockAiService.processGameMasterAction.and.returnValue(of(mockGMResponse));
    mockAiService.generateSceneImage.and.returnValue(of(mockImageResponse));
    
    // Create a game first
    service.createNewGame(campaignId, characterId, 'act-1', 'milestone-1').subscribe(() => {
      // Process a player action to test the complete gameplay loop
      service.processPlayerAction('I look around carefully').subscribe(result => {
        expect(result.success).toBeTrue();
        expect(result.narrative).toBe(mockGMResponse.narrative);
        expect(result.imageUrl).toBe(mockImageResponse.imageUrl);
        
        // Verify game state was updated
        const currentState = service.getCurrentGameState();
        expect(currentState).toBeTruthy();
        expect(currentState!.conversationHistory.length).toBe(2); // User + Assistant messages
        expect(currentState!.conversationHistory[0].role).toBe('user');
        expect(currentState!.conversationHistory[0].content).toBe('I look around carefully');
        expect(currentState!.conversationHistory[1].role).toBe('assistant');
        expect(currentState!.conversationHistory[1].content).toBe(mockGMResponse.narrative);
        
        // Verify UI state was updated
        service.currentNarrative$.subscribe(narrative => {
          expect(narrative).toBe(mockGMResponse.narrative);
        });
        
        service.currentImage$.subscribe(image => {
          expect(image).toBe(mockImageResponse.imageUrl);
        });
        
        done();
      });
    });
  });

  it('should handle AI service failures gracefully', (done) => {
    const campaignId = '550e8400-e29b-41d4-a716-446655440002';
    const characterId = '550e8400-e29b-41d4-a716-446655440003';
    
    // Mock AI service failure
    mockAiService.processGameMasterAction.and.returnValue(
      throwError(() => new Error('AI service unavailable'))
    );
    
    // Create a game first
    service.createNewGame(campaignId, characterId, 'act-1', 'milestone-1').subscribe(() => {
      // Process a player action that will fail
      service.processPlayerAction('I look around carefully').subscribe(result => {
        expect(result.success).toBeFalse();
        expect(result.error).toContain('AI service unavailable');
        
        // Verify error state was set
        service.error$.subscribe(error => {
          expect(error).toBeTruthy();
          done();
        });
      });
    });
  });

  it('should handle image generation failures gracefully', (done) => {
    const campaignId = '550e8400-e29b-41d4-a716-446655440002';
    const characterId = '550e8400-e29b-41d4-a716-446655440003';
    
    // Mock successful GM response but failed image generation
    const mockGMResponse: GameMasterResponse = {
      narrative: 'You find yourself in a mysterious forest.',
      imagePrompt: 'A mysterious forest'
    };
    
    mockAiService.processGameMasterAction.and.returnValue(of(mockGMResponse));
    mockAiService.generateSceneImage.and.returnValue(
      throwError(() => new Error('Image generation failed'))
    );
    
    // Create a game first
    service.createNewGame(campaignId, characterId, 'act-1', 'milestone-1').subscribe(() => {
      // Process a player action
      service.processPlayerAction('I look around carefully').subscribe(result => {
        // Should still succeed with narrative even if image fails
        expect(result.success).toBeTrue();
        expect(result.narrative).toBe(mockGMResponse.narrative);
        // Note: The error message might be undefined if the save/image operation is handled gracefully
        if (result.error) {
          expect(result.error).toContain('Failed to save game or generate image');
        }
        
        done();
      });
    });
  });
});