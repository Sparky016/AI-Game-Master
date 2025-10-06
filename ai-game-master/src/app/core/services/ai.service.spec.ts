import { TestBed } from '@angular/core/testing';
import { AiService, GameMasterRequest, ImageGenerationRequest } from './ai.service';

describe('AiService', () => {
  let service: AiService;
  let mockSupabase: any;

  beforeEach(() => {
    mockSupabase = {
      functions: {
        invoke: jasmine.createSpy('invoke')
      }
    };

    TestBed.configureTestingModule({});
    service = TestBed.inject(AiService);
    
    // Override the supabase client
    (service as any).supabase = mockSupabase;
  });

  describe('processGameMasterAction', () => {
    it('should successfully process game master action', (done) => {
      const mockRequest: GameMasterRequest = {
        action: 'I look around the wasteland',
        gameState: {
          campaignId: 'chrono-waste',
          currentAct: 'act-1',
          currentMilestone: 'milestone-1',
          characterId: 'char-1'
        },
        conversationHistory: []
      };

      const mockResponse = {
        narrative: 'You see a desolate landscape stretching before you.',
        imagePrompt: 'A post-apocalyptic wasteland with time distortions'
      };

      mockSupabase.functions.invoke.and.returnValue(Promise.resolve({
        data: mockResponse,
        error: null
      }));

      service.processGameMasterAction(mockRequest).subscribe({
        next: (response) => {
          expect(response).toEqual(mockResponse);
          expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('gm-proxy', {
            body: mockRequest
          });
          done();
        },
        error: (err) => done.fail(err)
      });
    });

    it('should handle game master proxy errors', (done) => {
      const mockRequest: GameMasterRequest = {
        action: 'test action',
        gameState: {
          campaignId: 'test',
          currentAct: 'test',
          currentMilestone: 'test',
          characterId: 'test'
        },
        conversationHistory: []
      };

      mockSupabase.functions.invoke.and.returnValue(Promise.resolve({
        data: null,
        error: { message: 'Proxy error' }
      }));

      service.processGameMasterAction(mockRequest).subscribe({
        next: () => done.fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toBe('Failed to process action with AI Game Master');
          done();
        }
      });
    });

    it('should handle invalid response format', (done) => {
      const mockRequest: GameMasterRequest = {
        action: 'test action',
        gameState: {
          campaignId: 'test',
          currentAct: 'test',
          currentMilestone: 'test',
          characterId: 'test'
        },
        conversationHistory: []
      };

      mockSupabase.functions.invoke.and.returnValue(Promise.resolve({
        data: { narrative: 'test' }, // Missing imagePrompt
        error: null
      }));

      service.processGameMasterAction(mockRequest).subscribe({
        next: () => done.fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toBe('Failed to process action with AI Game Master');
          done();
        }
      });
    });

    it('should timeout after 30 seconds', (done) => {
      const mockRequest: GameMasterRequest = {
        action: 'test action',
        gameState: {
          campaignId: 'test',
          currentAct: 'test',
          currentMilestone: 'test',
          characterId: 'test'
        },
        conversationHistory: []
      };

      // Mock a delayed response
      mockSupabase.functions.invoke.and.returnValue(
        new Promise(resolve => setTimeout(resolve, 35000))
      );

      service.processGameMasterAction(mockRequest).subscribe({
        next: () => done.fail('Should have timed out'),
        error: (error) => {
          expect(error.message).toBe('Failed to process action with AI Game Master');
          done();
        }
      });
    });
  });

  describe('generateSceneImage', () => {
    it('should successfully generate scene image', (done) => {
      const mockRequest: ImageGenerationRequest = {
        imagePrompt: 'A mysterious forest scene',
        characterId: 'char-1'
      };

      const mockResponse = {
        imageUrl: 'http://localhost:8188/view?filename=test.png'
      };

      mockSupabase.functions.invoke.and.returnValue(Promise.resolve({
        data: mockResponse,
        error: null
      }));

      service.generateSceneImage(mockRequest).subscribe({
        next: (response) => {
          expect(response).toEqual(mockResponse);
          expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('image-proxy', {
            body: mockRequest
          });
          done();
        },
        error: (err) => done.fail(err)
      });
    });

    it('should generate image without character', (done) => {
      const mockRequest: ImageGenerationRequest = {
        imagePrompt: 'A desolate wasteland'
      };

      const mockResponse = {
        imageUrl: 'http://localhost:8188/view?filename=scene.png'
      };

      mockSupabase.functions.invoke.and.returnValue(Promise.resolve({
        data: mockResponse,
        error: null
      }));

      service.generateSceneImage(mockRequest).subscribe({
        next: (response) => {
          expect(response).toEqual(mockResponse);
          done();
        },
        error: (err) => done.fail(err)
      });
    });

    it('should handle image generation errors', (done) => {
      const mockRequest: ImageGenerationRequest = {
        imagePrompt: 'test prompt'
      };

      mockSupabase.functions.invoke.and.returnValue(Promise.resolve({
        data: null,
        error: { message: 'Image generation failed' }
      }));

      service.generateSceneImage(mockRequest).subscribe({
        next: () => done.fail('Should have thrown error'),
        error: (error) => {
          expect(error.message).toBe('Failed to generate scene image');
          done();
        }
      });
    });

    it('should timeout after 60 seconds', (done) => {
      const mockRequest: ImageGenerationRequest = {
        imagePrompt: 'test prompt'
      };

      // Mock a delayed response
      mockSupabase.functions.invoke.and.returnValue(
        new Promise(resolve => setTimeout(resolve, 65000))
      );

      service.generateSceneImage(mockRequest).subscribe({
        next: () => done.fail('Should have timed out'),
        error: (error) => {
          expect(error.message).toBe('Failed to generate scene image');
          done();
        }
      });
    });
  });

  describe('testConnection', () => {
    it('should return true for successful connection test', (done) => {
      mockSupabase.functions.invoke.and.returnValue(Promise.resolve({
        data: {
          narrative: 'Connection test successful',
          imagePrompt: 'Test prompt'
        },
        error: null
      }));

      service.testConnection().subscribe({
        next: (result) => {
          expect(result).toBe(true);
          done();
        },
        error: (err) => done.fail(err)
      });
    });

    it('should handle connection test failures', (done) => {
      mockSupabase.functions.invoke.and.returnValue(Promise.reject(new Error('Connection failed')));

      service.testConnection().subscribe({
        next: (result) => {
          expect(result).toBe(false);
          done();
        },
        error: (err) => done.fail(err)
      });
    });
  });

  describe('conversation history handling', () => {
    it('should properly format conversation history', (done) => {
      const mockRequest: GameMasterRequest = {
        action: 'Continue the story',
        gameState: {
          campaignId: 'chrono-waste',
          currentAct: 'act-1',
          currentMilestone: 'milestone-1',
          characterId: 'char-1'
        },
        conversationHistory: [
          {
            role: 'user',
            content: 'I explore the area',
            timestamp: '2024-01-01T00:00:00Z'
          },
          {
            role: 'assistant',
            content: 'You find ancient ruins',
            timestamp: '2024-01-01T00:01:00Z'
          }
        ]
      };

      const mockResponse = {
        narrative: 'The ruins reveal mysterious symbols.',
        imagePrompt: 'Ancient ruins with glowing symbols'
      };

      mockSupabase.functions.invoke.and.returnValue(Promise.resolve({
        data: mockResponse,
        error: null
      }));

      service.processGameMasterAction(mockRequest).subscribe({
        next: (response) => {
          expect(response).toEqual(mockResponse);
          expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('gm-proxy', {
            body: mockRequest
          });
          done();
        },
        error: (err) => done.fail(err)
      });
    });
  });
});