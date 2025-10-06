import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BehaviorSubject, of, throwError } from 'rxjs';

import { GameComponent } from './game.component';
import { GameService, ProcessActionResult } from '../../../core/services/game.service';
import { CampaignService } from '../../../core/services/campaign.service';
import { CharacterService } from '../../../core/services/character.service';
import { GameState, Message } from '../../../models/game.model';
import { Campaign, Act, Milestone } from '../../../models/campaign.model';
import { Character } from '../../../models/character.model';

describe('GameComponent', () => {
  let component: GameComponent;
  let fixture: ComponentFixture<GameComponent>;
  let mockGameService: jasmine.SpyObj<GameService>;
  let mockCampaignService: jasmine.SpyObj<CampaignService>;
  let mockCharacterService: jasmine.SpyObj<CharacterService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockActivatedRoute: any;

  // Test data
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
            title: 'First Milestone',
            objective: 'Complete the first task',
            description: 'This is the first milestone'
          }
        ]
      }
    ],
    createdAt: new Date()
  };

  const mockCharacter: Character = {
    id: 'character-1',
    userId: 'user-1',
    name: 'Test Hero',
    class: {
      id: 'warrior',
      name: 'Warrior',
      description: 'A brave warrior',
      defaultLoraModel: 'warrior-lora'
    },
    triggerToken: 'test_hero',
    loraModelPath: '/models/warrior.safetensors',
    createdAt: new Date()
  };

  const mockGameState: GameState = {
    id: 'game-1',
    userId: 'user-1',
    campaignId: 'campaign-1',
    characterId: 'character-1',
    currentAct: 'act-1',
    currentMilestone: 'milestone-1',
    conversationHistory: [],
    lastSaved: new Date()
  };

  const mockMessage: Message = {
    role: 'assistant',
    content: 'Welcome to your adventure!',
    timestamp: new Date()
  };

  beforeEach(async () => {
    // Create spy objects
    mockGameService = jasmine.createSpyObj('GameService', [
      'loadGame',
      'createNewGame',
      'processPlayerAction',
      'clearError',
      'getCurrentGameState'
    ], {
      gameState$: new BehaviorSubject<GameState | null>(null),
      currentNarrative$: new BehaviorSubject<string>(''),
      currentImage$: new BehaviorSubject<string>(''),
      conversationHistory$: new BehaviorSubject<Message[]>([]),
      isProcessing$: new BehaviorSubject<boolean>(false),
      isImageGenerating$: new BehaviorSubject<boolean>(false),
      error$: new BehaviorSubject<string | null>(null)
    });

    mockCampaignService = jasmine.createSpyObj('CampaignService', [
      'getCampaignById'
    ]);

    mockCharacterService = jasmine.createSpyObj('CharacterService', [
      'getCharacterById'
    ]);

    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    mockActivatedRoute = {
      queryParams: new BehaviorSubject({ campaignId: 'campaign-1', characterId: 'character-1' }),
      params: new BehaviorSubject({})
    };

    await TestBed.configureTestingModule({
      imports: [GameComponent, FormsModule],
      providers: [
        { provide: GameService, useValue: mockGameService },
        { provide: CampaignService, useValue: mockCampaignService },
        { provide: CharacterService, useValue: mockCharacterService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(GameComponent);
    component = fixture.componentInstance;

    // Setup default mock returns
    mockCampaignService.getCampaignById.and.returnValue(of(mockCampaign));
    mockCharacterService.getCharacterById.and.returnValue(of(mockCharacter));
    mockGameService.loadGame.and.returnValue(of(mockGameState));
  });

  describe('Component Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with default values', () => {
      expect(component.currentAction).toBe('');
      expect(component.isActionValid).toBe(false);
      expect(component.gameState).toBeNull();
      expect(component.campaign).toBeNull();
      expect(component.character).toBeNull();
    });

    it('should load game data on init with valid route params', fakeAsync(() => {
      fixture.detectChanges();
      tick();

      expect(mockCampaignService.getCampaignById).toHaveBeenCalledWith('campaign-1');
      expect(mockCharacterService.getCharacterById).toHaveBeenCalledWith('character-1');
      expect(mockGameService.loadGame).toHaveBeenCalledWith('campaign-1', 'character-1');
    }));

    it('should navigate away if missing route params', fakeAsync(() => {
      mockActivatedRoute.queryParams.next({});
      fixture.detectChanges();
      tick();

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
    }));

    it('should subscribe to game service observables', fakeAsync(() => {
      const narrativeSubject = mockGameService.currentNarrative$ as BehaviorSubject<string>;
      const imageSubject = mockGameService.currentImage$ as BehaviorSubject<string>;
      
      fixture.detectChanges();
      
      narrativeSubject.next('Test narrative');
      imageSubject.next('test-image.jpg');
      tick();

      expect(component.currentNarrative).toBe('Test narrative');
      expect(component.currentImage).toBe('test-image.jpg');
    }));
  });

  describe('Action Validation', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should validate empty action as invalid', () => {
      component.currentAction = '';
      component.onActionChange();
      expect(component.isActionValid).toBe(false);
    });

    it('should validate whitespace-only action as invalid', () => {
      component.currentAction = '   ';
      component.onActionChange();
      expect(component.isActionValid).toBe(false);
    });

    it('should validate normal action as valid', () => {
      component.currentAction = 'I look around';
      component.onActionChange();
      expect(component.isActionValid).toBe(true);
    });

    it('should validate action over 500 characters as invalid', () => {
      component.currentAction = 'a'.repeat(501);
      component.onActionChange();
      expect(component.isActionValid).toBe(false);
    });

    it('should validate action at 500 characters as valid', () => {
      component.currentAction = 'a'.repeat(500);
      component.onActionChange();
      expect(component.isActionValid).toBe(true);
    });
  });

  describe('Action Submission', () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.currentAction = 'I explore the area';
      component.onActionChange();
    });

    it('should not submit invalid action', () => {
      component.isActionValid = false;
      component.submitAction();
      expect(mockGameService.processPlayerAction).not.toHaveBeenCalled();
    });

    it('should not submit when processing', () => {
      component.isProcessing = true;
      component.submitAction();
      expect(mockGameService.processPlayerAction).not.toHaveBeenCalled();
    });

    it('should submit valid action', fakeAsync(() => {
      const mockResult: ProcessActionResult = {
        success: true,
        narrative: 'You explore the area and find something interesting.',
        imageUrl: 'scene.jpg'
      };
      mockGameService.processPlayerAction.and.returnValue(of(mockResult));

      component.submitAction();
      tick();

      expect(mockGameService.processPlayerAction).toHaveBeenCalledWith('I explore the area');
      expect(component.currentAction).toBe('');
      expect(component.isActionValid).toBe(false);
    }));

    it('should handle action submission error', fakeAsync(() => {
      const mockResult: ProcessActionResult = {
        success: false,
        error: 'Failed to process action'
      };
      mockGameService.processPlayerAction.and.returnValue(of(mockResult));

      component.submitAction();
      tick();

      expect(component.error).toBe('Failed to process action');
    }));

    it('should handle action submission exception', fakeAsync(() => {
      mockGameService.processPlayerAction.and.returnValue(
        throwError(() => new Error('Network error'))
      );

      component.submitAction();
      tick();

      expect(component.error).toBe('Network error');
    }));
  });

  describe('Keyboard Interaction', () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.currentAction = 'Test action';
      component.onActionChange();
      spyOn(component, 'submitAction');
    });

    it('should submit on Enter key', () => {
      const event = new KeyboardEvent('keydown', { key: 'Enter' });
      spyOn(event, 'preventDefault');

      component.onActionKeyPress(event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(component.submitAction).toHaveBeenCalled();
    });

    it('should not submit on Shift+Enter', () => {
      const event = new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true });
      spyOn(event, 'preventDefault');

      component.onActionKeyPress(event);

      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(component.submitAction).not.toHaveBeenCalled();
    });

    it('should not submit on other keys', () => {
      const event = new KeyboardEvent('keydown', { key: 'a' });
      
      component.onActionKeyPress(event);

      expect(component.submitAction).not.toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should clear error', () => {
      component.error = 'Test error';
      component.clearError();
      
      expect(mockGameService.clearError).toHaveBeenCalled();
      expect(component.error).toBeNull();
    });

    it('should retry action with current action', () => {
      component.currentAction = 'Test action';
      component.onActionChange();
      component.error = 'Test error';
      spyOn(component, 'submitAction');

      component.retryAction();

      expect(component.submitAction).toHaveBeenCalled();
    });

    it('should reload game data when retrying without action', () => {
      component.currentAction = '';
      component.error = 'Test error';
      spyOn(component as any, 'loadGameData');

      component.retryAction();

      expect((component as any).loadGameData).toHaveBeenCalled();
    });
  });

  describe('Navigation', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should navigate back to campaign selection', () => {
      component.goBack();
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/campaign']);
    });
  });

  describe('Display Methods', () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.campaign = mockCampaign;
      component.character = mockCharacter;
      component.gameState = mockGameState;
    });

    it('should get current milestone text', () => {
      const result = component.getCurrentMilestoneText();
      expect(result).toBe('Complete the first task');
    });

    it('should get character name', () => {
      const result = component.getCharacterName();
      expect(result).toBe('Test Hero');
    });

    it('should get campaign name', () => {
      const result = component.getCampaignName();
      expect(result).toBe('Test Campaign');
    });

    it('should check conversation history', () => {
      component.conversationHistory = [mockMessage];
      expect(component.hasConversationHistory()).toBe(true);

      component.conversationHistory = [];
      expect(component.hasConversationHistory()).toBe(false);
    });

    it('should format message time', () => {
      const testDate = new Date('2023-01-01T15:30:00');
      const result = component.formatMessageTime(testDate);
      expect(result).toMatch(/3:30 PM|15:30/); // Handles different locale formats
    });

    it('should check if component is ready', () => {
      expect(component.isComponentReady()).toBe(true);

      component.campaign = null;
      expect(component.isComponentReady()).toBe(false);
    });
  });

  describe('Image Handling', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should check if image is loading', () => {
      component.isImageGenerating = true;
      expect(component.isImageLoading()).toBe(true);

      component.isImageGenerating = false;
      expect(component.isImageLoading()).toBe(false);
    });

    it('should check if image is available', () => {
      component.currentImage = 'test.jpg';
      component.isImageGenerating = false;
      expect(component.hasImage()).toBe(true);

      component.currentImage = '';
      expect(component.hasImage()).toBe(false);

      component.currentImage = 'test.jpg';
      component.isImageGenerating = true;
      expect(component.hasImage()).toBe(false);
    });

    it('should handle image error', () => {
      spyOn(console, 'warn');
      component.onImageError();
      expect(console.warn).toHaveBeenCalledWith('Failed to load generated image');
    });
  });

  describe('UI State', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should get action placeholder when not processing', () => {
      component.isProcessing = false;
      const result = component.getActionPlaceholder();
      expect(result).toBe('What do you do? (Press Enter to submit, Shift+Enter for new line)');
    });

    it('should get action placeholder when processing', () => {
      component.isProcessing = true;
      const result = component.getActionPlaceholder();
      expect(result).toBe('Processing your action...');
    });
  });

  describe('Game Creation', () => {
    it('should create new game when none exists', fakeAsync(() => {
      mockGameService.loadGame.and.returnValue(of(null));
      mockGameService.createNewGame.and.returnValue(of(mockGameState));
      
      fixture.detectChanges();
      tick();

      expect(mockGameService.createNewGame).toHaveBeenCalledWith(
        'campaign-1',
        'character-1',
        'act-1',
        'milestone-1'
      );
    }));

    it('should handle campaign loading error', fakeAsync(() => {
      mockCampaignService.getCampaignById.and.returnValue(
        throwError(() => new Error('Campaign not found'))
      );

      fixture.detectChanges();
      tick();

      expect(component.error).toBe('Failed to load campaign data');
    }));

    it('should handle character loading error', fakeAsync(() => {
      mockCharacterService.getCharacterById.and.returnValue(
        throwError(() => new Error('Character not found'))
      );

      fixture.detectChanges();
      tick();

      expect(component.error).toBe('Failed to load character data');
    }));
  });

  describe('Component Cleanup', () => {
    it('should unsubscribe on destroy', () => {
      const destroySpy = spyOn(component['destroy$'], 'next');
      const completeSpy = spyOn(component['destroy$'], 'complete');

      component.ngOnDestroy();

      expect(destroySpy).toHaveBeenCalled();
      expect(completeSpy).toHaveBeenCalled();
    });
  });
});