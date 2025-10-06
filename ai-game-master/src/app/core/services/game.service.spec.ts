import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError, BehaviorSubject } from 'rxjs';
import { GameService, GameServiceState, ProcessActionResult } from './game.service';
import { SupabaseService } from './supabase.service';
import { AiService, GameMasterResponse } from './ai.service';
import { AuthService } from './auth.service';
import { CampaignService } from './campaign.service';
import { NotificationService } from './notification.service';
import { TimeoutService } from './timeout.service';
import { FallbackContentService } from './fallback-content.service';
import { GameState, Message } from '../../models/game.model';
import { UserProfile } from '../../models/user.model';

describe('GameService', () => {
  let service: GameService;
  let mockSupabaseService: jasmine.SpyObj<SupabaseService>;
  let mockAiService: jasmine.SpyObj<AiService>;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockSupabaseClient: any;

  const mockUser: UserProfile = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    email: 'test@example.com',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const mockGameState: GameState = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    userId: '550e8400-e29b-41d4-a716-446655440001',
    campaignId: '550e8400-e29b-41d4-a716-446655440002',
    characterId: '550e8400-e29b-41d4-a716-446655440003',
    currentAct: 'act-1',
    currentMilestone: 'milestone-1',
    conversationHistory: [
      {
        role: 'assistant',
        content: 'Welcome to the game!',
        timestamp: new Date('2023-01-01T10:00:00Z')
      }
    ],
    lastSaved: new Date('2023-01-01T10:00:00Z')
  };

  const mockDbGameState = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    user_id: '550e8400-e29b-41d4-a716-446655440001',
    campaign_id: '550e8400-e29b-41d4-a716-446655440002',
    character_id: '550e8400-e29b-41d4-a716-446655440003',
    current_act: 'act-1',
    current_milestone: 'milestone-1',
    conversation_history: [
      {
        role: 'assistant',
        content: 'Welcome to the game!',
        timestamp: '2023-01-01T10:00:00.000Z'
      }
    ],
    last_saved: '2023-01-01T10:00:00.000Z'
  };

  beforeEach(() => {
    mockSupabaseClient = {
      from: jasmine.createSpy('from').and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            eq: jasmine.createSpy('eq').and.returnValue({
              eq: jasmine.createSpy('eq').and.returnValue({
                single: jasmine.createSpy('single').and.returnValue(
                  Promise.resolve({ data: mockDbGameState, error: null })
                )
              })
            })
          })
        }),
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

  describe('Initial State', () => {
    it('should have correct initial state', (done) => {
      service.state$.subscribe(state => {
        expect(state.gameState).toBeNull();
        expect(state.isProcessing).toBeFalse();
        expect(state.currentNarrative).toBe('');
        expect(state.currentImage).toBe('');
        expect(state.error).toBeNull();
        expect(state.isImageGenerating).toBeFalse();
        done();
      });
    });

    it('should provide individual observables', (done) => {
      let completedChecks = 0;
      const totalChecks = 6;

      const checkCompletion = () => {
        completedChecks++;
        if (completedChecks === totalChecks) {
          done();
        }
      };

      service.gameState$.subscribe(gameState => {
        expect(gameState).toBeNull();
        checkCompletion();
      });

      service.isProcessing$.subscribe(isProcessing => {
        expect(isProcessing).toBeFalse();
        checkCompletion();
      });

      service.currentNarrative$.subscribe(narrative => {
        expect(narrative).toBe('');
        checkCompletion();
      });

      service.currentImage$.subscribe(image => {
        expect(image).toBe('');
        checkCompletion();
      });

      service.error$.subscribe(error => {
        expect(error).toBeNull();
        checkCompletion();
      });

      service.conversationHistory$.subscribe(history => {
        expect(history).toEqual([]);
        checkCompletion();
      });
    });
  });

  describe('loadGame', () => {
    it('should load existing game state successfully', (done) => {
      service.loadGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003').subscribe(gameState => {
        expect(gameState).toEqual(mockGameState);
        expect(mockSupabaseClient.from).toHaveBeenCalledWith('game_states');
        done();
      });
    });

    it('should return null when no game state exists', (done) => {
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            eq: jasmine.createSpy('eq').and.returnValue({
              eq: jasmine.createSpy('eq').and.returnValue({
                single: jasmine.createSpy('single').and.returnValue(
                  Promise.resolve({ data: null, error: { code: 'PGRST116' } })
                )
              })
            })
          })
        })
      });

      service.loadGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003').subscribe(gameState => {
        expect(gameState).toBeNull();
        done();
      });
    });

    it('should handle database errors', (done) => {
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            eq: jasmine.createSpy('eq').and.returnValue({
              eq: jasmine.createSpy('eq').and.returnValue({
                single: jasmine.createSpy('single').and.returnValue(
                  Promise.resolve({ data: null, error: { message: 'Database error' } })
                )
              })
            })
          })
        })
      });

      service.loadGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003').subscribe({
        next: () => fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toContain('Failed to load game');
          done();
        }
      });
    });

    it('should throw error when user not authenticated', (done) => {
      mockAuthService.getCurrentUser.and.returnValue(null);

      service.loadGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003').subscribe({
        next: () => fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toBe('User not authenticated');
          done();
        }
      });
    });

    it('should update state after successful load', (done) => {
      service.loadGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003').subscribe(() => {
        service.state$.subscribe(state => {
          expect(state.gameState).toEqual(mockGameState);
          expect(state.isProcessing).toBeFalse();
          expect(state.currentNarrative).toBe('Welcome to the game!');
          expect(state.error).toBeNull();
          done();
        });
      });
    });
  });

  describe('createNewGame', () => {
    it('should create new game state successfully', (done) => {
      service.createNewGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 'act-1', 'milestone-1').subscribe(gameState => {
        expect(gameState.campaignId).toBe('550e8400-e29b-41d4-a716-446655440002');
        expect(gameState.characterId).toBe('550e8400-e29b-41d4-a716-446655440003');
        expect(gameState.currentAct).toBe('act-1');
        expect(gameState.currentMilestone).toBe('milestone-1');
        expect(gameState.conversationHistory).toEqual([]);
        expect(mockSupabaseClient.from).toHaveBeenCalledWith('game_states');
        done();
      });
    });

    it('should throw error when user not authenticated', (done) => {
      mockAuthService.getCurrentUser.and.returnValue(null);

      service.createNewGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 'act-1', 'milestone-1').subscribe({
        next: () => fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toBe('User not authenticated');
          done();
        }
      });
    });
  });

  describe('processPlayerAction', () => {
    const mockGmResponse: GameMasterResponse = {
      narrative: 'You enter the dark forest...',
      imagePrompt: 'A dark mysterious forest with ancient trees'
    };

    beforeEach(() => {
      // Set up initial game state
      service.createNewGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 'act-1', 'milestone-1').subscribe();
      
      mockAiService.processGameMasterAction.and.returnValue(of(mockGmResponse));
      mockAiService.generateSceneImage.and.returnValue(of({ imageUrl: 'http://example.com/image.jpg' }));
    });

    it('should process player action successfully', (done) => {
      service.processPlayerAction('I walk into the forest').subscribe((result: ProcessActionResult) => {
        expect(result.success).toBeTrue();
        expect(result.narrative).toBe('You enter the dark forest...');
        expect(result.imageUrl).toBe('http://example.com/image.jpg');
        expect(mockAiService.processGameMasterAction).toHaveBeenCalled();
        expect(mockAiService.generateSceneImage).toHaveBeenCalled();
        done();
      });
    });

    it('should add user and assistant messages to conversation history', (done) => {
      service.processPlayerAction('I walk into the forest').subscribe(() => {
        service.conversationHistory$.subscribe(history => {
          expect(history.length).toBe(2);
          expect(history[0].role).toBe('user');
          expect(history[0].content).toBe('I walk into the forest');
          expect(history[1].role).toBe('assistant');
          expect(history[1].content).toBe('You enter the dark forest...');
          done();
        });
      });
    });

    it('should handle empty action', (done) => {
      service.processPlayerAction('   ').subscribe({
        next: () => fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toBe('Action cannot be empty');
          done();
        }
      });
    });

    it('should handle no active game state', (done) => {
      service.resetGame();
      
      service.processPlayerAction('test action').subscribe({
        next: () => fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toBe('No active game state');
          done();
        }
      });
    });

    it('should handle AI service errors gracefully', (done) => {
      mockAiService.processGameMasterAction.and.returnValue(
        throwError(() => new Error('AI service unavailable'))
      );

      service.processPlayerAction('I walk into the forest').subscribe((result: ProcessActionResult) => {
        expect(result.success).toBeFalse();
        expect(result.error).toContain('AI service unavailable');
        done();
      });
    });

    it('should update processing state during action', (done) => {
      let processingStates: boolean[] = [];
      
      service.isProcessing$.subscribe(isProcessing => {
        processingStates.push(isProcessing);
      });

      service.processPlayerAction('I walk into the forest').subscribe(() => {
        expect(processingStates).toContain(true);
        expect(processingStates[processingStates.length - 1]).toBeFalse();
        done();
      });
    });
  });

  describe('saveGameState', () => {
    beforeEach(() => {
      service.createNewGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 'act-1', 'milestone-1').subscribe();
    });

    it('should save game state successfully', (done) => {
      service.saveGameState().subscribe(() => {
        expect(mockSupabaseClient.from).toHaveBeenCalledWith('game_states');
        done();
      });
    });

    it('should handle save errors', (done) => {
      mockSupabaseClient.from.and.returnValue({
        upsert: jasmine.createSpy('upsert').and.returnValue(
          Promise.resolve({ error: { message: 'Save failed' } })
        )
      });

      service.saveGameState().subscribe({
        next: () => fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toContain('Failed to save game');
          done();
        }
      });
    });

    it('should throw error when no game state exists', (done) => {
      service.resetGame();

      service.saveGameState().subscribe({
        next: () => fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toBe('No game state to save');
          done();
        }
      });
    });
  });

  describe('updateMilestone', () => {
    beforeEach(() => {
      service.createNewGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 'act-1', 'milestone-1').subscribe();
    });

    it('should update milestone successfully', (done) => {
      service.updateMilestone('act-2', 'milestone-2').subscribe(() => {
        const gameState = service.getCurrentGameState();
        expect(gameState?.currentAct).toBe('act-2');
        expect(gameState?.currentMilestone).toBe('milestone-2');
        done();
      });
    });

    it('should throw error when no game state exists', (done) => {
      service.resetGame();

      service.updateMilestone('act-2', 'milestone-2').subscribe({
        next: () => fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toBe('No active game state');
          done();
        }
      });
    });
  });

  describe('resetGame', () => {
    it('should reset to initial state', (done) => {
      service.createNewGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 'act-1', 'milestone-1').subscribe(() => {
        service.resetGame();
        
        service.state$.subscribe(state => {
          expect(state.gameState).toBeNull();
          expect(state.isProcessing).toBeFalse();
          expect(state.currentNarrative).toBe('');
          expect(state.currentImage).toBe('');
          expect(state.error).toBeNull();
          expect(state.isImageGenerating).toBeFalse();
          done();
        });
      });
    });
  });

  describe('clearError', () => {
    it('should clear error state', (done) => {
      // Simulate an error state
      service['updateState']({ error: 'Test error' });
      
      service.clearError();
      
      service.error$.subscribe(error => {
        expect(error).toBeNull();
        done();
      });
    });
  });

  describe('getCurrentGameState', () => {
    it('should return current game state synchronously', (done) => {
      service.createNewGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 'act-1', 'milestone-1').subscribe(() => {
        const gameState = service.getCurrentGameState();
        expect(gameState).toBeTruthy();
        expect(gameState?.campaignId).toBe('550e8400-e29b-41d4-a716-446655440002');
        done();
      });
    });

    it('should return null when no game state exists', () => {
      const gameState = service.getCurrentGameState();
      expect(gameState).toBeNull();
    });
  });

  describe('Data Transformation', () => {
    it('should transform database data to game state correctly', (done) => {
      service.loadGame('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003').subscribe(gameState => {
        expect(gameState?.id).toBe('550e8400-e29b-41d4-a716-446655440000');
        expect(gameState?.userId).toBe('550e8400-e29b-41d4-a716-446655440001');
        expect(gameState?.campaignId).toBe('550e8400-e29b-41d4-a716-446655440002');
        expect(gameState?.characterId).toBe('550e8400-e29b-41d4-a716-446655440003');
        expect(gameState?.currentAct).toBe('act-1');
        expect(gameState?.currentMilestone).toBe('milestone-1');
        expect(gameState?.conversationHistory[0].role).toBe('assistant');
        expect(gameState?.conversationHistory[0].content).toBe('Welcome to the game!');
        expect(gameState?.conversationHistory[0].timestamp).toEqual(new Date('2023-01-01T10:00:00Z'));
        done();
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle validation errors', (done) => {
      const invalidDbData = {
        ...mockDbGameState,
        id: 'invalid-uuid'
      };

      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            eq: jasmine.createSpy('eq').and.returnValue({
              eq: jasmine.createSpy('eq').and.returnValue({
                single: jasmine.createSpy('single').and.returnValue(
                  Promise.resolve({ data: invalidDbData, error: null })
                )
              })
            })
          })
        })
      });

      service.loadGame('campaign-123', 'character-123').subscribe({
        next: () => fail('Should have thrown validation error'),
        error: (error) => {
          expect(error.message).toContain('Invalid game state');
          done();
        }
      });
    });
  });

  describe('Progress Tracking Integration', () => {
    let mockCampaignService: jasmine.SpyObj<CampaignService>;

    beforeEach(() => {
      mockCampaignService = jasmine.createSpyObj('CampaignService', [
        'synchronizeProgressWithGameState',
        'validateAndRecoverProgress',
        'detectMilestoneCompletion',
        'advanceProgress'
      ]);

      TestBed.configureTestingModule({
        providers: [
          { provide: CampaignService, useValue: mockCampaignService }
        ]
      });

      service = TestBed.inject(GameService);
    });

    describe('loadGame with progress restoration', () => {
      it('should synchronize and validate progress when loading game', fakeAsync(() => {
        const mockGameState = createMockGameState();
        const mockProgress = {
          id: 'progress-1',
          userId: 'user-1',
          campaignId: 'campaign-1',
          currentAct: 'act-1',
          currentMilestone: 'milestone-1',
          completedMilestones: [],
          startedAt: new Date(),
          lastPlayedAt: new Date()
        };

        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              single: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockGameState, error: null })
              )
            })
          })
        });

        mockCampaignService.synchronizeProgressWithGameState.and.returnValue(of(mockProgress));
        mockCampaignService.validateAndRecoverProgress.and.returnValue(of(mockProgress));

        let result: GameState | null | undefined;
        service.loadGame('campaign-1', 'character-1').subscribe(r => result = r);

        tick();

        expect(mockCampaignService.synchronizeProgressWithGameState).toHaveBeenCalledWith(
          'user-1',
          'campaign-1',
          mockGameState.current_act,
          mockGameState.current_milestone
        );
        expect(mockCampaignService.validateAndRecoverProgress).toHaveBeenCalledWith(mockProgress);
        expect(result).toBeTruthy();
      }));

      it('should continue with game state if progress synchronization fails', fakeAsync(() => {
        const mockGameState = createMockGameState();

        mockSupabaseClient.from.and.returnValue({
          select: jasmine.createSpy().and.returnValue({
            eq: jasmine.createSpy().and.returnValue({
              single: jasmine.createSpy().and.returnValue(
                Promise.resolve({ data: mockGameState, error: null })
              )
            })
          })
        });

        mockCampaignService.synchronizeProgressWithGameState.and.returnValue(
          throwError(() => new Error('Progress sync failed'))
        );

        let result: GameState | null | undefined;
        service.loadGame('campaign-1', 'character-1').subscribe(r => result = r);

        tick();

        expect(result).toBeTruthy();
        expect(result?.id).toBe(mockGameState.id);
      }));
    });

    describe('processPlayerAction with milestone tracking', () => {
      it('should check and update milestone progress after processing action', fakeAsync(() => {
        const mockGameState = createMockGameState();
        const mockGMResponse: GameMasterResponse = {
          narrative: 'You have completed the quest!',
          imagePrompt: 'A victorious scene'
        };

        service['stateSubject'].next({
          ...service['initialState'],
          gameState: mockGameState
        });

        mockAiService.processGameMasterAction.and.returnValue(of(mockGMResponse));
        mockCampaignService.detectMilestoneCompletion.and.returnValue(of({
          shouldComplete: true,
          nextMilestone: 'milestone-2',
          nextAct: 'act-1'
        }));
        mockCampaignService.advanceProgress.and.returnValue(of({
          id: 'progress-1',
          userId: 'user-1',
          campaignId: 'campaign-1',
          currentAct: 'act-1',
          currentMilestone: 'milestone-2',
          completedMilestones: ['milestone-1'],
          startedAt: new Date(),
          lastPlayedAt: new Date()
        }));

        mockSupabaseClient.from.and.returnValue({
          upsert: jasmine.createSpy().and.returnValue(
            Promise.resolve({ error: null })
          )
        });

        mockAiService.generateSceneImage.and.returnValue(of({ imageUrl: 'test-image.jpg' }));

        let result: ProcessActionResult | undefined;
        service.processPlayerAction('I complete the quest').subscribe(r => result = r);

        tick();

        expect(mockCampaignService.detectMilestoneCompletion).toHaveBeenCalled();
        expect(mockCampaignService.advanceProgress).toHaveBeenCalledWith(
          'user-1',
          'campaign-1',
          'milestone-1',
          'act-1',
          'milestone-2'
        );
        expect(result?.milestoneCompleted).toBe(true);
        expect(result?.newMilestone).toBe('milestone-2');
      }));

      it('should handle milestone detection failure gracefully', fakeAsync(() => {
        const mockGameState = createMockGameState();
        const mockGMResponse: GameMasterResponse = {
          narrative: 'You continue your journey.',
          imagePrompt: 'A path ahead'
        };

        service['stateSubject'].next({
          ...service['initialState'],
          gameState: mockGameState
        });

        mockAiService.processGameMasterAction.and.returnValue(of(mockGMResponse));
        mockCampaignService.detectMilestoneCompletion.and.returnValue(
          throwError(() => new Error('Detection failed'))
        );

        mockSupabaseClient.from.and.returnValue({
          upsert: jasmine.createSpy().and.returnValue(
            Promise.resolve({ error: null })
          )
        });

        mockAiService.generateSceneImage.and.returnValue(of({ imageUrl: 'test-image.jpg' }));

        let result: ProcessActionResult | undefined;
        service.processPlayerAction('I look around').subscribe(r => result = r);

        tick();

        expect(result?.success).toBe(true);
        expect(result?.milestoneCompleted).toBeUndefined();
      }));

      it('should not complete milestone when criteria not met', fakeAsync(() => {
        const mockGameState = createMockGameState();
        const mockGMResponse: GameMasterResponse = {
          narrative: 'You continue exploring.',
          imagePrompt: 'An empty room'
        };

        service['stateSubject'].next({
          ...service['initialState'],
          gameState: mockGameState
        });

        mockAiService.processGameMasterAction.and.returnValue(of(mockGMResponse));
        mockCampaignService.detectMilestoneCompletion.and.returnValue(of({
          shouldComplete: false
        }));

        mockSupabaseClient.from.and.returnValue({
          upsert: jasmine.createSpy().and.returnValue(
            Promise.resolve({ error: null })
          )
        });

        mockAiService.generateSceneImage.and.returnValue(of({ imageUrl: 'test-image.jpg' }));

        let result: ProcessActionResult | undefined;
        service.processPlayerAction('I explore').subscribe(r => result = r);

        tick();

        expect(mockCampaignService.advanceProgress).not.toHaveBeenCalled();
        expect(result?.milestoneCompleted).toBeUndefined();
      }));
    });

    function createMockGameState(): any {
      return {
        id: 'game-1',
        user_id: 'user-1',
        campaign_id: 'campaign-1',
        character_id: 'character-1',
        current_act: 'act-1',
        current_milestone: 'milestone-1',
        conversation_history: [
          {
            role: 'assistant',
            content: 'Welcome to the adventure!',
            timestamp: new Date().toISOString()
          }
        ],
        last_saved: new Date().toISOString()
      };
    }
  });
});