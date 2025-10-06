import { test, expect } from '@playwright/test';

test.describe('Complete User Workflows', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('User Registration and Login Flow', async ({ page }) => {
    // Navigate to registration
    await page.click('text=Register');
    
    // Fill registration form
    const testEmail = `test${Date.now()}@example.com`;
    await page.fill('[data-testid="email-input"]', testEmail);
    await page.fill('[data-testid="password-input"]', 'TestPassword123!');
    await page.fill('[data-testid="confirm-password-input"]', 'TestPassword123!');
    
    // Submit registration
    await page.click('[data-testid="register-button"]');
    
    // Should redirect to login or dashboard
    await expect(page).toHaveURL(/\/(login|dashboard)/);
    
    // If redirected to login, perform login
    if (page.url().includes('/login')) {
      await page.fill('[data-testid="email-input"]', testEmail);
      await page.fill('[data-testid="password-input"]', 'TestPassword123!');
      await page.click('[data-testid="login-button"]');
    }
    
    // Should be authenticated and see dashboard
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
  });

  test('Character Creation Workflow', async ({ page }) => {
    // Login first (using mock auth for testing)
    await page.evaluate(() => {
      localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-id', email: 'test@example.com' }
      }));
    });
    
    await page.reload();
    
    // Navigate to character creation
    await page.click('[data-testid="create-character-button"]');
    
    // Fill character form
    await page.fill('[data-testid="character-name-input"]', 'Test Hero');
    await page.selectOption('[data-testid="character-class-select"]', 'warrior');
    
    // Submit character creation
    await page.click('[data-testid="create-character-submit"]');
    
    // Should see character in list
    await expect(page.locator('[data-testid="character-list"]')).toContainText('Test Hero');
  });

  test('Campaign Selection and Game Start Workflow', async ({ page }) => {
    // Setup authenticated user with character
    await page.evaluate(() => {
      localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-id', email: 'test@example.com' }
      }));
      localStorage.setItem('user-characters', JSON.stringify([
        { id: 'char-1', name: 'Test Hero', class: 'warrior' }
      ]));
    });
    
    await page.reload();
    
    // Navigate to campaign selection
    await page.click('[data-testid="select-campaign-button"]');
    
    // Select a campaign
    await page.click('[data-testid="campaign-chrono-waste"]');
    
    // Select character
    await page.click('[data-testid="character-select-char-1"]');
    
    // Start game
    await page.click('[data-testid="start-game-button"]');
    
    // Should see game interface
    await expect(page.locator('[data-testid="game-narrative"]')).toBeVisible();
    await expect(page.locator('[data-testid="action-input"]')).toBeVisible();
  });

  test('Complete Gameplay Loop', async ({ page }) => {
    // Setup game state
    await page.evaluate(() => {
      localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-id', email: 'test@example.com' }
      }));
      localStorage.setItem('current-game-state', JSON.stringify({
        campaignId: 'chrono-waste',
        characterId: 'char-1',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1'
      }));
    });
    
    await page.goto('/game');
    
    // Wait for initial narrative to load
    await expect(page.locator('[data-testid="game-narrative"]')).toBeVisible();
    
    // Enter an action
    await page.fill('[data-testid="action-input"]', 'I look around carefully');
    await page.click('[data-testid="submit-action-button"]');
    
    // Should show loading state
    await expect(page.locator('[data-testid="loading-indicator"]')).toBeVisible();
    
    // Should update narrative (with mock response)
    await expect(page.locator('[data-testid="game-narrative"]')).toContainText('You examine');
    
    // Should show image loading
    await expect(page.locator('[data-testid="scene-image-loading"]')).toBeVisible();
  });

  test('Game State Persistence and Restoration', async ({ page }) => {
    // Setup initial game state
    await page.evaluate(() => {
      localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-id', email: 'test@example.com' }
      }));
    });
    
    await page.goto('/game');
    
    // Play some actions to create state
    await page.fill('[data-testid="action-input"]', 'I explore the area');
    await page.click('[data-testid="submit-action-button"]');
    
    // Wait for response
    await page.waitForTimeout(2000);
    
    // Navigate away and back
    await page.goto('/dashboard');
    await page.goto('/game');
    
    // Should restore previous state
    await expect(page.locator('[data-testid="game-narrative"]')).toContainText('explore');
  });

  test('Error Handling and Recovery', async ({ page }) => {
    // Setup authenticated state
    await page.evaluate(() => {
      localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-id', email: 'test@example.com' }
      }));
    });
    
    await page.goto('/game');
    
    // Simulate network error by intercepting requests
    await page.route('**/functions/v1/gm-proxy', route => {
      route.abort('failed');
    });
    
    // Try to submit action
    await page.fill('[data-testid="action-input"]', 'Test action');
    await page.click('[data-testid="submit-action-button"]');
    
    // Should show error message
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    
    // Should show retry button
    await expect(page.locator('[data-testid="retry-button"]')).toBeVisible();
    
    // Test retry functionality
    await page.unroute('**/functions/v1/gm-proxy');
    await page.route('**/functions/v1/gm-proxy', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          narrative: 'Recovery successful! The connection has been restored.',
          imagePrompt: 'recovered scene'
        })
      });
    });
    
    await page.click('[data-testid="retry-button"]');
    
    // Should show success after retry
    await expect(page.locator('[data-testid="game-narrative"]')).toContainText('Recovery successful');
    await expect(page.locator('[data-testid="error-message"]')).not.toBeVisible();
  });

  test('Multiple Character Management Workflow', async ({ page }) => {
    // Setup authenticated state
    await page.evaluate(() => {
      localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-id', email: 'test@example.com' }
      }));
    });
    
    await page.goto('/character/create');
    
    // Create first character
    await page.fill('[data-testid="character-name-input"]', 'Warrior Hero');
    await page.selectOption('[data-testid="character-class-select"]', 'warrior');
    await page.click('[data-testid="create-character-submit"]');
    
    // Should redirect to character list
    await expect(page.locator('[data-testid="character-list"]')).toContainText('Warrior Hero');
    
    // Create second character
    await page.click('[data-testid="create-new-character-button"]');
    await page.fill('[data-testid="character-name-input"]', 'Mage Scholar');
    await page.selectOption('[data-testid="character-class-select"]', 'mage');
    await page.click('[data-testid="create-character-submit"]');
    
    // Should show both characters
    await expect(page.locator('[data-testid="character-list"]')).toContainText('Warrior Hero');
    await expect(page.locator('[data-testid="character-list"]')).toContainText('Mage Scholar');
    
    // Select different character for new game
    await page.click('[data-testid="select-campaign-button"]');
    await page.click('[data-testid="campaign-chrono-waste"]');
    await page.click('[data-testid="character-select-mage-scholar"]');
    await page.click('[data-testid="start-game-button"]');
    
    // Should start game with selected character
    await expect(page.locator('[data-testid="character-info"]')).toContainText('Mage Scholar');
  });

  test('Campaign Progress Tracking', async ({ page }) => {
    // Setup authenticated state with existing progress
    await page.evaluate(() => {
      localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-id', email: 'test@example.com' }
      }));
      localStorage.setItem('campaign-progress', JSON.stringify({
        'chrono-waste': {
          currentAct: 'act-1',
          currentMilestone: 'milestone-2',
          completedMilestones: ['milestone-1'],
          lastPlayedAt: new Date().toISOString()
        }
      }));
    });
    
    await page.goto('/campaign/select');
    
    // Should show progress indicator
    await expect(page.locator('[data-testid="campaign-progress-chrono-waste"]')).toBeVisible();
    await expect(page.locator('[data-testid="campaign-progress-chrono-waste"]')).toContainText('Act 1');
    
    // Continue existing campaign
    await page.click('[data-testid="continue-campaign-chrono-waste"]');
    
    // Should load at correct milestone
    await expect(page.locator('[data-testid="current-milestone"]')).toContainText('milestone-2');
    
    // Complete an action to progress
    await page.fill('[data-testid="action-input"]', 'I complete the current objective');
    await page.click('[data-testid="submit-action-button"]');
    
    // Mock milestone completion
    await page.route('**/functions/v1/gm-proxy', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          narrative: 'Congratulations! You have completed this milestone and can now proceed to the next challenge.',
          imagePrompt: 'milestone completion scene'
        })
      });
    });
    
    // Should show milestone completion
    await expect(page.locator('[data-testid="milestone-complete-notification"]')).toBeVisible();
  });

  test('Accessibility and Keyboard Navigation', async ({ page }) => {
    await page.goto('/');
    
    // Test keyboard navigation
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('data-testid', 'login-link');
    
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/login/);
    
    // Test form accessibility
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('data-testid', 'email-input');
    
    await page.keyboard.type('test@example.com');
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('data-testid', 'password-input');
    
    // Test ARIA labels and roles
    const emailInput = page.locator('[data-testid="email-input"]');
    await expect(emailInput).toHaveAttribute('aria-label');
    await expect(emailInput).toHaveAttribute('type', 'email');
    
    const passwordInput = page.locator('[data-testid="password-input"]');
    await expect(passwordInput).toHaveAttribute('aria-label');
    await expect(passwordInput).toHaveAttribute('type', 'password');
    
    // Test screen reader announcements
    const submitButton = page.locator('[data-testid="login-button"]');
    await expect(submitButton).toHaveAttribute('aria-describedby');
  });

  test('Offline Capability and Service Worker', async ({ page }) => {
    await page.goto('/');
    
    // Check if service worker is registered
    const swRegistered = await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.register('/sw.js');
        return !!registration;
      }
      return false;
    });
    
    expect(swRegistered).toBe(true);
    
    // Test offline functionality
    await page.context().setOffline(true);
    
    // Should show offline indicator
    await expect(page.locator('[data-testid="offline-indicator"]')).toBeVisible();
    
    // Should still be able to view cached content
    await page.reload();
    await expect(page.locator('body')).toBeVisible();
    
    // Restore online
    await page.context().setOffline(false);
    await expect(page.locator('[data-testid="offline-indicator"]')).not.toBeVisible();
  });
});