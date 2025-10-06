import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PerformanceMonitorComponent } from './performance-monitor.component';
import { PerformanceService } from '../../../core/services/performance.service';
import { ImageCacheService } from '../../../core/services/image-cache.service';
import { RequestThrottlingService } from '../../../core/services/request-throttling.service';
import { ServiceWorkerService } from '../../../core/services/service-worker.service';

describe('PerformanceMonitorComponent', () => {
  let component: PerformanceMonitorComponent;
  let fixture: ComponentFixture<PerformanceMonitorComponent>;
  let mockPerformanceService: jasmine.SpyObj<PerformanceService>;
  let mockImageCacheService: jasmine.SpyObj<ImageCacheService>;
  let mockRequestThrottlingService: jasmine.SpyObj<RequestThrottlingService>;
  let mockServiceWorkerService: jasmine.SpyObj<ServiceWorkerService>;

  beforeEach(async () => {
    const performanceSpy = jasmine.createSpyObj('PerformanceService', [
      'getPerformanceBenchmarks',
      'runPerformanceAudit',
      'exportPerformanceData',
      'clearPerformanceData'
    ], {
      metrics$: of({
        usedJSHeapSize: 1000000,
        totalJSHeapSize: 2000000,
        jsHeapSizeLimit: 4000000,
        memoryUsagePercentage: 25,
        navigationStart: 0,
        domContentLoaded: 1000,
        loadComplete: 2000,
        firstContentfulPaint: 800,
        largestContentfulPaint: 1200,
        connectionType: '4g',
        effectiveType: '4g',
        downlink: 10,
        rtt: 50,
        imageLoadTimes: [1000, 1200, 800],
        apiResponseTimes: [500, 600, 400],
        averageImageLoadTime: 1000,
        averageApiResponseTime: 500,
        cacheHitRate: 75,
        totalCacheSize: 5000000,
        inputLatency: 50,
        scrollPerformance: 60
      })
    });

    const imageCacheSpy = jasmine.createSpyObj('ImageCacheService', [
      'clearAllCache'
    ], {
      cacheStats$: of({
        totalImages: 25,
        totalSize: 5000000,
        hitRate: 75,
        oldestImage: new Date(Date.now() - 3600000),
        newestImage: new Date()
      })
    });

    const requestThrottlingSpy = jasmine.createSpyObj('RequestThrottlingService', [
      'resetMetrics'
    ], {
      metrics$: of({
        totalRequests: 100,
        successfulRequests: 85,
        failedRequests: 10,
        throttledRequests: 5,
        averageResponseTime: 500,
        currentConcurrent: 2,
        maxConcurrentReached: 5
      })
    });

    const serviceWorkerSpy = jasmine.createSpyObj('ServiceWorkerService', [], {
      status$: of({
        isSupported: true,
        isRegistered: true,
        isActive: true,
        updateAvailable: false,
        offlineReady: true
      })
    });

    await TestBed.configureTestingModule({
      declarations: [PerformanceMonitorComponent],
      providers: [
        { provide: PerformanceService, useValue: performanceSpy },
        { provide: ImageCacheService, useValue: imageCacheSpy },
        { provide: RequestThrottlingService, useValue: requestThrottlingSpy },
        { provide: ServiceWorkerService, useValue: serviceWorkerSpy }
      ]
    }).compileComponents();

    mockPerformanceService = TestBed.inject(PerformanceService) as jasmine.SpyObj<PerformanceService>;
    mockImageCacheService = TestBed.inject(ImageCacheService) as jasmine.SpyObj<ImageCacheService>;
    mockRequestThrottlingService = TestBed.inject(RequestThrottlingService) as jasmine.SpyObj<RequestThrottlingService>;
    mockServiceWorkerService = TestBed.inject(ServiceWorkerService) as jasmine.SpyObj<ServiceWorkerService>;

    fixture = TestBed.createComponent(PerformanceMonitorComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default state', () => {
    expect(component.isExpanded).toBeFalse();
    expect(component.selectedTab).toBe('overview');
    expect(component.autoRefresh).toBeTrue();
  });

  it('should toggle expanded state', () => {
    const initialState = component.isExpanded;
    component.toggleExpanded();
    expect(component.isExpanded).toBe(!initialState);
  });

  it('should select different tabs', () => {
    component.selectTab('benchmarks');
    expect(component.selectedTab).toBe('benchmarks');

    component.selectTab('cache');
    expect(component.selectedTab).toBe('cache');

    component.selectTab('network');
    expect(component.selectedTab).toBe('network');

    component.selectTab('system');
    expect(component.selectedTab).toBe('system');
  });

  it('should toggle auto refresh', () => {
    const initialState = component.autoRefresh;
    component.toggleAutoRefresh();
    expect(component.autoRefresh).toBe(!initialState);
  });

  it('should clear cache', () => {
    mockImageCacheService.clearAllCache.and.returnValue(of(void 0));
    
    component.clearCache();
    
    expect(mockImageCacheService.clearAllCache).toHaveBeenCalled();
  });

  it('should reset metrics', () => {
    component.resetMetrics();
    
    expect(mockRequestThrottlingService.resetMetrics).toHaveBeenCalled();
    expect(mockPerformanceService.clearPerformanceData).toHaveBeenCalled();
  });

  it('should export performance data', () => {
    const mockData = { test: 'data' };
    mockPerformanceService.exportPerformanceData.and.returnValue(of(mockData));
    
    spyOn(URL, 'createObjectURL').and.returnValue('blob:test-url');
    spyOn(URL, 'revokeObjectURL');
    
    const mockLink = {
      href: '',
      download: '',
      click: jasmine.createSpy('click')
    };
    spyOn(document, 'createElement').and.returnValue(mockLink as any);
    
    component.exportPerformanceData();
    
    expect(mockPerformanceService.exportPerformanceData).toHaveBeenCalled();
    expect(mockLink.click).toHaveBeenCalled();
  });

  it('should run performance audit', () => {
    const mockAudit = {
      score: 85,
      issues: ['Issue 1'],
      recommendations: ['Recommendation 1']
    };
    mockPerformanceService.runPerformanceAudit.and.returnValue(of(mockAudit));
    
    spyOn(console, 'log');
    
    component.runPerformanceAudit();
    
    expect(mockPerformanceService.runPerformanceAudit).toHaveBeenCalled();
  });

  describe('Utility Methods', () => {
    it('should get correct benchmark status class', () => {
      expect(component.getBenchmarkStatusClass('good')).toBe('status-good');
      expect(component.getBenchmarkStatusClass('warning')).toBe('status-warning');
      expect(component.getBenchmarkStatusClass('poor')).toBe('status-poor');
      expect(component.getBenchmarkStatusClass('unknown')).toBe('');
    });

    it('should get correct overview status class', () => {
      expect(component.getOverviewStatusClass('excellent')).toBe('overview-excellent');
      expect(component.getOverviewStatusClass('good')).toBe('overview-good');
      expect(component.getOverviewStatusClass('fair')).toBe('overview-fair');
      expect(component.getOverviewStatusClass('poor')).toBe('overview-poor');
      expect(component.getOverviewStatusClass('unknown')).toBe('');
    });

    it('should format bytes correctly', () => {
      expect(component.formatBytes(0)).toBe('0 B');
      expect(component.formatBytes(1024)).toBe('1 KB');
      expect(component.formatBytes(1048576)).toBe('1 MB');
      expect(component.formatBytes(1073741824)).toBe('1 GB');
    });

    it('should format duration correctly', () => {
      expect(component.formatDuration(500)).toBe('500ms');
      expect(component.formatDuration(1500)).toBe('1.5s');
      expect(component.formatDuration(2000)).toBe('2.0s');
    });

    it('should format percentage correctly', () => {
      expect(component.formatPercentage(75.6)).toBe('76%');
      expect(component.formatPercentage(0)).toBe('0%');
      expect(component.formatPercentage(100)).toBe('100%');
    });

    it('should format date correctly', () => {
      const testDate = new Date('2023-01-01T12:00:00');
      const result = component.formatDate(testDate);
      expect(result).toContain(':');
      
      expect(component.formatDate(null)).toBe('N/A');
    });

    it('should format benchmark values correctly', () => {
      expect(component.formatBenchmarkValue(1500, 'Response Time')).toBe('1.5s');
      expect(component.formatBenchmarkValue(75, 'Hit Rate')).toBe('75%');
      expect(component.formatBenchmarkValue(1048576, 'Cache Size')).toBe('1 MB');
      expect(component.formatBenchmarkValue(100, 'Other Metric')).toBe('100');
    });

    it('should calculate benchmark progress correctly', () => {
      const benchmark = {
        name: 'Test',
        target: 100,
        current: 75,
        status: 'good' as const,
        description: 'Test benchmark'
      };
      
      expect(component.getBenchmarkProgress(benchmark)).toBe(75);
      
      benchmark.current = 150;
      expect(component.getBenchmarkProgress(benchmark)).toBe(100);
      
      benchmark.current = -10;
      expect(component.getBenchmarkProgress(benchmark)).toBe(0);
    });

    it('should calculate success rate correctly', () => {
      const metrics = {
        totalRequests: 100,
        successfulRequests: 85,
        failedRequests: 10,
        throttledRequests: 5,
        averageResponseTime: 500,
        currentConcurrent: 2,
        maxConcurrentReached: 5
      };
      
      expect(component.getSuccessRate(metrics)).toBe(85);
      
      metrics.totalRequests = 0;
      expect(component.getSuccessRate(metrics)).toBe(0);
    });

    it('should get correct score descriptions', () => {
      expect(component.getScoreDescription('excellent')).toBe('Outstanding performance');
      expect(component.getScoreDescription('good')).toBe('Good performance');
      expect(component.getScoreDescription('fair')).toBe('Acceptable performance');
      expect(component.getScoreDescription('poor')).toBe('Needs optimization');
      expect(component.getScoreDescription('unknown')).toBe('Unknown status');
    });
  });

  describe('Performance Overview Calculation', () => {
    beforeEach(() => {
      mockPerformanceService.getPerformanceBenchmarks.and.returnValue(of([
        {
          name: 'Memory Usage',
          target: 80,
          current: 60,
          status: 'good',
          description: 'Memory usage test'
        },
        {
          name: 'Response Time',
          target: 1000,
          current: 800,
          status: 'good',
          description: 'Response time test'
        },
        {
          name: 'Cache Hit Rate',
          target: 70,
          current: 50,
          status: 'poor',
          description: 'Cache hit rate test'
        }
      ]));
    });

    it('should calculate performance overview correctly', (done) => {
      fixture.detectChanges();
      
      component.performanceOverview$.subscribe(overview => {
        expect(overview.overallScore).toBeGreaterThan(0);
        expect(overview.cacheEfficiency).toBeDefined();
        expect(overview.networkPerformance).toBeDefined();
        expect(overview.memoryUsage).toBeDefined();
        expect(['excellent', 'good', 'fair', 'poor']).toContain(overview.status);
        done();
      });
    });
  });

  describe('Component Lifecycle', () => {
    it('should initialize observables on init', () => {
      component.ngOnInit();
      
      expect(component.performanceBenchmarks$).toBeDefined();
      expect(component.cacheStats$).toBeDefined();
      expect(component.requestMetrics$).toBeDefined();
      expect(component.serviceWorkerStatus$).toBeDefined();
      expect(component.performanceOverview$).toBeDefined();
    });

    it('should clean up on destroy', () => {
      spyOn(component['destroy$'], 'next');
      spyOn(component['destroy$'], 'complete');
      
      component.ngOnDestroy();
      
      expect(component['destroy$'].next).toHaveBeenCalled();
      expect(component['destroy$'].complete).toHaveBeenCalled();
    });
  });
});