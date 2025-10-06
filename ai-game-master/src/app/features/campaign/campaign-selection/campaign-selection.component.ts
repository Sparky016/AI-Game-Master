import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, takeUntil, combineLatest } from 'rxjs';
import { CampaignService } from '../../../core/services/campaign.service';
import { AuthService } from '../../../core/services/auth.service';
import { Campaign, CampaignProgress } from '../../../models/campaign.model';

@Component({
  selector: 'app-campaign-selection',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './campaign-selection.component.html',
  styleUrls: ['./campaign-selection.component.scss']
})
export class CampaignSelectionComponent implements OnInit, OnDestroy {
  campaigns: Campaign[] = [];
  userProgress: CampaignProgress[] = [];
  isLoading = false;
  error: string | null = null;
  
  private destroy$ = new Subject<void>();

  constructor(
    private campaignService: CampaignService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCampaigns();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Load campaigns and user progress
   */
  private loadCampaigns(): void {
    this.isLoading = true;
    this.error = null;

    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      this.error = 'User not authenticated';
      this.isLoading = false;
      return;
    }

    // Load campaigns and user progress in parallel
    combineLatest([
      this.campaignService.getCampaigns(),
      this.campaignService.getCampaignProgress(currentUser.id)
    ]).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: ([campaigns, progress]) => {
        this.campaigns = campaigns;
        this.userProgress = progress;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading campaigns:', error);
        this.error = 'Failed to load campaigns. Please try again.';
        this.isLoading = false;
      }
    });
  }

  /**
   * Get progress for a specific campaign
   */
  getCampaignProgress(campaignId: string): CampaignProgress | null {
    return this.userProgress.find(p => p.campaignId === campaignId) || null;
  }

  /**
   * Check if a campaign has been started by the user
   */
  isCampaignStarted(campaignId: string): boolean {
    return this.getCampaignProgress(campaignId) !== null;
  }

  /**
   * Get the total number of milestones in a campaign
   */
  getTotalMilestones(campaign: Campaign): number {
    return campaign.acts.reduce((total, act) => total + act.milestones.length, 0);
  }

  /**
   * Get the completion percentage for a campaign
   */
  getCampaignCompletionPercentage(campaign: Campaign): number {
    const progress = this.getCampaignProgress(campaign.id);
    if (!progress) return 0;

    const totalMilestones = this.getTotalMilestones(campaign);
    if (totalMilestones === 0) return 0;

    const completedCount = progress.completedMilestones.length;
    return Math.round((completedCount / totalMilestones) * 100);
  }

  /**
   * Get the current act title for a campaign
   */
  getCurrentActTitle(campaign: Campaign, campaignId: string): string {
    const progress = this.getCampaignProgress(campaignId);
    if (!progress) return '';

    const currentAct = campaign.acts.find(act => act.id === progress.currentAct);
    return currentAct ? currentAct.title : '';
  }

  /**
   * Get the current milestone title for a campaign
   */
  getCurrentMilestoneTitle(campaign: Campaign, campaignId: string): string {
    const progress = this.getCampaignProgress(campaignId);
    if (!progress) return '';

    for (const act of campaign.acts) {
      const milestone = act.milestones.find(m => m.id === progress.currentMilestone);
      if (milestone) {
        return milestone.title;
      }
    }
    return '';
  }

  /**
   * Format the last played date
   */
  formatLastPlayed(date: Date): string {
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays < 7) {
        return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
      } else {
        return date.toLocaleDateString();
      }
    }
  }

  /**
   * Start a new campaign
   */
  startCampaign(campaign: Campaign): void {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      this.error = 'User not authenticated';
      return;
    }

    this.isLoading = true;
    this.error = null;

    this.campaignService.startCampaign(currentUser.id, campaign.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (progress) => {
          this.isLoading = false;
          // Navigate to character creation or game depending on requirements
          this.router.navigate(['/character/create'], { 
            queryParams: { campaignId: campaign.id, progressId: progress.id } 
          });
        },
        error: (error) => {
          console.error('Error starting campaign:', error);
          this.error = 'Failed to start campaign. Please try again.';
          this.isLoading = false;
        }
      });
  }

  /**
   * Continue an existing campaign
   */
  continueCampaign(campaign: Campaign): void {
    const progress = this.getCampaignProgress(campaign.id);
    if (!progress) {
      this.error = 'Campaign progress not found';
      return;
    }

    // Navigate to the game with the campaign and progress
    this.router.navigate(['/game'], { 
      queryParams: { campaignId: campaign.id, progressId: progress.id } 
    });
  }

  /**
   * Retry loading campaigns
   */
  retryLoad(): void {
    this.loadCampaigns();
  }
}