import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject, combineLatest } from 'rxjs';
import { takeUntil, map } from 'rxjs/operators';

import { AuthService } from './auth.service';
import { GameService } from './game.service';
import { CampaignService } from './campaign.service';
import { CharacterService } from './character.service';
import { PerformanceService } from './performance.service';
import { NotificationService } from './notification.service';
import { GlobalErrorHandlerService } from './global-error-handler.service';

export interface AppState {
  isInitialized: boolean;
  isAuthenticated: boolean;
  hasActiveGame: boolean;
  currentRoute: string;
  performanceMetrics: any;
  errors: string[];
}

@Injectable({
  providedIn: 'root'
})
export class AppIntegrationService implements OnDestroy {
  private destroy$ = new Subject<void>();
  private appStateSubject = new BehaviorSubject<AppState>({
    isInitialized: false,
    isAuthenticated: false,
    hasActiveGame: false,
    currentRoute: '',
    performanceMetrics: null,
    errors: []
  });

  public appState$ = this.appStateSubject.asObservable();

  constructor(
    private authService: AuthService,
    private gameService: GameService,
    private campaignService: CampaignService,
    private characterService: CharacterService,
    private performanceService: PerformanceService,
    private notificationService: NotificationService,
    private errorHandler: GlobalErrorHandlerService
  ) {
    this.initializeApp();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeApp(): void {
    try {
      // Combine all service states to create unified app state
      combineLatest([
        this.authService.isAuthenticated$,
        this.gameService.gameState$,
        this.performanceService.metrics$
      ]).pipe(
        takeUntil(this.destroy$),
        map(([isAuthenticated, gameState, performanceMetrics]) => ({
          isInitialized: true,
          isAuthenticated,
          hasActiveGame: !!gameState?.id,
          currentRoute: window.location.pathname,
          performanceMetrics,
          errors: []
        }))
      ).subscribe({
        next: (state) => {
          this.appStateSubject.next(state);
        },
        error: (error) => {
          console.error('App integration error:', error);
          this.notificationService.showError('Application integration error occurred');
        }
      });

      // Initialize performance monitoring
      // this.performanceService.startMonitoring();

      console.log('App integration service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize app integration:', error);
      this.notificationService.showError('Failed to initialize application');
    }
  }

  /**
   * Perform health check on all critical services
   */
  public async performHealthCheck(): Promise<boolean> {
    try {
      const checks = await Promise.allSettled([
        Promise.resolve(this.authService.getCurrentUser() !== null),
        this.campaignService.getCampaigns().toPromise().then(() => true).catch(() => false),
        this.characterService.getCharacterClasses().toPromise().then(() => true).catch(() => false)
      ]);

      const healthyServices = checks.filter(result => 
        result.status === 'fulfilled' && result.value === true
      ).length;

      const isHealthy = healthyServices >= 2; // At least 2 out of 3 services should be working

      if (!isHealthy) {
        this.notificationService.showWarning('Some services are experiencing issues');
      }

      return isHealthy;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  /**
   * Reset application state (useful for testing and error recovery)
   */
  public resetAppState(): void {
    try {
      this.gameService.resetGame();
      // this.performanceService.resetMetrics();
      this.errorHandler.clearAllErrors();
      
      this.appStateSubject.next({
        isInitialized: true,
        isAuthenticated: this.authService.getCurrentUser() !== null,
        hasActiveGame: false,
        currentRoute: window.location.pathname,
        performanceMetrics: null,
        errors: []
      });

      this.notificationService.showSuccess('Application state reset successfully');
    } catch (error) {
      console.error('Failed to reset app state:', error);
      this.notificationService.showError('Failed to reset application state');
    }
  }

  /**
   * Get current application status for debugging
   */
  public getAppStatus(): Observable<AppState> {
    return this.appState$;
  }
}