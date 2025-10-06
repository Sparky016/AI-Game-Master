import { Component, OnInit, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { NotificationComponent } from './shared/components/notification/notification.component';
import { NavigationComponent } from './shared/components/navigation/navigation.component';
import { PerformanceMonitorComponent } from './shared/components/performance-monitor/performance-monitor.component';
import { SecurityHeadersService } from './core/services/security-headers.service';
import { RateLimitingService } from './core/services/rate-limiting.service';
import { AppIntegrationService } from './core/services/app-integration.service';
import { ServiceWorkerService } from './core/services/service-worker.service';
import { EnvironmentConfigService } from './core/services/environment-config.service';
import { CSPDebugService } from './core/services/csp-debug.service';
import { AuthTestService } from './core/services/auth-test.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NotificationComponent, NavigationComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'AI Game Master';
  private destroy$ = new Subject<void>();

  constructor(
    private securityHeadersService: SecurityHeadersService,
    private rateLimitingService: RateLimitingService,
    private appIntegrationService: AppIntegrationService,
    private serviceWorkerService: ServiceWorkerService,
    private environmentConfigService: EnvironmentConfigService,
    private cspDebugService: CSPDebugService,
    private authTestService: AuthTestService
  ) {}

  ngOnInit(): void {
    this.initializeApplication();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private async initializeApplication(): Promise<void> {
    try {
      // Initialize security measures
      this.initializeSecurity();

      // Service worker initializes automatically in constructor

      // Check and log configuration status
      this.environmentConfigService.logConfigurationStatus();

      // Monitor app health
      this.monitorAppHealth();

      console.log('Application initialized successfully');
    } catch (error) {
      console.error('Failed to initialize application:', error);
    }
  }

  private initializeSecurity(): void {
    try {
      // Initialize security headers and CSP
      this.securityHeadersService.initializeSecurityHeaders();

      // Debug CSP configuration and test auth in development
      setTimeout(async () => {
        this.cspDebugService.logCSPConfiguration();
        this.cspDebugService.logCSPValidation();
        await this.authTestService.runAllTests();
      }, 100); // Small delay to ensure CSP is set

      // Set up periodic cleanup for rate limiting
      setInterval(() => {
        this.rateLimitingService.cleanup();
      }, 60000); // Cleanup every minute

      console.log('Security measures initialized successfully');
    } catch (error) {
      console.error('Failed to initialize security measures:', error);
    }
  }

  private monitorAppHealth(): void {
    // Monitor app state and perform periodic health checks
    this.appIntegrationService.getAppStatus()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (appState) => {
          if (appState.errors.length > 5) {
            console.warn('High error count detected, consider app reset');
          }
        },
        error: (error) => {
          console.error('App monitoring error:', error);
        }
      });

    // Perform health check every 5 minutes
    setInterval(async () => {
      const isHealthy = await this.appIntegrationService.performHealthCheck();
      if (!isHealthy) {
        console.warn('App health check failed');
      }
    }, 300000);
  }
}
