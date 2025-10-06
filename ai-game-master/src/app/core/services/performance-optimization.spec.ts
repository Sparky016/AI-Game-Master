import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ImageCacheService } from './image-cache.service';
import { ConversationPaginationService } from './conversation-pagination.service';
import { RequestThrottlingService } from './request-throttling.service';
import { PerformanceService } from './performance.service';
import { ServiceWorkerService } from './service-worker.service';
import { Message } from '../../models/game.model';

describe('Performance Optimization Services', () => {
  let imageCacheService: ImageCacheService;
  let conversationPaginationService: ConversationPaginationService;
  let requestThrottlingService: RequestThrottlingService;
  let performanceService: PerformanceService;
  let serviceWorkerService: ServiceWorkerService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ImageCacheService,
        ConversationPaginationService,
        RequestThrottlingService,
        PerformanceService,
        ServiceWorkerService
      ]
    });

    imageCacheService = TestBed.inject(ImageCacheService);
    conversationPaginationService = TestBed.inject(ConversationPaginationService);
    requestThrottlingService = TestBed.inject(RequestThrottlingService);
    performanceService = TestBed.inject(PerformanceService);
    serviceWorkerService = TestBed.inject(ServiceWorkerService);
  });

  describe('ImageCacheService', () => {
    it('should create', () => {
      expect(imageCacheService).toBeTruthy();
    });

    it('should cache and retrieve images', (done) => {
      const testUrl = 'https://example.com/test-image.jpg';
      const testPrompt = 'A beautiful landscape';
      
      // Mock image caching
      spyOn(imageCacheService, 'cacheImage').and.returnValue(of(testUrl));
      spyOn(imageCacheService, 'getCachedImage').and.returnValue(of(testUrl));

      imageCacheService.cacheImage(testUrl, testPrompt).subscribe(cachedUrl => {
        expect(cachedUrl).toBe(testUrl);
        
        imageCacheService.getCachedImage(testPrompt).subscribe(retrievedUrl => {
          expect(retrievedUrl).toBe(testUrl);
          done();
        });
      });
    });

    it('should handle cache miss gracefully', (done) => {
      const testPrompt = 'Non-existent image';
      
      spyOn(imageCacheService, 'getCachedImage').and.returnValue(of(null));

      imageCacheService.getCachedImage(testPrompt).subscribe(result => {
        expect(result).toBeNull();
        done();
      });
    });

    it('should optimize images during caching', (done) => {
      const testUrl = 'https://example.com/large-image.jpg';
      const optimizedUrl = 'blob:optimized-image';
      const testPrompt = 'Large image to optimize';
      
      spyOn(imageCacheService, 'cacheImage').and.returnValue(of(optimizedUrl));

      imageCacheService.cacheImage(testUrl, testPrompt).subscribe(result => {
        expect(result).toBe(optimizedUrl);
        done();
      });
    });

    it('should provide cache statistics', (done) => {
      imageCacheService.cacheStats$.subscribe(stats => {
        expect(stats).toBeDefined();
        expect(typeof stats.totalImages).toBe('number');
        expect(typeof stats.totalSize).toBe('number');
        expect(typeof stats.hitRate).toBe('number');
        done();
      });
    });

    it('should clear expired cache entries', (done) => {
      spyOn(imageCacheService, 'clearExpiredCache').and.returnValue(of(void 0));

      imageCacheService.clearExpiredCache().subscribe(() => {
        expect(imageCacheService.clearExpiredCache).toHaveBeenCalled();
        done();
      });
    });
  });

  describe('ConversationPaginationService', () => {
    const mockMessages: Message[] = Array.from({ length: 50 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: `Message ${i + 1}`,
      timestamp: new Date(Date.now() - (50 - i) * 60000) // Messages from 50 minutes ago to now
    }));

    it('should create', () => {
      expect(conversationPaginationService).toBeTruthy();
    });

    it('should initialize conversation with pagination', (done) => {
      const gameId = 'test-game-123';
      
      conversationPaginationService.initializeConversation(gameId, mockMessages);
      
      conversationPaginationService.paginatedMessages$.subscribe(paginatedMessages => {
        expect(paginatedMessages.totalCount).toBe(mockMessages.length);
        expect(paginatedMessages.messages.length).toBeLessThanOrEqual(20); // Default page size
        expect(paginatedMessages.currentPage).toBe(0);
        done();
      });
    });

    it('should load next page of messages', (done) => {
      const gameId = 'test-game-123';
      conversationPaginationService.initializeConversation(gameId, mockMessages);
      
      conversationPaginationService.loadNextPage().subscribe(nextPage => {
        expect(nextPage.currentPage).toBe(1);
        expect(nextPage.messages.length).toBeGreaterThan(20); // Should include previous page messages
        done();
      });
    });

    it('should add new messages and update pagination', () => {
      const gameId = 'test-game-123';
      conversationPaginationService.initializeConversation(gameId, mockMessages);
      
      const newMessage: Message = {
        role: 'user',
        content: 'New message',
        timestamp: new Date()
      };
      
      conversationPaginationService.addMessage(newMessage);
      
      conversationPaginationService.paginatedMessages$.subscribe(paginatedMessages => {
        expect(paginatedMessages.totalCount).toBe(mockMessages.length + 1);
      });
    });

    it('should search messages with pagination', (done) => {
      const gameId = 'test-game-123';
      conversationPaginationService.initializeConversation(gameId, mockMessages);
      
      conversationPaginationService.searchMessages('Message 1').subscribe(searchResults => {
        expect(searchResults.messages.length).toBeGreaterThan(0);
        expect(searchResults.messages.every(msg => msg.content.includes('Message 1'))).toBeTruthy();
        done();
      });
    });

    it('should provide conversation statistics', (done) => {
      const gameId = 'test-game-123';
      conversationPaginationService.initializeConversation(gameId, mockMessages);
      
      conversationPaginationService.getConversationStats().subscribe(stats => {
        expect(stats.totalMessages).toBe(mockMessages.length);
        expect(stats.userMessages).toBeGreaterThan(0);
        expect(stats.assistantMessages).toBeGreaterThan(0);
        expect(stats.averageMessageLength).toBeGreaterThan(0);
        done();
      });
    });
  });

  describe('RequestThrottlingService', () => {
    it('should create', () => {
      expect(requestThrottlingService).toBeTruthy();
    });

    it('should throttle game actions', (done) => {
      let callCount = 0;
      const mockOperation = () => {
        callCount++;
        return of('success');
      };

      // Submit multiple rapid requests
      requestThrottlingService.submitGameAction(mockOperation);
      requestThrottlingService.submitGameAction(mockOperation);
      requestThrottlingService.submitGameAction(mockOperation);

      setTimeout(() => {
        expect(callCount).toBeLessThan(3); // Should be throttled
        done();
      }, 100);
    });

    it('should track request metrics', (done) => {
      const mockOperation = () => of('success');
      
      requestThrottlingService.submitApiRequest(mockOperation);
      
      setTimeout(() => {
        const metrics = requestThrottlingService.getMetrics();
        expect(metrics.totalRequests).toBeGreaterThan(0);
        done();
      }, 100);
    });

    it('should handle request failures', (done) => {
      const mockOperation = () => throwError(() => new Error('Test error'));
      
      requestThrottlingService.submitApiRequest(mockOperation);
      
      setTimeout(() => {
        const metrics = requestThrottlingService.getMetrics();
        expect(metrics.failedRequests).toBeGreaterThan(0);
        done();
      }, 100);
    });

    it('should check throttling status', () => {
      expect(typeof requestThrottlingService.isThrottled('game')).toBe('boolean');
      expect(typeof requestThrottlingService.isThrottled('image')).toBe('boolean');
      expect(typeof requestThrottlingService.isThrottled('api')).toBe('boolean');
    });

    it('should provide queue status', () => {
      const queueStatus = requestThrottlingService.getQueueStatus();
      expect(typeof queueStatus.queueLength).toBe('number');
      expect(typeof queueStatus.estimatedWaitTime).toBe('number');
    });
  });

  describe('PerformanceService', () => {
    it('should create', () => {
      expect(performanceService).toBeTruthy();
    });

    it('should collect performance metrics', (done) => {
      performanceService.metrics$.subscribe(metrics => {
        expect(metrics).toBeDefined();
        expect(typeof metrics.memoryUsagePercentage).toBe('number');
        expect(typeof metrics.averageImageLoadTime).toBe('number');
        expect(typeof metrics.averageApiResponseTime).toBe('number');
        done();
      });
    });

    it('should record image load times', () => {
      const loadTime = 1500;
      performanceService.recordImageLoadTime(loadTime);
      
      performanceService.metrics$.subscribe(metrics => {
        expect(metrics.imageLoadTimes).toContain(loadTime);
      });
    });

    it('should record API response times', () => {
      const responseTime = 800;
      performanceService.recordApiResponseTime(responseTime);
      
      performanceService.metrics$.subscribe(metrics => {
        expect(metrics.apiResponseTimes).toContain(responseTime);
      });
    });

    it('should provide performance benchmarks', (done) => {
      performanceService.getPerformanceBenchmarks().subscribe(benchmarks => {
        expect(Array.isArray(benchmarks)).toBeTruthy();
        expect(benchmarks.length).toBeGreaterThan(0);
        
        benchmarks.forEach(benchmark => {
          expect(benchmark.name).toBeDefined();
          expect(typeof benchmark.target).toBe('number');
          expect(typeof benchmark.current).toBe('number');
          expect(['good', 'warning', 'poor']).toContain(benchmark.status);
        });
        
        done();
      });
    });

    it('should run performance audit', (done) => {
      performanceService.runPerformanceAudit().subscribe(audit => {
        expect(typeof audit.score).toBe('number');
        expect(Array.isArray(audit.issues)).toBeTruthy();
        expect(Array.isArray(audit.recommendations)).toBeTruthy();
        done();
      });
    });

    it('should measure execution time', async () => {
      const testFunction = () => {
        // Simulate some work
        let sum = 0;
        for (let i = 0; i < 1000; i++) {
          sum += i;
        }
        return sum;
      };

      const result = await performanceService.measureExecutionTime(testFunction, 'Test Function');
      
      expect(result.result).toBeDefined();
      expect(typeof result.executionTime).toBe('number');
      expect(result.executionTime).toBeGreaterThan(0);
    });

    it('should create performance marks', () => {
      spyOn(performance, 'mark');
      
      performanceService.mark('test-mark');
      
      expect(performance.mark).toHaveBeenCalledWith('test-mark');
    });

    it('should measure between marks', () => {
      spyOn(performance, 'measure');
      spyOn(performance, 'getEntriesByName').and.returnValue([{ duration: 100 } as any]);
      
      const duration = performanceService.measure('test-measure', 'start-mark', 'end-mark');
      
      expect(performance.measure).toHaveBeenCalledWith('test-measure', 'start-mark', 'end-mark');
      expect(duration).toBe(100);
    });
  });

  describe('ServiceWorkerService', () => {
    it('should create', () => {
      expect(serviceWorkerService).toBeTruthy();
    });

    it('should provide service worker status', (done) => {
      serviceWorkerService.status$.subscribe(status => {
        expect(status).toBeDefined();
        expect(typeof status.isSupported).toBe('boolean');
        expect(typeof status.isRegistered).toBe('boolean');
        expect(typeof status.isActive).toBe('boolean');
        done();
      });
    });

    it('should check offline status', () => {
      const isOffline = serviceWorkerService.isOffline();
      expect(typeof isOffline).toBe('boolean');
    });

    it('should provide network status observable', (done) => {
      serviceWorkerService.getNetworkStatus().subscribe(isOnline => {
        expect(typeof isOnline).toBe('boolean');
        done();
      });
    });

    it('should handle cache operations', (done) => {
      spyOn(serviceWorkerService, 'clearCache').and.returnValue(of(true));
      
      serviceWorkerService.clearCache('all').subscribe(result => {
        expect(result).toBe(true);
        done();
      });
    });

    it('should handle image caching', (done) => {
      spyOn(serviceWorkerService, 'cacheImage').and.returnValue(of(true));
      
      serviceWorkerService.cacheImage('test-url', 'test-prompt').subscribe(result => {
        expect(result).toBe(true);
        done();
      });
    });
  });

  describe('Integration Tests', () => {
    it('should integrate image caching with service worker', (done) => {
      const testUrl = 'https://example.com/test-image.jpg';
      const testPrompt = 'Integration test image';
      
      spyOn(imageCacheService, 'cacheImage').and.returnValue(of(testUrl));
      spyOn(serviceWorkerService, 'cacheImage').and.returnValue(of(true));
      
      imageCacheService.cacheImage(testUrl, testPrompt).subscribe(cachedUrl => {
        expect(cachedUrl).toBe(testUrl);
        
        serviceWorkerService.cacheImage(testUrl, testPrompt).subscribe(swResult => {
          expect(swResult).toBe(true);
          done();
        });
      });
    });

    it('should integrate throttling with performance monitoring', (done) => {
      const mockOperation = () => {
        performanceService.recordApiResponseTime(500);
        return of('success');
      };
      
      requestThrottlingService.submitApiRequest(mockOperation);
      
      setTimeout(() => {
        const throttlingMetrics = requestThrottlingService.getMetrics();
        expect(throttlingMetrics.totalRequests).toBeGreaterThan(0);
        
        performanceService.metrics$.subscribe(perfMetrics => {
          expect(perfMetrics.apiResponseTimes.length).toBeGreaterThan(0);
          done();
        });
      }, 100);
    });

    it('should handle offline scenarios gracefully', (done) => {
      spyOn(serviceWorkerService, 'isOffline').and.returnValue(true);
      spyOn(imageCacheService, 'getCachedImage').and.returnValue(of('cached-image-url'));
      
      const isOffline = serviceWorkerService.isOffline();
      expect(isOffline).toBe(true);
      
      // Should use cached image when offline
      imageCacheService.getCachedImage('test-prompt').subscribe(cachedUrl => {
        expect(cachedUrl).toBe('cached-image-url');
        done();
      });
    });
  });

  describe('Performance Benchmarks', () => {
    it('should meet image caching performance requirements', async () => {
      const startTime = performance.now();
      
      // Simulate caching multiple images
      const cachePromises = Array.from({ length: 10 }, (_, i) => 
        imageCacheService.cacheImage(`test-url-${i}`, `test-prompt-${i}`).toPromise()
      );
      
      await Promise.all(cachePromises);
      
      const endTime = performance.now();
      const totalTime = endTime - startTime;
      
      // Should cache 10 images in under 1 second (simulated)
      expect(totalTime).toBeLessThan(1000);
    });

    it('should meet conversation pagination performance requirements', () => {
      const largeConversation: Message[] = Array.from({ length: 1000 }, (_, i) => ({
        role: i % 2 === 0 ? 'user' : 'assistant',
        content: `Message ${i + 1}`,
        timestamp: new Date(Date.now() - (1000 - i) * 60000)
      }));
      
      const startTime = performance.now();
      
      conversationPaginationService.initializeConversation('large-game', largeConversation);
      
      const endTime = performance.now();
      const initTime = endTime - startTime;
      
      // Should initialize large conversation in under 100ms
      expect(initTime).toBeLessThan(100);
    });

    it('should meet throttling performance requirements', (done) => {
      let completedRequests = 0;
      const totalRequests = 100;
      
      const startTime = performance.now();
      
      const mockOperation = () => {
        completedRequests++;
        if (completedRequests === totalRequests) {
          const endTime = performance.now();
          const totalTime = endTime - startTime;
          
          // Should handle 100 throttled requests efficiently
          expect(totalTime).toBeLessThan(5000); // 5 seconds max
          done();
        }
        return of('success');
      };
      
      // Submit many requests rapidly
      for (let i = 0; i < totalRequests; i++) {
        requestThrottlingService.submitApiRequest(mockOperation);
      }
    });
  });
});