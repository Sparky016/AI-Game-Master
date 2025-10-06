import { Injectable } from '@angular/core';
import { Observable, from, BehaviorSubject, throwError, combineLatest, of } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';
import { Campaign, CampaignProgress, Act, Milestone } from '../../models/campaign.model';
import { Database } from '../../../types/database.types';

@Injectable({
  providedIn: 'root'
})
export class CampaignService {
  private campaignsSubject = new BehaviorSubject<Campaign[]>([]);
  public campaigns$ = this.campaignsSubject.asObservable();

  private userProgressSubject = new BehaviorSubject<CampaignProgress[]>([]);
  public userProgress$ = this.userProgressSubject.asObservable();

  constructor(private supabaseService: SupabaseService) {}

  /**
   * Get all available campaigns
   */
  getCampaigns(): Observable<Campaign[]> {
    return from(
      this.supabaseService.client
        .from('campaigns')
        .select('*')
        .order('created_at', { ascending: true })
    ).pipe(
      map(({ data, error }) => {
        if (error) {
          throw new Error(`Failed to fetch campaigns: ${error.message}`);
        }
        
        const campaigns = data?.map(this.transformDatabaseCampaign) || [];
        this.campaignsSubject.next(campaigns);
        return campaigns;
      }),
      catchError(error => {
        console.error('Error fetching campaigns:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get a specific campaign by ID
   */
  getCampaignById(campaignId: string): Observable<Campaign> {
    return from(
      this.supabaseService.client
        .from('campaigns')
        .select('*')
        .eq('id', campaignId)
        .single()
    ).pipe(
      map(({ data, error }) => {
        if (error) {
          throw new Error(`Failed to fetch campaign: ${error.message}`);
        }
        
        if (!data) {
          throw new Error('Campaign not found');
        }
        
        return this.transformDatabaseCampaign(data);
      }),
      catchError(error => {
        console.error('Error fetching campaign:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get campaign progress for a specific user
   */
  getCampaignProgress(userId: string): Observable<CampaignProgress[]> {
    return from(
      this.supabaseService.client
        .from('campaign_progress')
        .select('*')
        .eq('user_id', userId)
        .order('last_played_at', { ascending: false })
    ).pipe(
      map(({ data, error }) => {
        if (error) {
          throw new Error(`Failed to fetch campaign progress: ${error.message}`);
        }
        
        const progress = data?.map(this.transformDatabaseProgress) || [];
        this.userProgressSubject.next(progress);
        return progress;
      }),
      catchError(error => {
        console.error('Error fetching campaign progress:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get progress for a specific campaign and user
   */
  getCampaignProgressById(userId: string, campaignId: string): Observable<CampaignProgress | null> {
    return from(
      this.supabaseService.client
        .from('campaign_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('campaign_id', campaignId)
        .maybeSingle()
    ).pipe(
      map(({ data, error }) => {
        if (error) {
          throw new Error(`Failed to fetch campaign progress: ${error.message}`);
        }
        
        return data ? this.transformDatabaseProgress(data) : null;
      }),
      catchError(error => {
        console.error('Error fetching campaign progress:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Create new campaign progress for a user
   */
  createCampaignProgress(progress: Omit<CampaignProgress, 'id'>): Observable<CampaignProgress> {
    const progressData = {
      user_id: progress.userId,
      campaign_id: progress.campaignId,
      current_act: progress.currentAct,
      current_milestone: progress.currentMilestone,
      completed_milestones: progress.completedMilestones,
      started_at: progress.startedAt.toISOString(),
      last_played_at: progress.lastPlayedAt.toISOString()
    };

    return from(
      this.supabaseService.client
        .from('campaign_progress')
        .insert(progressData)
        .select()
        .single()
    ).pipe(
      map(({ data, error }) => {
        if (error) {
          throw new Error(`Failed to create campaign progress: ${error.message}`);
        }
        
        if (!data) {
          throw new Error('Failed to create campaign progress');
        }
        
        const newProgress = this.transformDatabaseProgress(data);
        this.updateUserProgressCache(newProgress);
        return newProgress;
      }),
      catchError(error => {
        console.error('Error creating campaign progress:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Update existing campaign progress
   */
  updateCampaignProgress(progress: CampaignProgress): Observable<CampaignProgress> {
    const progressData = {
      current_act: progress.currentAct,
      current_milestone: progress.currentMilestone,
      completed_milestones: progress.completedMilestones,
      last_played_at: progress.lastPlayedAt.toISOString()
    };

    return from(
      this.supabaseService.client
        .from('campaign_progress')
        .update(progressData)
        .eq('id', progress.id)
        .select()
        .single()
    ).pipe(
      map(({ data, error }) => {
        if (error) {
          throw new Error(`Failed to update campaign progress: ${error.message}`);
        }
        
        if (!data) {
          throw new Error('Failed to update campaign progress');
        }
        
        const updatedProgress = this.transformDatabaseProgress(data);
        this.updateUserProgressCache(updatedProgress);
        return updatedProgress;
      }),
      catchError(error => {
        console.error('Error updating campaign progress:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Start a new campaign for a user
   */
  startCampaign(userId: string, campaignId: string): Observable<CampaignProgress> {
    return this.getCampaignById(campaignId).pipe(
      map(campaign => {
        if (!campaign.acts.length || !campaign.acts[0].milestones.length) {
          throw new Error('Campaign has no acts or milestones');
        }
        
        const firstAct = campaign.acts[0];
        const firstMilestone = firstAct.milestones[0];
        const now = new Date();
        
        const progress: Omit<CampaignProgress, 'id'> = {
          userId,
          campaignId,
          currentAct: firstAct.id,
          currentMilestone: firstMilestone.id,
          completedMilestones: [],
          startedAt: now,
          lastPlayedAt: now
        };
        
        return progress;
      }),
      switchMap(progress => this.createCampaignProgress(progress))
    );
  }

  /**
   * Complete a milestone and update progress
   */
  completeMilestone(progressId: string, milestoneId: string): Observable<CampaignProgress> {
    return from(
      this.supabaseService.client
        .from('campaign_progress')
        .select('*')
        .eq('id', progressId)
        .single()
    ).pipe(
      switchMap(({ data, error }) => {
        if (error || !data) {
          throw new Error('Failed to fetch current progress');
        }
        
        const currentProgress = this.transformDatabaseProgress(data);
        const updatedMilestones = [...currentProgress.completedMilestones];
        
        if (!updatedMilestones.includes(milestoneId)) {
          updatedMilestones.push(milestoneId);
        }
        
        const updatedProgress: CampaignProgress = {
          ...currentProgress,
          completedMilestones: updatedMilestones,
          lastPlayedAt: new Date()
        };
        
        return this.updateCampaignProgress(updatedProgress);
      })
    );
  }

  /**
   * Detect milestone completion based on game state and campaign structure
   */
  detectMilestoneCompletion(
    campaignId: string, 
    currentAct: string, 
    currentMilestone: string, 
    conversationHistory: any[]
  ): Observable<{ shouldComplete: boolean; nextMilestone?: string; nextAct?: string }> {
    return this.getCampaignById(campaignId).pipe(
      map(campaign => {
        const currentActData = campaign.acts.find(act => act.id === currentAct);
        if (!currentActData) {
          return { shouldComplete: false };
        }

        const currentMilestoneData = currentActData.milestones.find(m => m.id === currentMilestone);
        if (!currentMilestoneData) {
          return { shouldComplete: false };
        }

        // Check if milestone completion criteria are met based on conversation history
        const shouldComplete = this.checkMilestoneCompletionCriteria(
          currentMilestoneData, 
          conversationHistory
        );

        if (!shouldComplete) {
          return { shouldComplete: false };
        }

        // Find next milestone or act
        const currentMilestoneIndex = currentActData.milestones.findIndex(m => m.id === currentMilestone);
        const nextMilestoneInAct = currentActData.milestones[currentMilestoneIndex + 1];

        if (nextMilestoneInAct) {
          return {
            shouldComplete: true,
            nextMilestone: nextMilestoneInAct.id,
            nextAct: currentAct
          };
        }

        // Look for next act
        const currentActIndex = campaign.acts.findIndex(act => act.id === currentAct);
        const nextAct = campaign.acts[currentActIndex + 1];

        if (nextAct && nextAct.milestones.length > 0) {
          return {
            shouldComplete: true,
            nextMilestone: nextAct.milestones[0].id,
            nextAct: nextAct.id
          };
        }

        // Campaign completed
        return { shouldComplete: true };
      })
    );
  }

  /**
   * Advance progress to next milestone or act
   */
  advanceProgress(
    userId: string, 
    campaignId: string, 
    completedMilestoneId: string,
    nextAct?: string,
    nextMilestone?: string
  ): Observable<CampaignProgress> {
    return this.getCampaignProgressById(userId, campaignId).pipe(
      switchMap(currentProgress => {
        if (!currentProgress) {
          throw new Error('No progress found for this campaign');
        }

        // Add completed milestone to the list
        const updatedCompletedMilestones = [...currentProgress.completedMilestones];
        if (!updatedCompletedMilestones.includes(completedMilestoneId)) {
          updatedCompletedMilestones.push(completedMilestoneId);
        }

        const updatedProgress: CampaignProgress = {
          ...currentProgress,
          currentAct: nextAct || currentProgress.currentAct,
          currentMilestone: nextMilestone || currentProgress.currentMilestone,
          completedMilestones: updatedCompletedMilestones,
          lastPlayedAt: new Date()
        };

        return this.updateCampaignProgress(updatedProgress);
      })
    );
  }

  /**
   * Validate and recover corrupted progress data
   */
  validateAndRecoverProgress(progress: CampaignProgress): Observable<CampaignProgress> {
    return this.getCampaignById(progress.campaignId).pipe(
      switchMap(campaign => {
        const validationResult = this.validateProgressAgainstCampaign(progress, campaign);
        
        if (validationResult.isValid) {
          return of(progress);
        }

        // Attempt to recover corrupted progress
        const recoveredProgress = this.recoverCorruptedProgress(progress, campaign, validationResult.errors);
        
        if (recoveredProgress) {
          // Save the recovered progress
          return this.updateCampaignProgress(recoveredProgress).pipe(
            tap(() => {
              console.warn('Progress data was corrupted and has been recovered:', validationResult.errors);
            })
          );
        }

        throw new Error(`Cannot recover corrupted progress: ${validationResult.errors.join(', ')}`);
      })
    );
  }

  /**
   * Synchronize progress with game state
   */
  synchronizeProgressWithGameState(
    userId: string,
    campaignId: string,
    gameStateAct: string,
    gameStateMilestone: string
  ): Observable<CampaignProgress> {
    return this.getCampaignProgressById(userId, campaignId).pipe(
      switchMap(progress => {
        if (!progress) {
          // Create new progress if none exists
          return this.startCampaign(userId, campaignId);
        }

        // Check if game state is ahead of progress
        if (progress.currentAct !== gameStateAct || progress.currentMilestone !== gameStateMilestone) {
          const updatedProgress: CampaignProgress = {
            ...progress,
            currentAct: gameStateAct,
            currentMilestone: gameStateMilestone,
            lastPlayedAt: new Date()
          };

          return this.updateCampaignProgress(updatedProgress);
        }

        // Update last played time
        const updatedProgress: CampaignProgress = {
          ...progress,
          lastPlayedAt: new Date()
        };

        return this.updateCampaignProgress(updatedProgress);
      })
    );
  }

  /**
   * Get progress restoration data for loading saved games
   */
  getProgressRestorationData(userId: string, campaignId: string): Observable<{
    progress: CampaignProgress;
    campaign: Campaign;
    currentActData: Act;
    currentMilestoneData: Milestone;
  }> {
    return combineLatest([
      this.getCampaignProgressById(userId, campaignId),
      this.getCampaignById(campaignId)
    ]).pipe(
      map(([progress, campaign]) => {
        if (!progress) {
          throw new Error('No progress found for this campaign');
        }

        const currentActData = campaign.acts.find(act => act.id === progress.currentAct);
        if (!currentActData) {
          throw new Error('Current act not found in campaign');
        }

        const currentMilestoneData = currentActData.milestones.find(m => m.id === progress.currentMilestone);
        if (!currentMilestoneData) {
          throw new Error('Current milestone not found in act');
        }

        return {
          progress,
          campaign,
          currentActData,
          currentMilestoneData
        };
      })
    );
  }

  /**
   * Transform database campaign row to Campaign model
   */
  private transformDatabaseCampaign(row: Database['public']['Tables']['campaigns']['Row']): Campaign {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      acts: row.acts || [],
      createdAt: new Date(row.created_at)
    };
  }

  /**
   * Transform database progress row to CampaignProgress model
   */
  private transformDatabaseProgress(row: Database['public']['Tables']['campaign_progress']['Row']): CampaignProgress {
    return {
      id: row.id,
      userId: row.user_id,
      campaignId: row.campaign_id,
      currentAct: row.current_act,
      currentMilestone: row.current_milestone,
      completedMilestones: row.completed_milestones || [],
      startedAt: new Date(row.started_at),
      lastPlayedAt: new Date(row.last_played_at)
    };
  }

  /**
   * Update the user progress cache with new/updated progress
   */
  private updateUserProgressCache(updatedProgress: CampaignProgress): void {
    const currentProgress = this.userProgressSubject.value;
    const index = currentProgress.findIndex(p => p.id === updatedProgress.id);
    
    if (index >= 0) {
      currentProgress[index] = updatedProgress;
    } else {
      currentProgress.push(updatedProgress);
    }
    
    // Sort by last played date (most recent first)
    currentProgress.sort((a, b) => b.lastPlayedAt.getTime() - a.lastPlayedAt.getTime());
    
    this.userProgressSubject.next([...currentProgress]);
  }

  /**
   * Check if milestone completion criteria are met based on conversation history
   */
  private checkMilestoneCompletionCriteria(milestone: Milestone, conversationHistory: any[]): boolean {
    // Simple heuristic: check if the objective keywords appear in recent AI responses
    const recentMessages = conversationHistory.slice(-5); // Last 5 messages
    const aiMessages = recentMessages.filter(msg => msg.role === 'assistant');
    
    if (aiMessages.length === 0) {
      return false;
    }

    // Extract key terms from milestone objective
    const objectiveKeywords = this.extractKeywords(milestone.objective);
    const completionKeywords = ['completed', 'finished', 'accomplished', 'achieved', 'success', 'done'];
    
    // Check if recent AI messages contain completion indicators and objective keywords
    return aiMessages.some(msg => {
      const content = msg.content.toLowerCase();
      const hasCompletionKeyword = completionKeywords.some(keyword => content.includes(keyword));
      const hasObjectiveKeyword = objectiveKeywords.some(keyword => content.includes(keyword.toLowerCase()));
      
      return hasCompletionKeyword && hasObjectiveKeyword;
    });
  }

  /**
   * Extract keywords from milestone objective
   */
  private extractKeywords(objective: string): string[] {
    // Remove common words and extract meaningful terms
    const commonWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
    const words = objective.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2 && !commonWords.includes(word));
    
    return words;
  }

  /**
   * Validate progress data against campaign structure
   */
  private validateProgressAgainstCampaign(progress: CampaignProgress, campaign: Campaign): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Check if current act exists
    const currentAct = campaign.acts.find(act => act.id === progress.currentAct);
    if (!currentAct) {
      errors.push(`Current act '${progress.currentAct}' not found in campaign`);
    } else {
      // Check if current milestone exists in the act
      const currentMilestone = currentAct.milestones.find(m => m.id === progress.currentMilestone);
      if (!currentMilestone) {
        errors.push(`Current milestone '${progress.currentMilestone}' not found in act '${progress.currentAct}'`);
      }
    }

    // Check if completed milestones exist in the campaign
    const allMilestones = campaign.acts.flatMap(act => act.milestones.map(m => m.id));
    const invalidCompletedMilestones = progress.completedMilestones.filter(
      milestoneId => !allMilestones.includes(milestoneId)
    );
    
    if (invalidCompletedMilestones.length > 0) {
      errors.push(`Invalid completed milestones: ${invalidCompletedMilestones.join(', ')}`);
    }

    // Check date consistency
    if (progress.startedAt > progress.lastPlayedAt) {
      errors.push('Started date is after last played date');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Attempt to recover corrupted progress data
   */
  private recoverCorruptedProgress(
    progress: CampaignProgress, 
    campaign: Campaign, 
    errors: string[]
  ): CampaignProgress | null {
    let recoveredProgress = { ...progress };
    let canRecover = true;

    // Try to fix current act/milestone issues
    if (errors.some(e => e.includes('Current act') || e.includes('Current milestone'))) {
      // Reset to first act and milestone
      if (campaign.acts.length > 0 && campaign.acts[0].milestones.length > 0) {
        recoveredProgress.currentAct = campaign.acts[0].id;
        recoveredProgress.currentMilestone = campaign.acts[0].milestones[0].id;
      } else {
        canRecover = false;
      }
    }

    // Fix completed milestones
    if (errors.some(e => e.includes('Invalid completed milestones'))) {
      const allMilestones = campaign.acts.flatMap(act => act.milestones.map(m => m.id));
      recoveredProgress.completedMilestones = progress.completedMilestones.filter(
        milestoneId => allMilestones.includes(milestoneId)
      );
    }

    // Fix date issues
    if (errors.some(e => e.includes('Started date is after last played date'))) {
      recoveredProgress.lastPlayedAt = new Date();
    }

    return canRecover ? recoveredProgress : null;
  }
}