import { Component, OnInit, OnDestroy } from '@angular/core';
import { Observable, Subject, combineLatest } from 'rxjs';
import { takeUntil, map } from 'rxjs/operators';
import { PerformanceService, PerformanceBenchmark } from '../../../core/services/performance.service';
import { ImageCacheService, ImageCacheStats } from '../../../core/services/image-cache.service';
import { RequestThrottlingService, RequestMetrics } from '../../../core/services/request-throttling.service';
import { ServiceWorkerService, ServiceWorkerStatus } from '../../../core/services/service-worker.service';
import { CommonModule } from '@angular/common';

interface PerformanceOverview {
  overallScore: number;
  cacheEfficiency: number;
  networkPerformance: number;
  memoryUsage: number;
  status: 'excellent' | 'good' | 'fair' | 'poor';
}

@Component({
  selector: 'app-performance-monitor',
  templateUrl: './performance-monitor.component.html',
  styleUrls: ['./performance-monitor.component.scss'],
  imports: [CommonModule]
})
export class PerformanceMonitorComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Observables
  performanceBenchmarks$: Observable<PerformanceBenchmark[]>;
  cacheStats$: Observable<ImageCacheStats>;
  requestMetrics$: Observable<RequestMetrics>;
  serviceWorkerStatus$: Observable<ServiceWorkerStatus>;
  performanceOverview$: Observable<PerformanceOverview>;

  // Component state
  isExpanded = false;
  selectedTab = 'overview';
  autoRefresh = true;

  constructor(
    private performanceService: PerformanceService,
    private imageCacheService: ImageCacheService,
    private requestThrottlingService: RequestThrottlingService,
    private serviceWorkerService: ServiceWorkerService
  ) {
    this.performanceBenchmarks$ = this.performanceService.getPerformanceBenchmarks();
    this.cacheStats$ = this.imageCacheService.cacheStats$;
    this.requestMetrics$ = this.requestThrottlingService.metrics$;
    this.serviceWorkerStatus$ = this.serviceWorkerService.status$;

    this.performanceOverview$ = combineLatest([
      this.performanceBenchmarks$,
      this.cacheStats$,
      this.requestMetrics$,
      this.performanceService.metrics$
    ]).pipe(
      map(([benchmarks, cacheStats, requestMetrics, perfMetrics]) => 
        this.calculateOverview(benchmarks, cacheStats, requestMetrics, perfMetrics)
      )
    );
  }

  ngOnInit(): void {
    // Auto-refresh every 5 seconds if enabled
    if (this.autoRefresh) {
      this.startAutoRefresh();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  toggleExpanded(): void {
    this.isExpanded = !this.isExpanded;
  }

  selectTab(tab: string): void {
    this.selectedTab = tab;
  }

  toggleAutoRefresh(): void {
    this.autoRefresh = !this.autoRefresh;
    if (this.autoRefresh) {
      this.startAutoRefresh();
    }
  }

  clearCache(): void {
    this.imageCacheService.clearAllCache().subscribe(() => {
      console.log('Cache cleared successfully');
    });
  }

  resetMetrics(): void {
    this.requestThrottlingService.resetMetrics();
    this.performanceService.clearPerformanceData();
  }

  exportPerformanceData(): void {
    this.performanceService.exportPerformanceData().subscribe(data => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `performance-data-${new Date().toISOString()}.json`;
      link.click();
      URL.revokeObjectURL(url);
    });
  }

  runPerformanceAudit(): void {
    this.performanceService.runPerformanceAudit().subscribe(audit => {
      console.log('Performance Audit Results:', audit);
      // Could show results in a modal or notification
    });
  }

  getBenchmarkStatusClass(status: string): string {
    switch (status) {
      case 'good': return 'status-good';
      case 'warning': return 'status-warning';
      case 'poor': return 'status-poor';
      default: return '';
    }
  }

  getOverviewStatusClass(status: string): string {
    switch (status) {
      case 'excellent': return 'overview-excellent';
      case 'good': return 'overview-good';
      case 'fair': return 'overview-fair';
      case 'poor': return 'overview-poor';
      default: return '';
    }
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatDuration(ms: number): string {
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  }

  formatPercentage(value: number): string {
    return `${Math.round(value)}%`;
  }

  formatDate(date: Date | null): string {
    if (!date) return 'N/A';
    return date.toLocaleTimeString();
  }

  formatBenchmarkValue(value: number, benchmarkName: string): string {
    if (benchmarkName.includes('Time') || benchmarkName.includes('Paint')) {
      return this.formatDuration(value);
    } else if (benchmarkName.includes('Usage') || benchmarkName.includes('Rate')) {
      return this.formatPercentage(value);
    } else if (benchmarkName.includes('Size')) {
      return this.formatBytes(value);
    }
    return value.toString();
  }

  getBenchmarkProgress(benchmark: PerformanceBenchmark): number {
    // Calculate progress percentage based on target
    const progress = Math.min(100, (benchmark.current / benchmark.target) * 100);
    return Math.max(0, progress);
  }

  getSuccessRate(metrics: RequestMetrics): number {
    if (metrics.totalRequests === 0) return 0;
    return (metrics.successfulRequests / metrics.totalRequests) * 100;
  }

  getScoreDescription(status: string): string {
    switch (status) {
      case 'excellent': return 'Outstanding performance';
      case 'good': return 'Good performance';
      case 'fair': return 'Acceptable performance';
      case 'poor': return 'Needs optimization';
      default: return 'Unknown status';
    }
  }

  private startAutoRefresh(): void {
    // Implementation would use interval to refresh data
    // This is handled by the observables automatically
  }

  private calculateOverview(
    benchmarks: PerformanceBenchmark[],
    cacheStats: ImageCacheStats,
    requestMetrics: RequestMetrics,
    perfMetrics: any
  ): PerformanceOverview {
    // Calculate overall score based on benchmarks
    const goodBenchmarks = benchmarks.filter(b => b.status === 'good').length;
    const overallScore = Math.round((goodBenchmarks / benchmarks.length) * 100);

    // Calculate cache efficiency
    const cacheEfficiency = cacheStats.hitRate || 0;

    // Calculate network performance based on response times
    const avgResponseTime = requestMetrics.averageResponseTime || 0;
    const networkPerformance = Math.max(0, 100 - (avgResponseTime / 10)); // Rough calculation

    // Memory usage
    const memoryUsage = perfMetrics.memoryUsagePercentage || 0;

    // Determine overall status
    let status: 'excellent' | 'good' | 'fair' | 'poor';
    if (overallScore >= 90) status = 'excellent';
    else if (overallScore >= 75) status = 'good';
    else if (overallScore >= 60) status = 'fair';
    else status = 'poor';

    return {
      overallScore,
      cacheEfficiency,
      networkPerformance,
      memoryUsage,
      status
    };
  }
}