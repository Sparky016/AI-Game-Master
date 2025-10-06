import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { GameService } from './game.service';
import { CampaignService } from './campaign.service';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';
import { AiService } from './ai.service';
import { NotificationService } from './notification.service';
import { TimeoutService } from './timeout.service';
import { FallbackContentService } from './fallback-content.service';
import { Campaign, CampaignProgress, Act, Milestone } from '../../models/campaign.model';
import { GameState } from '../../models/game.model';
import { UserProfile } from '../../models/user.model';

describe('Progress Tracking Integration', () => {
  let gameService: GameService;
  let campaignService: CampaignService;
  let mockSupabaseService: jasmine.SpyObj<SupabaseService>;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockAiService: jasmine.SpyObj<AiService>;
  let mockNotificationService: jasmine.SpyObj<NotificationService>;
  let mockTimeoutService: jasmine.SpyObj<TimeoutService>;
  let mockFallbackContentService: jasmine.SpyObj<FallbackContentService>;
  let mockSupabaseClient: any;

  const mockUser: UserProfile = {
    id: 'user-1',
    email: 'test@example.com',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const mockCampaign: Campaign = {
    id: 'campaign-1',
    title: 'Test Campaign',
    description: 'A test campaign',
    acts: [
      {
        id: 'act-1',
        title: 'Act 1',
        milestones: [
          {
            id: 'milestone-1',
            title: 'First Quest',
            objective: 'Find the ancient artifact',
            description: 'Locate the mysterious artifact'
          },
          {
            id: 'milestone-2',
            title: 'Second Quest',
            objective: 'Defeat the guardian',
            description: 'Overcome the guardian'
          }
        ]
      },
      {
        id: 'act-2',
        title: 'Act 2',
        milestones: [
          {
            id: 'milestone-3',
            title: 'Final Quest',
            objective: 'Return home',
            description: 'Complete the journey'
          }
        ]
      }
    ],
    createdAt: new Date()
  };

  beforeEach(() => {
    mockSupabaseClient = {
      from: jasmine.createSpy('from').and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            single: jasmine.createSpy('single'),
            maybeSingle: jasmine.createSpy('maybeSingle')
          }),
          order: jasmine.createSpy('order').and.returnValue({
            eq: jasmine.createSpy('eq')
          })
        }),
        insert: jasmine.createSpy('insert').and.returnValue({
          select: jasmine.createSpy('select').and.returnValue({
            single: jasmine.createSpy('single')
          })
        }),
        update: jasmine.createSpy('update').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            select: jasmine.createSpy('select').and.returnValue({
              single: jasmine.createSpy('single')
            })
          })
        }),
        upsert: jasmine.createSpy('upsert')
      })
    };

    mockSupabaseService = jasmine.createSpyObj('SupabaseService', [], {
      client: mockSupabaseClient
    });

    mockAuthService = jasmine.createSpyObj('AuthService', ['getCurrentUser']);
    mockAuthService.getCurrentUser.and.returnValue(mockUser);

    mockAiService = jasmine.createSpyObj('AiService', [
      'processGameMasterAction',
      'generateSceneImage'
    ]);

    mockNotificationService = jasmine.createSpyObj('NotificationService', [
      'showLoading',
      'completeLoading',
      'showSuccess',
      'showError',
      'showWarning',
      'dismiss',
      'updateProgress'
    ]);

    mockTimeoutService = jasmine.createSpyObj('TimeoutService', [
      'executeDatabaseOperation'
    ]);

    mockFallbackContentService = jasmine.createSpyObj('FallbackContentService', [
      'getFallbackImage'
    ]);

    TestBed.configureTestingModule({
      providers: [
        GameService,
        CampaignService,
        { provide: SupabaseService, useValue: mockSupabaseService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: AiService, useValue: mockAiService },
        { provide: NotificationService, useValue: mockNotificationService },
        { provide: TimeoutService, useValue: mockTimeoutService },
        { provide: FallbackContentService, useValue: mockFallbackContentService }
      ]
    });

    gameService = TestBed.inject(GameService);
    campaignService = TestBed.inject(CampaignService);
  });

  describe('Complete Game Flow with Progress Tracking', () => {
    it('should handle complete milestone progression flow', (done) => {
      // Setup initial progress
      const initialProgress: CampaignProgress = {
        id: 'progress-1',
        userId: 'user-1',
        campaignId: 'campaign-1',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: [],
        startedAt: new Date(),
        lastPlayedAt: new Date()
      };

      // Setup game state
      const gameState: GameState = {
        id: 'game-1',
        userId: 'user-1',
        campaignId: 'campaign-1',
        characterId: 'character-1',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        conversationHistory: [
          {
            role: 'assistant',
            content: 'Welcome to your adventure!',
            timestamp: new Date()
          }
        ],
        lastSaved: new Date()
      };

      // Mock database responses for loading game
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            single: jasmine.createSpy('single').and.returnValue(
              Promise.resolve({
                data: {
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
                },
                error: null
              })
            ),
            maybeSingle: jasmine.createSpy('maybeSingle').and.returnValue(
              Promise.resolve({ data: initialProgress, error: null })
            )
          })
        }),
        upsert: jasmine.createSpy('upsert').and.returnValue(
          Promise.resolve({ error: null })
        ),
        update: jasmine.createSpy('update').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            select: jasmine.createSpy('select').and.returnValue({
              single: jasmine.createSpy('single').and.returnValue(
                Promise.resolve({
                  data: {
                    ...initialProgress,
                    current_milestone: 'milestone-2',
                    completed_milestones: ['milestone-1'],
                    last_played_at: new Date().toISOString()
                  },
                  error: null
                })
              )
            })
          })
        })
      });

      // Mock campaign data
      const campaignQuery = mockSupabaseClient.from().select().eq();
      campaignQuery.single.and.returnValue(
        Promise.resolve({ data: mockCampaign, error: null })
      );

      // Mock AI responses
      mockAiService.processGameMasterAction.and.returnValue(of({
        narrative: 'You have successfully found and completed the ancient artifact quest!',
        imagePrompt: 'A victorious scene with the artifact'
      }));

      mockAiService.generateSceneImage.and.returnValue(of({
        imageUrl: 'generated-image.jpg'
      }));

      mockTimeoutService.executeDatabaseOperation.and.callFake((fn) => fn());
      mockNotificationService.showLoading.and.returnValue('loading-1');
      mockNotificationService.completeLoading.and.stub();
      mockNotificationService.showSuccess.and.stub();

      // Load game first
      gameService.loadGame('campaign-1', 'character-1').subscribe({
        next: (loadedGameState) => {
          expect(loadedGameState).toBeTruthy();

          // Process an action that should complete the milestone
          gameService.processPlayerAction('I search for and find the ancient artifact').subscribe({
            next: (result) => {
              expect(result.success).toBe(true);
              expect(result.milestoneCompleted).toBe(true);
              expect(result.newMilestone).toBe('milestone-2');
              expect(mockNotificationService.showSuccess).toHaveBeenCalledWith(
                'Milestone completed! Moving to next objective.'
              );
              done();
            },
            error: (error) => {
              fail(`Action processing failed: ${error.message}`);
              done();
            }
          });
        },
        error: (error) => {
          fail(`Game loading failed: ${error.message}`);
          done();
        }
      });
    });

    it('should handle progress corruption and recovery', (done) => {
      const corruptedProgress: CampaignProgress = {
        id: 'progress-1',
        userId: 'user-1',
        campaignId: 'campaign-1',
        currentAct: 'invalid-act',
        currentMilestone: 'invalid-milestone',
        completedMilestones: ['invalid-milestone-1'],
        startedAt: new Date(),
        lastPlayedAt: new Date()
      };

      const gameState: GameState = {
        id: 'game-1',
        userId: 'user-1',
        campaignId: 'campaign-1',
        characterId: 'character-1',
        currentAct: 'invalid-act',
        currentMilestone: 'invalid-milestone',
        conversationHistory: [],
        lastSaved: new Date()
      };

      // Mock database responses
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            single: jasmine.createSpy('single').and.returnValue(
              Promise.resolve({
                data: {
                  id: gameState.id,
                  user_id: gameState.userId,
                  campaign_id: gameState.campaignId,
                  character_id: gameState.characterId,
                  current_act: gameState.currentAct,
                  current_milestone: gameState.currentMilestone,
                  conversation_history: [],
                  last_saved: gameState.lastSaved.toISOString()
                },
                error: null
              })
            ),
            maybeSingle: jasmine.createSpy('maybeSingle').and.returnValue(
              Promise.resolve({ data: corruptedProgress, error: null })
            )
          })
        }),
        update: jasmine.createSpy('update').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            select: jasmine.createSpy('select').and.returnValue({
              single: jasmine.createSpy('single').and.returnValue(
                Promise.resolve({
                  data: {
                    ...corruptedProgress,
                    current_act: 'act-1',
                    current_milestone: 'milestone-1',
                    completed_milestones: [],
                    last_played_at: new Date().toISOString()
                  },
                  error: null
                })
              )
            })
          })
        })
      });

      // Mock campaign data
      const campaignQuery = mockSupabaseClient.from().select().eq();
      campaignQuery.single.and.returnValue(
        Promise.resolve({ data: mockCampaign, error: null })
      );

      gameService.loadGame('campaign-1', 'character-1').subscribe({
        next: (loadedGameState) => {
          expect(loadedGameState).toBeTruthy();
          expect(loadedGameState?.currentAct).toBe('act-1');
          expect(loadedGameState?.currentMilestone).toBe('milestone-1');
          done();
        },
        error: (error) => {
          fail(`Game loading with recovery failed: ${error.message}`);
          done();
        }
      });
    });

    it('should handle act progression correctly', (done) => {
      const progress: CampaignProgress = {
        id: 'progress-1',
        userId: 'user-1',
        campaignId: 'campaign-1',
        currentAct: 'act-1',
        currentMilestone: 'milestone-2',
        completedMilestones: ['milestone-1'],
        startedAt: new Date(),
        lastPlayedAt: new Date()
      };

      const gameState: GameState = {
        id: 'game-1',
        userId: 'user-1',
        campaignId: 'campaign-1',
        characterId: 'character-1',
        currentAct: 'act-1',
        currentMilestone: 'milestone-2',
        conversationHistory: [
          {
            role: 'assistant',
            content: 'You have successfully defeated the guardian and completed your quest!',
            timestamp: new Date()
          }
        ],
        lastSaved: new Date()
      };

      // Mock database responses
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            single: jasmine.createSpy('single').and.returnValue(
              Promise.resolve({
                data: {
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
                },
                error: null
              })
            ),
            maybeSingle: jasmine.createSpy('maybeSingle').and.returnValue(
              Promise.resolve({ data: progress, error: null })
            )
          })
        }),
        upsert: jasmine.createSpy('upsert').and.returnValue(
          Promise.resolve({ error: null })
        ),
        update: jasmine.createSpy('update').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            select: jasmine.createSpy('select').and.returnValue({
              single: jasmine.createSpy('single').and.returnValue(
                Promise.resolve({
                  data: {
                    ...progress,
                    current_act: 'act-2',
                    current_milestone: 'milestone-3',
                    completed_milestones: ['milestone-1', 'milestone-2'],
                    last_played_at: new Date().toISOString()
                  },
                  error: null
                })
              )
            })
          })
        })
      });

      // Mock campaign data
      const campaignQuery = mockSupabaseClient.from().select().eq();
      campaignQuery.single.and.returnValue(
        Promise.resolve({ data: mockCampaign, error: null })
      );

      // Mock AI responses
      mockAiService.processGameMasterAction.and.returnValue(of({
        narrative: 'You have completed the guardian quest and can now proceed to Act 2!',
        imagePrompt: 'A new chapter begins'
      }));

      mockAiService.generateSceneImage.and.returnValue(of({
        imageUrl: 'act2-image.jpg'
      }));

      mockTimeoutService.executeDatabaseOperation.and.callFake((fn) => fn());
      mockNotificationService.showLoading.and.returnValue('loading-1');

      gameService.loadGame('campaign-1', 'character-1').subscribe({
        next: (loadedGameState) => {
          expect(loadedGameState).toBeTruthy();

          gameService.processPlayerAction('I complete the final task').subscribe({
            next: (result) => {
              expect(result.success).toBe(true);
              expect(result.milestoneCompleted).toBe(true);
              expect(result.newAct).toBe('act-2');
              expect(result.newMilestone).toBe('milestone-3');
              done();
            },
            error: (error) => {
              fail(`Act progression failed: ${error.message}`);
              done();
            }
          });
        },
        error: (error) => {
          fail(`Game loading failed: ${error.message}`);
          done();
        }
      });
    });
  });

  describe('Progress Validation and Recovery', () => {
    it('should validate progress against campaign structure', (done) => {
      const validProgress: CampaignProgress = {
        id: 'progress-1',
        userId: 'user-1',
        campaignId: 'campaign-1',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: [],
        startedAt: new Date('2023-01-01'),
        lastPlayedAt: new Date('2023-01-02')
      };

      // Mock campaign data
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            single: jasmine.createSpy('single').and.returnValue(
              Promise.resolve({ data: mockCampaign, error: null })
            )
          })
        })
      });

      campaignService.validateAndRecoverProgress(validProgress).subscribe({
        next: (result) => {
          expect(result).toEqual(validProgress);
          done();
        },
        error: (error) => {
          fail(`Validation failed: ${error.message}`);
          done();
        }
      });
    });

    it('should recover from corrupted progress data', (done) => {
      const corruptedProgress: CampaignProgress = {
        id: 'progress-1',
        userId: 'user-1',
        campaignId: 'campaign-1',
        currentAct: 'invalid-act',
        currentMilestone: 'invalid-milestone',
        completedMilestones: ['invalid-milestone-1', 'milestone-1'],
        startedAt: new Date('2023-01-01'),
        lastPlayedAt: new Date('2023-01-02')
      };

      const recoveredProgress: CampaignProgress = {
        ...corruptedProgress,
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: ['milestone-1']
      };

      // Mock campaign data
      mockSupabaseClient.from.and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            single: jasmine.createSpy('single').and.returnValue(
              Promise.resolve({ data: mockCampaign, error: null })
            )
          })
        }),
        update: jasmine.createSpy('update').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            select: jasmine.createSpy('select').and.returnValue({
              single: jasmine.createSpy('single').and.returnValue(
                Promise.resolve({ data: recoveredProgress, error: null })
              )
            })
          })
        })
      });

      campaignService.validateAndRecoverProgress(corruptedProgress).subscribe({
        next: (result) => {
          expect(result.currentAct).toBe('act-1');
          expect(result.currentMilestone).toBe('milestone-1');
          expect(result.completedMilestones).toEqual(['milestone-1']);
          done();
        },
        error: (error) => {
          fail(`Recovery failed: ${error.message}`);
          done();
        }
      });
    });
  });
});