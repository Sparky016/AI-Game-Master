import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AiService } from '../core/services/ai.service';
import { GameService } from '../core/services/game.service';
import { SupabaseService } from '../core/services/supabase.service';
import { MockAiService } from './mock-ai.service';
import { TestUtilities } from './test-utilities';
import { of, throwError } from 'rxjs';

describe('AI Service Integration Tests', () => {
  let aiService: AiService;
  let gameService: GameService;
  let mockSupabaseService: jasmine.SpyObj<SupabaseService>;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    const mockSupabaseClient = {
      functions: {
        invoke: jasmine.createSpy('invoke')
      }
    };

    const mockSupabaseServiceSpy = jasmine.createSpyObj('SupabaseService', [], {
      client: mockSupabaseClient
    });

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        AiService,
        GameService,
        { provide: SupabaseService, useValue: mockSupabaseServiceSpy }
      ]
    });

    aiService = TestBed.inject(AiService);
    gameService = TestBed.inject(GameService);
    mockSupabaseService = TestBed.inject(SupabaseService) as jasmine.SpyObj<SupabaseService>;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('Game Master Integration', () => {
    it('should process complete GM workflow with conversation history', (done) => {
      const gameState = TestUtilities.createMockGameState({
        conversationHistory: [
          {
            role: 'user' as const,
            content: 'I enter the forest',
            timestamp: new Date()
          },
          {
            role: 'assistant' as const,
            content: 'You find yourself in a dark forest',
            timestamp: new Date()
          }
        ]
      });

      const mockResponse = {
        narrative: 'The forest grows darker as you venture deeper.',
        imagePrompt: 'dark forest, deeper into woods, mysterious atmosphere'
      };

      (mockSupabaseService.client.functions.invoke as jasmine.Spy).and.returnValue(
        Promise.resolve({ data: mockResponse, error: null })
      );

      const request = {
        action: 'I continue deeper into the forest',
        gameState: {
          campaignId: gameState.campaignId,
          currentAct: gameState.currentAct,
          currentMilestone: gameState.currentMilestone,
          characterId: gameState.characterId
        },
        conversationHistory: gameState.conversationHistory.map(msg => ({
          ...msg,
          timestamp: msg.timestamp.toISOString()
        }))
      };

      aiService.processGameMasterAction(request).subscribe({
        next: (response) => {
          expect(response.narrative).toBe(mockResponse.narrative);
          expect(response.imagePrompt).toBe(mockResponse.imagePrompt);
          
          // Verify the request was made with correct conversation history
          const invokeCall = (mockSupabaseService.client.functions.invoke as jasmine.Spy).calls.mostRecent();
          expect(invokeCall.args[0]).toBe('gm-proxy');
          expect(invokeCall.args[1].body.conversationHistory.length).toBe(2);
          expect(invokeCall.args[1].body.action).toBe('I continue deeper into the forest');
          
          done();
        },
        error: (err) => done.fail(err)
      });
    });

    it('should handle GM service timeout gracefully', (done) => {
      const gameState = TestUtilities.createMockGameState();
      
      // Mock a timeout by returning a promise that never resolves
      (mockSupabaseService.client.functions.invoke as jasmine.Spy).and.returnValue(
        new Promise(() => {}) // Never resolves
      );

      const request = {
        action: 'test action',
        gameState: {
          campaignId: gameState.campaignId,
          currentAct: gameState.currentAct,
          currentMilestone: gameState.currentMilestone,
          characterId: gameState.characterId
        },
        conversationHistory: []
      };

      // Set a shorter timeout for testing
      const timeoutMs = 1000;
      
      const startTime = Date.now();
      aiService.processGameMasterAction(request).subscribe({
        next: () => done.fail('Should have timed out'),
        error: (error) => {
          const elapsed = Date.now() - startTime;
          expect(elapsed).toBeGreaterThan(timeoutMs - 100); // Allow some tolerance
          expect(error.message).toBe('Failed to process action with AI Game Master');
          done();
        }
      });

      // Manually trigger timeout after test timeout period
      setTimeout(() => {
        // This simulates the timeout behavior
      }, timeoutMs + 100);
    });

    it('should validate GM response structure', (done) => {
      const gameState = TestUtilities.createMockGameState();
      
      // Mock invalid response structure
      const invalidResponse = {
        invalidField: 'missing required fields'
      };

      (mockSupabaseService.client.functions.invoke as jasmine.Spy).and.returnValue(
        Promise.resolve({ data: invalidResponse, error: null })
      );

      const request = {
        action: 'test action',
        gameState: {
          campaignId: gameState.campaignId,
          currentAct: gameState.currentAct,
          currentMilestone: gameState.currentMilestone,
          characterId: gameState.characterId
        },
        conversationHistory: []
      };

      aiService.processGameMasterAction(request).subscribe({
        next: (response) => {
          // Service should handle invalid response gracefully
          // Either by providing defaults or throwing an error
          if (!response.narrative || !response.imagePrompt) {
            done.fail('Response should have narrative and imagePrompt fields');
          } else {
            done();
          }
        },
        error: (error) => {
          // It's also acceptable to throw an error for invalid response
          expect(error).toBeDefined();
          done();
        }
      });
    });
  });

  describe('Image Generation Integration', () => {
    it('should generate images with character-specific workflows', (done) => {
      const mockImageResponse = {
        imageUrl: 'http://localhost:8188/view?filename=character-scene.png'
      };

      (mockSupabaseService.client.functions.invoke as jasmine.Spy).and.returnValue(
        Promise.resolve({ data: mockImageResponse, error: null })
      );

      const request = {
        imagePrompt: 'warrior character in battle stance, fantasy art',
        characterId: 'test-character-id'
      };

      aiService.generateSceneImage(request).subscribe({
        next: (response) => {
          expect(response.imageUrl).toBe(mockImageResponse.imageUrl);
          
          // Verify character-specific workflow was used
          const invokeCall = (mockSupabaseService.client.functions.invoke as jasmine.Spy).calls.mostRecent();
          expect(invokeCall.args[0]).toBe('image-proxy');
          expect(invokeCall.args[1].body.characterId).toBe('test-character-id');
          
          done();
        },
        error: (err) => done.fail(err)
      });
    });

    it('should generate images without character (default workflow)', (done) => {
      const mockImageResponse = {
        imageUrl: 'http://localhost:8188/view?filename=scene-only.png'
      };

      (mockSupabaseService.client.functions.invoke as jasmine.Spy).and.returnValue(
        Promise.resolve({ data: mockImageResponse, error: null })
      );

      const request = {
        imagePrompt: 'mysterious forest landscape, no characters'
      };

      aiService.generateSceneImage(request).subscribe({
        next: (response) => {
          expect(response.imageUrl).toBe(mockImageResponse.imageUrl);
          
          // Verify default workflow was used (no characterId)
          const invokeCall = (mockSupabaseService.client.functions.invoke as jasmine.Spy).calls.mostRecent();
          expect(invokeCall.args[1].body.characterId).toBeUndefined();
          
          done();
        },
        error: (err) => done.fail(err)
      });
    });

    it('should handle image generation failures with fallback', (done) => {
      (mockSupabaseService.client.functions.invoke as jasmine.Spy).and.returnValue(
        Promise.reject(new Error('ComfyUI server unavailable'))
      );

      const request = {
        imagePrompt: 'test scene'
      };

      aiService.generateSceneImage(request).subscribe({
        next: () => done.fail('Should have failed'),
        error: (error) => {
          expect(error.message).toBe('Failed to generate scene image');
          done();
        }
      });
    });
  });

  describe('End-to-End AI Workflow', () => {
    it('should complete full AI workflow: action -> narrative -> image', (done) => {
      const gameState = TestUtilities.createMockGameState();
      
      const mockGMResponse = {
        narrative: 'You discover an ancient temple hidden in the forest.',
        imagePrompt: 'ancient temple in forest, moss covered stones, mystical atmosphere'
      };

      const mockImageResponse = {
        imageUrl: 'http://localhost:8188/view?filename=temple-scene.png'
      };

      // Mock both AI service calls
      (mockSupabaseService.client.functions.invoke as jasmine.Spy)
        .and.callFake((functionName: string) => {
          if (functionName === 'gm-proxy') {
            return Promise.resolve({ data: mockGMResponse, error: null });
          } else if (functionName === 'image-proxy') {
            return Promise.resolve({ data: mockImageResponse, error: null });
          }
          return Promise.reject(new Error('Unknown function'));
        });

      // First, process GM action
      const gmRequest = {
        action: 'I explore the forest clearing',
        gameState: {
          campaignId: gameState.campaignId,
          currentAct: gameState.currentAct,
          currentMilestone: gameState.currentMilestone,
          characterId: gameState.characterId
        },
        conversationHistory: []
      };

      aiService.processGameMasterAction(gmRequest).subscribe({
        next: (gmResponse) => {
          expect(gmResponse.narrative).toBe(mockGMResponse.narrative);
          expect(gmResponse.imagePrompt).toBe(mockGMResponse.imagePrompt);

          // Then, generate image based on the prompt
          const imageRequest = {
            imagePrompt: gmResponse.imagePrompt,
            characterId: gameState.characterId
          };

          aiService.generateSceneImage(imageRequest).subscribe({
            next: (imageResponse) => {
              expect(imageResponse.imageUrl).toBe(mockImageResponse.imageUrl);
              
              // Verify both services were called
              const invokeCalls = (mockSupabaseService.client.functions.invoke as jasmine.Spy).calls;
              expect(invokeCalls.count()).toBe(2);
              expect(invokeCalls.argsFor(0)[0]).toBe('gm-proxy');
              expect(invokeCalls.argsFor(1)[0]).toBe('image-proxy');
              
              done();
            },
            error: (err) => done.fail(err)
          });
        },
        error: (err) => done.fail(err)
      });
    });

    it('should handle partial failures in AI workflow', (done) => {
      const gameState = TestUtilities.createMockGameState();
      
      const mockGMResponse = {
        narrative: 'You discover an ancient temple.',
        imagePrompt: 'ancient temple scene'
      };

      // Mock GM success but image failure
      (mockSupabaseService.client.functions.invoke as jasmine.Spy)
        .and.callFake((functionName: string) => {
          if (functionName === 'gm-proxy') {
            return Promise.resolve({ data: mockGMResponse, error: null });
          } else if (functionName === 'image-proxy') {
            return Promise.reject(new Error('Image generation failed'));
          }
          return Promise.reject(new Error('Unknown function'));
        });

      const gmRequest = {
        action: 'I explore the area',
        gameState: {
          campaignId: gameState.campaignId,
          currentAct: gameState.currentAct,
          currentMilestone: gameState.currentMilestone,
          characterId: gameState.characterId
        },
        conversationHistory: []
      };

      aiService.processGameMasterAction(gmRequest).subscribe({
        next: (gmResponse) => {
          expect(gmResponse.narrative).toBe(mockGMResponse.narrative);

          // Try to generate image (should fail)
          const imageRequest = {
            imagePrompt: gmResponse.imagePrompt,
            characterId: gameState.characterId
          };

          aiService.generateSceneImage(imageRequest).subscribe({
            next: () => done.fail('Image generation should have failed'),
            error: (error) => {
              expect(error.message).toBe('Failed to generate scene image');
              done();
            }
          });
        },
        error: (err) => done.fail(err)
      });
    });
  });

  describe('Performance and Load Testing', () => {
    it('should handle multiple concurrent AI requests', (done) => {
      const gameState = TestUtilities.createMockGameState();
      
      const mockResponse = {
        narrative: 'Concurrent response',
        imagePrompt: 'concurrent scene'
      };

      (mockSupabaseService.client.functions.invoke as jasmine.Spy).and.returnValue(
        Promise.resolve({ data: mockResponse, error: null })
      );

      const requests = Array.from({ length: 5 }, (_, i) => ({
        action: `Concurrent action ${i}`,
        gameState: {
          campaignId: gameState.campaignId,
          currentAct: gameState.currentAct,
          currentMilestone: gameState.currentMilestone,
          characterId: gameState.characterId
        },
        conversationHistory: []
      }));

      const responses: any[] = [];
      let completedRequests = 0;

      requests.forEach((request, index) => {
        aiService.processGameMasterAction(request).subscribe({
          next: (response) => {
            responses[index] = response;
            completedRequests++;
            
            if (completedRequests === requests.length) {
              expect(responses.length).toBe(5);
              responses.forEach(resp => {
                expect(resp.narrative).toBe(mockResponse.narrative);
              });
              done();
            }
          },
          error: (err) => done.fail(err)
        });
      });
    });

    it('should measure AI response times', (done) => {
      const gameState = TestUtilities.createMockGameState();
      
      const mockResponse = {
        narrative: 'Performance test response',
        imagePrompt: 'performance test scene'
      };

      // Add artificial delay to simulate real AI response time
      (mockSupabaseService.client.functions.invoke as jasmine.Spy).and.returnValue(
        new Promise(resolve => {
          setTimeout(() => {
            resolve({ data: mockResponse, error: null });
          }, 500); // 500ms delay
        })
      );

      const request = {
        action: 'Performance test action',
        gameState: {
          campaignId: gameState.campaignId,
          currentAct: gameState.currentAct,
          currentMilestone: gameState.currentMilestone,
          characterId: gameState.characterId
        },
        conversationHistory: []
      };

      const startTime = Date.now();

      aiService.processGameMasterAction(request).subscribe({
        next: (response) => {
          const responseTime = Date.now() - startTime;
          
          expect(response.narrative).toBe(mockResponse.narrative);
          expect(responseTime).toBeGreaterThan(400); // Should take at least 400ms
          expect(responseTime).toBeLessThan(1000); // Should complete within 1 second
          
          console.log(`AI response time: ${responseTime}ms`);
          done();
        },
        error: (err) => done.fail(err)
      });
    });
  });
});