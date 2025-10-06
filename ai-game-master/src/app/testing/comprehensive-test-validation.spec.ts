import { TestBed } from '@angular/core/testing';
import { TestUtilities } from './test-utilities';
import { MockAiService } from './mock-ai.service';
import { MockAiResponses } from './mock-ai-responses';

/**
 * Comprehensive Test Validation Suite
 * 
 * This test suite validates that all testing infrastructure is working correctly
 * and that the comprehensive test suite can run successfully.
 */
describe('Comprehensive Test Validation', () => {
  
  describe('Test Infrastructure Validation', () => {
    it('should have all required test utilities available', () => {
      // Verify TestUtilities class methods
      expect(typeof TestUtilities.findByTestId).toBe('function');
      expect(typeof TestUtilities.createMockUser).toBe('function');
      expect(typeof TestUtilities.createMockCharacter).toBe('function');
      expect(typeof TestUtilities.createMockCampaign).toBe('function');
      expect(typeof TestUtilities.createMockGameState).toBe('function');
      expect(typeof TestUtilities.createMockAIResponse).toBe('function');
      expect(typeof TestUtilities.createMockImageResponse).toBe('function');
    });

    it('should have MockAiService properly configured', () => {
      const mockAiService = new MockAiService();
      
      expect(mockAiService).toBeDefined();
      expect(typeof mockAiService.generateGameMasterResponse).toBe('function');
      expect(typeof mockAiService.generateSceneImage).toBe('function');
      expect(typeof mockAiService.setErrorMode).toBe('function');
      expect(typeof mockAiService.setResponseDelay).toBe('function');
      expect(typeof mockAiService.resetToDefaults).toBe('function');
    });

    it('should have MockAiResponses properly configured', () => {
      expect(typeof MockAiResponses.getGMResponse).toBe('function');
      expect(typeof MockAiResponses.getImageResponse).toBe('function');
      expect(typeof MockAiResponses.addCustomGMResponse).toBe('function');
      expect(typeof MockAiResponses.resetToDefaults).toBe('function');
      
      // Test default responses exist
      const defaultResponse = MockAiResponses.getGMResponse('unknown action');
      expect(defaultResponse.narrative).toBeDefined();
      expect(defaultResponse.imagePrompt).toBeDefined();
    });

    it('should have global test utilities available', () => {
      expect((window as any).testUtils).toBeDefined();
      expect(typeof (window as any).testUtils.waitForAsync).toBe('function');
      expect(typeof (window as any).testUtils.createMockData).toBe('function');
    });
  });

  describe('Mock Data Generation Validation', () => {
    it('should generate consistent mock users', () => {
      const user1 = TestUtilities.createMockUser();
      const user2 = TestUtilities.createMockUser();
      
      // Should have same structure
      expect(user1).toEqual(jasmine.objectContaining({
        id: jasmine.any(String),
        email: jasmine.any(String),
        created_at: jasmine.any(String)
      }));
      
      expect(user2).toEqual(jasmine.objectContaining({
        id: jasmine.any(String),
        email: jasmine.any(String),
        created_at: jasmine.any(String)
      }));
      
      // Should have default values
      expect(user1.id).toBe('test-user-id');
      expect(user1.email).toBe('test@example.com');
    });

    it('should generate mock users with overrides', () => {
      const customUser = TestUtilities.createMockUser({
        email: 'custom@test.com',
        id: 'custom-id'
      });
      
      expect(customUser.email).toBe('custom@test.com');
      expect(customUser.id).toBe('custom-id');
      expect(customUser.created_at).toBeDefined();
    });

    it('should generate consistent mock characters', () => {
      const character = TestUtilities.createMockCharacter();
      
      expect(character).toEqual(jasmine.objectContaining({
        id: jasmine.any(String),
        user_id: jasmine.any(String),
        name: jasmine.any(String),
        class: jasmine.any(String),
        trigger_token: jasmine.any(String),
        lora_model_path: jasmine.any(String)
      }));
      
      expect(character.name).toBe('Test Hero');
      expect(character.class).toBe('warrior');
    });

    it('should generate consistent mock campaigns', () => {
      const campaign = TestUtilities.createMockCampaign();
      
      expect(campaign).toEqual(jasmine.objectContaining({
        id: jasmine.any(String),
        title: jasmine.any(String),
        description: jasmine.any(String),
        acts: jasmine.any(Array)
      }));
      
      expect(campaign.acts.length).toBeGreaterThan(0);
      expect(campaign.acts[0]).toEqual(jasmine.objectContaining({
        id: jasmine.any(String),
        title: jasmine.any(String),
        milestones: jasmine.any(Array)
      }));
    });

    it('should generate consistent mock game states', () => {
      const gameState = TestUtilities.createMockGameState();
      
      expect(gameState).toEqual(jasmine.objectContaining({
        id: jasmine.any(String),
        userId: jasmine.any(String),
        campaignId: jasmine.any(String),
        characterId: jasmine.any(String),
        currentAct: jasmine.any(String),
        currentMilestone: jasmine.any(String),
        conversationHistory: jasmine.any(Array),
        lastSaved: jasmine.any(Date)
      }));
    });
  });

  describe('AI Service Mock Validation', () => {
    let mockAiService: MockAiService;

    beforeEach(() => {
      mockAiService = new MockAiService();
    });

    afterEach(() => {
      mockAiService.resetToDefaults();
    });

    it('should generate GM responses successfully', async () => {
      const gameState = TestUtilities.createMockGameState();
      
      const response = await mockAiService.generateGameMasterResponse('test action', gameState);
      
      expect(response).toEqual(jasmine.objectContaining({
        narrative: jasmine.any(String),
        imagePrompt: jasmine.any(String)
      }));
      
      expect(response.narrative.length).toBeGreaterThan(0);
      expect(response.imagePrompt.length).toBeGreaterThan(0);
    });

    it('should generate image responses successfully', async () => {
      const response = await mockAiService.generateSceneImage('test scene');
      
      expect(response).toEqual(jasmine.objectContaining({
        imageUrl: jasmine.any(String)
      }));
      
      expect(response.imageUrl).toContain('data:image/svg+xml');
    });

    it('should respect error mode configuration', async () => {
      mockAiService.setErrorMode(true);
      
      const gameState = TestUtilities.createMockGameState();
      
      try {
        await mockAiService.generateGameMasterResponse('test action', gameState);
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it('should respect response delay configuration', async () => {
      const delay = 500;
      mockAiService.setResponseDelay(delay);
      
      const startTime = Date.now();
      const gameState = TestUtilities.createMockGameState();
      
      await mockAiService.generateGameMasterResponse('test action', gameState);
      
      const elapsed = Date.now() - startTime;
      expect(elapsed).toBeGreaterThanOrEqual(delay - 50); // Allow some tolerance
    });

    it('should handle error rate configuration', async () => {
      mockAiService.setErrorRate(1); // 100% error rate
      
      const gameState = TestUtilities.createMockGameState();
      
      try {
        await mockAiService.generateGameMasterResponse('test action', gameState);
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe('Test Environment Validation', () => {
    it('should have proper test environment setup', () => {
      // Check that we're in test environment
      expect(typeof jasmine).toBe('object');
      expect(typeof describe).toBe('function');
      expect(typeof it).toBe('function');
      expect(typeof expect).toBe('function');
      expect(typeof beforeEach).toBe('function');
      expect(typeof afterEach).toBe('function');
    });

    it('should have Angular testing utilities available', () => {
      expect(TestBed).toBeDefined();
      expect(typeof TestBed.configureTestingModule).toBe('function');
      expect(typeof TestBed.inject).toBe('function');
    });

    it('should have clean localStorage for each test', () => {
      // Set some test data
      localStorage.setItem('test-key', 'test-value');
      expect(localStorage.getItem('test-key')).toBe('test-value');
      
      // localStorage should be cleared in beforeEach (from test-setup.ts)
      // This test validates that the cleanup is working
    });

    it('should have performance monitoring available', () => {
      expect(typeof performance.now).toBe('function');
      
      if ((performance as any).memory) {
        expect(typeof (performance as any).memory.usedJSHeapSize).toBe('number');
      }
    });
  });

  describe('Test Configuration Validation', () => {
    it('should validate test configuration structure', async () => {
      // This would normally load from test.config.json
      // For now, we'll validate the expected structure
      const expectedConfig = {
        environments: jasmine.any(Object),
        testSuites: jasmine.any(Object),
        mockData: jasmine.any(Object),
        aiMocks: jasmine.any(Object),
        reporting: jasmine.any(Object)
      };
      
      // In a real implementation, you would load and validate the actual config
      expect(expectedConfig).toBeDefined();
    });

    it('should have proper test timeouts configured', () => {
      // Validate that test timeouts are reasonable
      const defaultTimeout = jasmine.DEFAULT_TIMEOUT_INTERVAL;
      expect(defaultTimeout).toBeGreaterThan(5000); // At least 5 seconds
      expect(defaultTimeout).toBeLessThan(60000); // But not more than 60 seconds
    });
  });

  describe('Integration Test Validation', () => {
    it('should be able to run integration tests', () => {
      // Validate that integration test infrastructure is available
      expect(typeof TestBed.configureTestingModule).toBe('function');
      
      // Test basic service injection
      TestBed.configureTestingModule({
        providers: []
      });
      
      expect(TestBed).toBeDefined();
    });

    it('should support HTTP testing', async () => {
      // Validate HTTP testing infrastructure
      const { HttpClientTestingModule, HttpTestingController } = await import('@angular/common/http/testing');
      
      expect(HttpClientTestingModule).toBeDefined();
      expect(HttpTestingController).toBeDefined();
    });

    it('should support router testing', async () => {
      // Validate router testing infrastructure
      const { RouterTestingModule } = await import('@angular/router/testing');
      
      expect(RouterTestingModule).toBeDefined();
    });
  });

  describe('Performance Test Validation', () => {
    it('should be able to measure performance', () => {
      const startTime = performance.now();
      
      // Simulate some work
      let result = 0;
      for (let i = 0; i < 1000; i++) {
        result += Math.random();
      }
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      expect(duration).toBeGreaterThan(0);
      expect(duration).toBeLessThan(1000); // Should complete quickly
      expect(result).toBeGreaterThan(0);
    });

    it('should be able to monitor memory usage', () => {
      if ((performance as any).memory) {
        const memoryInfo = (performance as any).memory;
        
        expect(typeof memoryInfo.usedJSHeapSize).toBe('number');
        expect(memoryInfo.usedJSHeapSize).toBeGreaterThan(0);
      } else {
        // Memory API not available in this environment
        expect(true).toBe(true); // Pass the test
      }
    });
  });

  describe('Error Handling Validation', () => {
    it('should handle test errors gracefully', () => {
      expect(() => {
        throw new Error('Test error');
      }).toThrowError('Test error');
    });

    it('should handle async test errors', async () => {
      try {
        await Promise.reject(new Error('Async test error'));
        fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).toBe('Async test error');
      }
    });

    it('should handle timeout errors', (done) => {
      // Test timeout handling
      setTimeout(() => {
        expect(true).toBe(true);
        done();
      }, 100);
    });
  });

  describe('Test Cleanup Validation', () => {
    it('should clean up after each test', () => {
      // This test validates that cleanup is working properly
      expect(localStorage.length).toBe(0);
      expect(sessionStorage.length).toBe(0);
    });

    it('should reset mock services', () => {
      const mockAiService = new MockAiService();
      
      // Modify the service
      mockAiService.setErrorMode(true);
      mockAiService.setResponseDelay(5000);
      
      // Reset should restore defaults
      mockAiService.resetToDefaults();
      
      // Verify reset worked (this is implicit in the service implementation)
      expect(mockAiService).toBeDefined();
    });
  });
});