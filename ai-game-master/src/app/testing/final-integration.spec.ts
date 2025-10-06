import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { of } from 'rxjs';

import { AppComponent } from '../app.component';
import { ConfigService } from '../core/services/config.service';
import { NotificationService } from '../core/services/notification.service';
import { SecurityHeadersService } from '../core/services/security-headers.service';
import { RateLimitingService } from '../core/services/rate-limiting.service';
import { ServiceWorkerService } from '../core/services/service-worker.service';

// Mock components for routing tests
@Component({ template: '' })
class MockHomeComponent { }

@Component({ template: '' })
class MockLoginComponent { }

@Component({ template: '' })
class MockGameComponent { }

describe('Final Integration Tests', () => {
  let configService: ConfigService;
  let notificationService: jasmine.SpyObj<NotificationService>;
  let securityHeadersService: jasmine.SpyObj<SecurityHeadersService>;
  let rateLimitingService: jasmine.SpyObj<RateLimitingService>;
  let serviceWorkerService: jasmine.SpyObj<ServiceWorkerService>;

  beforeEach(async () => {
    const notificationSpy = jasmine.createSpyObj('NotificationService', [
      'showSuccess', 'showError', 'showWarning', 'showInfo'
    ]);

    const securitySpy = jasmine.createSpyObj('SecurityHeadersService', [
      'initializeSecurityHeaders'
    ]);

    const rateLimitSpy = jasmine.createSpyObj('RateLimitingService', [
      'cleanup'
    ]);

    const serviceWorkerSpy = jasmine.createSpyObj('ServiceWorkerService', [
      'unregister'
    ], {
      status$: of({
        isSupported: true,
        isRegistered: false,
        isActive: false,
        updateAvailable: false,
        offlineReady: false
      })
    });

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        { provide: NotificationService, useValue: notificationSpy },
        { provide: SecurityHeadersService, useValue: securitySpy },
        { provide: RateLimitingService, useValue: rateLimitSpy },
        { provide: ServiceWorkerService, useValue: serviceWorkerSpy },
        ConfigService
      ]
    }).compileComponents();

    configService = TestBed.inject(ConfigService);
    notificationService = TestBed.inject(NotificationService) as jasmine.SpyObj<NotificationService>;
    securityHeadersService = TestBed.inject(SecurityHeadersService) as jasmine.SpyObj<SecurityHeadersService>;
    rateLimitingService = TestBed.inject(RateLimitingService) as jasmine.SpyObj<RateLimitingService>;
    serviceWorkerService = TestBed.inject(ServiceWorkerService) as jasmine.SpyObj<ServiceWorkerService>;
  });

  describe('Application Initialization', () => {
    it('should initialize all core services', () => {
      const fixture = TestBed.createComponent(AppComponent);
      fixture.detectChanges();

      expect(securityHeadersService.initializeSecurityHeaders).toHaveBeenCalled();
      expect(serviceWorkerService.status$).toBeDefined();
      expect(fixture.componentInstance.title).toBe('AI Game Master');
    });

    it('should validate configuration on startup', () => {
      expect(() => configService.getConfig()).not.toThrow();
      expect(configService.isProduction()).toBeDefined();
      expect(configService.getEnvironmentName()).toBeDefined();
    });

    it('should initialize security measures', () => {
      const fixture = TestBed.createComponent(AppComponent);
      fixture.detectChanges();

      expect(securityHeadersService.initializeSecurityHeaders).toHaveBeenCalled();
    });
  });

  describe('Service Integration', () => {
    it('should handle rate limiting cleanup', () => {
      const fixture = TestBed.createComponent(AppComponent);
      fixture.detectChanges();

      // Simulate interval cleanup
      jasmine.clock().install();
      jasmine.clock().tick(60001);
      
      expect(rateLimitingService.cleanup).toHaveBeenCalled();
      
      jasmine.clock().uninstall();
    });

    it('should have service worker available', () => {
      expect(serviceWorkerService.status$).toBeDefined();
      expect(serviceWorkerService).toBeTruthy();
    });
  });

  describe('Configuration Management', () => {
    it('should provide correct environment configuration', () => {
      const config = configService.getConfig();
      
      expect(config).toBeDefined();
      expect(config.appName).toBe('AI Game Master');
      expect(config.version).toBeDefined();
      expect(config.supabase).toBeDefined();
      expect(config.ai).toBeDefined();
    });

    it('should validate feature flags', () => {
      expect(configService.isFeatureEnabled('enableServiceWorker')).toBeDefined();
      expect(configService.isFeatureEnabled('enablePerformanceMonitor')).toBeDefined();
      expect(configService.isFeatureEnabled('enableErrorReporting')).toBeDefined();
    });

    it('should provide API URLs', () => {
      const urls = configService.getApiUrls();
      
      expect(urls.supabase).toBeDefined();
      expect(urls.ollama).toBeDefined();
      expect(urls.comfyui).toBeDefined();
    });

    it('should validate environment detection', () => {
      expect(configService.getEnvironmentName()).toMatch(/^(development|staging|production)$/);
      expect(typeof configService.isProduction()).toBe('boolean');
      expect(typeof configService.isStaging()).toBe('boolean');
      expect(typeof configService.isDevelopment()).toBe('boolean');
    });
  });

  describe('Security Integration', () => {
    it('should initialize security headers', () => {
      const fixture = TestBed.createComponent(AppComponent);
      fixture.detectChanges();

      expect(securityHeadersService.initializeSecurityHeaders).toHaveBeenCalled();
    });

    it('should validate security configuration', () => {
      const securityConfig = configService.getSection('security');
      
      expect(securityConfig.enableCSP).toBe(true);
      expect(securityConfig.enableRateLimit).toBe(true);
      expect(securityConfig.maxRequestsPerMinute).toBeGreaterThan(0);
    });
  });

  describe('Performance Integration', () => {
    it('should validate performance configuration', () => {
      const performanceConfig = configService.getSection('performance');
      
      expect(performanceConfig.enableMonitoring).toBe(true);
      expect(performanceConfig.metricsInterval).toBeGreaterThan(0);
      expect(performanceConfig.cacheSize).toBeGreaterThan(0);
    });

    it('should have proper feature flags for performance', () => {
      expect(configService.isFeatureEnabled('enablePerformanceMonitor')).toBeDefined();
    });
  });

  describe('Application Workflow', () => {
    it('should initialize application correctly', () => {
      const fixture = TestBed.createComponent(AppComponent);
      
      expect(() => fixture.detectChanges()).not.toThrow();
      expect(fixture.componentInstance).toBeTruthy();
    });

    it('should handle component lifecycle', () => {
      const fixture = TestBed.createComponent(AppComponent);
      const component = fixture.componentInstance;
      
      fixture.detectChanges();
      expect(component.title).toBe('AI Game Master');
      
      fixture.destroy();
      expect(component).toBeTruthy();
    });
  });

  describe('Build and Deployment Validation', () => {
    it('should have correct build configuration', () => {
      const config = configService.getConfig();
      
      // Validate environment-specific settings
      if (config.production) {
        expect(config.logging.level).toBe('error');
        expect(config.logging.enableConsole).toBe(false);
        expect(config.features.enableServiceWorker).toBe(true);
      } else {
        expect(config.logging.enableConsole).toBe(true);
        expect(config.features.enablePerformanceMonitor).toBe(true);
      }
    });

    it('should validate security configuration', () => {
      const securityConfig = configService.getSection('security');
      
      expect(securityConfig.enableCSP).toBe(true);
      expect(securityConfig.enableRateLimit).toBe(true);
      expect(securityConfig.maxRequestsPerMinute).toBeGreaterThan(0);
    });

    it('should validate performance configuration', () => {
      const performanceConfig = configService.getSection('performance');
      
      expect(performanceConfig.enableMonitoring).toBe(true);
      expect(performanceConfig.metricsInterval).toBeGreaterThan(0);
      expect(performanceConfig.cacheSize).toBeGreaterThan(0);
    });
  });
});