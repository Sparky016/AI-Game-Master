import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil, combineLatest, filter } from 'rxjs';

import { GameService, ProcessActionResult } from '../../../core/services/game.service';
import { CampaignService } from '../../../core/services/campaign.service';
import { CharacterService } from '../../../core/services/character.service';
import { NotificationService } from '../../../core/services/notification.service';
import { FallbackContentService } from '../../../core/services/fallback-content.service';
import { GameState, Message } from '../../../models/game.model';
import { Campaign } from '../../../models/campaign.model';
import { Character } from '../../../models/character.model';

@Component({
  selector: 'app-game',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './game.component.html',
  styleUrls: ['./game.component.scss']
})
export class GameComponent implements OnInit, OnDestroy {
  @ViewChild('actionInput', { static: false }) actionInput!: ElementRef<HTMLTextAreaElement>;
  @ViewChild('narrativeContainer', { static: false }) narrativeContainer!: ElementRef<HTMLDivElement>;

  // Component state
  currentAction = '';
  isActionValid = false;
  
  // Game data
  gameState: GameState | null = null;
  campaign: Campaign | null = null;
  character: Character | null = null;
  
  // UI state from GameService
  currentNarrative = '';
  currentImage = '';
  conversationHistory: Message[] = [];
  isProcessing = false;
  isImageGenerating = false;
  error: string | null = null;

  // Route parameters
  private campaignId = '';
  private characterId = '';

  private destroy$ = new Subject<void>();

  constructor(
    private gameService: GameService,
    private campaignService: CampaignService,
    private characterService: CharacterService,
    private notificationService: NotificationService,
    private fallbackContentService: FallbackContentService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.initializeComponent();
    this.subscribeToGameState();
    this.subscribeToRouteParams();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Initialize component and load required data
   */
  private initializeComponent(): void {
    // Subscribe to game service state
    this.gameService.currentNarrative$
      .pipe(takeUntil(this.destroy$))
      .subscribe(narrative => {
        this.currentNarrative = narrative;
        this.scrollToBottom();
      });

    this.gameService.currentImage$
      .pipe(takeUntil(this.destroy$))
      .subscribe(image => this.currentImage = image);

    this.gameService.conversationHistory$
      .pipe(takeUntil(this.destroy$))
      .subscribe(history => this.conversationHistory = history);

    this.gameService.isProcessing$
      .pipe(takeUntil(this.destroy$))
      .subscribe(processing => this.isProcessing = processing);

    this.gameService.isImageGenerating$
      .pipe(takeUntil(this.destroy$))
      .subscribe(generating => this.isImageGenerating = generating);

    this.gameService.error$
      .pipe(takeUntil(this.destroy$))
      .subscribe(error => this.error = error);
  }

  /**
   * Subscribe to game state changes
   */
  private subscribeToGameState(): void {
    this.gameService.gameState$
      .pipe(
        takeUntil(this.destroy$),
        filter(state => state !== null)
      )
      .subscribe(gameState => {
        this.gameState = gameState;
      });
  }

  /**
   * Subscribe to route parameters and load game
   */
  private subscribeToRouteParams(): void {
    combineLatest([
      this.route.queryParams,
      this.route.params
    ])
      .pipe(takeUntil(this.destroy$))
      .subscribe(([queryParams, params]) => {
        this.campaignId = queryParams['campaignId'] || params['campaignId'];
        this.characterId = queryParams['characterId'] || params['characterId'];

        if (this.campaignId && this.characterId) {
          this.loadGameData();
        } else {
          this.error = 'Missing campaign or character information';
          this.router.navigate(['/']);
        }
      });
  }

  /**
   * Load game data including campaign, character, and game state
   */
  private loadGameData(): void {
    // Load campaign data
    this.campaignService.getCampaignById(this.campaignId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (campaign) => {
          this.campaign = campaign;
        },
        error: (error) => {
          console.error('Failed to load campaign:', error);
          this.error = 'Failed to load campaign data';
          this.notificationService.showError(
            'Failed to load campaign data',
            () => this.loadGameData()
          );
        }
      });

    // Load character data
    this.characterService.getCharacterById(this.characterId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (character) => {
          this.character = character;
        },
        error: (error) => {
          console.error('Failed to load character:', error);
          this.error = 'Failed to load character data';
          this.notificationService.showError(
            'Failed to load character data',
            () => this.loadGameData()
          );
        }
      });

    // Load or create game state
    this.gameService.loadGame(this.campaignId, this.characterId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (gameState) => {
          if (!gameState && this.campaign) {
            // Create new game if none exists
            const firstAct = this.campaign.acts[0];
            const firstMilestone = firstAct?.milestones[0];
            
            if (firstAct && firstMilestone) {
              this.gameService.createNewGame(
                this.campaignId,
                this.characterId,
                firstAct.id,
                firstMilestone.id
              ).pipe(takeUntil(this.destroy$))
              .subscribe({
                error: (error) => {
                  console.error('Failed to create new game:', error);
                  this.error = 'Failed to create new game';
                  this.notificationService.showError(
                    'Failed to create new game',
                    () => this.loadGameData()
                  );
                }
              });
            }
          }
        },
        error: (error) => {
          console.error('Failed to load game:', error);
          this.error = 'Failed to load game state';
          this.notificationService.showError(
            'Failed to load game state',
            () => this.loadGameData()
          );
        }
      });
  }

  /**
   * Handle action input changes and validation
   */
  onActionChange(): void {
    this.isActionValid = this.validateAction(this.currentAction);
  }

  /**
   * Validate player action input
   */
  private validateAction(action: string): boolean {
    const trimmedAction = action.trim();
    return trimmedAction.length > 0 && trimmedAction.length <= 500;
  }

  /**
   * Submit player action
   */
  submitAction(): void {
    if (!this.isActionValid || this.isProcessing) {
      return;
    }

    const action = this.currentAction.trim();
    
    this.gameService.processPlayerAction(action)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result: ProcessActionResult) => {
          if (result.success) {
            this.currentAction = '';
            this.isActionValid = false;
            this.clearError();
            
            // Focus back to input after processing
            setTimeout(() => {
              if (this.actionInput) {
                this.actionInput.nativeElement.focus();
              }
            }, 100);
          } else {
            this.error = result.error || 'Failed to process action';
          }
        },
        error: (error) => {
          console.error('Action processing error:', error);
          this.error = error.message || 'Failed to process action';
        }
      });
  }

  /**
   * Handle Enter key press in action input
   */
  onActionKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.submitAction();
    }
  }

  /**
   * Retry last action or reload game
   */
  retryAction(): void {
    if (this.error) {
      this.clearError();
      
      // If there's a current action, retry it
      if (this.currentAction.trim()) {
        this.submitAction();
      } else {
        // Otherwise, try to reload the game data
        this.loadGameData();
      }
    }
  }

  /**
   * Clear current error
   */
  clearError(): void {
    this.gameService.clearError();
    this.error = null;
  }

  /**
   * Navigate back to campaign selection
   */
  goBack(): void {
    this.router.navigate(['/campaign']);
  }

  /**
   * Get display text for current milestone
   */
  getCurrentMilestoneText(): string {
    if (!this.campaign || !this.gameState) {
      return '';
    }

    const currentAct = this.campaign.acts.find(act => act.id === this.gameState!.currentAct);
    const currentMilestone = currentAct?.milestones.find(
      milestone => milestone.id === this.gameState!.currentMilestone
    );

    return currentMilestone?.objective || '';
  }

  /**
   * Get character display name
   */
  getCharacterName(): string {
    return this.character?.name || 'Unknown Character';
  }

  /**
   * Get campaign display name
   */
  getCampaignName(): string {
    return this.campaign?.title || 'Unknown Campaign';
  }

  /**
   * Check if there's any conversation history
   */
  hasConversationHistory(): boolean {
    return this.conversationHistory.length > 0;
  }

  /**
   * Format message timestamp for display
   */
  formatMessageTime(timestamp: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(timestamp);
  }

  /**
   * Scroll narrative container to bottom
   */
  private scrollToBottom(): void {
    setTimeout(() => {
      if (this.narrativeContainer) {
        const element = this.narrativeContainer.nativeElement;
        element.scrollTop = element.scrollHeight;
      }
    }, 100);
  }

  /**
   * Check if image is loading or failed
   */
  isImageLoading(): boolean {
    return this.isImageGenerating;
  }

  /**
   * Check if image is available
   */
  hasImage(): boolean {
    return !!this.currentImage && !this.isImageGenerating;
  }

  /**
   * Handle image load error
   */
  onImageError(): void {
    console.warn('Failed to load generated image');
    
    // Show fallback image
    const fallbackImage = this.fallbackContentService.getFallbackImage(
      'image load error',
      this.characterId
    );
    
    this.currentImage = fallbackImage.url;
    this.notificationService.showWarning('Scene image failed to load, showing fallback');
  }

  /**
   * Get action input placeholder text
   */
  getActionPlaceholder(): string {
    if (this.isProcessing) {
      return 'Processing your action...';
    }
    return 'What do you do? (Press Enter to submit, Shift+Enter for new line)';
  }

  /**
   * Check if component is ready to display
   */
  isComponentReady(): boolean {
    return !!(this.campaign && this.character && this.gameState);
  }

  /**
   * Track function for message list to optimize rendering
   */
  trackMessage(index: number, message: Message): string {
    return `${message.role}-${message.timestamp.getTime()}`;
  }

  /**
   * Check if current image is a fallback image
   */
  isFallbackImage(): boolean {
    return this.fallbackContentService.isFallbackImage(this.currentImage);
  }

  /**
   * Get appropriate image alt text
   */
  getImageAltText(): string {
    if (this.isFallbackImage()) {
      return 'Fallback scene image - imagine the scene described in the narrative';
    }
    return 'AI-generated scene image depicting the current game state';
  }

  /**
   * Handle connection issues
   */
  handleConnectionIssue(): void {
    this.notificationService.showWarning(
      'Connection issues detected. Some features may be limited.'
    );
  }

  /**
   * Show retry notification for failed operations
   */
  showRetryNotification(operation: string, retryAction: () => void): void {
    this.notificationService.showError(
      `${operation} failed`,
      retryAction
    );
  }
}