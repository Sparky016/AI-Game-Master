import { test, expect } from '@playwright/test';

test.describe('Performance Benchmarking', () => {
  
  test.beforeEach(async ({ page }) => {
    // Setup authenticated state for performance tests
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'perf-test-user', email: 'perf@test.com' }
      }));
    });
  });

  test.describe('Page Load Performance', () => {
    test('Home page load time', async ({ page }) => {
      const startTime = Date.now();
      
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      
      const loadTime = Date.now() - startTime;
      
      console.log(`Home page load time: ${loadTime}ms`);
      expect(loadTime).toBeLessThan(3000); // Should load within 3 seconds
    });

    test('Game page load time', async ({ page }) => {
      const startTime = Date.now();
      
      await page.goto('/game');
      await page.waitForLoadState('networkidle');
      await page.waitForSelector('[data-testid="game-narrative"]');
      
      const loadTime = Date.now() - startTime;
      
      console.log(`Game page load time: ${loadTime}ms`);
      expect(loadTime).toBeLessThan(5000); // Should load within 5 seconds
    });

    test('Character creation page load time', async ({ page }) => {
      const startTime = Date.now();
      
      await page.goto('/character/create');
      await page.waitForLoadState('networkidle');
      
      const loadTime = Date.now() - startTime;
      
      console.log(`Character creation load time: ${loadTime}ms`);
      expect(loadTime).toBeLessThan(2000); // Should load within 2 seconds
    });
  });

  test.describe('AI Response Performance', () => {
    test('Game Master response time', async ({ page }) => {
      await page.goto('/game');
      
      // Mock AI response for consistent testing
      await page.route('**/functions/v1/gm-proxy', route => {
        setTimeout(() => {
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              narrative: 'Performance test response',
              imagePrompt: 'test scene'
            })
          });
        }, 2000); // Simulate 2 second response
      });
      
      const startTime = Date.now();
      
      await page.fill('[data-testid="action-input"]', 'Performance test action');
      await page.click('[data-testid="submit-action-button"]');
      
      // Wait for response to be displayed
      await page.waitForFunction(() => {
        const narrative = document.querySelector('[data-testid="game-narrative"]');
        return narrative?.textContent?.includes('Performance test response');
      });
      
      const responseTime = Date.now() - startTime;
      
      console.log(`GM response time: ${responseTime}ms`);
      expect(responseTime).toBeLessThan(10000); // Should respond within 10 seconds
    });

    test('Image generation performance', async ({ page }) => {
      await page.goto('/game');
      
      // Mock image generation
      await page.route('**/functions/v1/image-proxy', route => {
        setTimeout(() => {
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzMzMzMzMyIvPjx0ZXh0IHg9IjI1MCIgeT0iMTUwIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UGVyZm9ybWFuY2UgVGVzdDwvdGV4dD48L3N2Zz4='
            })
          });
        }, 5000); // Simulate 5 second image generation
      });
      
      const startTime = Date.now();
      
      await page.fill('[data-testid="action-input"]', 'Generate image test');
      await page.click('[data-testid="submit-action-button"]');
      
      // Wait for image to load
      await page.waitForSelector('[data-testid="scene-image"]');
      
      const imageTime = Date.now() - startTime;
      
      console.log(`Image generation time: ${imageTime}ms`);
      expect(imageTime).toBeLessThan(30000); // Should generate within 30 seconds
    });
  });

  test.describe('Memory Usage', () => {
    test('Memory usage during gameplay', async ({ page }) => {
      await page.goto('/game');
      
      // Get initial memory usage
      const initialMemory = await page.evaluate(() => {
        return (performance as any).memory?.usedJSHeapSize || 0;
      });
      
      // Simulate extended gameplay
      for (let i = 0; i < 10; i++) {
        await page.fill('[data-testid="action-input"]', `Action ${i}`);
        await page.click('[data-testid="submit-action-button"]');
        await page.waitForTimeout(500);
      }
      
      // Get final memory usage
      const finalMemory = await page.evaluate(() => {
        return (performance as any).memory?.usedJSHeapSize || 0;
      });
      
      const memoryIncrease = finalMemory - initialMemory;
      console.log(`Memory increase: ${memoryIncrease} bytes`);
      
      // Memory increase should be reasonable (less than 50MB)
      expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);
    });

    test('Memory cleanup after navigation', async ({ page }) => {
      // Load game page
      await page.goto('/game');
      
      // Simulate some activity
      await page.fill('[data-testid="action-input"]', 'Memory test');
      await page.click('[data-testid="submit-action-button"]');
      await page.waitForTimeout(1000);
      
      const gameMemory = await page.evaluate(() => {
        return (performance as any).memory?.usedJSHeapSize || 0;
      });
      
      // Navigate away
      await page.goto('/dashboard');
      await page.waitForTimeout(2000); // Allow cleanup time
      
      const dashboardMemory = await page.evaluate(() => {
        return (performance as any).memory?.usedJSHeapSize || 0;
      });
      
      console.log(`Game memory: ${gameMemory}, Dashboard memory: ${dashboardMemory}`);
      
      // Memory should not increase significantly after navigation
      expect(dashboardMemory).toBeLessThan(gameMemory * 1.5);
    });
  });

  test.describe('Network Performance', () => {
    test('Bundle size analysis', async ({ page }) => {
      const responses: any[] = [];
      
      page.on('response', response => {
        if (response.url().includes('.js') || response.url().includes('.css')) {
          responses.push({
            url: response.url(),
            size: response.headers()['content-length'] || 0
          });
        }
      });
      
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      
      const totalSize = responses.reduce((sum, response) => {
        return sum + parseInt(response.size || '0');
      }, 0);
      
      console.log(`Total bundle size: ${totalSize} bytes`);
      console.log('Individual files:', responses);
      
      // Total bundle should be reasonable (less than 2MB)
      expect(totalSize).toBeLessThan(2 * 1024 * 1024);
    });

    test('API response times', async ({ page }) => {
      const apiTimes: Record<string, number> = {};
      
      page.on('response', response => {
        if (response.url().includes('/functions/v1/')) {
          const timing = response.timing();
          apiTimes[response.url()] = timing.responseEnd - timing.requestStart;
        }
      });
      
      await page.goto('/game');
      
      // Trigger some API calls
      await page.fill('[data-testid="action-input"]', 'API performance test');
      await page.click('[data-testid="submit-action-button"]');
      
      await page.waitForTimeout(3000);
      
      console.log('API response times:', apiTimes);
      
      // Each API call should complete within reasonable time
      Object.values(apiTimes).forEach(time => {
        expect(time).toBeLessThan(10000); // 10 seconds max
      });
    });
  });

  test.describe('Rendering Performance', () => {
    test('Frame rate during animations', async ({ page }) => {
      await page.goto('/game');
      
      // Measure frame rate during UI updates
      const frameRate = await page.evaluate(() => {
        return new Promise<number>(resolve => {
          let frames = 0;
          const startTime = performance.now();
          
          function countFrame() {
            frames++;
            if (performance.now() - startTime < 1000) {
              requestAnimationFrame(countFrame);
            } else {
              resolve(frames);
            }
          }
          
          requestAnimationFrame(countFrame);
        });
      });
      
      console.log(`Frame rate: ${frameRate} FPS`);
      
      // Should maintain at least 30 FPS
      expect(frameRate).toBeGreaterThan(30);
    });

    test('DOM manipulation performance', async ({ page }) => {
      await page.goto('/game');
      
      const manipulationTime = await page.evaluate(() => {
        const startTime = performance.now();
        
        // Simulate DOM updates
        for (let i = 0; i < 1000; i++) {
          const div = document.createElement('div');
          div.textContent = `Test element ${i}`;
          document.body.appendChild(div);
          document.body.removeChild(div);
        }
        
        return performance.now() - startTime;
      });
      
      console.log(`DOM manipulation time: ${manipulationTime}ms`);
      
      // Should complete within reasonable time
      expect(manipulationTime).toBeLessThan(1000);
    });
  });

  test.describe('Stress Testing', () => {
    test('Rapid user actions', async ({ page }) => {
      await page.goto('/game');
      
      // Mock fast AI responses for stress testing
      await page.route('**/functions/v1/gm-proxy', route => {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            narrative: `Rapid response ${Date.now()}`,
            imagePrompt: 'rapid scene'
          })
        });
      });
      
      const startTime = Date.now();
      
      // Simulate rapid user actions
      for (let i = 0; i < 20; i++) {
        await page.fill('[data-testid="action-input"]', `Rapid action ${i}`);
        await page.click('[data-testid="submit-action-button"]');
        await page.waitForTimeout(100); // Very short delay
      }
      
      const totalTime = Date.now() - startTime;
      console.log(`20 rapid actions completed in: ${totalTime}ms`);
      
      // Should handle rapid actions without crashing
      await expect(page.locator('[data-testid="game-narrative"]')).toBeVisible();
      
      // Performance should be reasonable (less than 10 seconds for 20 actions)
      expect(totalTime).toBeLessThan(10000);
    });

    test('Long gaming session simulation', async ({ page }) => {
      await page.goto('/game');
      
      // Mock AI responses for session testing
      await page.route('**/functions/v1/gm-proxy', route => {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            narrative: `Session response ${Date.now()}`,
            imagePrompt: 'session scene'
          })
        });
      });
      
      const startTime = Date.now();
      const memorySnapshots: number[] = [];
      
      // Simulate a longer gaming session
      for (let i = 0; i < 50; i++) {
        await page.fill('[data-testid="action-input"]', `Session action ${i}`);
        await page.click('[data-testid="submit-action-button"]');
        await page.waitForTimeout(200);
        
        // Check memory periodically
        if (i % 10 === 0) {
          const memory = await page.evaluate(() => {
            return (performance as any).memory?.usedJSHeapSize || 0;
          });
          memorySnapshots.push(memory);
          console.log(`Memory at action ${i}: ${memory} bytes`);
        }
      }
      
      const sessionTime = Date.now() - startTime;
      console.log(`50-action session completed in: ${sessionTime}ms`);
      
      // Application should remain responsive
      await expect(page.locator('[data-testid="action-input"]')).toBeEnabled();
      
      // Memory should not grow excessively
      if (memorySnapshots.length > 1) {
        const memoryGrowth = memorySnapshots[memorySnapshots.length - 1] - memorySnapshots[0];
        console.log(`Total memory growth: ${memoryGrowth} bytes`);
        expect(memoryGrowth).toBeLessThan(100 * 1024 * 1024); // Less than 100MB growth
      }
    });

    test('Concurrent user simulation', async ({ browser }) => {
      // Simulate multiple users playing simultaneously
      const contexts = await Promise.all([
        browser.newContext(),
        browser.newContext(),
        browser.newContext()
      ]);
      
      const pages = await Promise.all(contexts.map(context => context.newPage()));
      
      // Setup each page
      for (const page of pages) {
        await page.goto('/game');
        await page.evaluate(() => {
          localStorage.setItem('supabase.auth.token', JSON.stringify({
            access_token: 'mock-token',
            user: { id: `user-${Math.random()}`, email: 'test@example.com' }
          }));
        });
        
        // Mock AI responses
        await page.route('**/functions/v1/gm-proxy', route => {
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              narrative: `Concurrent response ${Date.now()}`,
              imagePrompt: 'concurrent scene'
            })
          });
        });
      }
      
      const startTime = Date.now();
      
      // Simulate concurrent actions
      const actionPromises = pages.map(async (page, index) => {
        for (let i = 0; i < 10; i++) {
          await page.fill('[data-testid="action-input"]', `User ${index} action ${i}`);
          await page.click('[data-testid="submit-action-button"]');
          await page.waitForTimeout(300);
        }
      });
      
      await Promise.all(actionPromises);
      
      const totalTime = Date.now() - startTime;
      console.log(`Concurrent simulation completed in: ${totalTime}ms`);
      
      // All pages should still be responsive
      for (const page of pages) {
        await expect(page.locator('[data-testid="action-input"]')).toBeEnabled();
      }
      
      // Cleanup
      await Promise.all(contexts.map(context => context.close()));
    });

    test('Memory leak detection', async ({ page }) => {
      await page.goto('/game');
      
      // Get baseline memory
      const baselineMemory = await page.evaluate(() => {
        return (performance as any).memory?.usedJSHeapSize || 0;
      });
      
      // Perform actions that might cause memory leaks
      for (let cycle = 0; cycle < 5; cycle++) {
        // Navigate away and back
        await page.goto('/dashboard');
        await page.goto('/game');
        
        // Perform some actions
        for (let i = 0; i < 10; i++) {
          await page.fill('[data-testid="action-input"]', `Leak test ${cycle}-${i}`);
          await page.click('[data-testid="submit-action-button"]');
          await page.waitForTimeout(100);
        }
        
        // Force garbage collection if available
        await page.evaluate(() => {
          if ((window as any).gc) {
            (window as any).gc();
          }
        });
        
        const currentMemory = await page.evaluate(() => {
          return (performance as any).memory?.usedJSHeapSize || 0;
        });
        
        console.log(`Memory after cycle ${cycle}: ${currentMemory} bytes`);
      }
      
      // Final memory check
      const finalMemory = await page.evaluate(() => {
        return (performance as any).memory?.usedJSHeapSize || 0;
      });
      
      const memoryIncrease = finalMemory - baselineMemory;
      console.log(`Total memory increase: ${memoryIncrease} bytes`);
      
      // Memory increase should be reasonable
      expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024); // Less than 50MB
    });
  });

  test.describe('Real-world Performance Scenarios', () => {
    test('Peak usage simulation', async ({ page }) => {
      await page.goto('/game');
      
      // Simulate peak usage with various operations
      const operations = [
        () => page.fill('[data-testid="action-input"]', 'I explore the area'),
        () => page.click('[data-testid="submit-action-button"]'),
        () => page.click('[data-testid="character-info-button"]'),
        () => page.click('[data-testid="inventory-button"]'),
        () => page.click('[data-testid="settings-button"]'),
        () => page.keyboard.press('Escape') // Close modals
      ];
      
      const startTime = Date.now();
      
      // Perform random operations rapidly
      for (let i = 0; i < 100; i++) {
        const operation = operations[Math.floor(Math.random() * operations.length)];
        await operation();
        await page.waitForTimeout(50);
      }
      
      const totalTime = Date.now() - startTime;
      console.log(`Peak usage simulation completed in: ${totalTime}ms`);
      
      // Application should remain stable
      await expect(page.locator('[data-testid="game-interface"]')).toBeVisible();
      expect(totalTime).toBeLessThan(30000); // Should complete within 30 seconds
    });

    test('Network instability simulation', async ({ page }) => {
      await page.goto('/game');
      
      let requestCount = 0;
      
      // Simulate unstable network
      await page.route('**/functions/v1/gm-proxy', route => {
        requestCount++;
        
        if (requestCount % 3 === 0) {
          // Fail every 3rd request
          route.abort('failed');
        } else if (requestCount % 5 === 0) {
          // Slow response every 5th request
          setTimeout(() => {
            route.fulfill({
              status: 200,
              contentType: 'application/json',
              body: JSON.stringify({
                narrative: 'Slow network response',
                imagePrompt: 'network delay scene'
              })
            });
          }, 3000);
        } else {
          // Normal response
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              narrative: 'Normal network response',
              imagePrompt: 'normal scene'
            })
          });
        }
      });
      
      // Perform actions under network instability
      for (let i = 0; i < 10; i++) {
        await page.fill('[data-testid="action-input"]', `Network test ${i}`);
        await page.click('[data-testid="submit-action-button"]');
        
        // Wait for either success or error
        try {
          await page.waitForSelector('[data-testid="game-narrative"]:has-text("response")', { timeout: 5000 });
        } catch {
          // Check for error handling
          await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
          
          // Try retry if available
          const retryButton = page.locator('[data-testid="retry-button"]');
          if (await retryButton.isVisible()) {
            await retryButton.click();
          }
        }
        
        await page.waitForTimeout(500);
      }
      
      // Application should handle network issues gracefully
      await expect(page.locator('[data-testid="action-input"]')).toBeEnabled();
    });
  });
});