import { TestBed } from '@angular/core/testing';
import { FallbackContentService } from './fallback-content.service';

describe('FallbackContentService', () => {
  let service: FallbackContentService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FallbackContentService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getFallbackImage', () => {
    it('should return adventure image by default', () => {
      const image = service.getFallbackImage();
      
      expect(image.url).toContain('data:image/svg+xml');
      expect(image.alt).toBeTruthy();
      expect(image.description).toBeTruthy();
    });

    it('should return character image when characterId provided', () => {
      const image = service.getFallbackImage('some context', 'character-123');
      
      expect(image.url).toContain('data:image/svg+xml');
      expect(image.alt).toContain('Character');
      expect(image.description).toContain('character');
    });

    it('should return character image for character context', () => {
      const image = service.getFallbackImage('character appears in scene');
      
      expect(image.url).toContain('data:image/svg+xml');
      expect(image.alt).toContain('Character');
    });

    it('should return environment image for location context', () => {
      const image = service.getFallbackImage('mysterious location');
      
      expect(image.url).toContain('data:image/svg+xml');
      expect(image.alt).toContain('Environment');
    });

    it('should return adventure image for unknown context', () => {
      const image = service.getFallbackImage('unknown context');
      
      expect(image.url).toContain('data:image/svg+xml');
      expect(image.description).toBeTruthy();
    });
  });

  describe('getFallbackNarrative', () => {
    it('should return a narrative string', () => {
      const narrative = service.getFallbackNarrative();
      
      expect(typeof narrative).toBe('string');
      expect(narrative.length).toBeGreaterThan(0);
    });

    it('should return different narratives on multiple calls', () => {
      const narratives = new Set();
      
      // Call multiple times to test randomness
      for (let i = 0; i < 20; i++) {
        narratives.add(service.getFallbackNarrative());
      }
      
      // Should have at least 2 different narratives (allowing for some randomness)
      expect(narratives.size).toBeGreaterThan(1);
    });
  });

  describe('getFallbackContent', () => {
    it('should return both narrative and image', () => {
      const content = service.getFallbackContent();
      
      expect(content.narrative).toBeTruthy();
      expect(content.image).toBeTruthy();
      expect(content.image?.url).toContain('data:image/svg+xml');
    });

    it('should use character context when provided', () => {
      const content = service.getFallbackContent('character scene', 'char-123');
      
      expect(content.image?.alt).toContain('Character');
    });
  });

  describe('isFallbackImage', () => {
    it('should identify fallback images', () => {
      const fallbackImage = service.getFallbackImage();
      
      expect(service.isFallbackImage(fallbackImage.url)).toBe(true);
    });

    it('should not identify regular URLs as fallback', () => {
      expect(service.isFallbackImage('https://example.com/image.jpg')).toBe(false);
      expect(service.isFallbackImage('/assets/image.png')).toBe(false);
    });

    it('should handle empty or invalid URLs', () => {
      expect(service.isFallbackImage('')).toBe(false);
      expect(service.isFallbackImage('invalid-url')).toBe(false);
    });
  });

  describe('getErrorFallbackContent', () => {
    it('should return timeout-specific content', () => {
      const content = service.getErrorFallbackContent('timeout');
      
      expect(content.narrative).toContain('longer than usual');
      expect(content.image).toBeTruthy();
    });

    it('should return network-specific content', () => {
      const content = service.getErrorFallbackContent('network');
      
      expect(content.narrative).toContain('interference');
      expect(content.image).toBeTruthy();
    });

    it('should return server-specific content', () => {
      const content = service.getErrorFallbackContent('server');
      
      expect(content.narrative).toContain('fades momentarily');
      expect(content.image).toBeTruthy();
    });

    it('should return unknown error content for invalid types', () => {
      const content = service.getErrorFallbackContent('unknown');
      
      expect(content.narrative).toContain('unexpected twist');
      expect(content.image).toBeTruthy();
    });
  });

  describe('getLoadingPlaceholder', () => {
    it('should return loading placeholder with default message', () => {
      const placeholder = service.getLoadingPlaceholder();
      
      expect(placeholder.url).toContain('data:image/svg+xml');
      expect(placeholder.alt).toBe('Loading scene');
      expect(placeholder.description).toBe('Generating scene...');
    });

    it('should return loading placeholder with custom message', () => {
      const customMessage = 'Custom loading message';
      const placeholder = service.getLoadingPlaceholder(customMessage);
      
      expect(placeholder.description).toBe(customMessage);
      expect(placeholder.alt).toBe('Loading scene');
    });

    it('should create valid SVG data URL', () => {
      const placeholder = service.getLoadingPlaceholder();
      
      expect(placeholder.url).toMatch(/^data:image\/svg\+xml;base64,/);
      
      // Decode and check if it's valid base64
      const base64Part = placeholder.url.split(',')[1];
      expect(() => atob(base64Part)).not.toThrow();
    });
  });

  describe('createCustomFallback', () => {
    it('should create custom fallback with text', () => {
      const customText = 'Custom fallback text';
      const fallback = service.createCustomFallback(customText);
      
      expect(fallback.url).toContain('data:image/svg+xml');
      expect(fallback.alt).toBe(customText);
      expect(fallback.description).toBe(customText);
    });

    it('should create custom fallback with colors', () => {
      const fallback = service.createCustomFallback(
        'Test text',
        '#FF0000',
        '#00FF00'
      );
      
      expect(fallback.url).toContain('data:image/svg+xml');
      expect(fallback.alt).toBe('Test text');
    });

    it('should create valid SVG data URL', () => {
      const fallback = service.createCustomFallback('Test');
      
      expect(fallback.url).toMatch(/^data:image\/svg\+xml;base64,/);
      
      // Decode and check if it's valid base64
      const base64Part = fallback.url.split(',')[1];
      expect(() => atob(base64Part)).not.toThrow();
    });
  });
});