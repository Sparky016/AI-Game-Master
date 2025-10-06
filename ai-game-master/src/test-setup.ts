import 'zone.js/testing';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting
} from '@angular/platform-browser-dynamic/testing';

// Initialize the Angular testing environment
getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting()
);

// Global test configuration
beforeEach(() => {
  // Reset any global state before each test
  localStorage.clear();
  sessionStorage.clear();
  
  // Reset any global variables or services
  if ((window as any).mockAiService) {
    (window as any).mockAiService.resetToDefaults();
  }
});

// Global error handler for tests
window.addEventListener('error', (event) => {
  console.error('Unhandled error in test:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection in test:', event.reason);
});

// Mock console methods for cleaner test output
const originalConsole = { ...console };

beforeAll(() => {
  // Suppress console.log in tests unless explicitly needed
  spyOn(console, 'log').and.stub();
  spyOn(console, 'info').and.stub();
  
  // Keep error and warn for debugging
  spyOn(console, 'error').and.callFake((...args) => {
    if (args[0]?.includes?.('test')) {
      originalConsole.error(...args);
    }
  });
  
  spyOn(console, 'warn').and.callFake((...args) => {
    if (args[0]?.includes?.('test')) {
      originalConsole.warn(...args);
    }
  });
});

// Global test utilities
(window as any).testUtils = {
  // Utility to wait for async operations
  waitForAsync: () => new Promise(resolve => setTimeout(resolve, 0)),
  
  // Utility to create mock data
  createMockData: (type: string, overrides: any = {}) => {
    const mockData: Record<string, any> = {
      user: {
        id: 'test-user-id',
        email: 'test@example.com',
        created_at: new Date().toISOString()
      },
      character: {
        id: 'test-character-id',
        name: 'Test Hero',
        class: 'warrior',
        user_id: 'test-user-id'
      },
      campaign: {
        id: 'test-campaign-id',
        title: 'Test Campaign',
        description: 'A test campaign'
      },
      gameState: {
        id: 'test-game-state-id',
        userId: 'test-user-id',
        campaignId: 'test-campaign-id',
        characterId: 'test-character-id',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        conversationHistory: [],
        lastSaved: new Date()
      }
    };
    
    return { ...mockData[type], ...overrides };
  }
};

// Performance monitoring for tests
let testStartTime: number;

beforeEach(() => {
  testStartTime = performance.now();
});

afterEach(() => {
  const testDuration = performance.now() - testStartTime;
  if (testDuration > 5000) { // Warn if test takes longer than 5 seconds
    console.warn(`Slow test detected: ${testDuration.toFixed(2)}ms`);
  }
});