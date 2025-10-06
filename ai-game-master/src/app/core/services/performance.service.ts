import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, interval, fromEvent } from 'rxjs';
import { map, startWith, share } from 'rxjs/operators';

export interface PerformanceMetrics {
  // Memory metrics
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
  memoryUsagePercentage: number;

  // Timing metrics
  navigationStart: number;
  domContentLoaded: number;
  loadComplete: number;
  firstContentfulPaint: number;
  largestContentfulPaint: number;

  // Network metrics
  connectionType: string;
  effectiveType: string;
  downlink: number;
  rtt: number;

  // Custom metrics
  imageLoadTimes: number[];
  apiResponseTimes: number[];
  averageImageLoadTime: number;
  averageApiResponseTime: number;
  
  // Cache metrics
  cacheHitRate: number;
  totalCacheSize: number;
  
  // User interaction metrics
  inputLatency: number;
  scrollPerformance: number;
}

export interface PerformanceBenchmark {
  name: string;
  target: number;
  current: number;
  status: 'good' | 'warning' | 'poor';
  description: string;
}

@Injectable({
  providedIn: 'root'
})
export class PerformanceService {
  private metricsSubject = new BehaviorSubject<PerformanceMetrics>(this.getInitialMetrics());
  private imageLoadTimes: number[] = [];
  private apiResponseTimes: number[] = [];
  private performanceObserver?: PerformanceObserver;

  public readonly metrics$ = this.metricsSubject.asObservable();

  constructor() {
    this.initializePerformanceMonitoring();
    this.startPeriodicMetricsCollection();
  }

  /**
   * Initialize performance monitoring
   */
  private initializePerformanceMonitoring(): void {
    // Monitor performance entries
    if ('PerformanceObserver' in window) {
      this.performanceObserver = new PerformanceObserver((list) => {
        this.processPerformanceEntries(list.getEntries());
      });

      try {
        this.performanceObserver.observe({ 
          entryTypes: ['navigation', 'paint', 'largest-contentful-paint', 'resource', 'measure'] 
        });
      } catch (error) {
        console.warn('Performance Observer not fully supported:', error);
      }
    }

    // Monitor network information
    this.monitorNetworkInformation();
    
    // Monitor user interactions
    this.monitorUserInteractions();
  }

  /**
   * Start periodic metrics collection
   */
  private startPeriodicMetricsCollection(): void {
    interval(5000).pipe(
      startWith(0),
      map(() => this.collectCurrentMetrics())
    ).subscribe(metrics => {
      this.metricsSubject.next(metrics);
    });
  }

  /**
   * Record image load time
   */
  recordImageLoadTime(loadTime: number): void {
    this.imageLoadTimes.push(loadTime);
    
    // Keep only last 50 measurements
    if (this.imageLoadTimes.length > 50) {
      this.imageLoadTimes = this.imageLoadTimes.slice(-50);
    }
  }

  /**
   * Record API response time
   */
  recordApiResponseTime(responseTime: number): void {
    this.apiResponseTimes.push(responseTime);
    
    // Keep only last 100 measurements
    if (this.apiResponseTimes.length > 100) {
      this.apiResponseTimes = this.apiResponseTimes.slice(-100);
    }
  }

  /**
   * Get performance benchmarks
   */
  getPerformanceBenchmarks(): Observable<PerformanceBenchmark[]> {
    return this.metrics$.pipe(
      map(metrics => [
        {
          name: 'Memory Usage',
          target: 80,
          current: metrics.memoryUsagePercentage,
          status: this.getBenchmarkStatus(metrics.memoryUsagePercentage, 80, true),
          description: 'JavaScript heap memory usage should be below 80%'
        },
        {
          name: 'Average Image Load Time',
          target: 2000,
          current: metrics.averageImageLoadTime,
          status: this.getBenchmarkStatus(metrics.averageImageLoadTime, 2000, true),
          description: 'Images should load within 2 seconds on average'
        },
        {
          name: 'Average API Response Time',
          target: 1000,
          current: metrics.averageApiResponseTime,
          status: this.getBenchmarkStatus(metrics.averageApiResponseTime, 1000, true),
          description: 'API responses should complete within 1 second on average'
        },
        {
          name: 'Cache Hit Rate',
          target: 70,
          current: metrics.cacheHitRate,
          status: this.getBenchmarkStatus(metrics.cacheHitRate, 70, false),
          description: 'Cache hit rate should be above 70%'
        },
        {
          name: 'Input Latency',
          target: 100,
          current: metrics.inputLatency,
          status: this.getBenchmarkStatus(metrics.inputLatency, 100, true),
          description: 'Input response should be below 100ms'
        },
        {
          name: 'First Contentful Paint',
          target: 1500,
          current: metrics.firstContentfulPaint,
          status: this.getBenchmarkStatus(metrics.firstContentfulPaint, 1500, true),
          description: 'First Contentful Paint should occur within 1.5 seconds'
        },
        {
          name: 'Largest Contentful Paint',
          target: 2500,
          current: metrics.largestContentfulPaint,
          status: this.getBenchmarkStatus(metrics.largestContentfulPaint, 2500, true),
          description: 'Largest Contentful Paint should occur within 2.5 seconds'
        }
      ])
    );
  }

  /**
   * Run performance audit
   */
  runPerformanceAudit(): Observable<{
    score: number;
    issues: string[];
    recommendations: string[];
  }> {
    return this.getPerformanceBenchmarks().pipe(
      map(benchmarks => {
        const goodBenchmarks = benchmarks.filter(b => b.status === 'good').length;
        const score = Math.round((goodBenchmarks / benchmarks.length) * 100);
        
        const issues: string[] = [];
        const recommendations: string[] = [];
        
        benchmarks.forEach(benchmark => {
          if (benchmark.status === 'poor') {
            issues.push(`${benchmark.name}: ${benchmark.current} (target: ${benchmark.target})`);
            recommendations.push(this.getRecommendation(benchmark.name));
          } else if (benchmark.status === 'warning') {
            recommendations.push(`Monitor ${benchmark.name}: currently at ${benchmark.current}`);
          }
        });
        
        return { score, issues, recommendations };
      })
    );
  }

  /**
   * Measure function execution time
   */
  measureExecutionTime<T>(
    fn: () => T | Promise<T>, 
    label: string
  ): Promise<{ result: T; executionTime: number }> {
    const startTime = performance.now();
    
    const result = fn();
    
    if (result instanceof Promise) {
      return result.then(resolvedResult => {
        const executionTime = performance.now() - startTime;
        console.log(`${label} execution time: ${executionTime.toFixed(2)}ms`);
        return { result: resolvedResult, executionTime };
      });
    } else {
      const executionTime = performance.now() - startTime;
      console.log(`${label} execution time: ${executionTime.toFixed(2)}ms`);
      return Promise.resolve({ result, executionTime });
    }
  }

  /**
   * Create performance mark
   */
  mark(name: string): void {
    if ('performance' in window && 'mark' in performance) {
      performance.mark(name);
    }
  }

  /**
   * Measure between two marks
   */
  measure(name: string, startMark: string, endMark?: string): number {
    if ('performance' in window && 'measure' in performance) {
      performance.measure(name, startMark, endMark);
      
      const entries = performance.getEntriesByName(name, 'measure');
      if (entries.length > 0) {
        return entries[entries.length - 1].duration;
      }
    }
    return 0;
  }

  /**
   * Clear performance data
   */
  clearPerformanceData(): void {
    if ('performance' in window) {
      performance.clearMarks();
      performance.clearMeasures();
    }
    
    this.imageLoadTimes = [];
    this.apiResponseTimes = [];
  }

  /**
   * Export performance data
   */
  exportPerformanceData(): Observable<any> {
    return this.metrics$.pipe(
      map(metrics => ({
        timestamp: new Date().toISOString(),
        metrics,
        userAgent: navigator.userAgent,
        url: window.location.href,
        performanceEntries: this.getPerformanceEntries()
      }))
    );
  }

  // Private methods

  private getInitialMetrics(): PerformanceMetrics {
    return {
      usedJSHeapSize: 0,
      totalJSHeapSize: 0,
      jsHeapSizeLimit: 0,
      memoryUsagePercentage: 0,
      navigationStart: 0,
      domContentLoaded: 0,
      loadComplete: 0,
      firstContentfulPaint: 0,
      largestContentfulPaint: 0,
      connectionType: 'unknown',
      effectiveType: 'unknown',
      downlink: 0,
      rtt: 0,
      imageLoadTimes: [],
      apiResponseTimes: [],
      averageImageLoadTime: 0,
      averageApiResponseTime: 0,
      cacheHitRate: 0,
      totalCacheSize: 0,
      inputLatency: 0,
      scrollPerformance: 0
    };
  }

  private collectCurrentMetrics(): PerformanceMetrics {
    const metrics = this.getInitialMetrics();
    
    // Memory metrics
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      metrics.usedJSHeapSize = memory.usedJSHeapSize;
      metrics.totalJSHeapSize = memory.totalJSHeapSize;
      metrics.jsHeapSizeLimit = memory.jsHeapSizeLimit;
      metrics.memoryUsagePercentage = (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100;
    }
    
    // Timing metrics
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    if (navigation) {
      metrics.navigationStart = navigation.fetchStart;
      metrics.domContentLoaded = navigation.domContentLoadedEventEnd - navigation.fetchStart;
      metrics.loadComplete = navigation.loadEventEnd - navigation.fetchStart;
    }
    
    // Paint metrics
    const paintEntries = performance.getEntriesByType('paint');
    const fcpEntry = paintEntries.find(entry => entry.name === 'first-contentful-paint');
    if (fcpEntry) {
      metrics.firstContentfulPaint = fcpEntry.startTime;
    }
    
    const lcpEntries = performance.getEntriesByType('largest-contentful-paint');
    if (lcpEntries.length > 0) {
      metrics.largestContentfulPaint = lcpEntries[lcpEntries.length - 1].startTime;
    }
    
    // Network metrics
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      metrics.connectionType = connection.type || 'unknown';
      metrics.effectiveType = connection.effectiveType || 'unknown';
      metrics.downlink = connection.downlink || 0;
      metrics.rtt = connection.rtt || 0;
    }
    
    // Custom metrics
    metrics.imageLoadTimes = [...this.imageLoadTimes];
    metrics.apiResponseTimes = [...this.apiResponseTimes];
    metrics.averageImageLoadTime = this.calculateAverage(this.imageLoadTimes);
    metrics.averageApiResponseTime = this.calculateAverage(this.apiResponseTimes);
    
    return metrics;
  }

  private processPerformanceEntries(entries: PerformanceEntry[]): void {
    entries.forEach(entry => {
      if (entry.entryType === 'resource') {
        const resourceEntry = entry as PerformanceResourceTiming;
        
        // Track image load times
        if (resourceEntry.initiatorType === 'img') {
          this.recordImageLoadTime(resourceEntry.duration);
        }
        
        // Track API response times
        if (resourceEntry.name.includes('/api/') || resourceEntry.name.includes('supabase')) {
          this.recordApiResponseTime(resourceEntry.duration);
        }
      }
    });
  }

  private monitorNetworkInformation(): void {
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      
      connection.addEventListener('change', () => {
        console.log('Network connection changed:', {
          type: connection.type,
          effectiveType: connection.effectiveType,
          downlink: connection.downlink,
          rtt: connection.rtt
        });
      });
    }
  }

  private monitorUserInteractions(): void {
    let inputStartTime = 0;
    
    // Monitor input latency
    document.addEventListener('input', () => {
      inputStartTime = performance.now();
    });
    
    document.addEventListener('change', () => {
      if (inputStartTime > 0) {
        const latency = performance.now() - inputStartTime;
        // Update input latency metric
        inputStartTime = 0;
      }
    });
    
    // Monitor scroll performance
    let scrollStartTime = 0;
    let frameCount = 0;
    
    document.addEventListener('scroll', () => {
      if (scrollStartTime === 0) {
        scrollStartTime = performance.now();
        frameCount = 0;
      }
      
      requestAnimationFrame(() => {
        frameCount++;
        const scrollDuration = performance.now() - scrollStartTime;
        
        if (scrollDuration > 100) { // After 100ms of scrolling
          const fps = (frameCount / scrollDuration) * 1000;
          // Update scroll performance metric
          scrollStartTime = 0;
        }
      });
    });
  }

  private calculateAverage(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  private getBenchmarkStatus(current: number, target: number, lowerIsBetter: boolean): 'good' | 'warning' | 'poor' {
    const threshold = lowerIsBetter ? 
      { good: target * 0.8, warning: target } :
      { good: target * 1.2, warning: target };
    
    if (lowerIsBetter) {
      if (current <= threshold.good) return 'good';
      if (current <= threshold.warning) return 'warning';
      return 'poor';
    } else {
      if (current >= threshold.good) return 'good';
      if (current >= threshold.warning) return 'warning';
      return 'poor';
    }
  }

  private getRecommendation(benchmarkName: string): string {
    const recommendations: { [key: string]: string } = {
      'Memory Usage': 'Consider reducing memory usage by clearing unused objects and optimizing data structures',
      'Average Image Load Time': 'Optimize images by compressing them and using appropriate formats (WebP, AVIF)',
      'Average API Response Time': 'Optimize API calls by implementing caching and reducing payload sizes',
      'Cache Hit Rate': 'Improve caching strategy by increasing cache size or adjusting cache policies',
      'Input Latency': 'Optimize event handlers and reduce DOM manipulations during user interactions',
      'First Contentful Paint': 'Optimize critical rendering path by inlining critical CSS and reducing render-blocking resources',
      'Largest Contentful Paint': 'Optimize largest content elements and consider lazy loading for non-critical content'
    };
    
    return recommendations[benchmarkName] || 'Review and optimize this performance metric';
  }

  private getPerformanceEntries(): any[] {
    if ('performance' in window) {
      return performance.getEntries().map(entry => ({
        name: entry.name,
        entryType: entry.entryType,
        startTime: entry.startTime,
        duration: entry.duration
      }));
    }
    return [];
  }
}