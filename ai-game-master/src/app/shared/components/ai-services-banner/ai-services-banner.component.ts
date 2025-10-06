import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { SettingsService } from '../../../core/services/settings.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-ai-services-banner',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './ai-services-banner.component.html',
  styleUrl: './ai-services-banner.component.scss'
})
export class AIServicesBannerComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  showBanner = false;
  isAuthenticated = false;
  hasConfiguredAI = false;

  constructor(
    private settingsService: SettingsService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    // Check authentication status
    this.authService.isAuthenticated$
      .pipe(takeUntil(this.destroy$))
      .subscribe(isAuth => {
        this.isAuthenticated = isAuth;
        this.updateBannerVisibility();
      });

    // Check AI configuration status
    this.settingsService.settings$
      .pipe(takeUntil(this.destroy$))
      .subscribe(settings => {
        this.hasConfiguredAI = !!(
          settings.ai.comfyui.serverUrl || 
          settings.ai.ollama.serverUrl
        );
        this.updateBannerVisibility();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateBannerVisibility(): void {
    // Show banner if user is authenticated but hasn't configured AI services
    this.showBanner = this.isAuthenticated && !this.hasConfiguredAI;
  }

  dismissBanner(): void {
    this.showBanner = false;
    // Store dismissal in localStorage to remember user preference
    localStorage.setItem('ai-services-banner-dismissed', 'true');
  }

  private shouldShowBanner(): boolean {
    // Check if user has dismissed the banner
    const dismissed = localStorage.getItem('ai-services-banner-dismissed');
    return dismissed !== 'true';
  }
}