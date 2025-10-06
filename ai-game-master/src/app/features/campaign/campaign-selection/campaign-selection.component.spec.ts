import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CampaignSelectionComponent } from './campaign-selection.component';
import { CampaignService } from '../../../core/services/campaign.service';
import { AuthService } from '../../../core/services/auth.service';
import { Campaign, CampaignProgress } from '../../../models/campaign.model';
import { UserProfile } from '../../../models/user.model';

describe('CampaignSelectionComponent', () => {
  let component: CampaignSelectionComponent;
  let fixture: ComponentFixture<CampaignSelectionComponent>;
  let mockCampaignService: jasmine.SpyObj<CampaignService>;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockRouter: jasmine.SpyObj<Router>;

  const mockUser: UserProfile = {
    id: 'user-1',
    email: 'test@example.com',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const mockCampaign: Campaign = {
    id: 'campaign-1',
    title: 'The Chrono-Waste',
    description: 'A survival adventure in a time-shattered world',
    acts: [
      {
        id: 'act-1',
        title: 'The Awakening',
        milestones: [
          {
            id: 'milestone-1',
            title: 'First Steps',
            objective: 'Explore the wasteland',
            description: 'Begin your journey'
          },
          {
            id: 'milestone-2',
            title: 'Discovery',
            objective: 'Find shelter',
            description: 'Locate a safe place'
          }
        ]
      },
      {
        id: 'act-2',
        title: 'The Journey',
        milestones: [
          {
            id: 'milestone-3',
            title: 'Moving Forward',
            objective: 'Continue exploration',
            description: 'Keep exploring'
          }
        ]
      }
    ],
    createdAt: new Date()
  };

  const mockProgress: CampaignProgress = {
    id: 'progress-1',
    userId: 'user-1',
    campaignId: 'campaign-1',
    currentAct: 'act-1',
    currentMilestone: 'milestone-2',
    completedMilestones: ['milestone-1'],
    startedAt: new Date('2024-01-01'),
    lastPlayedAt: new Date('2024-01-02')
  };

  beforeEach(async () => {
    mockCampaignService = jasmine.createSpyObj('CampaignService', [
      'getCampaigns',
      'getCampaignProgress',
      'startCampaign'
    ]);
    mockAuthService = jasmine.createSpyObj('AuthService', ['getCurrentUser']);
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [CampaignSelectionComponent],
      providers: [
        { provide: CampaignService, useValue: mockCampaignService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CampaignSelectionComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('ngOnInit', () => {
    it('should load campaigns and progress on init', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockUser);
      mockCampaignService.getCampaigns.and.returnValue(of([mockCampaign]));
      mockCampaignService.getCampaignProgress.and.returnValue(of([mockProgress]));

      component.ngOnInit();

      expect(mockCampaignService.getCampaigns).toHaveBeenCalled();
      expect(mockCampaignService.getCampaignProgress).toHaveBeenCalledWith('user-1');
      expect(component.campaigns).toEqual([mockCampaign]);
      expect(component.userProgress).toEqual([mockProgress]);
      expect(component.isLoading).toBeFalse();
    });

    it('should handle unauthenticated user', () => {
      mockAuthService.getCurrentUser.and.returnValue(null);

      component.ngOnInit();

      expect(component.error).toBe('User not authenticated');
      expect(component.isLoading).toBeFalse();
    });

    it('should handle loading errors', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockUser);
      mockCampaignService.getCampaigns.and.returnValue(throwError(() => new Error('Network error')));
      mockCampaignService.getCampaignProgress.and.returnValue(of([]));

      component.ngOnInit();

      expect(component.error).toBe('Failed to load campaigns. Please try again.');
      expect(component.isLoading).toBeFalse();
    });
  });

  describe('campaign progress methods', () => {
    beforeEach(() => {
      component.userProgress = [mockProgress];
    });

    it('should get campaign progress by ID', () => {
      const progress = component.getCampaignProgress('campaign-1');
      expect(progress).toEqual(mockProgress);
    });

    it('should return null for non-existent campaign progress', () => {
      const progress = component.getCampaignProgress('nonexistent');
      expect(progress).toBeNull();
    });

    it('should check if campaign is started', () => {
      expect(component.isCampaignStarted('campaign-1')).toBeTrue();
      expect(component.isCampaignStarted('nonexistent')).toBeFalse();
    });

    it('should get total milestones count', () => {
      const totalMilestones = component.getTotalMilestones(mockCampaign);
      expect(totalMilestones).toBe(3); // 2 milestones in act-1 + 1 milestone in act-2
    });

    it('should calculate completion percentage', () => {
      component.campaigns = [mockCampaign];
      const percentage = component.getCampaignCompletionPercentage(mockCampaign);
      // 1 completed milestone out of 3 total = 33%
      expect(percentage).toBe(33);
    });

    it('should return 0% for unstarted campaigns', () => {
      component.userProgress = [];
      const percentage = component.getCampaignCompletionPercentage(mockCampaign);
      expect(percentage).toBe(0);
    });

    it('should get current act title', () => {
      const actTitle = component.getCurrentActTitle(mockCampaign, 'campaign-1');
      expect(actTitle).toBe('The Awakening');
    });

    it('should get current milestone title', () => {
      const milestoneTitle = component.getCurrentMilestoneTitle(mockCampaign, 'campaign-1');
      expect(milestoneTitle).toBe('Discovery');
    });
  });

  describe('date formatting', () => {
    it('should format recent dates as "Just now"', () => {
      const recentDate = new Date(Date.now() - 30 * 60 * 1000); // 30 minutes ago
      const formatted = component.formatLastPlayed(recentDate);
      expect(formatted).toBe('Just now');
    });

    it('should format hours ago', () => {
      const hoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000); // 3 hours ago
      const formatted = component.formatLastPlayed(hoursAgo);
      expect(formatted).toBe('3 hours ago');
    });

    it('should format days ago', () => {
      const daysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000); // 2 days ago
      const formatted = component.formatLastPlayed(daysAgo);
      expect(formatted).toBe('2 days ago');
    });

    it('should format older dates as date string', () => {
      const oldDate = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000); // 10 days ago
      const formatted = component.formatLastPlayed(oldDate);
      expect(formatted).toBe(oldDate.toLocaleDateString());
    });
  });

  describe('campaign actions', () => {
    beforeEach(() => {
      mockAuthService.getCurrentUser.and.returnValue(mockUser);
    });

    it('should start a new campaign', () => {
      const newProgress: CampaignProgress = {
        id: 'progress-2',
        userId: 'user-1',
        campaignId: 'campaign-1',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: [],
        startedAt: new Date(),
        lastPlayedAt: new Date()
      };

      mockCampaignService.startCampaign.and.returnValue(of(newProgress));

      component.startCampaign(mockCampaign);

      expect(mockCampaignService.startCampaign).toHaveBeenCalledWith('user-1', 'campaign-1');
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/character/create'], {
        queryParams: { campaignId: 'campaign-1', progressId: 'progress-2' }
      });
      expect(component.isLoading).toBeFalse();
    });

    it('should handle start campaign error', () => {
      mockCampaignService.startCampaign.and.returnValue(throwError(() => new Error('Start failed')));

      component.startCampaign(mockCampaign);

      expect(component.error).toBe('Failed to start campaign. Please try again.');
      expect(component.isLoading).toBeFalse();
    });

    it('should handle unauthenticated user when starting campaign', () => {
      mockAuthService.getCurrentUser.and.returnValue(null);

      component.startCampaign(mockCampaign);

      expect(component.error).toBe('User not authenticated');
      expect(mockCampaignService.startCampaign).not.toHaveBeenCalled();
    });

    it('should continue existing campaign', () => {
      component.userProgress = [mockProgress];

      component.continueCampaign(mockCampaign);

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/game'], {
        queryParams: { campaignId: 'campaign-1', progressId: 'progress-1' }
      });
    });

    it('should handle continue campaign with no progress', () => {
      component.userProgress = [];

      component.continueCampaign(mockCampaign);

      expect(component.error).toBe('Campaign progress not found');
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });
  });

  describe('retry functionality', () => {
    it('should retry loading campaigns', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockUser);
      mockCampaignService.getCampaigns.and.returnValue(of([mockCampaign]));
      mockCampaignService.getCampaignProgress.and.returnValue(of([mockProgress]));

      component.retryLoad();

      expect(mockCampaignService.getCampaigns).toHaveBeenCalled();
      expect(mockCampaignService.getCampaignProgress).toHaveBeenCalledWith('user-1');
    });
  });

  describe('template integration', () => {
    beforeEach(() => {
      mockAuthService.getCurrentUser.and.returnValue(mockUser);
      mockCampaignService.getCampaigns.and.returnValue(of([mockCampaign]));
      mockCampaignService.getCampaignProgress.and.returnValue(of([mockProgress]));
    });

    it('should display loading state', () => {
      component.isLoading = true;
      fixture.detectChanges();

      const loadingElement = fixture.nativeElement.querySelector('.loading-container');
      expect(loadingElement).toBeTruthy();
      expect(loadingElement.textContent).toContain('Loading campaigns...');
    });

    it('should display error state', () => {
      component.error = 'Test error message';
      component.isLoading = false;
      fixture.detectChanges();

      const errorElement = fixture.nativeElement.querySelector('.error-container');
      expect(errorElement).toBeTruthy();
      expect(errorElement.textContent).toContain('Test error message');
    });

    it('should display campaigns when loaded', () => {
      component.campaigns = [mockCampaign];
      component.userProgress = [mockProgress];
      component.isLoading = false;
      component.error = null;
      fixture.detectChanges();

      const campaignCard = fixture.nativeElement.querySelector('.campaign-card');
      expect(campaignCard).toBeTruthy();
      expect(campaignCard.textContent).toContain('The Chrono-Waste');
    });

    it('should display no campaigns message when empty', () => {
      component.campaigns = [];
      component.isLoading = false;
      component.error = null;
      fixture.detectChanges();

      const noCampaignsElement = fixture.nativeElement.querySelector('.no-campaigns');
      expect(noCampaignsElement).toBeTruthy();
      expect(noCampaignsElement.textContent).toContain('No Campaigns Available');
    });

    it('should show start button for new campaigns', () => {
      component.campaigns = [mockCampaign];
      component.userProgress = []; // No progress = new campaign
      component.isLoading = false;
      fixture.detectChanges();

      const startButton = fixture.nativeElement.querySelector('.action-button');
      expect(startButton).toBeTruthy();
      expect(startButton.textContent.trim()).toBe('Start Campaign');
    });

    it('should show continue button for started campaigns', () => {
      component.campaigns = [mockCampaign];
      component.userProgress = [mockProgress];
      component.isLoading = false;
      fixture.detectChanges();

      const continueButton = fixture.nativeElement.querySelector('.action-button');
      expect(continueButton).toBeTruthy();
      expect(continueButton.textContent.trim()).toBe('Continue Campaign');
    });
  });
});