import { TestUtilities } from './test-utilities';
import { MockAiService } from './mock-ai.service';
import { MockAiResponses } from './mock-ai-responses';

describe('Test Infrastructure', () => {
  describe('TestUtilities', () => {
    it('should create mock user with default values', () => {
      const mockUser = TestUtilities.createMockUser();
      
      expect(mockUser.id).toBe('test-user-id');
      expect(mockUser.email).toBe('test@example.com');
      expect(mockUser.created_at).toBeDefined();
    });

    it('should create mock user with overrides', () => {
      const overrides = { email: 'custom@example.com', id: 'custom-id' };
      const mockUser = TestUtilities.createMockUser(overrides);
      
      expect(mockUser.id).toBe('custom-id');
      expect(mockUser.email).toBe('custom@example.com');
    });

    it('should create mock character with default values', () => {
      const mockCharacter = TestUtilities.createMockCharacter();
      
      expect(mockCharacter.id).toBe('test-character-id');
      expect(mockCharacter.name).toBe('Test Hero');
      expect(mockCharacter.class).toBe('warrior');
    });

    it('should create mock campaign with default values', () => {
      const mockCampaign = TestUtilities.createMockCampaign();
      
      expect(mockCampaign.id).toBe('test-campaign-id');
      expect(mockCampaign.title).toBe('Test Campaign');
      expect(mockCampaign.acts).toBeDefined();
      expect(mockCampaign.acts.length).toBeGreaterThan(0);
    });

    it('should create mock game state with default values', () => {
      const mockGameState = TestUtilities.createMockGameState();
      
      expect(mockGameState.id).toBe('test-game-state-id');
      expect(mockGameState.userId).toBe('test-user-id');
      expect(mockGameState.campaignId).toBe('test-campaign-id');
      expect(mockGameState.characterId).toBe('test-character-id');
    });

    it('should create mock AI response', () => {
      const mockResponse = TestUtilities.createMockAIResponse();
      
      expect(mockResponse.narrative).toBeDefined();
      expect(mockResponse.imagePrompt).toBeDefined();
    });

    it('should create mock image response', () => {
      const mockImageResponse = TestUtilities.createMockImageResponse();
      
      expect(mockImageResponse.imageUrl).toBeDefined();
      expect(mockImageResponse.imageUrl).toContain('data:image/svg+xml');
    });
  });

  describe('MockAiResponses', () => {
    beforeEach(() => {
      MockAiResponses.resetToDefaults();
    });

    it('should return appropriate GM response for "look around"', () => {
      const response = MockAiResponses.getGMResponse('look around');
      
      expect(response.narrative).toContain('wasteland');
      expect(response.imagePrompt).toContain('post-apocalyptic');
    });

    it('should return appropriate GM response for "examine artifact"', () => {
      const response = MockAiResponses.getGMResponse('examine artifact');
      
      expect(response.narrative).toContain('artifact');
      expect(response.imagePrompt).toContain('glowing');
    });

    it('should return default response for unknown action', () => {
      const response = MockAiResponses.getGMResponse('unknown action');
      
      expect(response.narrative).toContain('assess your situation');
      expect(response.imagePrompt).toContain('character in contemplative pose');
    });

    it('should return appropriate image response for wasteland prompt', () => {
      const response = MockAiResponses.getImageResponse('desolate wasteland scene');
      
      expect(response.imageUrl).toContain('data:image/svg+xml');
    });

    it('should return appropriate image response for artifact prompt', () => {
      const response = MockAiResponses.getImageResponse('glowing artifact scene');
      
      expect(response.imageUrl).toContain('data:image/svg+xml');
    });

    it('should allow adding custom responses', () => {
      const customResponse = {
        narrative: 'Custom test narrative',
        imagePrompt: 'custom test scene'
      };
      
      MockAiResponses.addCustomGMResponse('custom test', customResponse);
      
      const response = MockAiResponses.getGMResponse('custom test action');
      expect(response).toEqual(customResponse);
    });

    it('should reset to defaults correctly', () => {
      // Add custom response
      MockAiResponses.addCustomGMResponse('temp', {
        narrative: 'temp',
        imagePrompt: 'temp'
      });
      
      // Reset
      MockAiResponses.resetToDefaults();
      
      // Should return default for unknown action
      const response = MockAiResponses.getGMResponse('temp');
      expect(response.narrative).toContain('assess your situation');
    });
  });

  describe('MockAiService', () => {
    let mockAiService: MockAiService;

    beforeEach(() => {
      mockAiService = new MockAiService();
    });

    afterEach(() => {
      mockAiService.resetToDefaults();
    });

    it('should generate GM response successfully', async () => {
      const gameState = TestUtilities.createMockGameState();
      
      const response = await mockAiService.generateGameMasterResponse('test action', gameState);
      
      expect(response.narrative).toBeDefined();
      expect(response.imagePrompt).toBeDefined();
    });

    it('should generate scene image successfully', async () => {
      const response = await mockAiService.generateSceneImage('test scene');
      
      expect(response.imageUrl).toBeDefined();
    });

    it('should simulate errors when configured', async () => {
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

    it('should generate multiple responses', async () => {
      const actions = ['action 1', 'action 2', 'action 3'];
      const gameState = TestUtilities.createMockGameState();
      
      const responses = await mockAiService.generateMultipleResponses(actions, gameState);
      
      expect(responses.length).toBe(3);
      responses.forEach(response => {
        expect(response.narrative).toBeDefined();
        expect(response.imagePrompt).toBeDefined();
      });
    });

    it('should generate response sequence', (done) => {
      const actions = ['action 1', 'action 2'];
      const gameState = TestUtilities.createMockGameState();
      const responses: any[] = [];
      
      mockAiService.generateResponseSequence(actions, gameState).subscribe({
        next: response => {
          responses.push(response);
        },
        complete: () => {
          expect(responses.length).toBe(2);
          done();
        }
      });
    });
  });

  describe('Test Environment', () => {
    it('should have access to global test utilities', () => {
      expect((window as any).testUtils).toBeDefined();
      expect((window as any).testUtils.waitForAsync).toBeDefined();
      expect((window as any).testUtils.createMockData).toBeDefined();
    });

    it('should create mock data through global utilities', () => {
      const mockUser = (window as any).testUtils.createMockData('user');
      
      expect(mockUser.id).toBe('test-user-id');
      expect(mockUser.email).toBe('test@example.com');
    });

    it('should create mock data with overrides through global utilities', () => {
      const mockUser = (window as any).testUtils.createMockData('user', { email: 'override@test.com' });
      
      expect(mockUser.email).toBe('override@test.com');
    });
  });
});