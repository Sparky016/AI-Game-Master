import { test, expect, devices } from '@playwright/test';

const browsers = [
  { name: 'Chrome', device: devices['Desktop Chrome'] },
  { name: 'Firefox', device: devices['Desktop Firefox'] },
  { name: 'Safari', device: devices['Desktop Safari'] },
  { name: 'Edge', device: devices['Desktop Edge'] }
];

const mobileDevices = [
  { name: 'iPhone', device: devices['iPhone 12'] },
  { name: 'Android', device: devices['Pixel 5'] },
  { name: 'iPad', device: devices['iPad Pro'] }
];

test.describe('Cross-Browser Compatibility', () => {
  
  test.describe('Desktop Browsers', () => {
    browsers.forEach(({ name, device }) => {
      test(`${name} - Basic functionality`, async ({ browser }) => {
        const context = await browser.newContext(device);
        const page = await context.newPage();
        
        await page.goto('/');
        
        // Test basic page load
        await expect(page.locator('body')).toBeVisible();
        
        // Test navigation
        await page.click('[data-testid="login-link"]');
        await expect(page).toHaveURL(/\/login/);
        
        // Test form interactions
        await page.fill('[data-testid="email-input"]', 'test@example.com');
        await page.fill('[data-testid="password-input"]', 'password123');
        
        // Verify form values are retained
        await expect(page.locator('[data-testid="email-input"]')).toHaveValue('test@example.com');
        
        await context.close();
      });

      test(`${name} - Game interface responsiveness`, async ({ browser }) => {
        const context = await browser.newContext(device);
        const page = await context.newPage();
        
        // Setup authenticated state
        await page.goto('/');
        await page.evaluate(() => {
          localStorage.setItem('supabase.auth.token', JSON.stringify({
            access_token: 'mock-token',
            user: { id: 'test-user', email: 'test@example.com' }
          }));
        });
        
        await page.goto('/game');
        
        // Test game interface elements
        await expect(page.locator('[data-testid="game-narrative"]')).toBeVisible();
        await expect(page.locator('[data-testid="action-input"]')).toBeVisible();
        await expect(page.locator('[data-testid="submit-action-button"]')).toBeVisible();
        
        // Test input functionality
        await page.fill('[data-testid="action-input"]', 'Test action');
        await expect(page.locator('[data-testid="action-input"]')).toHaveValue('Test action');
        
        await context.close();
      });

      test(`${name} - CSS and styling consistency`, async ({ browser }) => {
        const context = await browser.newContext(device);
        const page = await context.newPage();
        
        await page.goto('/');
        
        // Test critical styling elements
        const header = page.locator('header');
        await expect(header).toBeVisible();
        
        // Check if CSS is loaded properly
        const headerBg = await header.evaluate(el => getComputedStyle(el).backgroundColor);
        expect(headerBg).not.toBe('rgba(0, 0, 0, 0)'); // Should have background color
        
        // Test responsive design elements
        const mainContent = page.locator('main');
        await expect(mainContent).toBeVisible();
        
        await context.close();
      });
    });
  });

  test.describe('Mobile Devices', () => {
    mobileDevices.forEach(({ name, device }) => {
      test(`${name} - Touch interactions`, async ({ browser }) => {
        const context = await browser.newContext(device);
        const page = await context.newPage();
        
        await page.goto('/');
        
        // Test touch navigation
        await page.tap('[data-testid="login-link"]');
        await expect(page).toHaveURL(/\/login/);
        
        // Test form interactions on mobile
        await page.tap('[data-testid="email-input"]');
        await page.fill('[data-testid="email-input"]', 'mobile@test.com');
        
        // Test mobile keyboard behavior
        await expect(page.locator('[data-testid="email-input"]')).toBeFocused();
        
        await context.close();
      });

      test(`${name} - Viewport and responsive layout`, async ({ browser }) => {
        const context = await browser.newContext(device);
        const page = await context.newPage();
        
        await page.goto('/');
        
        // Check viewport meta tag
        const viewportMeta = await page.locator('meta[name="viewport"]').getAttribute('content');
        expect(viewportMeta).toContain('width=device-width');
        
        // Test responsive navigation
        const navMenu = page.locator('[data-testid="mobile-menu"]');
        if (await navMenu.isVisible()) {
          await navMenu.tap();
          await expect(page.locator('[data-testid="nav-items"]')).toBeVisible();
        }
        
        await context.close();
      });

      test(`${name} - Game interface on mobile`, async ({ browser }) => {
        const context = await browser.newContext(device);
        const page = await context.newPage();
        
        // Setup game state
        await page.goto('/');
        await page.evaluate(() => {
          localStorage.setItem('supabase.auth.token', JSON.stringify({
            access_token: 'mock-token',
            user: { id: 'test-user', email: 'test@example.com' }
          }));
        });
        
        await page.goto('/game');
        
        // Test mobile game interface
        await expect(page.locator('[data-testid="game-narrative"]')).toBeVisible();
        
        // Test mobile input handling
        await page.tap('[data-testid="action-input"]');
        await page.fill('[data-testid="action-input"]', 'Mobile test action');
        
        // Test mobile button interactions
        await page.tap('[data-testid="submit-action-button"]');
        
        await context.close();
      });
    });
  });

  test.describe('Feature Support Detection', () => {
    test('Local Storage support', async ({ page }) => {
      await page.goto('/');
      
      const hasLocalStorage = await page.evaluate(() => {
        try {
          localStorage.setItem('test', 'value');
          localStorage.removeItem('test');
          return true;
        } catch {
          return false;
        }
      });
      
      expect(hasLocalStorage).toBe(true);
    });

    test('WebGL support for potential future features', async ({ page }) => {
      await page.goto('/');
      
      const hasWebGL = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        return !!gl;
      });
      
      // WebGL support is nice to have but not required
      console.log(`WebGL support: ${hasWebGL}`);
    });

    test('Service Worker support', async ({ page }) => {
      await page.goto('/');
      
      const hasServiceWorker = await page.evaluate(() => {
        return 'serviceWorker' in navigator;
      });
      
      expect(hasServiceWorker).toBe(true);
    });

    test('Fetch API support', async ({ page }) => {
      await page.goto('/');
      
      const hasFetch = await page.evaluate(() => {
        return typeof fetch !== 'undefined';
      });
      
      expect(hasFetch).toBe(true);
    });
  });

  test.describe('Performance Across Browsers', () => {
    test('Page load performance', async ({ page }) => {
      const startTime = Date.now();
      
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      
      const loadTime = Date.now() - startTime;
      
      // Should load within 5 seconds
      expect(loadTime).toBeLessThan(5000);
    });

    test('JavaScript execution performance', async ({ page }) => {
      await page.goto('/');
      
      const executionTime = await page.evaluate(() => {
        const start = performance.now();
        
        // Simulate some JavaScript work
        let result = 0;
        for (let i = 0; i < 100000; i++) {
          result += Math.random();
        }
        
        return performance.now() - start;
      });
      
      // Should execute within reasonable time
      expect(executionTime).toBeLessThan(1000);
    });
  });
});