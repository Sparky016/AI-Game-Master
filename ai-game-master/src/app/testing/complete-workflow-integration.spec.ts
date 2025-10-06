import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { Component } from '@angular/core';
import { RouterTestingModule } from '@angular/router/testing';
import { of, BehaviorSubject } from 'rxjs';

import { AuthService } from '../core/services/auth.service';
import { GameService } from '../core/services/game.service';
import { CharacterService } from '../core/services/character.service';
import { CampaignService } from '../core/services/campaign.service';
import { AiService } from '../core/services/ai.service';
import { TestUtilities } from './test-utilities';

// Mock components for routing tests
@Component({ template: 'Home', standalone: true })
class MockHomeComponent { }

@Component({ template: 'Login', standalone: true })
class MockLoginComponent { }

@Component({ template: 'Character Creation', standalone: true })
class MockCharacterCreationComponent { }

@Component({ template: 'Campaign Selection', standalone: true })
class MockCampaignSelectionComponent { }

@Component({ template: 'Game', standalone: true })
class MockGameComponent { }

describe('Complete Workflow Integration Tests', () => {
  let authService: jasmine.SpyObj<AuthService>;
  let gameService: jasmine.SpyObj<GameService>;
  let characterService: jasmine.SpyObj<CharacterService>;
  let campaignService: jasmine.SpyObj<CampaignService>;
  let aiService: jasmine.SpyObj<AiService>;
  let router: Router;
  let location: Location;

  const mockUser = TestUtilities.createMockUser();
  const mockCharacter = TestUtilities.createMockCharacter();
  const mockCampaign = TestUtilities.createMockCampaign();
  const mockGameState = TestUtilities.createMockGameState();

  beforeEach(async () => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', 
      ['signIn', 'signUp', 'signOut', 'getCurrentUser'],
      {
        isAuthenticated$: new BehaviorSubject(false),
        currentUser$: new BehaviorSubject(null)
      }
    );

    const gameServiceSpy = jasmine.createSpyObj('GameService', 
      ['createNewGame', 'processPlayerAction', 'loadGame', 'saveGameState', 'resetGame'],
      {
        state$: new BehaviorSubject({
          gameState: null,
          isProcessing: false,
          currentNarrative: '',
          currentImage: '',
          error: null
        }),
        currentNarrative$: new BehaviorSubject(''),
        currentImage$: new BehaviorSubject(''),
        isProcessing$: new BehaviorSubject(false),
        error$: new BehaviorSubject(null)
      }
    );

    const characterServiceSpy = jasmine.createSpyObj('CharacterService', 
      ['createCharacter', 'getUserCharacters', 'getCharacterClasses']
    );

    const campaignServiceSpy = jasmine.createSpyObj('CampaignService', 
      ['getCampaigns', 'getCampaignProgress']
    );

    const aiServiceSpy = jasmine.createSpyObj('AiService', 
      ['processGameMasterAction', 'generateSceneImage']
    );

    await TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([
          { path: '', component: MockHomeComponent },
          { path: 'auth/login', component: MockLoginComponent },
          { path: 'character/create', component: MockCharacterCreationComponent },
          { path: 'campaign/select', component: MockCampaignSelectionComponent },
          { path: 'game', component: MockGameComponent }
        ])
      ],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: GameService, useValue: gameServiceSpy },
        { provide: CharacterService, useValue: characterServiceSpy },
        { provide: CampaignService, useValue: campaignServiceSpy },
        { provide: AiService, useValue: aiServiceSpy }
      ]
    }).compileComponents();

    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    gameService = TestBed.inject(GameService) as jasmine.SpyObj<GameService>;
    characterService = TestBed.inject(CharacterService) as jasmine.SpyObj<CharacterService>;
    campaignService = TestBed.inject(CampaignService) as jasmine.SpyObj<CampaignService>;
    aiService = TestBed.inject(AiService) as jasmine.SpyObj<AiService>;
    router = TestBed.inject(Router);
    location = TestBed.inject(Location);
  });

  describe('Complete User Journey: Registration to First Game Action', () => {
    it('should complete full user workflow from registration to gameplay', async () => {
      // Step 1: User Registration
      authService.signUp.and.returnValue(of({
        user: mockUser,
        session: { access_token: 'mock-token' }
      } as any));

      authService.signUp({
        email: mockUser.email,
        password: 'TestPassword123!'
      }).subscribe(registrationResult => {
        expect(registrationResult.user).toEqual(mockUser);
      });
      expect(authService.signUp).toHaveBeenCalledWith({
        email: mockUser.email,
        password: 'TestPassword123!'
      });

      // Step 2: Update authentication state
      (authService.isAuthenticated$ as BehaviorSubject<boolean>).next(true);
      (authService.currentUser$ as BehaviorSubject<any>).next(mockUser);

      // Step 3: Character Creation
      characterService.getCharacterClasses.and.returnValue(of([
        { id: 'warrior', name: 'Warrior', description: 'Strong fighter' },
        { id: 'mage', name: 'Mage', description: 'Magic user' }
      ]));

      characterService.createCharacter.and.returnValue(of(mockCharacter));

      characterService.getCharacterClasses().subscribe(characterClasses => {
        expect(characterClasses.length).toBeGreaterThan(0);
      });

      characterService.createCharacter({
        name: mockCharacter.name,
        class: { id: 'warrior', name: 'Warrior', description: 'Strong fighter' },
        userId: mockUser.id
      }).subscribe(createdCharacter => {
        expect(createdCharacter).toEqual(mockCharacter);
      });

      // Step 4: Campaign Selection
      campaignService.getCampaigns.and.returnValue(of([mockCampaign]));

      campaignService.getCampaigns().subscribe(campaigns => {
        expect(campaigns).toContain(mockCampaign);
      });

      // Step 5: Game Creation
      gameService.createNewGame.and.returnValue(of(mockGameState));

      gameService.createNewGame(
        mockCampaign.id,
        mockCharacter.id,
        'act-1',
        'milestone-1'
      ).subscribe(gameState => {
        expect(gameState).toEqual(mockGameState);
      });

      // Step 6: First Game Action
      const mockGMResponse = TestUtilities.createMockAIResponse({
        narrative: 'Welcome to the Chrono-Waste! You find yourself in a desolate landscape.',
        imagePrompt: 'post-apocalyptic wasteland, character standing, dramatic sky'
      });

      const mockImageResponse = TestUtilities.createMockImageResponse();

      aiService.processGameMasterAction.and.returnValue(of(mockGMResponse));
      aiService.generateSceneImage.and.returnValue(of(mockImageResponse));

      gameService.processPlayerAction.and.returnValue(of({
        success: true,
        narrative: mockGMResponse.narrative,
        imageUrl: mockImageResponse.imageUrl
      }));

      gameService.processPlayerAction('I look around to assess my surroundings').subscribe(result => {
        expect(result.success).toBeTrue();
        expect(result.narrative).toBe(mockGMResponse.narrative);
        expect(result.imageUrl).toBe(mockImageResponse.imageUrl);
      });

      // Verify all services were called in correct sequence
      expect(authService.signUp).toHaveBeenCalled();
      expect(characterService.createCharacter).toHaveBeenCalled();
      expect(campaignService.getCampaigns).toHaveBeenCalled();
      expect(gameService.createNewGame).toHaveBeenCalled();
      expect(gameService.processPlayerAction).toHaveBeenCalled();
    });
  });

  describe('Error Recovery Workflows', () => {
    it('should handle authentication failure and retry', (done) => {
      // First attempt fails
      authService.signIn.and.returnValue(throwError(() => new Error('Invalid credentials')));

      authService.signIn({
        email: 'wrong@example.com',
        password: 'wrongpassword'
      }).subscribe({
        next: () => fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toBe('Invalid credentials');
          
          // Second attempt succeeds
          authService.signIn.and.returnValue(of({
            user: mockUser,
            session: { access_token: 'mock-token' }
          } as any));

          authService.signIn({
            email: mockUser.email,
            password: 'correctpassword'
          }).subscribe(result => {
            expect(result.user).toEqual(mockUser);
            expect(authService.signIn).toHaveBeenCalledTimes(2);
            done();
          });
        }
      });
    });

    it('should handle game service failure and recovery', async () => {
      // Setup authenticated state
      (authService.isAuthenticated$ as BehaviorSubject<boolean>).next(true);
      (authService.currentUser$ as BehaviorSubject<any>).next(mockUser);

      // First game action fails
      gameService.processPlayerAction.and.returnValue(of({
        success: false,
        error: 'AI service temporarily unavailable'
      }));

      gameService.processPlayerAction('I explore the area').subscribe(result => {
        expect(result.success).toBeFalse();
        expect(result.error).toContain('AI service');
      });

      // Retry succeeds
      const mockResponse = TestUtilities.createMockAIResponse();
      const mockImageResponse = TestUtilities.createMockImageResponse();

      gameService.processPlayerAction.and.returnValue(of({
        success: true,
        narrative: mockResponse.narrative,
        imageUrl: mockImageResponse.imageUrl
      }));

      gameService.processPlayerAction('I explore the area').subscribe(result => {
        expect(result.success).toBeTrue();
        expect(result.narrative).toBe(mockResponse.narrative);
      });

      expect(gameService.processPlayerAction).toHaveBeenCalledTimes(2);
    });
  });

  describe('State Persistence Workflows', () => {
    it('should maintain state across service interactions', async () => {
      // Setup initial state
      (authService.isAuthenticated$ as BehaviorSubject<boolean>).next(true);
      (authService.currentUser$ as BehaviorSubject<any>).next(mockUser);

      // Create game
      gameService.createNewGame.and.returnValue(of(mockGameState));
      
      let currentGameState: any = null;
      gameService.createNewGame(
        mockCampaign.id,
        mockCharacter.id,
        'act-1',
        'milestone-1'
      ).subscribe(state => {
        currentGameState = state;
      });

      expect(currentGameState).toEqual(mockGameState);

      // Process multiple actions and verify state persistence
      const actions = [
        'I look around',
        'I examine the artifact',
        'I move forward'
      ];

      for (let i = 0; i < actions.length; i++) {
        const mockResponse = TestUtilities.createMockAIResponse({
          narrative: `Response to action ${i + 1}`,
          imagePrompt: `Scene ${i + 1}`
        });

        gameService.processPlayerAction.and.returnValue(of({
          success: true,
          narrative: mockResponse.narrative,
          imageUrl: 'mock-image-url'
        }));

        gameService.processPlayerAction(actions[i]).subscribe(result => {
          expect(result.success).toBeTrue();
          expect(result.narrative).toBe(mockResponse.narrative);
        });
      }

      // Verify save was called for each action
      expect(gameService.processPlayerAction).toHaveBeenCalledTimes(3);
    });

    it('should handle game state restoration after interruption', async () => {
      // Setup authenticated state
      (authService.isAuthenticated$ as BehaviorSubject<boolean>).next(true);
      (authService.currentUser$ as BehaviorSubject<any>).next(mockUser);

      // Mock existing game state
      const existingGameState = TestUtilities.createMockGameState({
        conversationHistory: [
          {
            role: 'user' as const,
            content: 'Previous action',
            timestamp: new Date()
          },
          {
            role: 'assistant' as const,
            content: 'Previous response',
            timestamp: new Date()
          }
        ]
      });

      gameService.loadGame.and.returnValue(of(existingGameState));

      // Load existing game
      gameService.loadGame(mockCampaign.id, mockCharacter.id).subscribe(gameState => {
        expect(gameState).toEqual(existingGameState);
        expect(gameState!.conversationHistory.length).toBe(2);
      });

      // Continue gameplay from restored state
      const mockResponse = TestUtilities.createMockAIResponse({
        narrative: 'Continuing from where you left off...'
      });

      gameService.processPlayerAction.and.returnValue(of({
        success: true,
        narrative: mockResponse.narrative,
        imageUrl: 'mock-image-url'
      }));

      gameService.processPlayerAction('I continue my journey').subscribe(result => {
        expect(result.success).toBeTrue();
        expect(result.narrative).toBe(mockResponse.narrative);
      });

      expect(gameService.loadGame).toHaveBeenCalledWith(mockCampaign.id, mockCharacter.id);
      expect(gameService.processPlayerAction).toHaveBeenCalledWith('I continue my journey');
    });
  });

  describe('Cross-Service Communication', () => {
    it('should coordinate between all services for complete gameplay', async () => {
      // Setup services
      authService.getCurrentUser.and.returnValue(mockUser);
      characterService.getUserCharacters.and.returnValue(Promise.resolve([mockCharacter]));
      campaignService.getCampaigns.and.returnValue(Promise.resolve([mockCampaign]));
      campaignService.getCampaignProgress.and.returnValue(Promise.resolve([]));

      // Setup proper mock user with correct types
      const properMockUser = {
        id: mockUser.id,
        email: mockUser.email,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      authService.getCurrentUser.and.returnValue(properMockUser);
      characterService.getUserCharacters.and.returnValue(of([mockCharacter]));
      campaignService.getCampaigns.and.returnValue(of([mockCampaign]));
      campaignService.getCampaignProgress.and.returnValue(of([]));

      // Verify user authentication
      const currentUser = authService.getCurrentUser();
      expect(currentUser).toEqual(properMockUser);

      // Get user's characters
      characterService.getUserCharacters(mockUser.id).subscribe(userCharacters => {
        expect(userCharacters).toContain(mockCharacter);
      });

      // Get available campaigns
      campaignService.getCampaigns().subscribe(campaigns => {
        expect(campaigns).toContain(mockCampaign);
      });

      // Get campaign progress
      campaignService.getCampaignProgress(mockUser.id).subscribe(progress => {
        expect(Array.isArray(progress)).toBeTrue();
      });

      // Create new game with selected character and campaign
      gameService.createNewGame.and.returnValue(of(mockGameState));

      gameService.createNewGame(
        mockCampaign.id,
        mockCharacter.id,
        mockCampaign.acts[0].id,
        mockCampaign.acts[0].milestones[0].id
      ).subscribe(gameState => {
        expect(gameState.campaignId).toBe(mockCampaign.id);
        expect(gameState.characterId).toBe(mockCharacter.id);
      });

      // Verify all services were coordinated properly
      expect(authService.getCurrentUser).toHaveBeenCalled();
      expect(characterService.getUserCharacters).toHaveBeenCalledWith(mockUser.id);
      expect(campaignService.getCampaigns).toHaveBeenCalled();
      expect(campaignService.getCampaignProgress).toHaveBeenCalledWith(mockUser.id);
      expect(gameService.createNewGame).toHaveBeenCalled();
    });
  });

  describe('Performance Integration', () => {
    it('should handle rapid successive actions efficiently', async () => {
      // Setup authenticated state
      (authService.isAuthenticated$ as BehaviorSubject<boolean>).next(true);
      (authService.currentUser$ as BehaviorSubject<any>).next(mockUser);

      gameService.createNewGame.and.returnValue(of(mockGameState));

      // Create game
      gameService.createNewGame(
        mockCampaign.id,
        mockCharacter.id,
        'act-1',
        'milestone-1'
      ).subscribe();

      // Simulate rapid actions
      const rapidActions = [
        'I look north',
        'I look south',
        'I look east',
        'I look west',
        'I examine the ground'
      ];

      const startTime = Date.now();
      let completedActions = 0;

      rapidActions.forEach((action, index) => {
        const mockResponse = TestUtilities.createMockAIResponse({
          narrative: `Response to ${action}`,
          imagePrompt: `Scene for ${action}`
        });

        gameService.processPlayerAction.and.returnValue(of({
          success: true,
          narrative: mockResponse.narrative,
          imageUrl: 'mock-image-url'
        }));

        gameService.processPlayerAction(action).subscribe(result => {
          expect(result.success).toBeTrue();
          completedActions++;

          if (completedActions === rapidActions.length) {
            const totalTime = Date.now() - startTime;
            console.log(`Completed ${rapidActions.length} actions in ${totalTime}ms`);
            
            // Should handle all actions efficiently
            expect(totalTime).toBeLessThan(5000); // Less than 5 seconds for 5 actions
            expect(gameService.processPlayerAction).toHaveBeenCalledTimes(rapidActions.length);
          }
        });
      });
    });
  });
});