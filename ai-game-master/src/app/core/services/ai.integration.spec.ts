import { TestBed } from '@angular/core/testing';
import { AiService, GameMasterRequest, ImageGenerationRequest } from './ai.service';

describe('AiService Integration Tests', () => {
  let service: AiService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AiService);
  });

  describe('Service Initialization', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should have supabase client initialized', () => {
      expect((service as any).supabase).toBeTruthy();
    });
  });

  describe('Request Validation', () => {
    it('should validate GameMasterRequest structure', () => {
      const validRequest: GameMasterRequest = {
        action: 'I explore the area',
        gameState: {
          campaignId: 'test-campaign',
          currentAct: 'test-act',
          currentMilestone: 'test-milestone',
          characterId: 'test-character'
        },
        conversationHistory: [
          {
            role: 'user',
            content: 'Previous action',
            timestamp: '2024-01-01T00:00:00Z'
          }
        ]
      };

      expect(validRequest.action).toBeTruthy();
      expect(validRequest.gameState.campaignId).toBeTruthy();
      expect(validRequest.gameState.currentAct).toBeTruthy();
      expect(validRequest.gameState.currentMilestone).toBeTruthy();
      expect(validRequest.gameState.characterId).toBeTruthy();
      expect(Array.isArray(validRequest.conversationHistory)).toBe(true);
    });

    it('should validate ImageGenerationRequest structure', () => {
      const validRequest: ImageGenerationRequest = {
        imagePrompt: 'A mysterious forest scene',
        characterId: 'test-character'
      };

      expect(validRequest.imagePrompt).toBeTruthy();
      expect(validRequest.characterId).toBeTruthy();

      const validRequestWithoutCharacter: ImageGenerationRequest = {
        imagePrompt: 'A desolate wasteland'
      };

      expect(validRequestWithoutCharacter.imagePrompt).toBeTruthy();
      expect(validRequestWithoutCharacter.characterId).toBeUndefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors gracefully', (done) => {
      // Mock a network failure by overriding the supabase client
      const mockSupabase = {
        functions: {
          invoke: jasmine.createSpy('invoke').and.returnValue(
            Promise.reject(new Error('Network error'))
          )
        }
      };
      (service as any).supabase = mockSupabase;

      const testRequest: GameMasterRequest = {
        action: 'test action',
        gameState: {
          campaignId: 'test',
          currentAct: 'test',
          currentMilestone: 'test',
          characterId: 'test'
        },
        conversationHistory: []
      };

      service.processGameMasterAction(testRequest).subscribe({
        next: () => done.fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toBe('Failed to process action with AI Game Master');
          done();
        }
      });
    });

    it('should handle timeout errors', (done) => {
      // Mock a timeout by returning a promise that never resolves
      const mockSupabase = {
        functions: {
          invoke: jasmine.createSpy('invoke').and.returnValue(
            new Promise(() => {}) // Never resolves
          )
        }
      };
      (service as any).supabase = mockSupabase;

      const testRequest: GameMasterRequest = {
        action: 'test action',
        gameState: {
          campaignId: 'test',
          currentAct: 'test',
          currentMilestone: 'test',
          characterId: 'test'
        },
        conversationHistory: []
      };

      service.processGameMasterAction(testRequest).subscribe({
        next: () => done.fail('Should have timed out'),
        error: (error) => {
          expect(error.message).toBe('Failed to process action with AI Game Master');
          done();
        }
      });
    });
  });

  describe('Response Processing', () => {
    it('should process valid GM response correctly', (done) => {
      const mockResponse = {
        narrative: 'You find yourself in a mysterious forest.',
        imagePrompt: 'A dark forest with ancient trees and mystical fog'
      };

      const mockSupabase = {
        functions: {
          invoke: jasmine.createSpy('invoke').and.returnValue(
            Promise.resolve({ data: mockResponse, error: null })
          )
        }
      };
      (service as any).supabase = mockSupabase;

      const testRequest: GameMasterRequest = {
        action: 'I look around',
        gameState: {
          campaignId: 'test',
          currentAct: 'test',
          currentMilestone: 'test',
          characterId: 'test'
        },
        conversationHistory: []
      };

      service.processGameMasterAction(testRequest).subscribe({
        next: (response) => {
          expect(response.narrative).toBe(mockResponse.narrative);
          expect(response.imagePrompt).toBe(mockResponse.imagePrompt);
          expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('gm-proxy', {
            body: testRequest
          });
          done();
        },
        error: (err) => done.fail(err)
      });
    });

    it('should process valid image response correctly', (done) => {
      const mockResponse = {
        imageUrl: 'http://localhost:8188/view?filename=test-image.png'
      };

      const mockSupabase = {
        functions: {
          invoke: jasmine.createSpy('invoke').and.returnValue(
            Promise.resolve({ data: mockResponse, error: null })
          )
        }
      };
      (service as any).supabase = mockSupabase;

      const testRequest: ImageGenerationRequest = {
        imagePrompt: 'A mysterious castle',
        characterId: 'test-character'
      };

      service.generateSceneImage(testRequest).subscribe({
        next: (response) => {
          expect(response.imageUrl).toBe(mockResponse.imageUrl);
          expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('image-proxy', {
            body: testRequest
          });
          done();
        },
        error: (err) => done.fail(err)
      });
    });
  });

  describe('Conversation History Management', () => {
    it('should handle empty conversation history', (done) => {
      const mockResponse = {
        narrative: 'The adventure begins.',
        imagePrompt: 'A starting scene'
      };

      const mockSupabase = {
        functions: {
          invoke: jasmine.createSpy('invoke').and.returnValue(
            Promise.resolve({ data: mockResponse, error: null })
          )
        }
      };
      (service as any).supabase = mockSupabase;

      const testRequest: GameMasterRequest = {
        action: 'Start the game',
        gameState: {
          campaignId: 'new-campaign',
          currentAct: 'act-1',
          currentMilestone: 'milestone-1',
          characterId: 'new-character'
        },
        conversationHistory: []
      };

      service.processGameMasterAction(testRequest).subscribe({
        next: (response) => {
          expect(response).toEqual(mockResponse);
          const calledWith = mockSupabase.functions.invoke.calls.argsFor(0)[1];
          expect(calledWith.body.conversationHistory).toEqual([]);
          done();
        },
        error: (err) => done.fail(err)
      });
    });

    it('should handle conversation history with multiple messages', (done) => {
      const mockResponse = {
        narrative: 'The story continues based on your previous actions.',
        imagePrompt: 'A scene that reflects the ongoing narrative'
      };

      const mockSupabase = {
        functions: {
          invoke: jasmine.createSpy('invoke').and.returnValue(
            Promise.resolve({ data: mockResponse, error: null })
          )
        }
      };
      (service as any).supabase = mockSupabase;

      const conversationHistory = [
        {
          role: 'user' as const,
          content: 'I enter the forest',
          timestamp: '2024-01-01T00:00:00Z'
        },
        {
          role: 'assistant' as const,
          content: 'You find a clearing with ancient stones',
          timestamp: '2024-01-01T00:01:00Z'
        },
        {
          role: 'user' as const,
          content: 'I examine the stones',
          timestamp: '2024-01-01T00:02:00Z'
        }
      ];

      const testRequest: GameMasterRequest = {
        action: 'I touch one of the stones',
        gameState: {
          campaignId: 'ongoing-campaign',
          currentAct: 'act-1',
          currentMilestone: 'milestone-2',
          characterId: 'experienced-character'
        },
        conversationHistory
      };

      service.processGameMasterAction(testRequest).subscribe({
        next: (response) => {
          expect(response).toEqual(mockResponse);
          const calledWith = mockSupabase.functions.invoke.calls.argsFor(0)[1];
          expect(calledWith.body.conversationHistory).toEqual(conversationHistory);
          expect(calledWith.body.conversationHistory.length).toBe(3);
          done();
        },
        error: (err) => done.fail(err)
      });
    });
  });
});